/**
 * Action inbox component: grouped notification rows with bulk actions and pagination.
 */
import { AlertTriangle, Check, ChevronLeft, ChevronRight, MoreVertical, X } from 'lucide-react';
import { Fragment, forwardRef, useEffect, useRef, type CSSProperties, type HTMLAttributes } from 'react';
import { Badge } from '../badge/Badge';
import { Button } from '../button/Button';
import { Divider } from '../divider/Divider';
import { EmptyState } from '../empty-state/EmptyState';
import { ErrorState } from '../error-state/ErrorState';
import { InputCheckbox } from '../input-checkbox/InputCheckbox';
import {
  actionEnabled, core as inboxCore, dayGroups, rowAttrs, rowsOf, snoozedUntil, triggerAttrs,
  type AIAction, type AIProps, type FilterSpec, type Notification, type PageResult, type Query, type RecordRef, type Verdict,
} from '../core/action-inbox/core';
import { breakpointValue, useMediaQuery } from '../core/_kit/use-core';
import { useCore } from '../core/_kit/use-store';
import { dayOf, type IsoDay } from '../core/_shared/date/core';
import { translatorFor } from '../messages';
import { Skeleton } from '../skeleton/Skeleton';

export interface ActionInboxProps extends Omit<HTMLAttributes<HTMLElement>, 'id' | 'onSelect'> {
  id: string;
  items: Array<Notification>;
  records: Record<string, RecordRef>;
  /** Work outstanding, not alerts delivered: it counts pending and overdue only. */
  backlogCount?: number | null;
  filters?: Array<FilterSpec> | null;
  /** Every list of many records is a query, not a view: filter, sort, count and page are all API-side. */
  dataSource: (query: Query, signal?: AbortSignal) => Promise<PageResult>;
  loading?: boolean;
  onApprove?: (verdict: Verdict) => void;
  onDelegate?: (actor: RecordRef['actor']) => void;
  onSnooze?: (until: number) => void;
  onDone?: (item: Notification) => void;
  onOpenRecord?: (record: RecordRef) => void;
  onQueryChange?: (query: Query) => void;
  onRetry?: () => void;
}

const FOCUS = 'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)]';
const TOUCH = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-center gap-2 rounded-sm px-2 text-caption ${FOCUS}`;
const ROW_HEIGHT = 'min-h-[var(--component-inbox-row-height)]';

/** The browser locale formats both clock and duration; nothing here builds a time string by hand. */
const clockFmt = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' });
const dayFmt = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const hourUnit = new Intl.NumberFormat(undefined, { style: 'unit', unit: 'hour', unitDisplay: 'short' });
const minuteUnit = new Intl.NumberFormat(undefined, { style: 'unit', unit: 'minute', unitDisplay: 'short' });
/**
 * Format an ISO instant as a short local time, or an empty string when unreadable.
 *
 * @param iso - The ISO-8601 instant.
 * @returns The formatted clock time.
 */
const clock = (iso: string): string => {
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? clockFmt.format(ms) : '';
};
/**
 * Elapsed time as a duration in locale units, never as copy: hours and minutes from the breach instant.
 *
 * @param from - Start ISO instant.
 * @param now - Current epoch milliseconds.
 * @returns The formatted duration string.
 */
const elapsed = (from: string, now: number): string => {
  const ms = now - Date.parse(from);
  if (!Number.isFinite(ms) || ms <= 0) return '';
  return `${hourUnit.format(Math.floor(ms / 3_600_000))} ${minuteUnit.format(Math.floor((ms % 3_600_000) / 60_000))}`;
};
/**
 * A day boundary's word: `today` for the current day, the locale's medium date otherwise.
 *
 * @param day - The day of the group.
 * @param today - The current day.
 * @param todayWord - The localized word for today.
 * @returns The date label, or undefined for no day.
 */
const dayWord = (day: IsoDay | null, today: IsoDay | null, todayWord: string): string | undefined =>
  day === null ? undefined : day === today ? todayWord : dayFmt.format(new Date(`${day}T00:00:00`));

/**
 * What a chip filters on: the field, the operator and the value.
 *
 * @param f - The filter spec.
 * @returns The chip label.
 */
const chipLabel = (f: FilterSpec): string =>
  f.value === undefined || f.value === null ? `${f.field} ${f.op}` : `${f.field} ${f.op} ${String(f.value)}`;

export const ActionInbox = forwardRef<HTMLElement, ActionInboxProps>(function ActionInbox(
  {
    id, items, records, backlogCount = null, filters = null, dataSource, loading = false,
    onApprove, onDelegate, onSnooze, onDone, onOpenRecord, onQueryChange, onRetry, className, ...rest
  },
  ref,
) {
  const t = translatorFor('action-inbox');
  // Phone/wide switch comes from the declared token, never a JS literal.
  const wide = !useMediaQuery(`(max-width: ${breakpointValue('sm', '640px')})`);
  /** The clock a frame is measured against; one per instance, so a poll never re-keys the row set. */
  const nowRef = useRef(Date.now());
  const fetched = useRef(false);
  const props: AIProps = { id, items, records, backlogCount, filters, loading, now: nowRef.current };

  const store = useCore<AIProps, ReturnType<typeof inboxCore.init>, AIAction>(inboxCore, props, { baseId: id, t });
  const state = store.get();
  const attrs = store.attrs();

  // Escape and a fired row action close the menu; focus returns to its trigger.
  const menuRefs = useRef(new Map<string, HTMLButtonElement>());
  const openMenu = useRef<string | null>(null);
  useEffect(() => {
    const prev = openMenu.current;
    openMenu.current = state.menu;
    if (prev !== null && state.menu === null) menuRefs.current.get(prev)?.focus();
  }, [state.menu]);

  // '$fetch' carries a seq; the reply dispatches with the same seq to avoid races.
  const sourceRef = useRef(dataSource);
  sourceRef.current = dataSource;
  useEffect(() => {
    const off = store.onEmit((e) => {
      if (e.name === 'onQueryChange') onQueryChange?.(e.payload as Query);
      else if (e.name === 'onOpenRecord') onOpenRecord?.(e.payload as RecordRef);
      else if (e.name === 'onDone') onDone?.(e.payload as Notification);
      else if (e.name === 'onApprove') onApprove?.(e.payload as Verdict);
      else if (e.name === 'onDelegate') onDelegate?.(e.payload as RecordRef['actor']);
      else if (e.name === 'onSnooze') onSnooze?.(e.payload as number);
      else if (e.name === 'onRetry') onRetry?.();
      else if (e.name === '$fetch') {
        const { seq, query } = e.payload as { seq: number; query: Query };
        sourceRef.current(query)
          .then((result) => store.dispatch({ type: 'loaded', seq, result }))
          .catch((err: unknown) => store.dispatch({ type: 'failed', seq, error: err instanceof Error ? err.message : String(err) }));
      }
    });
    if (!fetched.current) {
      fetched.current = true;
      store.dispatch({ type: 'query', page: 1 });
    }
    return off;
  }, [store, onQueryChange, onOpenRecord, onDone, onApprove, onDelegate, onSnooze, onRetry]);

  // Enter and Space are native; Escape closes an open row-action menu.
  const onKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (store.key(e.key)) e.preventDefault();
  };

  const rows = rowsOf(props, state);
  const record = (itemId: string): RecordRef | null => records[itemId] ?? null;
  const held = (itemId: string): boolean => record(itemId)?.deadline?.held === true;
  const until = (itemId: string): number | null => snoozedUntil(props, state, itemId);
  /** on-hold while held or snoozed, overdue past its commitment, else pending. */
  const rowState = (itemId: string): 'pending' | 'on-hold' | 'overdue' =>
    until(itemId) !== null || held(itemId) ? 'on-hold' : overdueAt(itemId) ? 'overdue' : 'pending';
  const overdueAt = (itemId: string): boolean => {
    const d = record(itemId)?.deadline;
    return !!d && Date.parse(d.breachedAt ?? d.dueAt) <= nowRef.current;
  };

  const groups = dayGroups(props, state, { baseId: id, t });
  const busy = store.states().includes('loading');
  const selected = state.selected;
  const verdicts: Array<{ key: 'approve' | 'delegate' | 'snooze' | 'done'; run: () => void }> = [
    { key: 'approve', run: () => bulk('approve') },
    { key: 'delegate', run: () => bulk('delegate') },
    { key: 'snooze', run: () => bulk('snooze') },
    { key: 'done', run: () => bulk('done') },
  ];

  /**
   * A bulk press fires the same rows' own actions, one each.
   *
   * @param kind - The bulk action to run.
   * @returns Nothing.
   */
  function bulk(kind: 'approve' | 'delegate' | 'snooze' | 'done'): void {
    for (const itemId of selected) {
      const item = rows.find((r) => r.id === itemId);
      if (!item) continue;
      const expects = record(itemId)?.state ?? 'pending';
      if (kind === 'delegate' && record(itemId)?.actor) store.dispatch({ type: 'delegate', id: itemId, actor: record(itemId)!.actor! });
      else if (kind === 'snooze') store.dispatch({ type: 'snooze', id: itemId, until: nowRef.current + 3_600_000 });
      else if (kind === 'approve') store.dispatch({ type: 'approve', id: itemId, expects, verdict: { outcome: 'approved', reasonCode: null, rationale: '' } });
      else if (kind === 'done') store.dispatch({ type: 'done', id: itemId, expects });
    }
  }

  const total = state.fetch.result?.total ?? rows.length;
  const pages = Math.max(1, Math.ceil(total / state.query.pageSize));
  const counts = selected.length;
  const today = dayOf(new Date(nowRef.current));

  return (
    <section
      {...rest}
      ref={ref}
      id={id}
      data-ui="action-inbox"
      data-part="root"
      {...attrs.root}
      data-state={store.states().join(' ')}
      onKeyDown={onKeyDown}
      className={`flex w-full min-w-0 flex-col rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised text-text-body shadow-sm ${className ?? ''}`}
    >
      <header data-part="header" {...attrs.header} className="flex items-center gap-2 border-b-[length:var(--border-width-hairline)] border-border-default px-3 py-2">
        <span className="min-w-0 max-w-full truncate text-body font-medium text-text-heading" title={t('title')}>{t('title')}</span>
        <span className="flex-1" />
        <Badge
          data-part="badge"
          {...attrs.badge}
          tone="info"
          variant="subtle"
          label={t('backlog', { count: backlogCount ?? 0 })}
          className="min-h-0! min-w-0! px-2! ds-save-pop"
        />
      </header>

      <div data-part="toolbar" {...attrs.toolbar} className="flex flex-wrap items-center gap-2 border-b-[length:var(--border-width-hairline)] border-border-default px-3 py-1">
        {(filters ?? []).map((f) => (
          <Button
            key={f.field}
            variant="ghost"
            size="sm"
            data-part="filter-chip"
            aria-pressed={state.query.filters.some((x) => x.field === f.field)}
            onActivate={() => store.dispatch({ type: 'filter', filters: state.query.filters.some((x) => x.field === f.field) ? state.query.filters.filter((x) => x.field !== f.field) : [...state.query.filters, f] })}
            className={`${TOUCH} whitespace-nowrap rounded-[var(--component-badge-radius)] border-[length:var(--border-width-hairline)] px-3 aria-pressed:border-surface-accent aria-pressed:bg-surface-selected font-normal motion-safe:active:scale-[var(--motion-press-scale)] motion-safe:transition-transform`}
          >
            {chipLabel(f)}
          </Button>
        ))}
        {/* The toolbar reflects the selection: bulk actions count their targets. */}
        {counts > 0 && verdicts.map((v, vi) => (
          <Button
            key={v.key}
            variant="ghost"
            size="sm"
            onActivate={v.run}
            style={{ '--i': Math.min(vi, 8) } as CSSProperties}
            className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default! text-text-body hover:bg-surface-hover px-2! font-normal ds-bucket-in [animation-delay:calc(var(--i)*var(--stagger-step))]`}
          >
            <span className="whitespace-nowrap">{`${t(v.key)} (${counts})`}</span>
          </Button>
        ))}
      </div>

      {/* While the source is in flight the body shows the skeleton alone. */}
      <ul data-part="body" {...attrs.body} className="flex min-w-0 flex-col">
        {busy ? (
          <li data-part="skeleton" {...attrs.skeleton} className="flex flex-col gap-2 p-3">
            {Array.from({ length: Math.min(state.query.pageSize, rows.length || 3) }, (_, i) => (
              <Skeleton key={i} variant="line" className="h-[var(--component-inbox-row-height)]" />
            ))}
          </li>
        ) : (
          groups.map((group, gi) => (
            <Fragment key={`group-${gi}`}>
              <li role="listitem" style={{ '--i': Math.min(gi, 8) } as CSSProperties} className="ds-active-wash [animation-duration:var(--duration-aggressive)] [animation-delay:calc(var(--i)*var(--stagger-step))]">
                <Divider data-part="separator" label={dayWord(group.day, today, t('today'))} />
              </li>
              {group.items.map((item) => rowCard(item))}
            </Fragment>
          ))
        )}
      </ul>
      <div data-part="empty" {...attrs.empty} className="flex flex-wrap items-center gap-2 p-4">
        <EmptyState title={t('empty')} className="min-w-0 flex-1" />
        <Button
          variant="ghost"
          size="sm"
          data-part="clear-filters"
          {...attrs['clear-filters']}
          hidden={state.query.filters.length === 0}
          onActivate={() => store.dispatch({ type: 'filter', filters: [] })}
          className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default! text-caption text-text-body px-2! font-normal cursor-pointer`}
        >
          <span className="whitespace-nowrap">{t('clearFilters')}</span>
        </Button>
      </div>

      <div data-part="error" hidden={!state.fetch.error} className="p-4">
        {state.fetch.error ? (
          <ErrorState message={t('error')} retryPart="retry" onRetry={() => store.dispatch({ type: 'retry' })} />
        ) : (
          <Button data-part="retry" onActivate={() => store.dispatch({ type: 'retry' })}>
            {t('retry')}
          </Button>
        )}
      </div>

      <footer data-part="footer" className="flex flex-wrap items-center gap-2 border-t-[length:var(--border-width-hairline)] border-border-default px-3 py-1">
        <span data-part="page-indicator" {...attrs['page-indicator']} className="whitespace-nowrap text-caption text-text-muted">
          {`${state.query.page} / ${pages}`}
        </span>
        <span className="flex-1" />
        {/* The page indicator names a page; the pager is what reaches it. */}
        <span data-part="pager" className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            data-part="page-button"
            aria-label={`${Math.max(1, state.query.page - 1)} / ${pages}`}
            disabled={state.query.page <= 1}
            onActivate={() => store.dispatch({ type: 'query', page: state.query.page - 1 })}
            className={`${TOUCH} text-text-muted hover:bg-surface-hover px-2! font-normal`}
          >
            <ChevronLeft aria-hidden="true" className="size-[var(--icon-size-md)]" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            data-part="page-button"
            aria-label={`${Math.min(pages, state.query.page + 1)} / ${pages}`}
            disabled={state.query.page >= pages}
            onActivate={() => store.dispatch({ type: 'query', page: state.query.page + 1 })}
            className={`${TOUCH} text-text-muted hover:bg-surface-hover px-2! font-normal`}
          >
            <ChevronRight aria-hidden="true" className="size-[var(--icon-size-md)]" />
          </Button>
        </span>
      </footer>
    </section>
  );

  /**
   * One row: the leading control, the item itself, and the actions that may fire from the row.
   *
   * @param item - The notification row item.
   * @returns The row element.
   */
  function rowCard(item: Notification) {
    const a = rowAttrs(state, props, { baseId: id, t }, item.id);
    const rowIndex = Math.min(Math.max(0, rows.findIndex((row) => row.id === item.id)), 8);
    const r = record(item.id);
    const st = rowState(item.id);
    const wake = until(item.id);
    const gone = st === 'overdue';
    const words = [st, ...(item.read === true ? [] : ['unread']), ...(selected.includes(item.id) ? ['selected'] : [])];
    const menuOpen = state.menu === item.id;
    const acts: Array<'approve' | 'delegate' | 'snooze' | 'done'> = ['approve', 'delegate', 'snooze', 'done'];
    const fire = (kind: typeof acts[number]): void => {
      if (kind === 'delegate' && r?.actor) store.dispatch({ type: 'delegate', id: item.id, actor: r.actor });
      else if (kind === 'snooze') store.dispatch({ type: 'snooze', id: item.id, until: nowRef.current + 3_600_000 });
      else if (kind === 'approve') store.dispatch({ type: 'approve', id: item.id, expects: r?.state ?? 'pending', verdict: { outcome: 'approved', reasonCode: null, rationale: '' } });
      else if (kind === 'done') store.dispatch({ type: 'done', id: item.id, expects: r?.state ?? 'pending' });
    };
    return (
      <li
        key={item.id}
        data-part="item"
        {...a.item}
        aria-selected={undefined}
        data-state={words.join(' ')}
        style={{ '--i': rowIndex } as CSSProperties}
        className={`group relative flex min-w-0 flex-wrap items-start gap-2 border-b-[length:var(--border-width-hairline)] border-border-default px-3 py-2 ${ROW_HEIGHT} ${
          st === 'on-hold' ? 'bg-surface-default' : ''
        } ${selected.includes(item.id) ? 'bg-surface-selected' : ''} ds-field-enter [animation-duration:var(--duration-aggressive)] [animation-delay:calc(var(--i)*var(--stagger-step))]`}
      >
        {gone ? (
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 start-0 w-[var(--border-width-medium)] bg-state-overdue ds-deadline-pulse" />
        ) : null}
        {/* The whole 44px field box is the target, not the drawn 20px box. */}
        <InputCheckbox
          aria-label={item.title}
          value={selected.includes(item.id)}
          onChange={() => store.dispatch({ type: 'toggle', id: item.id })}
          className="w-[var(--component-field-height)]! min-w-[var(--component-field-height)]! shrink-0"
        />
        <span data-part="indicator" {...a.indicator} aria-hidden="true" className="mt-3 size-2 shrink-0 rounded-full bg-indicator-unread ds-inbox-pulse group-data-[state~=on-hold]:[animation-play-state:paused] group-data-[state~=selected]:[animation-play-state:paused]" />
        {/* whitespace-normal wraps long titles inside the row. */}
        <Button
          variant="ghost"
          size="sm"
          onActivate={() => store.dispatch({ type: 'open', id: item.id })}
          className={`min-w-0 flex-1 text-start ${FOCUS} justify-start px-0! font-normal motion-safe:active:scale-[var(--motion-press-scale)] motion-safe:transition-transform`}
        >
          <span data-part="summary" {...a.summary} className={`block whitespace-normal [overflow-wrap:anywhere] ${item.read === true ? 'font-normal' : 'font-medium'} text-body text-text-body`}>
            {item.title}
          </span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span data-part="actor" {...a.actor} className="min-w-0 truncate text-caption text-text-muted" title={r?.actor?.name ?? ''}>
              {r?.actor?.name ?? ''}
            </span>
            <span
              data-part="deadline"
              {...a.deadline}
              className={`inline-flex items-center gap-1 whitespace-nowrap text-caption ${gone ? 'text-state-overdue' : 'text-text-muted'}`}
            >
              {gone && <AlertTriangle aria-hidden="true" className="size-[var(--icon-size-sm)]" />}
              {wake !== null ? clock(new Date(wake).toISOString()) : r?.deadline ? clock(r.deadline.dueAt) : ''}
              {gone && r?.deadline ? ` · ${elapsed(r.deadline.breachedAt ?? r.deadline.dueAt, nowRef.current)}` : ''}
            </span>
            <time data-part="timestamp" {...a.timestamp} className="whitespace-nowrap text-caption text-text-muted">
              {clock(item.timestamp)}
            </time>
          </span>
        </Button>
        {/* The state word uses its state token; a moved record is muted. */}
        <span
          data-part="state"
          {...a.state}
          hidden={st !== 'on-hold' && r?.stale !== true}
          className={`whitespace-nowrap text-caption ${st === 'on-hold' ? 'text-state-on-hold' : 'text-text-muted'}`}
        >
          {st === 'on-hold' ? t('onHold') : t('stale')}
        </span>
        {/* Wide: actions sit on the row. Phone: they live in the trailing menu. */}
        {wide ? (
          <span className="flex flex-wrap items-center gap-1">
            {acts.map((kind, k) => actionTrigger(item.id, kind, () => fire(kind), k))}
          </span>
        ) : (
          <span className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              ref={(el) => { if (el) menuRefs.current.set(item.id, el); else menuRefs.current.delete(item.id); }}
              aria-label={acts.map((k) => t(k)).join(', ')}
              aria-expanded={menuOpen}
              aria-describedby={`${id}-summary-${item.id}`}
              onActivate={() => (menuOpen ? store.dispatch({ type: 'closeMenu' }) : store.dispatch({ type: 'menu', id: item.id }))}
              className={`${TOUCH} shrink-0 text-text-muted hover:bg-surface-hover px-2! font-normal`}
            >
              <MoreVertical aria-hidden="true" className="size-[var(--icon-size-md)]" />
            </Button>
            {menuOpen && (
              <span className="flex flex-col ds-menu-drop">
                {acts.map((kind, k) => actionTrigger(item.id, kind, () => { fire(kind); store.dispatch({ type: 'closeMenu' }); }, k))}
              </span>
            )}
          </span>
        )}
      </li>
    );
  }

  /**
   * One row action. A verdict action is disabled while the record is not in the state it expects.
   *
   * @param itemId - The item id.
   * @param kind - The action kind.
   * @param run - Callback that dispatches the action.
   * @param i - Stagger index.
   * @returns The action button element.
   */
  function actionTrigger(itemId: string, kind: 'approve' | 'delegate' | 'snooze' | 'done', run: () => void, i = 0) {
    const r = record(itemId);
    const blocked = (kind === 'approve' || kind === 'done') && !actionEnabled(props, itemId, r?.state ?? '');
    return (
      <Button
        key={kind}
        // bare: TOUCH is the control layout; a framed Button re-slots its children.
        bare
        data-part="trigger"
        {...triggerAttrs(state, props, { baseId: id, t }, itemId, kind, kind === 'approve' || kind === 'done' ? record(itemId)?.state ?? undefined : undefined)}
        aria-disabled={blocked ? true : undefined}
        onActivate={() => { if (!blocked) run(); }}
        style={{ '--i': Math.min(i, 8) } as CSSProperties}
        className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default! px-2! whitespace-nowrap text-text-body ds-list-enter [animation-delay:calc(var(--i)*var(--stagger-step))] motion-safe:active:scale-[var(--motion-press-scale)]  motion-safe:transition-[transform,scale,translate,background-color] data-[state=active]:bg-surface-pressed ${
          blocked ? 'cursor-not-allowed opacity-[var(--opacity-disabled)]' : 'hover:bg-surface-hover'
        }`}
      >
        {blocked && kind === 'approve' ? <X aria-hidden="true" className="size-[var(--icon-size-sm)]" /> : null}
        {kind === 'done' ? <Check aria-hidden="true" className="size-[var(--icon-size-sm)]" /> : null}
        <span className="whitespace-nowrap">{t(kind)}</span>
      </Button>
    );
  }
});
