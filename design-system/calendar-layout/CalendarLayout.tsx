/**
 * CalendarLayout — month and week issue calendar (PLAN-05).
 * Day tiles, month/week toggle, weekends toggle, today/selected/current-month/outside-month states,
 * draggable issue blocks with date validation, quick-add per date, load-more, mobile day list,
 * read-only mode and accessible grid keyboard navigation.
 */
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import {
  forwardRef, useCallback, useEffect, useMemo, useRef, useState,
  type DragEvent as ReactDragEvent, type FormEvent, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type ReactNode,
} from 'react';
import { translatorFor } from '../messages';

export interface CalendarIssue {
  id: string;
  label: string;
  date: string;
  endDate?: string | null;
  disabled?: boolean;
  icon?: ReactNode;
}

export interface CalendarMore {
  date: string;
  count: number;
}

export interface CalendarLayoutProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'onSelect'> {
  id: string;
  date: string;
  selectedDate?: string | null;
  view?: 'month' | 'week';
  showWeekends?: boolean;
  issues: ReadonlyArray<CalendarIssue>;
  disabledDates?: ReadonlyArray<string>;
  moreByDate?: ReadonlyArray<CalendarMore>;
  todayDate?: string | null;
  readOnly?: boolean;
  loading?: boolean;
  error?: string | null;
  quickAdd?: boolean;
  loadingMore?: boolean;
  onViewChange?: (view: string) => void;
  onShowWeekendsChange?: (show: boolean) => void;
  onDateSelect?: (date: string) => void;
  onIssueMove?: (payload: { id: string; fromDate: string; toDate: string }) => void;
  onQuickAdd?: (payload: { date: string; label: string }) => void;
  onLoadMore?: (payload: { date: string }) => void;
  onIssueSelect?: (payload: { id: string }) => void;
}

const DAY_MS = 86_400_000;
const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const TOUCH = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 cursor-pointer items-center justify-center gap-1 rounded-sm ${FOCUS}`;
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

/**
 * Parse an ISO day string to UTC milliseconds.
 *
 * @param iso - YYYY-MM-DD.
 * @returns UTC ms, or null when malformed.
 */
function parseDay(iso: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const ms = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isFinite(ms) ? ms : null;
}

/**
 * Format UTC milliseconds as an ISO day.
 *
 * @param ms - UTC milliseconds.
 * @returns YYYY-MM-DD.
 */
const isoOf = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
/**
 * Return the weekday index with Monday = 0.
 *
 * @param ms - UTC milliseconds.
 * @returns 0..6.
 */
const mondayIndex = (ms: number): number => (new Date(ms).getUTCDay() + 6) % 7;
/**
 * Whether a UTC ms day is a weekend.
 *
 * @param ms - UTC milliseconds.
 * @returns True for Saturday or Sunday.
 */
const isWeekend = (ms: number): boolean => mondayIndex(ms) >= 5;

export const CalendarLayout = forwardRef<HTMLDivElement, CalendarLayoutProps>(function CalendarLayout(
  {
    id, date, selectedDate = null, view = 'month', showWeekends = true, issues, disabledDates = [],
    moreByDate = [], todayDate = null, readOnly = false, loading = false, error = null, quickAdd = true,
    loadingMore = false, onViewChange, onShowWeekendsChange, onDateSelect, onIssueMove, onQuickAdd,
    onLoadMore, onIssueSelect, className, ...rest
  },
  ref,
) {
  const t = translatorFor('calendar-layout');
  const todayIso = todayDate ?? new Date().toISOString().slice(0, 10);
  const anchorMs = parseDay(date) ?? Date.UTC(2026, 1, 1);
  const [activeView, setActiveView] = useState<'month' | 'week'>(view);
  useEffect(() => setActiveView(view), [view]);
  const [weekends, setWeekends] = useState(showWeekends);
  useEffect(() => setWeekends(showWeekends), [showWeekends]);
  const [selected, setSelected] = useState<string>(selectedDate ?? date);
  useEffect(() => { if (selectedDate) setSelected(selectedDate); }, [selectedDate]);
  const [localIssues, setLocalIssues] = useState<CalendarIssue[]>(() => [...issues]);
  useEffect(() => setLocalIssues([...issues]), [issues]);
  const [drag, setDrag] = useState<{ id: string; fromDate: string } | null>(null);
  const [overDate, setOverDate] = useState<string | null>(null);
  const [denial, setDenial] = useState<string | null>(null);
  const [quickDate, setQuickDate] = useState<string | null>(null);
  const [quickLabel, setQuickLabel] = useState('');
  const [announce, setAnnounce] = useState('');
  const [loadingMoreDates, setLoadingMoreDates] = useState<ReadonlySet<string>>(() => new Set());
  const autoLoaded = useRef(new Set<string>());
  const rootRef = useRef<HTMLDivElement | null>(null);
  const attach = useCallback((node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
  }, [ref]);

  const say = (text: string): void => { setAnnounce(text); };
  const disabledSet = useMemo(() => new Set(disabledDates), [disabledDates]);
  const validForDrop = (target: string): boolean => !readOnly && !disabledSet.has(target);

  const monthStart = Date.UTC(new Date(anchorMs).getUTCFullYear(), new Date(anchorMs).getUTCMonth(), 1);
  const monthEnd = Date.UTC(new Date(anchorMs).getUTCFullYear(), new Date(anchorMs).getUTCMonth() + 1, 0);
  const weekStart = anchorMs - mondayIndex(anchorMs) * DAY_MS;

  const cells = useMemo(() => {
    const out: number[] = [];
    if (activeView === 'week') {
      for (let i = 0; i < 7; i += 1) out.push(weekStart + i * DAY_MS);
    } else {
      const first = monthStart - mondayIndex(monthStart) * DAY_MS;
      for (let i = 0; i < 42; i += 1) out.push(first + i * DAY_MS);
    }
    return out.filter((ms) => weekends || !isWeekend(ms));
  }, [activeView, monthStart, weekStart, weekends]);

  const weeks = useMemo(() => {
    const cols = weekends ? 7 : 5;
    const out: number[][] = [];
    for (let i = 0; i < cells.length; i += cols) out.push(cells.slice(i, i + cols));
    return out;
  }, [cells, weekends]);

  const issuesOn = (iso: string): CalendarIssue[] => localIssues.filter((x) => x.date === iso);
  const moreOn = (iso: string): number => moreByDate.find((m) => m.date === iso)?.count ?? 0;
  const selectedDateMs = parseDay(selected) ?? anchorMs;

  // Intersection load-more: each day with more items asks for them once it scrolls into view.
  useEffect(() => {
    if (typeof IntersectionObserver !== 'function' || loadingMore || readOnly) return;
    const root = rootRef.current;
    if (!root) return;
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const target = entry.target as HTMLElement;
        const day = target.getAttribute('data-date');
        if (!day || autoLoaded.current.has(day)) continue;
        const n = moreByDate.find((m) => m.date === day)?.count ?? 0;
        if (n <= 0) continue;
        autoLoaded.current.add(day);
        setLoadingMoreDates((s) => new Set(s).add(day));
        onLoadMore?.({ date: day });
      }
    });
    root.querySelectorAll<HTMLElement>('[data-part="load-more"]').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [moreByDate, loadingMore, readOnly, onLoadMore]);

  const changeView = (next: 'month' | 'week'): void => {
    setActiveView(next);
    onViewChange?.(next);
  };
  const toggleWeekends = (): void => {
    const next = !weekends;
    setWeekends(next);
    onShowWeekendsChange?.(next);
  };
  const selectDay = (iso: string): void => {
    setSelected(iso);
    onDateSelect?.(iso);
  };

  const moveIssue = (issueId: string, toDate: string): void => {
    setDrag(null);
    setOverDate(null);
    const issue = localIssues.find((x) => x.id === issueId);
    if (!issue) return;
    const fromDate = issue.date;
    if (!validForDrop(toDate) || issue.disabled) {
      setDenial(t('rejected', { date: toDate }));
      say(t('rejected', { date: toDate }));
      return;
    }
    if (fromDate === toDate) return;
    setDenial(null);
    setLocalIssues((prev) => prev.map((x) => (x.id === issueId ? { ...x, date: toDate } : x)));
    onIssueMove?.({ id: issueId, fromDate, toDate });
    say(t('moved', { item: issue.label, date: toDate }));
  };

  const submitQuick = (e: FormEvent): void => {
    e.preventDefault();
    const target = quickDate ?? selected;
    const label = quickLabel.trim();
    if (label === '' || readOnly) return;
    const created: CalendarIssue = { id: `${id}-issue-${Date.now()}`, label, date: target };
    setLocalIssues((prev) => [...prev, created]);
    onQuickAdd?.({ date: target, label });
    setQuickDate(null);
    setQuickLabel('');
    say(t('added', { item: label, date: target }));
  };

  const moveSelection = (deltaDays: number, deltaMonths = 0): void => {
    const d = new Date(selectedDateMs);
    const ms = deltaMonths !== 0
      ? Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + deltaMonths, d.getUTCDate())
      : selectedDateMs + deltaDays * DAY_MS;
    selectDay(isoOf(ms));
  };

  const onDayKey = (e: ReactKeyboardEvent<HTMLDivElement>, iso: string): void => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' ? -7 : 7;
      let next = (parseDay(iso) ?? anchorMs) + step * DAY_MS;
      if (!weekends) {
        let guard = 0;
        while (isWeekend(next) && guard < 7) { next += step > 0 ? DAY_MS : -DAY_MS; guard += 1; }
      }
      selectDay(isoOf(next));
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      selectDay(iso);
    }
    if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault();
      moveSelection(0, e.key === 'PageUp' ? -1 : 1);
    }
  };

  const dayTile = (ms: number): ReactNode => {
    const iso = isoOf(ms);
    const inMonth = ms >= monthStart && ms <= monthEnd;
    const dayIssues = issuesOn(iso);
    const more = moreOn(iso);
    const dayStates = [
      iso === todayIso ? 'today' : null,
      iso === selected ? 'selected' : null,
      activeView === 'month' && !inMonth ? 'outside-month' : null,
      activeView === 'month' && inMonth ? 'current-month' : null,
      overDate === iso && drag !== null ? 'drop-target' : null,
      disabledSet.has(iso) ? 'disabled' : null,
    ].filter((s): s is string => s !== null);
    const isDropInvalid = drag !== null && !validForDrop(iso);
    return (
      <div
        key={iso}
        role="gridcell"
        data-part="day"
        data-date={iso}
        data-state={dayStates.join(' ') || undefined}
        aria-selected={iso === selected}
        aria-disabled={disabledSet.has(iso) || undefined}
        tabIndex={iso === selected ? 0 : -1}
        onKeyDown={(e) => onDayKey(e, iso)}
        onClick={() => selectDay(iso)}
        onDragOver={(e) => {
          if (drag === null) return;
          e.preventDefault();
          setOverDate(iso);
        }}
        onDragLeave={() => { if (overDate === iso) setOverDate(null); }}
        onDrop={(e) => {
          e.preventDefault();
          const issueId = drag?.id ?? (() => { try { return e.dataTransfer?.getData('text/plain') ?? ''; } catch { return ''; } })();
          if (issueId !== '') moveIssue(issueId, iso);
        }}
        className={[
          'flex min-h-[var(--component-field-height)] min-w-0 flex-col gap-1 rounded-sm border-[length:var(--border-width-hairline)] p-1 text-start',
          iso === selected ? 'border-focus-ring bg-surface-selected' : 'border-border-default bg-surface-raised',
          activeView === 'month' && !inMonth ? 'text-text-muted' : 'text-text-body',
          iso === todayIso ? 'ring-[length:var(--focus-ring-width)] ring-focus-ring' : '',
          overDate === iso ? (isDropInvalid ? 'border-error bg-surface-alert' : 'border-focus-ring bg-surface-selected') : '',
          FOCUS,
        ].join(' ')}
      >
        <div className="flex min-w-0 items-center gap-1">
          <button
            type="button"
            data-part="day-trigger"
            aria-label={t('dayLabel', { date: iso })}
            onClick={(e) => { e.stopPropagation(); selectDay(iso); }}
            className={`${TOUCH} px-1 text-caption tabular-nums ${iso === todayIso ? 'font-semibold text-text-heading' : ''} ${FOCUS}`}
          >
            <span data-part="day-number">{Number(iso.slice(8, 10))}</span>
          </button>
          {iso === todayIso && <span data-part="today-label" className="text-caption text-text-muted">{t('today')}</span>}
          {quickAdd && !readOnly && (
            <button
              type="button"
              data-part="quick-add"
              data-date={iso}
              aria-label={t('quickAddOn', { date: iso })}
              onClick={(e) => {
                e.stopPropagation();
                selectDay(iso);
                setQuickDate(iso);
                setQuickLabel('');
              }}
              className={`${TOUCH} ms-auto px-1 text-text-muted ${FOCUS}`}
            >
              <Plus aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />
            </button>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          {dayIssues.map((issue) => (
            <button
              key={issue.id}
              type="button"
              data-part="issue"
              data-issue-id={issue.id}
              data-date={iso}
              draggable={!readOnly && !issue.disabled}
              aria-disabled={issue.disabled || undefined}
              onClick={(e) => { e.stopPropagation(); selectDay(iso); onIssueSelect?.({ id: issue.id }); }}
              onDragStart={(e: ReactDragEvent<HTMLButtonElement>) => {
                if (readOnly || issue.disabled) { e.preventDefault(); return; }
                setDrag({ id: issue.id, fromDate: iso });
                try { e.dataTransfer?.setData('text/plain', issue.id); e.dataTransfer.effectAllowed = 'move'; } catch { /* jsdom */ }
              }}
              onDragEnd={() => { setDrag(null); setOverDate(null); }}
              className={`${TOUCH} min-w-0 justify-start px-1 text-start text-caption text-text-on-brand ${issue.disabled ? 'opacity-[var(--opacity-disabled)]' : ''} ${FOCUS}`}
              style={{ background: 'var(--color-surface-brand)' }}
            >
              {issue.icon ? (
                <span data-part="issue-icon" className="inline-flex shrink-0 items-center">
                  {issue.icon}
                </span>
              ) : null}
              <span data-part="issue-label" className="min-w-0 truncate">{issue.label}</span>
            </button>
          ))}
          {more > 0 && (
            <button
              type="button"
              data-part="load-more"
              data-date={iso}
              disabled={loadingMore || loadingMoreDates.has(iso)}
              onClick={(e) => { e.stopPropagation(); onLoadMore?.({ date: iso }); }}
              className={`${TOUCH} w-full justify-center rounded-sm border-[length:var(--border-width-hairline)] border-border-default px-1 text-caption text-text-body ${FOCUS}`}
            >
              {loadingMore || loadingMoreDates.has(iso) ? t('loadingMore') : t('loadMoreCount', { count: more })}
            </button>
          )}
        </div>
      </div>
    );
  };

  const empty = localIssues.length === 0 && moreByDate.length === 0;
  const states = [
    activeView === 'week' ? 'week' : 'month',
    selected ? 'selected' : null,
    readOnly ? 'read-only' : null,
    loading ? 'loading' : null,
    empty && !loading ? 'empty' : null,
    error !== null ? 'error' : null,
    drag !== null ? 'drop-target' : null,
  ].filter((s): s is string => s !== null);

  const selectedIssues = issuesOn(selected);
  const rangeLabel = activeView === 'week'
    ? `${isoOf(weekStart)} – ${isoOf(weekStart + 6 * DAY_MS)}`
    : `${isoOf(monthStart)} – ${isoOf(monthEnd)}`;

  return (
    <div
      {...rest}
      ref={attach}
      id={id}
      role="region"
      aria-label={t('calendar')}
      aria-busy={loading ? 'true' : undefined}
      aria-readonly={readOnly || undefined}
      data-ui="calendar-layout"
      data-part="root"
      data-view={activeView}
      data-state={states.join(' ')}
      className={`flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-3 text-text-body ${className ?? ''}`}
    >
      <div data-part="toolbar" role="toolbar" aria-label={t('calendar')} className="flex flex-wrap items-center gap-2">
        <h2 data-part="date-range" className="min-w-0 truncate text-heading text-text-heading">{rangeLabel}</h2>
        <div className="ms-auto flex flex-wrap items-center gap-1">
          <button
            type="button"
            data-part="view-switch"
            data-view="month"
            aria-pressed={activeView === 'month'}
            data-state={activeView === 'month' ? 'selected' : undefined}
            onClick={() => changeView('month')}
            className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption ${activeView === 'month' ? 'bg-surface-selected text-text-heading' : 'text-text-body'} ${FOCUS}`}
          >
            {t('month')}
          </button>
          <button
            type="button"
            data-part="view-switch"
            data-view="week"
            aria-pressed={activeView === 'week'}
            data-state={activeView === 'week' ? 'selected' : undefined}
            onClick={() => changeView('week')}
            className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption ${activeView === 'week' ? 'bg-surface-selected text-text-heading' : 'text-text-body'} ${FOCUS}`}
          >
            {t('week')}
          </button>
          <button
            type="button"
            data-part="weekends-toggle"
            aria-pressed={weekends}
            onClick={toggleWeekends}
            className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}
          >
            {weekends ? t('hideWeekends') : t('showWeekends')}
          </button>
          <button
            type="button"
            data-part="prev"
            aria-label={t('previous')}
            onClick={() => moveSelection(activeView === 'week' ? -7 : 0, activeView === 'week' ? 0 : -1)}
            className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-1 ${FOCUS}`}
          >
            <ChevronLeft aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          </button>
          <button
            type="button"
            data-part="next"
            aria-label={t('next')}
            onClick={() => moveSelection(activeView === 'week' ? 7 : 0, activeView === 'week' ? 0 : 1)}
            className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-1 ${FOCUS}`}
          >
            <ChevronRight aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          </button>
        </div>
      </div>

      {quickDate !== null && !readOnly && (
        <form data-part="quick-add-form" onSubmit={submitQuick} className="flex flex-wrap items-center gap-2">
          <input
            data-part="quick-add-input"
            aria-label={t('quickAddLabel', { date: quickDate })}
            value={quickLabel}
            placeholder={t('quickAddPlaceholder')}
            onChange={(e) => setQuickLabel(e.target.value)}
            className={`${TOUCH} min-w-0 flex-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-body ${FOCUS}`}
          />
          <button type="submit" data-part="quick-add-submit" className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}>
            {t('add')}
          </button>
          <button
            type="button"
            data-part="quick-add-cancel"
            onClick={() => { setQuickDate(null); setQuickLabel(''); }}
            className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}
          >
            {t('cancel')}
          </button>
        </form>
      )}

      {loading ? (
        <div aria-hidden="true" className="grid grid-cols-2 gap-1 sm:grid-cols-7">
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <span key={i} data-part="skeleton" className="block h-[calc(var(--component-field-height)*2)] rounded-sm bg-surface-sunken opacity-[var(--opacity-surface-faint)] ds-pulse" />
          ))}
        </div>
      ) : (
        <>
          <div role="grid" aria-label={t('month')} data-part="grid" className="hidden min-w-0 flex-col gap-1 sm:flex">
            {weekends && (
              <div role="row" className="grid grid-cols-7 gap-1">
                {WEEKDAYS.map((d) => <span key={d} role="columnheader" className="px-1 text-caption text-text-muted">{t(`weekday${d}`)}</span>)}
              </div>
            )}
            {weeks.map((week, i) => (
              <div key={i} role="row" data-part="week-row" className={`grid gap-1 ${weekends ? 'grid-cols-7' : 'grid-cols-5'}`}>
                {week.map((ms) => dayTile(ms))}
              </div>
            ))}
          </div>
          <div data-part="day-list" className="flex min-w-0 flex-col gap-1 sm:hidden">
            {[0, 1, 2, 3, 4, 5, 6].map((offset) => {
              const ms = selectedDateMs - mondayIndex(selectedDateMs) * DAY_MS + offset * DAY_MS;
              if (!weekends && isWeekend(ms)) return null;
              const iso = isoOf(ms);
              return (
                <div key={iso} data-part="day-list-item" data-date={iso} className="flex flex-col gap-1 rounded-sm border-[length:var(--border-width-hairline)] border-border-default p-2">
                  <span className="text-caption font-semibold text-text-heading">{iso}</span>
                  {issuesOn(iso).map((issue) => (
                    <button
                      key={issue.id}
                      type="button"
                      data-part="issue"
                      data-issue-id={issue.id}
                      data-date={iso}
                      onClick={() => onIssueSelect?.({ id: issue.id })}
                      className={`${TOUCH} justify-start px-2 text-start text-caption text-text-on-brand ${FOCUS}`}
                      style={{ background: 'var(--color-surface-brand)' }}
                    >
                      {issue.icon ? (
                        <span data-part="issue-icon" className="inline-flex shrink-0 items-center">
                          {issue.icon}
                        </span>
                      ) : null}
                      <span data-part="issue-label" className="min-w-0 truncate">{issue.label}</span>
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        </>
      )}

      {empty && !loading && (
        <div data-part="empty" data-text="wrap" className="break-words p-3 text-center text-body text-text-muted">{t('empty')}</div>
      )}

      {error !== null && (
        <div data-part="error" role="alert" data-text="wrap" className="break-words rounded-sm bg-surface-alert p-2 text-body text-error">{error}</div>
      )}

      {denial !== null && (
        <div data-part="denial" role="alert" data-text="wrap" className="break-words rounded-sm bg-surface-alert p-2 text-caption text-error">{denial}</div>
      )}

      <span data-part="selected-summary" className="sr-only">{t('selectedSummary', { date: selected, count: selectedIssues.length })}</span>

      <span data-part="status" role="status" aria-live="polite" className="sr-only">{announce}</span>
    </div>
  );
});
