/**
 * AgentTrace: live run-step tree with status glyphs, tool calls, streamed output and stale markers.
 */
import { Check, Circle, Loader, Minus, SkipForward, X } from 'lucide-react';
import { forwardRef, useCallback, useEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { Button } from '../button/Button';
import { EmptyState } from '../empty-state/EmptyState';
import { ErrorState } from '../error-state/ErrorState';
import {
  core as traceCore, stepAttrs, type ATAction, ATProps, type AgentStep, type StepState,
} from '../core/agent-trace/core';
import { useCore } from '../core/_kit/use-store';
import { translatorFor } from '../messages';
import { Skeleton } from '../skeleton/Skeleton';

export type AgentRunState = ATProps['runState'];

export interface AgentTraceProps extends Omit<HTMLAttributes<HTMLElement>, 'id'> {
  id: string;
  steps: Array<AgentStep>;
  runState?: AgentRunState;
  autoScroll?: boolean;
  staleAfterMs?: number;
  selectedStepId?: string | null;
  /** The reader's clock in ms; the page may pass one so a frame is deterministic. */
  now?: number;
  loading?: boolean;
  error?: string | null;
  formatTime?: (ms: number) => string;
  onCancel?: () => void;
  onSkip?: (stepId: string) => void;
  onStepToggle?: (stepId: string) => void;
  onRetry?: () => void;
}

/** The state word, from the catalogue -- never a literal. */
const WORD: Record<StepState, 'queued' | 'running' | 'done' | 'failed' | 'skipped'> =
  { queued: 'queued', running: 'running', succeeded: 'done', failed: 'failed', disabled: 'skipped' };

/** The run's own word: every RunState has its catalogue key, so no value renders raw and none aliases another. */
const RUN_WORD: Record<NonNullable<AgentRunState>, string> =
  { queued: 'queued', running: 'running', succeeded: 'succeeded', failed: 'failed', 'on-hold': 'onHold' };

// A step's state is a glyph, a word and a token, not colour alone.
const GLYPH: Record<StepState, typeof Circle> = { queued: Circle, running: Loader, succeeded: Check, failed: X, disabled: Minus };
/** A glyph draws to the edge of its viewBox, and a nested `<svg>` clips there by default: the X's own
 *  strokes were cut 2px by the box that sizes them (`wrongness`). The slot is what crops the drawing, so
 *  the glyph keeps `overflow-visible` — the same rule `Icon` carries for the registry's own marks. */
const GLYPH_BOX = 'overflow-visible';
// Same vocabulary as the job monitor: state ink is a token, not the body default.
const TONE: Record<StepState, string> =
  { queued: 'text-state-queued', running: 'text-state-running', succeeded: 'text-state-succeeded', failed: 'text-state-failed', disabled: 'text-state-skipped' };

const FOCUS = 'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
// The 44px floor at every width: an icon-only control keeps its accessible name.
const TOUCH = `inline-flex min-h-[var(--component-agent-trace-row-height)] min-w-[var(--component-agent-trace-row-height)] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-sm ${FOCUS}`;
const ROW = 'min-h-[var(--component-agent-trace-row-height)]';

/** The tool call the core keeps opaque: the binding is what renders its name and whether it has finished. */
type ToolCall = { name: string; durationMs?: number | null };

/**
 * Format a timestamp as an HH:MM UTC time.
 *
 * @param ms - Epoch milliseconds.
 * @returns HH:MM string.
 */
const defaultFormatTime = (ms: number): string => new Date(ms).toISOString().slice(11, 16);

/**
 * Return whether the user prefers reduced motion.
 *
 * @returns True when reduced motion is preferred.
 */
const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;

export const AgentTrace = forwardRef<HTMLElement, AgentTraceProps>(function AgentTrace(
  {
    id, steps, runState = 'queued', autoScroll = true, staleAfterMs = 15000, selectedStepId = null,
    now, loading = false, error = null, formatTime, onCancel, onSkip, onStepToggle, onRetry, className, ...rest
  },
  ref,
) {
  const t = translatorFor('agent-trace');
  const fallbackClock = useRef(Date.now());
  const clock = now ?? fallbackClock.current;
  // Reduced motion disables tail-following; the core cannot read a media query.
  const [reducedMotion, setReducedMotion] = useState(prefersReducedMotion);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const props: ATProps = {
    id, steps, runState, autoScroll, staleAfterMs, selectedStepId, now: clock,
    loading, error, formatTime: formatTime ?? defaultFormatTime, reducedMotion,
  };
  const emits = useCallback((e: { name: string; payload?: unknown }) => {
    if (e.name === 'onCancel') onCancel?.();
    else if (e.name === 'onSkip') onSkip?.(String(e.payload));
    else if (e.name === 'onStepToggle') onStepToggle?.(String(e.payload));
    else onRetry?.();
  }, [onCancel, onSkip, onStepToggle, onRetry]);

  const store = useCore<ATProps, ReturnType<typeof traceCore.init>, ATAction>(traceCore, props, { baseId: id, t }, emits);
  const state = store.get();
  const attrs = store.attrs();
  const runWord: string = t(RUN_WORD[runState]);
  const labelId = `${id}-label`;
  const cancellable = runState === 'running' || runState === 'queued';
  const time = formatTime ?? defaultFormatTime;

  // DOM focus follows roving focus, but only once focus is already inside a step.
  const focused = state.focus;
  useEffect(() => {
    if (!focused) return;
    const active = document.activeElement instanceof HTMLElement ? document.activeElement.closest('[data-part="step"]') : null;
    if (!active) return;
    const el = document.getElementById(id)?.querySelector<HTMLElement>(`[data-part="step"][data-stem-id="${CSS.escape(focused)}"]`);
    if (el && el !== active) el.focus();
  }, [focused, id]);

  const onKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (store.key(e.key)) e.preventDefault();
  };

  const renderStep = (step: AgentStep, depth: number, i = 0): ReactNode => {
    const a = stepAttrs(state, props, { baseId: id, t }, step.id);
    const st = step.state;
    const stale = a.step?.['data-state'] === 'stale';
    const at = Date.parse(step.lastOutputAt ?? step.startedAt ?? '');
    const word = stale ? t('noOutputSince', { time: time(at) }) : t(WORD[st]);
    const Glyph = GLYPH[st];
    const open = a['body-text']?.['hidden'] === undefined;
    const following = a['body-text']?.['data-follow'] === 'true';
    const children = step.children ?? [];
    const tool = step.toolCall as ToolCall | null | undefined;
    const toolRunning = tool ? tool.durationMs === null || tool.durationMs === undefined : false;
    return (
      <li
        key={step.id}
        data-part="step"
        {...a.step}
        role="treeitem"
        // Treeitem role: name carries label and state; aria-expanded shows body.
        aria-level={depth + 1}
        aria-label={`${step.label} — ${word}`}
        // Name composes label and state word with an authored em dash.
        data-part-label=""
        data-stem-id={step.id}
        // Click toggles the body; the skip control keeps its own gesture.
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('[data-part="skip"]')) return;
          store.dispatch({ type: 'toggle', id: step.id });
        }}
        onFocus={() => store.dispatch({ type: 'focus', id: step.id })}
        style={{ '--i': Math.min(i, 8) } as CSSProperties}
        className={`flex cursor-pointer flex-col gap-1 py-1 ds-row-enter [animation-duration:var(--duration-aggressive)] [animation-delay:calc(var(--i)*var(--stagger-step))] ${FOCUS}`}
      >
        <div className={`flex items-start gap-2 rounded-sm hover:bg-surface-hover motion-safe:transition-[transform,box-shadow] motion-safe:duration-slow motion-safe:ease-standard ${ROW}`}>
          {/* Decoration: the accessible name carries the word. */}
          {/* Ring carries pop/settle; glyph stays static as the contract probe. */}
          <span data-part="indicator" {...a.indicator} className={`mt-3 inline-flex h-[var(--icon-size-md)] w-[var(--icon-size-md)] shrink-0 items-center justify-center rounded-full [&>svg]:size-[var(--icon-size-sm)] ${TONE[st]} ${stale ? 'text-state-on-hold' : ''} ${st === 'running' && !stale ? 'ds-trace-breathe' : ''} ${st === 'succeeded' || st === 'failed' ? 'ds-check-pop' : ''}`}>
            <Glyph aria-hidden="true" className={`${GLYPH_BOX}${st === 'running' && !stale ? ' ds-spin' : ''}`} />
          </span>
          {/* leading pins the word to the 20px ring at any type scale. */}
          <span
            key={word}
            data-part="badge"
            {...a.badge}
            className="inline-flex shrink-0 items-center self-start whitespace-nowrap pt-3 leading-[var(--icon-size-md)] text-caption font-medium text-text-muted ds-list-enter [animation-duration:var(--duration-slow)] [animation-timing-function:var(--easing-standard)]"
          >
            {word}
          </span>
          {/* clamp:2 wraps the label to two lines; data-text declares it. */}
          <span data-text="clamp:2" className="line-clamp-2 min-w-0 flex-1 pt-3 text-body text-text-body">{step.label}</span>
          {a.skip && (
            <Button
              variant="ghost"
              size="sm"
              {...a.skip}
              data-part="skip"
              onActivate={() => store.dispatch({ type: 'skip', id: step.id })}
              className={`${TOUCH} -my-[var(--component-trace-row-nudge)] rounded-sm! text-text-muted! hover:bg-surface-hover  motion-safe:active:scale-[var(--motion-press-scale)] motion-safe:transition-[transform,scale,translate]`}
            >
              <SkipForward data-icon aria-hidden="true" className={`${GLYPH_BOX} size-[var(--icon-size-md)]`} />
              <span className="sr-only whitespace-nowrap">{t('skip')}</span>
            </Button>
          )}
        </div>
        {tool && (
          <div className="flex flex-wrap items-start gap-2" style={{ paddingInlineStart: 'var(--space-3)' }}>
            <span
              data-part="badge"
              key={`${tool.name}-${tool.durationMs ?? 'running'}`}
              className="ds-save-pop inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-sm bg-[color:color-mix(in_srgb,var(--color-surface-sunken)_calc(var(--opacity-surface-faint)*100%),transparent)] px-2 py-[var(--component-trace-chip-padding-y)] text-caption text-text-body"
            >
              {/* Glyph is the tool's own state: running spins, done checks. */}
              {toolRunning
                ? <Loader aria-hidden="true" className={`${GLYPH_BOX} size-[var(--icon-size-sm)] ds-spin`} />
                : <Check aria-hidden="true" className={`${GLYPH_BOX} size-[var(--icon-size-sm)]`} />}
              {tool.name}
            </span>
            <span className="whitespace-nowrap text-caption text-text-muted">
              {toolRunning ? t('running') : t('done')}
            </span>
          </div>
        )}
        {/* body-text is the declared scroll exception: output scrolls in place. */}
        <pre
          data-part="body-text"
          {...a['body-text']}
          hidden={!open}
          title={!open ? step.output : undefined}
          onScroll={(e) => {
            const el = e.currentTarget;
            store.dispatch({ type: 'scrolled', id: step.id, atTail: el.scrollTop + el.clientHeight >= el.scrollHeight - 1 });
          }}
          // While data-follow is on, a re-render parks output at its tail.
          ref={(el) => { if (el && following && el.scrollHeight - el.scrollTop - el.clientHeight > 1) el.scrollTop = el.scrollHeight; }}
          // Opaque surface keeps 4.5:1 contrast; data-text declares wrap.
          data-text="wrap"
          className={`ms-6 max-h-[calc(var(--component-job-row-height)*6)] overflow-y-auto overscroll-contain whitespace-pre-wrap break-words rounded-sm bg-surface-sunken p-2 font-mono text-caption text-text-body ${open ? 'ds-list-enter [animation-duration:var(--duration-aggressive)]' : ''}`}
        >
          {step.output}
        </pre>
        {/* Nested group indent carries depth; reserved past six levels. */}
        {children.length > 0 && (
          <ol data-part="group" role="group" className="flex flex-col" style={{ paddingInlineStart: depth < 6 ? 'var(--component-tree-indent-step)' : '0' }}>
            {children.map((child, ci) => renderStep(child, depth + 1, ci))}
          </ol>
        )}
      </li>
    );
  };

  const empty = steps.length === 0 && !loading && error === null;

  return (
    <section
      {...rest}
      {...attrs.root}
      ref={ref}
      id={id}
      role="group"
      aria-labelledby={labelId}
      data-ui="agent-trace"
      data-part="root"
      data-state={store.states().join(' ')}
      onKeyDown={onKeyDown}
      className={`flex w-full min-w-0 flex-col rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised text-text-body shadow-sm ${className ?? ''}`}
    >
      <div data-part="toolbar" className="flex min-h-[var(--component-agent-trace-row-height)] items-center gap-2 border-b-[length:var(--border-width-hairline)] border-border-default px-3">
        <span id={labelId} className="whitespace-nowrap text-caption font-medium text-text-heading">{runWord}</span>
        <span className="flex-1" />
        {/* Cancel is removed, not disabled, once the run cannot cancel. */}
        {cancellable && (
          <Button
            variant="ghost"
            size="sm"
            {...attrs.cancel}
            data-part="cancel"
            onActivate={() => store.dispatch({ type: 'cancel' })}
            className={`${TOUCH} rounded-sm! text-text-muted! hover:bg-surface-hover  motion-safe:active:scale-[var(--motion-press-scale)] motion-safe:transition-[transform,scale,translate]`}
          >
            <X data-icon aria-hidden="true" className={`${GLYPH_BOX} size-[var(--icon-size-md)]`} />
            <span className="sr-only whitespace-nowrap">{t('cancel')}</span>
          </Button>
        )}
      </div>

      {/* Steps are the tree; every other block is a sibling. */}
      {/* Spacing keeps steps clear of the toolbar and of each other. */}
      {steps.length > 0 && (
        <ol data-part="group" role="tree" aria-labelledby={labelId} className="flex flex-col gap-2 px-3 pt-2">
          {steps.map((s, si) => renderStep(s, 0, si))}
        </ol>
      )}

      <div data-part="footer" className="border-t-[length:var(--border-width-hairline)] border-border-default px-3 py-1">
        <span aria-live="polite" className="sr-only">{runWord}</span>
      </div>

      <div data-part="empty" {...attrs.empty} hidden={!empty} className="p-4">
        <EmptyState title={t('empty')} />
      </div>

      <div data-part="error" {...attrs.error} hidden={error === null} className="p-4">
        <ErrorState
          message={error === null ? t('error') : `${t('error')} ${error}`}
          retryPart="retry"
          onRetry={() => store.dispatch({ type: 'retry' })}
        />
      </div>

      <div aria-hidden="true" {...attrs.skeleton} data-part="skeleton" hidden={!loading} className="flex flex-col gap-2 p-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} variant="line" className="h-[var(--component-agent-trace-row-height)]" />
        ))}
      </div>
    </section>
  );
});
