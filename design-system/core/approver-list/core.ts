/**
 * Approver list headless core: row derivation, summary text, states and part attributes.
 */
import { CONTRACT_VERSION, hostStates, step, type Attrs, type Core, type Env, type Host, type Translate } from '../_kit/core';
import type { Actor } from '../record-header/core';

const MESSAGES = {"title": "Approvers", "summary": "{approved} of {total} approved, waiting on {waiting}", "summaryComplete": "{approved} of {total} approved", "summaryRejected": "{count} rejected", "summaryEscalated": "{count} escalated", "summaryOnHold": "{count} on hold", "pending": "Pending", "approved": "Approved", "rejected": "Rejected", "escalated": "Escalated", "onHold": "On hold", "overdue": "{elapsed} overdue", "blocking": "Blocking", "nudge": "Nudge", "deadline": "Deadline", "decided": "Decided", "step": "Step", "others": "and {count} more", "empty": "No approvers", "error": "Could not load approvers."} as const;

export type RowState = 'pending' | 'approved' | 'rejected' | 'escalated' | 'on-hold';
/** An approver's position: `state` (pending until decided), whether it blocks, and when it was due / decided. */
export interface ApproverVerdict { state?: RowState | null; blocking?: boolean; at?: string | null; dueAt?: string | null }
export interface Approver { actor: Actor; verdict: ApproverVerdict | null }
export interface ALProps extends Host {
  approvers: readonly Approver[]; currentApproverId?: string | null; order?: 'parallel' | 'sequential'; summary?: boolean;
  /** Only its presence matters to the core: unset means no nudge control renders. */
  onNudge?: ((actor: Actor) => void) | null;
  now: number;
}
export type RowAction = { type: 'select'; id: string } | { type: 'nudge'; id: string };
export type ALAction = RowAction | { type: 'focus'; target: RowAction } | { type: 'blur' };
export interface ALState { focus: RowAction | null }

export interface Row {
  id: string; actor: Actor; state: RowState; current: boolean; blocking: boolean; disabled: boolean; overdue: boolean; turn: number | null;
  /** The commitment the row is measured against, carried on the row so a caller's duplicate id cannot make one row read another's. */
  dueAt: string | null;
  /** The instant the verdict landed, null while undecided. */
  decidedAt: string | null;
}

const DECLARED = ['loading', 'empty', 'error', 'pending', 'approved', 'rejected', 'escalated', 'on-hold', 'current', 'disabled', 'overdue'] as const;
/**
 * Return whether an approver has already decided.
 *
 * @param a - The approver to check.
 * @returns True when decided.
 */
const decided = (a: Approver): boolean => !!a.verdict?.state && a.verdict.state !== 'pending';

/**
 * Every approver's position. Sequential: the first undecided row is current (unless currentApproverId names one),
 * and every other undecided row is disabled. Parallel: every pending row is operable unless currentApproverId
 * names one, which is then the only operable row.
 *
 * @param p - The approver list props.
 * @returns The derived rows.
 */
export function deriveRows(p: ALProps): Row[] {
  const seq = p.order === 'sequential';
  const named = p.approvers.some((a) => a.actor.id === p.currentApproverId) ? p.currentApproverId ?? null : null;
  const firstOpen = p.approvers.findIndex((a) => !decided(a));
  const currentId = named ?? (seq && firstOpen >= 0 ? p.approvers[firstOpen]?.actor.id ?? null : null);
  return p.approvers.map((a, i) => {
    const open = !decided(a);
    const current = a.actor.id === currentId;
    const operable = open && (current || (!seq && currentId === null));
    const due = a.verdict?.dueAt;
    return {
      id: a.actor.id, actor: a.actor, state: a.verdict?.state ?? 'pending', current, blocking: open && (a.verdict?.blocking ?? (seq && current)),
      disabled: open && !operable, overdue: open && !!due && p.now > Date.parse(due), turn: seq ? i + 1 : null,
      dueAt: due ?? null, decidedAt: a.verdict?.at ?? null,
    };
  });
}

/**
 * The summary line's values: approved count, total, the names still to act (blockers first), and every
 * decided verdict the approved count does not carry -- a rejection is the flow's most decisive outcome
 * and a sentence that only counted approvals read it as merely pending.
 *
 * @param p - The approver list props.
 * @returns The summary values.
 */
export function summaryOf(p: ALProps): {
  approved: number; total: number; waiting: string[]; blockers: string[];
  rejected: number; escalated: number; onHold: number;
} {
  const rows = deriveRows(p);
  const open = rows.filter((r) => r.state === 'pending');
  const blockers = open.filter((r) => r.blocking).map((r) => r.actor.name);
  const count = (state: RowState): number => rows.filter((r) => r.state === state).length;
  return {
    approved: count('approved'), total: rows.length,
    waiting: [...blockers, ...open.filter((r) => !r.blocking).map((r) => r.actor.name)], blockers,
    rejected: count('rejected'), escalated: count('escalated'), onHold: count('on-hold'),
  };
}

/**
 * The one sentence the summary renders and announces. The base clause picks its own wording when nobody
 * is left to act -- "waiting on " dangles the moment the last approver decides -- and each non-zero
 * rejected/escalated/on-hold count gets its own clause, so a rejection is never read as an approval that
 * did not raise the count.
 *
 * @param t - The translator.
 * @param s - The summary values.
 * @returns The summary sentence.
 */
export function summaryText(t: Translate, s: ReturnType<typeof summaryOf>): string {
  const base = t(s.waiting.length === 0 ? 'summaryComplete' : 'summary', {
    approved: s.approved, total: s.total, waiting: waitingText(t, s.waiting),
  });
  return [
    base,
    s.rejected > 0 ? t('summaryRejected', { count: s.rejected }) : '',
    s.escalated > 0 ? t('summaryEscalated', { count: s.escalated }) : '',
    s.onHold > 0 ? t('summaryOnHold', { count: s.onHold }) : '',
  ].filter(Boolean).join(', ');
}

/** How many waiting names the summary spells out before it counts the rest in words. */
export const WAITING_NAMES = 2;

/**
 * The ones still to act, named to a limit and then counted. A list of thirty approvers names its two
 * blockers and the number behind them; the sentence is a summary, not an inventory of the page.
 *
 * @param t - The translator.
 * @param waiting - The waiting approver names.
 * @param limit - How many names to spell out.
 * @returns The waiting text.
 */
export function waitingText(t: Translate, waiting: readonly string[], limit: number = WAITING_NAMES): string {
  const named = waiting.slice(0, Math.max(0, limit));
  const rest = waiting.length - named.length;
  return (rest > 0 ? [...named, t('others', { count: rest })] : named).join(', ');
}

/**
 * Return whether a row can be nudged.
 *
 * @param p - The approver list props.
 * @param r - The row to check.
 * @returns True when the row is nudgeable.
 */
const nudgeable = (p: ALProps, r: Row | undefined): r is Row => !!p.onNudge && !!r && r.state === 'pending' && r.blocking && !r.disabled;

export const core: Core<ALProps, ALState, ALAction> = {
  id: 'approver-list', contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: () => ({ focus: null }),
  reduce(s, a, p) {
    const row = (id: string) => deriveRows(p).find((r) => r.id === id);
    switch (a.type) {
      case 'focus': return step({ ...s, focus: a.target });
      case 'blur': return step({ ...s, focus: null });
      case 'select': { const r = row(a.id); return r ? step(s, { name: 'onApproverSelect', payload: r.actor }) : step(s); }
      case 'nudge': { const r = row(a.id); return nudgeable(p, r) ? step(s, { name: 'onNudge', payload: r.actor }) : step(s); }
    }
  },
  states(_s, p) {
    const out = new Set<string>(hostStates(p, DECLARED));
    const rows = deriveRows(p);
    for (const r of rows) {
      out.add(r.state);
      if (r.current) out.add('current');
      if (r.disabled) out.add('disabled');
      if (r.overdue) out.add('overdue');
    }
    if (rows.length === 0 && !out.has('loading') && !out.has('error')) out.add('empty');
    return [...out];
  },
  keyboard: {
    Enter: (s) => s.focus,
    Space: (s) => s.focus,
  },
  attrs(s, p, env) {
    const st = core.states(s, p);
    const headerId = `${env.baseId}-header`;
    const sum = summaryOf(p);
    // Whole-list states hide the summary: a count over an unseen list contradicts.
    const wholeList = st.includes('loading') || st.includes('empty') || st.includes('error');
    return {
      root: { 'data-state': st.join(' '), 'aria-busy': st.includes('loading') ? 'true' : undefined },
      // The list part holds listitems only; header, summary and states sit outside it.
      list: { role: 'list', 'aria-labelledby': headerId },
      header: { id: headerId },
      summary: p.summary === false || sum.total === 0 || wholeList
        ? { hidden: true }
        : { 'aria-label': summaryText(env.t, sum) },
      empty: st.includes('empty') ? { 'aria-label': env.t('empty') } : { hidden: true },
      error: st.includes('error') ? { role: 'alert', 'aria-label': env.t('error') } : { hidden: true },
      skeleton: st.includes('loading') ? { 'aria-hidden': 'true' } : { hidden: true },
    };
  },
  persistKeys: () => [],
};

/** The row parts the core owns: row (role and data-state only), row-trigger (the one operable surface --
 *  aria-current and the disabled state, never on the listitem), step-marker (sequential only), indicator
 *  (blocker), control (nudge, absent at the binding), and the two instants, hidden where the row carries
 *  none. */
type RowPart = 'row' | 'row-trigger' | 'step-marker' | 'indicator' | 'control' | 'overdue' | 'deadline' | 'timestamp';

const HIDDEN_ROW: Readonly<Record<RowPart, Attrs>> = {
  row: { hidden: true }, 'row-trigger': { hidden: true }, 'step-marker': { hidden: true }, indicator: { hidden: true },
  control: { hidden: true }, overdue: { hidden: true }, deadline: { hidden: true }, timestamp: { hidden: true },
};

/**
 * Return the attributes for every row part of one approver.
 *
 * @param p - The approver list props.
 * @param env - The core environment.
 * @param id - The approver id.
 * @returns The row part attributes.
 */
export function rowAttrs(p: ALProps, env: Env, id: string): Readonly<Record<RowPart, Attrs>> {
  const r = deriveRows(p).find((x) => x.id === id);
  if (!r) return HIDDEN_ROW;
  return {
    // A list holds listitems only: the row is static and the trigger is operable.
    row: { role: 'listitem', 'data-state': [r.state, ...(r.current ? ['current'] : []), ...(r.disabled ? ['disabled'] : []), ...(r.overdue ? ['overdue'] : [])].join(' ') },
    // The trigger owns aria-current and aria-disabled, not the static listitem.
    'row-trigger': { 'aria-current': r.current ? 'step' : undefined, 'aria-disabled': r.disabled ? 'true' : undefined },
    'step-marker': r.turn !== null ? { 'data-turn': String(r.turn) } : { hidden: true },
    indicator: r.blocking && r.state === 'pending' ? { 'aria-label': env.t('blocking') } : { hidden: true },
    control: nudgeable(p, r) ? { 'aria-label': env.t('nudge') } : { hidden: true },
    overdue: r.overdue ? {} : { hidden: true },
    deadline: r.dueAt ? {} : { hidden: true },
    timestamp: r.decidedAt ? {} : { hidden: true },
  };
}
