/** Action-inbox core: rows, snoozing, row actions, filters, and day grouping. */
import {
  CONTRACT_VERSION, fetchDone, fetchFail, fetchInit, fetchStart, hostStates, step, storageKey,
  type Attrs, type Core, type Emit, type Env, type Fetch, type Host, type PartAttrs, type Step,
} from '../_kit/core';
import { dayOf, type IsoDay } from '../_shared/date/core';

const MESSAGES = {"title": "Inbox", "backlog": "{count} waiting", "approve": "Approve", "delegate": "Delegate", "snooze": "Snooze", "done": "Done", "onHold": "On hold", "stale": "Stale", "today": "Today", "empty": "Nothing needs you", "clearFilters": "Clear filters", "error": "Could not load the inbox.", "retry": "Retry", "unread": "Unread"} as const;

export interface Notification { id: string; icon: string | null; category: 'info' | 'success' | 'warning' | 'error'; title: string; description: string | null; timestamp: string; read: boolean }
export interface Actor { id: string; name: string; avatar: string | null }
export interface SlaSpec { dueAt: string; atRiskAt: string | null; breachedAt: string | null; policy: string; startedAt: string; metAt: string | null; held: boolean }
export interface RecordRef { id: string; kind: 'record' | 'document' | 'report' | 'number'; label: string; href: string | null; actor: Actor | null; deadline: SlaSpec | null; state: string | null; stale: boolean }
export interface Verdict { outcome: 'approved' | 'rejected' | 'returned'; reasonCode: string | null; rationale: string }
export interface FilterSpec { field: string; op: string; value?: unknown }
export interface SortSpec { field: string; dir: 'asc' | 'desc' }
export interface Query { page: number; pageSize: number; sort: SortSpec | null; filters: readonly FilterSpec[]; aggregations: readonly unknown[] }
export interface PageResult { rows: readonly unknown[]; total: number; page: number; pageSize: number; aggregations: Readonly<Record<string, number | null>> }

/** Contract props (dataSource stays in the binding: it answers the core's '$fetch') + Host + the clock. */
export interface AIProps extends Host {
  id: string; items: readonly Notification[]; records: Readonly<Record<string, RecordRef>>;
  backlogCount?: number | null; filters?: readonly FilterSpec[] | null; loading?: boolean; now: number;
}
export type RowAction =
  | { type: 'open'; id: string } | { type: 'toggle'; id: string } | { type: 'menu'; id: string }
  | { type: 'done'; id: string; expects: string } | { type: 'approve'; id: string; expects: string; verdict: Verdict }
  | { type: 'delegate'; id: string; actor: Actor } | { type: 'snooze'; id: string; until: number };
export type AIAction = RowAction
  | { type: 'focus'; id: string; action: RowAction } | { type: 'blur' } | { type: 'closeMenu' }
  | { type: 'filter'; filters: readonly FilterSpec[] } | { type: 'query'; page?: number; sort?: SortSpec | null }
  | { type: 'loaded'; seq: number; result: PageResult } | { type: 'failed'; seq: number; error: string } | { type: 'retry' };
export interface AIState {
  /** The focused row control or action trigger, as the action Enter/Space fire. */
  focus: { id: string; action: RowAction } | null;
  menu: string | null; selected: readonly string[]; snoozed: Readonly<Record<string, number>>;
  query: Query; notice: 'stale' | null; fetch: Fetch<Query, PageResult>;
}

const DECLARED = ['unread', 'pending', 'on-hold', 'overdue', 'selected', 'loading', 'empty', 'error'] as const;
const OPS = ['eq', 'ne', 'contains', 'startsWith', 'endsWith', 'gt', 'gte', 'lt', 'lte', 'between', 'in', 'isNull', 'isNotNull'];
const PAGE_SIZE = 25;
const SNOOZE_VERSION = 1;
/**
 * Check whether a value is a plain non-array object.
 *
 * @param x - Value to test.
 * @returns True when the value is a plain object.
 */
const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/**
 * The stored snooze payload is `{ v: 1, snoozed: { [itemId]: wakeTime } }`.
 * An unknown version or any corrupt entry means nothing is snoozed; entries
 * whose wake time has passed are dropped.
 *
 * @param raw - Stored snooze payload.
 * @param now - Current clock time in milliseconds.
 * @returns Clean map of item id to wake time.
 */
export function validateSnoozed(raw: unknown, now: number): Record<string, number> {
  if (!isObj(raw) || raw.v !== SNOOZE_VERSION || !isObj(raw.snoozed)) return {};
  const entries = Object.entries(raw.snoozed);
  if (entries.some(([, v]) => typeof v !== 'number' || !Number.isFinite(v))) return {};
  return Object.fromEntries(entries.filter(([, v]) => (v as number) > now)) as Record<string, number>;
}
/**
 * Validate a stored filter list against the supported operators.
 *
 * @param raw - Stored filter value.
 * @returns Validated filters or null when invalid.
 */
const validFilters = (raw: unknown): FilterSpec[] | null =>
  Array.isArray(raw) && raw.every((f) => isObj(f) && typeof f.field === 'string' && typeof f.op === 'string' && OPS.includes(f.op))
    ? (raw as FilterSpec[]) : null;

/**
 * The rows on screen: the resolved PageResult once dataSource answered, else `items`. Never filtered in memory.
 *
 * @param p - Component props.
 * @param s - Current state.
 * @returns Rows to render.
 */
export const rowsOf = (p: AIProps, s: AIState): readonly Notification[] => (s.fetch.result?.rows as readonly Notification[] | undefined) ?? p.items;
/**
 * Return the wake time of a snoozed row when it is still in the future.
 *
 * @param p - Component props.
 * @param s - Current state.
 * @param id - Notification id.
 * @returns Wake time in milliseconds, or null when not snoozed.
 */
export const snoozedUntil = (p: AIProps, s: AIState, id: string): number | null => {
  const t = s.snoozed[id];
  return t !== undefined && t > p.now ? t : null;
};
/**
 * Resolve the record backing a notification id.
 *
 * @param p - Component props.
 * @param id - Notification id.
 * @returns Explicit record reference or null.
 */
const recordOf = (p: AIProps, id: string): RecordRef | null => p.records[id] ?? null;
/**
 * Check whether a record has breached its due or breach deadline.
 *
 * @param p - Component props.
 * @param id - Record id.
 * @returns True when the deadline has passed.
 */
const overdue = (p: AIProps, id: string): boolean => {
  const d = recordOf(p, id)?.deadline;
  return !!d && Date.parse(d.breachedAt ?? d.dueAt) <= p.now;
};
/**
 * A row's working state: on-hold while snoozed, else overdue past its SLA, else pending.
 *
 * @param p - Component props.
 * @param s - Current state.
 * @param id - Notification id.
 * @returns Working state label for the row.
 */
export function rowState(p: AIProps, s: AIState, id: string): 'on-hold' | 'overdue' | 'pending' {
  if (snoozedUntil(p, s, id) !== null) return 'on-hold';
  return overdue(p, id) ? 'overdue' : 'pending';
}

/**
 * The stale guard (§73): Approve and Done are enabled only while the record is in the state they expect and not stale.
 *
 * @param p - Component props.
 * @param id - Notification id.
 * @param expects - Record state the action expects.
 * @returns True when the action is enabled.
 */
export function actionEnabled(p: AIProps, id: string, expects: string): boolean {
  const r = recordOf(p, id);
  return r !== null && r.state === expects && !r.stale;
}
/**
 * Build a placeholder record when the notification has no explicit record.
 *
 * @param id - Notification id.
 * @param title - Notification title.
 * @returns Placeholder record reference.
 */
const fallbackRecord = (id: string, title: string): RecordRef =>
  ({ id, kind: 'record', label: title, href: null, actor: null, deadline: null, state: null, stale: false });
/**
 * Build the open-record emit payload for a notification.
 *
 * @param p - Component props.
 * @param s - Current state.
 * @param id - Notification id.
 * @returns Emit payload with the resolved record.
 */
const openEmit = (p: AIProps, s: AIState, id: string): Emit =>
  ({ name: 'onOpenRecord', payload: recordOf(p, id) ?? fallbackRecord(id, rowsOf(p, s).find((i) => i.id === id)?.title ?? id) });

/**
 * Mark the inbox notice as stale.
 *
 * @param s - Current state.
 * @returns State step with the stale notice set.
 */
const stale = (s: AIState): Step<AIState> => step({ ...s, notice: 'stale' });
/**
 * Check whether a notification id exists in the current rows.
 *
 * @param p - Component props.
 * @param s - Current state.
 * @param id - Notification id.
 * @returns True when the row exists.
 */
const known = (p: AIProps, s: AIState, id: string) => rowsOf(p, s).some((i) => i.id === id);
/**
 * Approve / Done: a record whose state cannot be resolved is opened instead; a moved record fires nothing.
 *
 * @param s - Current state.
 * @param p - Component props.
 * @param id - Notification id.
 * @param expects - Record state the action expects.
 * @param e - Emit payload to fire when allowed.
 * @returns Next state step.
 */
function verdict(s: AIState, p: AIProps, id: string, expects: string, e: Emit): Step<AIState> {
  if (!known(p, s, id)) return stale(s);
  const r = recordOf(p, id);
  if (r === null || r.state === null) return step({ ...s, notice: null, menu: null }, openEmit(p, s, id));
  return actionEnabled(p, id, expects) ? step({ ...s, notice: null, menu: null }, e) : stale(s);
}
/**
 * Start a new query and fire the query-change event.
 *
 * @param s - Current state.
 * @param q - Next query object.
 * @returns Next state step with fetch events.
 */
function requery(s: AIState, q: Query): Step<AIState> {
  const f = fetchStart(s.fetch, q);
  return step({ ...s, query: q, fetch: f.fetch }, { name: 'onQueryChange', payload: q }, f.emit);
}

/**
 * Per-row part attributes (item, indicator, deadline, state, summary, timestamp, actor).
 *
 * @param s - Current state.
 * @param p - Component props.
 * @param env - Environment helpers.
 * @param id - Notification id.
 * @returns Part attributes for the row.
 */
export function rowAttrs(s: AIState, p: AIProps, env: Env, id: string): PartAttrs {
  const row = rowsOf(p, s).find((i) => i.id === id);
  const r = recordOf(p, id);
  const st = rowState(p, s, id);
  const until = snoozedUntil(p, s, id);
  const words = [st, ...(row && !row.read ? ['unread'] : []), ...(s.selected.includes(id) ? ['selected'] : [])];
  return {
    item: { 'data-state': words.join(' '), 'aria-selected': s.selected.includes(id) ? 'true' : 'false' },
    indicator: { hidden: row && !row.read ? undefined : true },
    summary: { id: `${env.baseId}-summary-${id}` },
    timestamp: { dateTime: row?.timestamp },
    actor: { 'aria-label': r?.actor?.name },
    deadline: { 'data-state': st, dateTime: until !== null ? new Date(until).toISOString() : r?.deadline?.dueAt },
    state: st === 'on-hold' ? { 'aria-label': env.t('onHold') } : r?.stale ? { 'aria-label': env.t('stale') } : { hidden: true },
  };
}
/**
 * A row-action trigger. A blocked verdict action is aria-disabled and names the record's current state.
 *
 * @param s - Current state.
 * @param p - Component props.
 * @param env - Environment helpers.
 * @param id - Notification id.
 * @param action - Action name for the trigger.
 * @param expects - Record state the action expects.
 * @returns Trigger attributes.
 */
export function triggerAttrs(s: AIState, p: AIProps, env: Env, id: string, action: 'approve' | 'delegate' | 'snooze' | 'done', expects?: string): Attrs {
  const base = { 'aria-label': env.t(action), 'aria-describedby': `${env.baseId}-summary-${id}` };
  // Only the disclosure control has aria-expanded; action buttons expand nothing.
  if (action !== 'approve' && action !== 'done') return base;
  const r = recordOf(p, id);
  if (r === null || r.state === null || expects === undefined || actionEnabled(p, id, expects)) return base;
  return { ...base, 'aria-disabled': 'true', 'aria-description': r.state };
}

export const core: Core<AIProps, AIState, AIAction> = {
  id: 'action-inbox', contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: (p) => ({
    focus: null, menu: null, selected: [], snoozed: {}, notice: null, fetch: fetchInit(),
    query: { page: 1, pageSize: PAGE_SIZE, sort: null, filters: p.filters ?? [], aggregations: [] },
  }),
  reduce(s, a, p) {
    switch (a.type) {
      case 'focus': return step({ ...s, focus: { id: a.id, action: a.action } });
      case 'blur': return step({ ...s, focus: null });
      case 'menu': return step({ ...s, menu: a.id });
      case 'closeMenu': return step({ ...s, menu: null });
      case 'toggle': return step({ ...s, selected: s.selected.includes(a.id) ? s.selected.filter((x) => x !== a.id) : [...s.selected, a.id] });
      case 'open': return known(p, s, a.id) ? step({ ...s, notice: null }, openEmit(p, s, a.id)) : stale(s);
      case 'done': return verdict(s, p, a.id, a.expects, { name: 'onDone', payload: rowsOf(p, s).find((i) => i.id === a.id) });
      case 'approve': return verdict(s, p, a.id, a.expects, { name: 'onApprove', payload: a.verdict });
      // Delegate and Snooze touch only the inbox, never the record.
      case 'delegate': return known(p, s, a.id) ? step({ ...s, notice: null, menu: null }, { name: 'onDelegate', payload: a.actor }) : stale(s);
      case 'snooze': return known(p, s, a.id)
        ? step({ ...s, notice: null, menu: null, snoozed: { ...s.snoozed, [a.id]: a.until } }, { name: 'onSnooze', payload: a.until })
        : stale(s);
      case 'filter': return requery(s, { ...s.query, page: 1, filters: a.filters });
      case 'query': return requery(s, { ...s.query, ...(a.page !== undefined ? { page: a.page } : {}), ...(a.sort !== undefined ? { sort: a.sort } : {}) });
      case 'loaded': return step({ ...s, fetch: fetchDone(s.fetch, a.seq, a.result) });
      case 'failed': return step({ ...s, fetch: fetchFail(s.fetch, a.seq, a.error) });
      case 'retry': {
        // Re-run the last failed query exactly (§11).
        if (!s.fetch.error || !s.fetch.query) return step(s);
        const f = fetchStart(s.fetch, s.fetch.query);
        return step({ ...s, fetch: f.fetch }, { name: 'onRetry' }, f.emit);
      }
    }
  },
  states(s, p) {
    const out = new Set<string>(hostStates(p, DECLARED));
    const rows = rowsOf(p, s);
    const loading = !!p.loading || s.fetch.loading;
    if (rows.some((i) => !i.read)) out.add('unread');
    for (const i of rows) out.add(rowState(p, s, i.id));
    if (s.selected.length > 0) out.add('selected');
    if (loading) out.add('loading');
    if (s.fetch.error) out.add('error');
    if (rows.length === 0 && !loading && !out.has('error')) out.add('empty');
    return [...out];
  },
  keyboard: {
    Enter: (s) => s.focus?.action ?? null,
    Space: (s) => s.focus?.action ?? null,
    Escape: (s) => (s.menu !== null ? { type: 'closeMenu' } : null),
  },
  attrs(s, p, env) {
    const st = core.states(s, p);
    const busy = st.includes('loading') ? 'true' : undefined;
    const count = p.backlogCount ?? 0;
    const headerId = `${env.baseId}-header`;
    return {
      root: { 'data-state': st.join(' '), 'aria-labelledby': headerId },
      header: { id: headerId, 'aria-label': env.t('title') },
      body: { role: 'list', 'aria-labelledby': headerId, 'aria-busy': busy },
      badge: count > 0 ? { 'aria-live': 'polite', 'aria-label': env.t('backlog', { count }), 'data-count': String(count) } : { hidden: true },
      skeleton: busy ? { 'aria-hidden': 'true' } : { hidden: true },
      empty: st.includes('empty') ? {} : { hidden: true },
      'clear-filters': st.includes('empty') && s.query.filters.length > 0 ? { 'aria-label': env.t('clearFilters') } : { hidden: true },
      error: st.includes('error') ? { role: 'alert' } : { hidden: true },
      retry: st.includes('error') ? { 'aria-label': env.t('retry') } : { hidden: true },
      'page-indicator': { 'data-page': String(s.query.page) },
      state: s.notice === 'stale' ? { 'aria-live': 'polite', 'aria-label': env.t('stale') } : { hidden: true },
    };
  },
  persistKeys: (p) => [storageKey('ui:inbox:snoozed:<inbox id>', p.id), storageKey('ui:inbox:filters:<inbox id>', p.id)],
  persist: {
    save: (s, p) => {
      const [snooze, filters] = core.persistKeys(p) as [string, string];
      return { [snooze]: { v: SNOOZE_VERSION, snoozed: s.snoozed }, [filters]: s.query.filters };
    },
    restore: (s, p, stored) => {
      const [snooze, filters] = core.persistKeys(p) as [string, string];
      const f = validFilters(stored[filters]);
      return { ...s, snoozed: validateSnoozed(stored[snooze], p.now), query: f ? { ...s.query, filters: f } : s.query };
    },
  },
};

/**
 * Rows grouped by local day, in row order (the API sorts). Each group opens
 * with a `separator` labelled `today` for the current day and its IsoDay otherwise.
 */
export interface DayGroup { day: IsoDay | null; separator: Attrs; items: Notification[] }
/**
 * Group the visible rows by local day for rendering.
 *
 * @param p - Component props.
 * @param s - Current state.
 * @param env - Environment helpers.
 * @returns Row groups in display order.
 */
export function dayGroups(p: AIProps, s: AIState, env: Env): DayGroup[] {
  const today = dayOf(new Date(p.now));
  const out: DayGroup[] = [];
  for (const i of rowsOf(p, s)) {
    const day = dayOf(new Date(Date.parse(i.timestamp)));
    const last = out[out.length - 1];
    if (last && last.day === day) { last.items.push(i); continue; }
    out.push({ day, separator: { 'aria-label': day !== null && day === today ? env.t('today') : day ?? undefined }, items: [i] });
  }
  return out;
}

/**
 * Whether a filter chip (one FilterSpec per field) is active.
 *
 * @param s - Current state.
 * @param field - Filter field name.
 * @returns True when a filter for the field is applied.
 */
export const chipActive = (s: AIState, field: string): boolean => s.query.filters.some((f) => f.field === field);
