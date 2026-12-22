/** Approver list component showing ordered approvers and their states. */
import { forwardRef, type CSSProperties, type HTMLAttributes } from 'react';
import { translatorFor } from '../messages';
import { Avatar } from '../avatar/Avatar';
import { Button } from '../button/Button';
import { EmptyState } from '../empty-state/EmptyState';
import { ErrorState } from '../error-state/ErrorState';
import { Icon } from '../icon/Icon';
import { Skeleton } from '../skeleton/Skeleton';
import type { Actor } from '../types';
import { core, deriveRows, rowAttrs, summaryOf, summaryText, type ALProps, type Approver, type RowState } from '../core/approver-list/core';
import { useCore } from '../core/_kit/use-core';
import { relativeDuration, viewLocale } from '../core/_shared/date/relative';

export interface ApproverListProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  approvers: readonly Approver[];
  currentApproverId?: string | null;
  order?: 'parallel' | 'sequential';
  summary?: boolean;
  onNudge?: (actor: Actor) => void;
  /** The retry control the error frame offers; unset is the frame §20 renders without one. */
  onRetry?: () => void;
  onApproverSelect?: (actor: Actor) => void;
  /** `loading`/`empty`/`error` are the whole-list states the core cannot derive. The kit's `Host` channel. */
  status?: readonly string[];
  /** The instant `overdue` is measured against, injectable so a frame is deterministic. */
  now?: number;
}

/** Every state carries a glyph as well as its token: a state that renders like another is the D27 defect. */
const GLYPH: Record<RowState, string> = {
  pending: 'circle', approved: 'check', rejected: 'close', escalated: 'arrow-up', 'on-hold': 'pause',
};

const TOKEN: Record<RowState, string> = {
  pending: 'state-pending', approved: 'state-approved', rejected: 'state-rejected',
  escalated: 'state-escalated', 'on-hold': 'state-on-hold',
};

/** The state's own word, through its message key when the vocabulary names one.
 * @param t - Translator function.
 * @param state - Row state value.
 * @returns Display word for the state.
 */
function stateWord(t: (k: string) => string, state: RowState): string {
  const key = state === 'on-hold' ? 'onHold' : state;
  if (t(key) !== key) return t(key);
  const s = state.replace(/[-_]+/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** The exact instant, for a `title` where the visible cell carries only the day.
 * @param locale - Locale used for formatting.
 * @param iso - ISO timestamp string.
 * @returns Formatted date and time.
 */
const instantOf = (locale: string, iso: string): string =>
  new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' }).format(Date.parse(iso));

/** A day on its own; the clock rides on the title.
 * @param locale - Locale used for formatting.
 * @param iso - ISO timestamp string.
 * @returns Formatted short date.
 */
const dayOf = (locale: string, iso: string): string =>
  new Intl.DateTimeFormat(locale, { dateStyle: 'short' }).format(Date.parse(iso));

/**
 * The row is a STATIC listitem: `role="listitem"` is not an operable role, so nothing a pointer or a key
 * can reach lives here. Its one interactive surface is the `row-trigger` button beside it, and the row's
 * own `min-h` is the floor every state shares -- a state never decides how tall a row is.
 */
const ROW =
  'relative flex w-full min-h-[var(--component-field-height)] flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-card p-3 text-body text-text-body ' +
  'motion-safe:transition-[transform,box-shadow,translate,background-color] motion-safe:duration-fast motion-safe:ease-standard';
/** The leading line wraps below `sm`: a name crushed to three characters by its own action is not a name. */
const LEAD = 'flex min-h-[var(--component-field-height)] flex-wrap items-center gap-2';
const ACTOR = 'flex w-full min-w-0 items-center gap-2 sm:w-auto sm:flex-1';
const AVATAR = 'inline-flex shrink-0';
const CELL = 'flex min-h-[calc(var(--type-caption-line-height)*var(--type-caption-size))] min-w-0 items-center gap-1';
const LABEL = 'whitespace-nowrap text-text-muted';

const ROOT =
  'flex w-full flex-col gap-2 rounded-lg border-[length:var(--border-width-hairline)] border-border-strong bg-surface-raised p-4 shadow-md';

export const ApproverList = forwardRef<HTMLDivElement, ApproverListProps>(function ApproverList(
  { approvers, currentApproverId = null, order = 'parallel', summary = true, onNudge, onRetry, onApproverSelect, status, now, className, ...rest },
  ref,
) {
  const t = translatorFor('approver-list');
  const props = { approvers, currentApproverId, order, summary, onNudge, status, now: now ?? Date.now() } as unknown as ALProps;
  const { attrs, env, states, dispatch } = useCore(core, props, (emit) => {
    if (emit.name === 'onApproverSelect') onApproverSelect?.(emit.payload as Actor);
    if (emit.name === 'onNudge') onNudge?.(emit.payload as Actor);
  });

  const rows = deriveRows(props);
  const totals = summaryOf(props);
  const loading = states.includes('loading');
  // loading, empty and error are whole-list states that stand in place of the rows.
  const wholeList = loading || states.includes('empty') || states.includes('error');
  const locale = viewLocale();

  return (
    <div
      {...rest}
      ref={ref}
      {...attrs.root}
      data-ui="approver-list"
      data-part="root"
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      {/* The header keeps its place in every state and carries role="presentation". */}
      <header
        data-part="header"
        {...attrs.header}
        role="presentation"
        className="truncate text-heading font-semibold text-text-heading"
      >
        {t('title')}
      </header>

      {/* summary: the blockers are named here, not implied by colour. */}
      <p
        data-part="summary"
        {...attrs.summary}
        aria-live="polite"
        aria-atomic="true"
        key={totals.approved}
        className="break-words text-caption text-text-muted ds-save-pop"
      >
        {summaryText(t, totals)}
      </p>

      {/* EmptyState and ErrorState draw these frames; attrs carry hidden. */}
      <div data-part="empty" {...attrs.empty}>
        <EmptyState title={t('empty')} />
      </div>

      <div data-part="error" {...attrs.error}>
        <ErrorState message={t('error')} retryPart="retry" onRetry={onRetry} />
      </div>

      {/* Skeleton draws the placeholder, one bone per reserved row. */}
      {loading ? (
        <div className="flex flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} variant="line" data-part="skeleton" {...attrs.skeleton} className="flex min-h-[var(--component-field-height)] w-full flex-col justify-center gap-2 rounded-md bg-surface-sunken p-3 ds-pulse" />
          ))}
        </div>
      ) : null}

      {/* The list owns the list role; header, summary and states stand outside it. */}
      <div
        {...attrs.list}
        data-part="list"
        className={wholeList ? 'hidden' : 'flex flex-col gap-2'}
      >
      {wholeList ? null : rows.map((row, index) => {
        const parts = rowAttrs(props, env, row.id);
        const ink = `var(--color-${TOKEN[row.state]})`;
        const showControl = parts.control.hidden !== true;
        // A past due date reads as its day; a future one reads as time left.
        const delta = row.dueAt ? Date.parse(row.dueAt) - props.now : 0;
        const deadlineText = row.dueAt ? (delta < 0 ? dayOf(locale, row.dueAt) : relativeDuration(locale, delta)) : '';
        const decidedText = row.decidedAt ? dayOf(locale, row.decidedAt) : '';
        const overdueText = row.overdue && row.dueAt
          ? t('overdue', { elapsed: relativeDuration(locale, props.now - Date.parse(row.dueAt)) })
          : '';
        // The row label names the trigger with state, blocking and deadlines.
        const rowLabel = [
          row.actor.name,
          stateWord(t, row.state),
          row.blocking ? t('blocking') : '',
          overdueText,
          deadlineText ? `${t('deadline')} ${deadlineText}` : '',
          decidedText ? `${t('decided')} ${decidedText}` : '',
        ].filter(Boolean).join(', ');
        return (
          <div
            key={`${row.id}-${index}`}
            data-part="row"
            {...parts.row}
            style={{ '--i': Math.min(index, 8) } as CSSProperties}
            className={[
              ROW,
              'group ds-row-enter [animation-delay:calc(var(--i)*var(--stagger-step))]',
              row.disabled ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-surface-hover active:bg-surface-hover',
              // The current row has a leading bar plus tint; the bar overlays border.
              row.current
                ? "font-medium before:absolute before:inset-y-0 before:start-0 before:w-[length:var(--component-nav-row-current-bar)] before:rounded-s-md before:bg-surface-accent before:content-['']"
                : '',
            ].filter(Boolean).join(' ')}
          >
            {/* The actor and verdict form the row's one operable surface. */}
            <div className={LEAD}>
              <Button
                bare
                data-part="row-trigger"
                {...parts['row-trigger']}
                aria-label={rowLabel}
                /* A disabled row keeps its place and leaves the tab order. */
                tabIndex={row.disabled ? -1 : 0}
                className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-start"
                onActivate={() => { if (!row.disabled) dispatch({ type: 'select', id: row.id }); }}
                onFocus={(event) => {
                  if (event.target === event.currentTarget && !row.disabled) dispatch({ type: 'focus', target: { type: 'select', id: row.id } });
                }}
                onBlur={(event) => { if (event.target === event.currentTarget) dispatch({ type: 'blur' }); }}
              >
                <span data-part="actor" className={ACTOR} title={row.actor.name}>
                  {/* The row names the actor, so the avatar drawing is decoration. */}
                  <span aria-hidden="true" style={{ '--i': Math.min(index, 8) } as CSSProperties} className={`${AVATAR} ds-flag-pop [animation-delay:calc(var(--i)*var(--stagger-step))]`}>
                    <Avatar size="sm" name={row.actor.name} src={row.actor.avatar} />
                  </span>
                  {/* The name truncates first; the action never does. */}
                  <span className="min-w-0 truncate">{row.actor.name}</span>
                </span>
                {/* The verdict carries a glyph and word, not the token alone. */}
                <span key={row.state} data-part="verdict" className="ds-check-pop inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-caption font-medium" style={{ color: ink }}>
                  <Icon name={GLYPH[row.state]} size="sm" className="shrink-0" />
                  <span>{stateWord(t, row.state)}</span>
                </span>
              </Button>
              {/* A failed row keeps its place; nudge offered where possible. */}
              {showControl ? (
                <Button
                  variant="outline"
                  size="sm"
                  data-part="control"
                  {...parts.control}
                  className="min-w-[var(--component-field-height)] cursor-pointer  motion-safe:active:scale-[var(--motion-press-scale)] motion-safe:transition-[transform,scale,translate] motion-safe:duration-aggressive motion-safe:ease-standard"
                  onActivate={() => dispatch({ type: 'nudge', id: row.id })}
                >
                  <Icon name="send" size="sm" data-icon className="shrink-0" />
                  {t('nudge')}
                </Button>
              ) : null}
            </div>

            {/* A cell draws only when the row carries a value for it. */}
            {/* Disabled dimming rides on the control, never on this text. */}
            <div className="grid grid-cols-1 gap-x-4 gap-y-1 text-caption sm:grid-cols-2 ds-field-enter [animation-duration:var(--duration-aggressive)] [animation-delay:calc(var(--i)*var(--stagger-step))] [animation-timing-function:var(--easing-standard)]">
              <span className={CELL}>
                <span data-part="field-label" hidden={!deadlineText} className={LABEL}>{t('deadline')}</span>
                <time data-part="deadline" {...parts.deadline} dateTime={row.dueAt ?? undefined} title={row.dueAt ? instantOf(locale, row.dueAt) : undefined} className="whitespace-nowrap">
                  {deadlineText}
                </time>
              </span>
              {/* step-marker exists only for a sequential set. */}
              {row.turn === null ? null : (
                <span className={CELL}>
                  <span data-part="field-label" className={LABEL}>{t('step')}</span>
                  <span data-part="step-marker" {...parts['step-marker']} className="whitespace-nowrap">{String(row.turn)}</span>
                </span>
              )}
              {/* The blocker is named in words as well as marked. */}
              {row.blocking && row.state === 'pending' ? (
                <span className={CELL}>
                  <span data-part="indicator" {...parts.indicator} className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-state-pending">
                    <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-current ds-approver-pulse group-focus-within:[animation-play-state:paused]" />
                    <span>{t('blocking')}</span>
                  </span>
                </span>
              ) : null}
              {/* overdue carries the elapsed time in words beside the deadline. */}
              {overdueText ? (
                <span className={CELL}>
                  <span data-part="overdue" {...parts.overdue} className="whitespace-nowrap font-medium text-state-overdue">{overdueText}</span>
                </span>
              ) : null}
              {/* The decision is a labelled day, distinct from the deadline. */}
              <span className={CELL}>
                <span data-part="field-label" hidden={!decidedText} className={LABEL}>{t('decided')}</span>
                <time data-part="timestamp" {...parts.timestamp} dateTime={row.decidedAt ?? undefined} title={row.decidedAt ? instantOf(locale, row.decidedAt) : undefined} className="whitespace-nowrap">
                  {decidedText}
                </time>
              </span>
            </div>
          </div>
        );
      })}
      </div>
    </div>
  );
});
