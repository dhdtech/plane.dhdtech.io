/** Job monitor showing run progress, state, polling and retry controls. */
import { AlertTriangle, Check, ChevronDown, Circle, Loader, Pause, X } from 'lucide-react';
import { forwardRef, useCallback, useEffect, useRef, useState, type CSSProperties, type HTMLAttributes } from 'react';
import { Button, type ButtonProps } from '../button/Button';
import type { JobRun, JobStep } from '../types';
import { readKey, writeKey } from '../core/_kit/use-store';
import { viewLocale } from '../core/_shared/date/relative';
import { useMessages } from '../messages-provider/context';

export interface JobMonitorProps extends Omit<HTMLAttributes<HTMLElement>, 'onError'> {
  id: string;
  /** The monitor's own name. Absent, the `monitor` message names the region and the header. */
  label?: string;
  runs: Array<JobRun>;
  /** The interval on which the page is asked to re-fetch the runs that are not terminal; it stops once every run is. The monitor never fetches itself -- it calls `onPoll`, and the page re-fetches. */
  pollInterval?: number;
  /** Called on every poll tick, and once when a hidden page becomes visible, so the page can re-fetch the runs. */
  onPoll?: () => void;
  /** When the runs were last read. Absent, the header states no time at all. */
  updatedAt?: string | number;
  paused?: boolean;
  onCancel?: (runId: string) => void;
  onRetry?: (stepIds: Array<string>) => void;
}

const TERMINAL: ReadonlyArray<JobRun['status']> = ['succeeded', 'failed', 'partial'];
/** Reports whether a run is in a terminal state.
 *
 * @param r - Run to check.
 * @returns True for succeeded, failed or partial.
 */
const isTerminal = (r: JobRun): boolean => TERMINAL.includes(r.status);
/** Returns the failed steps of a run.
 *
 * @param r - Run to inspect.
 * @returns The failed steps.
 */
const failedSteps = (r: JobRun): JobStep[] => r.steps.filter((s) => s.status === 'failed');
/** `index` is the step's own order, so the list follows the run's data and not the array it arrived in.
 *
 * @param r - Run to order.
 * @returns Steps sorted by index.
 */
const orderedSteps = (r: JobRun): JobStep[] => [...r.steps].sort((a, b) => a.index - b.index);

// One scale, one source: run and step states read the same slot names and tokens.
const RUN_GLYPH = { queued: Circle, running: Loader, failed: X, succeeded: Check, partial: AlertTriangle, 'on-hold': Pause } as const;
const RUN_TONE: Record<string, string> = {
  queued: 'text-state-queued', running: 'text-state-running', failed: 'text-state-failed',
  succeeded: 'text-state-succeeded', partial: 'text-state-partial', 'on-hold': 'text-state-on-hold',
};
const RUN_WORD: Record<string, string> = {
  queued: 'queued', running: 'running', failed: 'failed', succeeded: 'succeeded',
  partial: 'partlyFailed', 'on-hold': 'onHold',
};
const STEP_GLYPH = { queued: Circle, running: Loader, failed: X, succeeded: Check } as const;
const STEP_WORD: Record<JobStep['status'], string> = { queued: 'queued', running: 'running', failed: 'failed', succeeded: 'succeeded' };

/** The summary counts these, in this order, and names only the states that are actually present. */
const RUN_COUNT: ReadonlyArray<{ state: JobRun['status'] | 'on-hold'; message: string }> = [
  { state: 'queued', message: 'countQueued' },
  { state: 'running', message: 'countRunning' },
  { state: 'succeeded', message: 'countSucceeded' },
  { state: 'failed', message: 'countFailed' },
  { state: 'partial', message: 'countPartial' },
  { state: 'on-hold', message: 'countOnHold' },
];

const FOCUS = 'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)]';
const TOUCH = `inline-flex min-h-[var(--component-job-row-height)] min-w-[var(--component-job-row-height)] cursor-pointer items-center justify-center gap-2 rounded-sm px-3 text-caption ${FOCUS}`;
const ACTION = `${TOUCH} border-[length:var(--border-width-hairline)] border-border-default text-text-body enabled:hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] motion-safe:transition-transform motion-safe:active:scale-[var(--motion-press-scale)]`;

/** Every control here is §12's Button; `control` is the one declared part they carry. */
const CONTROL_PART = { 'data-part': 'control' } as ButtonProps;

// The reader's own clock: locale, time zone, and a date when the run is not today.
/** Formats an instant in the reader's locale and time zone.
 *
 * @param at - ISO string or millisecond timestamp.
 * @param locale - Locale to format in.
 * @returns Formatted time, or an empty string when invalid.
 */
const clockOf = (at: string | number, locale: string): string => {
  const ms = typeof at === 'number' ? at : Date.parse(at);
  if (!Number.isFinite(ms)) return '';
  const d = new Date(ms);
  const now = new Date();
  const today = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
  return new Intl.DateTimeFormat(locale, today
    ? { hour: '2-digit', minute: '2-digit' }
    : { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(d);
};
/** Returns the machine-readable instant.
 *
 * @param at - ISO string or millisecond timestamp.
 * @returns The ISO string.
 */
const stampOf = (at: string | number): string => (typeof at === 'string' ? at : new Date(at).toISOString());

export const JobMonitor = forwardRef<HTMLElement, JobMonitorProps>(function JobMonitor(
  { id, label, runs, pollInterval, onPoll, updatedAt, paused = false, onCancel, onRetry, className, ...rest },
  ref,
) {
  const t = useMessages()('job-monitor');
  const locale = viewLocale();
  const seenKey = `ui:job:seen:${id}`;
  const collapsedKey = `ui:job:collapsed:${id}`;
  const [collapsed, setCollapsed] = useState<ReadonlyArray<string>>([]);
  const [resumedId, setResumedId] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<ReadonlyArray<string>>([]);
  const [polling, setPolling] = useState(false);
  const runsRef = useRef(runs);
  runsRef.current = runs;
  // The run the reader last acted on; the resume pointer follows the reader.
  const touchedRef = useRef<string | null>(null);

  // Restore the collapsed set and last run; drop ids absent from `runs`.
  useEffect(() => {
    const known = new Set(runsRef.current.map((r) => r.id));
    const raw = readKey(collapsedKey);
    if (Array.isArray(raw)) setCollapsed(raw.filter((x): x is string => typeof x === 'string' && known.has(x)));
    const seen = readKey(seenKey);
    setResumedId(typeof seen === 'string' && known.has(seen) ? seen : null);
    return () => {
      const at = touchedRef.current ?? runsRef.current.find((r) => !isTerminal(r))?.id ?? null;
      if (at) writeKey(seenKey, at);
    };
  }, [collapsedKey, seenKey]);

  // Polling is bounded: only non-terminal runs re-fetch, pausing while hidden.
  useEffect(() => {
    if (pollInterval === undefined || pollInterval === null || paused) return;
    if (runs.every(isTerminal)) return;
    const tick = () => { if (typeof document === 'undefined' || document.visibilityState !== 'hidden') { setPolling(true); onPoll?.(); } };
    const timer = window.setInterval(tick, pollInterval);
    const onVisible = () => { if (document.visibilityState !== 'hidden') tick(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [pollInterval, paused, runs, onPoll]);

  // The page has handed back fresh runs: the in-flight poll is over.
  useEffect(() => { setPolling(false); }, [runs]);

  const toggle = useCallback((runId: string) => {
    touchedRef.current = runId;
    setCollapsed((current) => {
      const next = current.includes(runId) ? current.filter((x) => x !== runId) : [...current, runId];
      writeKey(collapsedKey, next);
      return next;
    });
  }, [collapsedKey]);

  const cancel = useCallback((run: JobRun) => {
    touchedRef.current = run.id;
    setCancelling((c) => [...c, run.id]);
    onCancel?.(run.id);
  }, [onCancel]);

  const retry = useCallback((run: JobRun) => {
    const ids = failedSteps(run).map((s) => s.id);
    if (ids.length === 0) return;
    touchedRef.current = run.id;
    onRetry?.(ids);
  }, [onRetry]);

  const loading = runs.length === 0 && pollInterval !== undefined && pollInterval !== null;
  const empty = runs.length === 0 && !loading;
  const state = (run: JobRun): JobRun['status'] | 'on-hold' => (paused && !isTerminal(run) ? 'on-hold' : run.status);
  const anyError = runs.some((r) => r.status === 'failed' && failedSteps(r).some((s) => s.error));
  const pctOf = (run: JobRun): number | null =>
    (run.progress === null || run.progress === undefined ? null : Math.round(run.progress * 100));

  // Frame states: the run states present plus the frames the monitor itself is in.
  const words = new Set<string>();
  for (const run of runs) words.add(state(run));
  if (collapsed.length > 0) words.add('collapsed');
  if (collapsed.length < runs.length) words.add('expanded');
  if (loading) words.add('loading');
  if (empty) words.add('empty');
  if (anyError) words.add('error');
  if (paused) words.add('paused');

  // The monitor's name is its own; a run's label never names the landmark.
  const title = label ?? t('monitor');

  // The summary names only states present; a row of zeros is not a count.
  const counts = RUN_COUNT.map(({ state: key, message }) => ({ message, n: runs.filter((r) => state(r) === key).length }));
  const summary = [
    t(runs.length === 1 ? 'summaryTotalOne' : 'summaryTotal', { count: runs.length }),
    ...counts.filter((c) => c.n > 0).map((c) => t(c.message, { count: c.n })),
  ].join(t('listSeparator'));

  return (
    <section
      {...rest}
      ref={ref}
      id={id}
      role="region"
      aria-label={title}
      data-ui="job-monitor"
      data-part="root"
      data-state={[...words].join(' ')}
      aria-busy={loading || undefined}
      data-polling={polling || undefined}
      className={`flex w-full min-w-0 flex-col rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised text-text-body shadow-sm ds-suspends ${className ?? ''}`}
    >
      {/* header carries facts of the whole set: name, read time and counts. */}
      <div data-part="header" className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b-[length:var(--border-width-hairline)] border-border-default px-3 py-2">
        <span data-part="title" className="min-w-0 max-w-full truncate text-body font-medium text-text-heading" title={title}>
          {title}
        </span>
        <span className="flex-1" />
        <time
          data-part="timestamp"
          hidden={updatedAt === undefined || updatedAt === null}
          dateTime={updatedAt === undefined || updatedAt === null ? undefined : stampOf(updatedAt)}
          className="whitespace-nowrap text-caption text-text-muted"
        >
          {updatedAt === undefined || updatedAt === null ? '' : t('refreshedAt', { time: clockOf(updatedAt, locale) })}
        </time>
        {/* whole, so the summary wraps rather than running past the frame. */}
        <div data-part="summary" role="status" aria-live="polite" hidden={runs.length === 0} className="min-w-0 max-w-full text-end text-caption text-text-body ds-flag-breathe ds-suspends max-sm:hidden">
          {runs.length === 0 ? '' : summary}
        </div>
      </div>

      <div data-part="body" className="flex flex-col gap-2 p-2">
        <ul className="flex flex-col gap-2">
          {runs.map((run, i) => {
            const st = state(run);
            const Glyph = RUN_GLYPH[st];
            const open = !collapsed.includes(run.id);
            const pct = pctOf(run);
            const failed = failedSteps(run);
            const steps = orderedSteps(run);
            const busy = cancelling.includes(run.id);
            const canRetry = isTerminal(run) && run.retryable && failed.length > 0;
            const canCancel = !isTerminal(run) && run.cancelable;
            const resumed = resumedId === run.id;
            // The cause: which step failed and how much of the run had finished.
            const cause = failed.length === 0 ? '' : [
              failed.length === 1
                ? t('failedStep', { name: failed[0].name })
                : t('stepsFailed', { count: failed.length, total: steps.length }),
              pct === null ? '' : t('progressComplete', { percent: pct }),
            ].filter(Boolean).join(t('listSeparator'));
            return (
              <li
                key={run.id}
                data-part="item"
                data-state={[st, open ? 'expanded' : 'collapsed'].join(' ')}
                // Escape collapses the open run; Enter and Space are native controls.
                onKeyDown={(e) => { if (e.key === 'Escape' && open) { e.preventDefault(); toggle(run.id); } }}
                style={{ '--i': Math.min(i, 8) } as CSSProperties}
                className="ds-card-enter motion-safe:transition-transform duration-[var(--duration-base)] ease-[var(--easing-standard)]  flex flex-col gap-2 rounded-sm border-[length:var(--border-width-hairline)] border-[color:color-mix(in_srgb,var(--color-border-default)_calc(var(--opacity-surface)*100%),transparent)] bg-[color:color-mix(in_srgb,var(--color-surface-card)_calc(var(--opacity-surface)*100%),transparent)] p-2"
              >
                <div className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate text-body font-medium text-text-body" title={run.label} aria-label={run.label}>{run.label}</span>
                  <span
                    data-part="indicator"
                    hidden={!resumed}
                    className="whitespace-nowrap rounded-[var(--component-badge-radius)] bg-[color:color-mix(in_srgb,var(--color-surface-accent)_calc(var(--opacity-surface-faint)*100%),transparent)] px-2 text-caption text-text-link"
                  >
                    {/* Show the word only while the chip is visible. */}
                    {resumed ? t('resumed') : ''}
                  </span>
                  {/* Muted caption on tint measured 3.78:1, below the 4.5:1 floor. */}
                  <span
                    data-part="queue-position"
                    hidden={run.queuePosition === undefined || run.queuePosition === null}
                    className="whitespace-nowrap text-caption text-text-muted"
                  >
                    {run.queuePosition === undefined || run.queuePosition === null ? '' : t('queuePosition', { position: run.queuePosition })}
                  </span>
                  <time
                    dateTime={stampOf(run.finishedAt ?? run.startedAt)}
                    className={`whitespace-nowrap text-caption ${st === 'on-hold' ? 'text-state-on-hold' : 'text-text-muted'}`}
                  >
                    {clockOf(run.startedAt, locale)}{run.finishedAt ? `–${clockOf(run.finishedAt, locale)}` : ''}
                  </time>
                  <Button
                    {...CONTROL_PART}
                    variant="ghost"
                    size="sm"
                    data-part-label=""
                    aria-expanded={open}
                    aria-label={t('toggleSteps', { name: run.label, action: open ? t('collapseSteps') : t('expandSteps') })}
                    className={`${TOUCH} -my-1 text-text-muted hover:bg-surface-hover`}
                    onActivate={() => toggle(run.id)}
                  >
                    <ChevronDown aria-hidden="true" className={`size-[var(--icon-size-md)] motion-safe:transition-transform ${open ? '' : '-rotate-90'}`} />
                  </Button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Glyph is overflow-visible so rotating corners are not clipped. */}
                  <span data-part="state" className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-caption font-medium ${RUN_TONE[st]}`}>
                    <Glyph aria-hidden="true" className={`overflow-visible size-[var(--icon-size-sm)] ${st === 'running' && !paused ? 'ds-spin' : ''}`} />
                    {t(RUN_WORD[st])}
                  </span>
                  {/* Only running runs carry progress; queued or done claims none. */}
                  {st === 'running' && (
                    <div data-part="progress-cell" className="flex min-w-0 flex-1 items-center gap-2">
                      <span aria-hidden="true" className="block h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-[color:color-mix(in_srgb,var(--color-surface-sunken)_calc(var(--opacity-surface-faint)*100%),transparent)]">
                        <span
                          className={pct === null
                            ? 'block h-full w-1/3 rounded-full bg-state-running ds-pulse'
                            : 'block h-full w-full [transform-origin:var(--origin-inline-start)] rounded-full bg-state-running motion-safe:transition-transform duration-[var(--duration-aggressive)] ease-[var(--easing-standard)]'}
                          style={pct === null ? undefined : { transform: `scaleX(${pct / 100})` }}
                        />
                      </span>
                      <span className="whitespace-nowrap text-caption text-text-muted">{pct === null ? '' : `${pct}%`}</span>
                    </div>
                  )}
                </div>

                <div data-part="error" data-text="wrap" hidden={failed.length === 0} className={`text-caption text-state-failed ${failed.length ? 'ds-list-enter' : ''}`}>{cause}</div>

                {/* Offer only honourable actions; finished runs offer none. */}
                {(canRetry || canCancel || busy) && (
                  <div data-part="toolbar" className="flex flex-wrap items-center gap-2">
                    {canRetry && (
                      <Button
                        {...CONTROL_PART}
                        variant="outline"
                        size="sm"
                        disabled={!run.retryable}
                        data-part-label=""
                        className={ACTION}
                        onActivate={() => retry(run)}
                      >
                        <span className="whitespace-nowrap">
                          {failed.length > 1 ? t('retryFailed', { count: failed.length }) : t('retry')}
                        </span>
                      </Button>
                    )}
                    {(canCancel || busy) && (
                      <Button
                        {...CONTROL_PART}
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        className={ACTION}
                        onActivate={() => cancel(run)}
                      >
                        <span className="whitespace-nowrap">{busy ? t('cancelling') : t('cancel')}</span>
                      </Button>
                    )}
                  </div>
                )}

                <ul hidden={!open} className="flex flex-col">
                  {steps.map((step, i) => {
                    const StepGlyph = STEP_GLYPH[step.status];
                    return (
                      <li
                        key={step.id}
                        data-part="row"
                        data-state={step.status}
                        style={{ '--i': Math.min(i, 8) } as CSSProperties}
                        className="flex min-h-[var(--component-job-row-height)] flex-col justify-center gap-0.5 ds-list-enter"
                      >
                        <span className="flex items-center gap-2">
                          {/* sr-only word carries state; the glyph is aria-hidden. */}
                          <span data-part="state" role="img" aria-label={t(STEP_WORD[step.status])} className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-caption ${RUN_TONE[step.status]}`}>
                            <StepGlyph aria-hidden="true" className={`overflow-visible size-[var(--icon-size-sm)] ${step.status === 'running' ? 'ds-spin' : ''}`} />
                            <span className="sr-only">{t(STEP_WORD[step.status])}</span>
                          </span>
                          <span className="min-w-0 flex-1 truncate text-caption text-text-body" title={step.name} aria-label={step.name}>{step.name}</span>
                        </span>
                        <div data-part="error" data-text="wrap" hidden={!step.error} className="w-full ps-6 text-caption text-state-failed">{step.error}</div>
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ul>

        <div data-part="empty" hidden={!empty} className="p-4 text-body text-text-muted">{empty ? t('empty') : ''}</div>

        {/* Skeleton only stands in before the first run arrives, at item height. */}
        <div aria-hidden="true" data-part="skeleton" hidden={!loading || runs.length > 0} className="flex flex-col gap-2">
          {Array.from({ length: Math.max(1, runs.length) }, (_, i) => (
            <span key={i} style={{ height: 'var(--component-job-item-height)' }} className="block w-full rounded-sm bg-[color:color-mix(in_srgb,var(--color-surface-sunken)_calc(var(--opacity-surface-faint)*100%),transparent)] ds-pulse" />
          ))}
        </div>
      </div>
    </section>
  );
});
