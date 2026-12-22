/** Record header bar with identity, facts, lifecycle, owner, deadline and move controls. */
import { forwardRef, type CSSProperties, type HTMLAttributes } from 'react';
import { Button, type ButtonProps } from '../button/Button';
import { Icon } from '../icon/Icon';
import { Popover } from '../popover/Popover';
import { Skeleton } from '../skeleton/Skeleton';
import { translatorFor } from '../messages';
import type { Actor, Option, RecordAttribute, RecordRef, SlaSpec, Transition } from '../types';
import {
  assignmentCandidates, controlAttrs, core, slaState, toolbarControls, visibleAttributes, type RHProps,
} from '../core/record-header/core';
import { breakpointValue, useCore, useMediaQuery } from '../core/_kit/use-core';
import { formatInstant, relativeDuration, viewLocale } from '../core/_shared/date/relative';
import { lifecycleGlyph, lifecycleInk, lifecycleWord } from '../core/_shared/state/lifecycle';

export interface RecordHeaderProps extends Omit<HTMLAttributes<HTMLElement>, 'onChange'> {
  record: RecordRef;
  state: string;
  transitions?: readonly Transition[];
  owner?: Actor | null;
  deadline?: SlaSpec | null;
  attributes?: readonly RecordAttribute[] | null;
  /** Who the record may be assigned TO. Unset, the owner control offers only the actor already on the
   *  record -- which is a read, and reads as one. */
  assignees?: readonly Actor[] | null;
  /** When the record last changed. Unset, the `timestamp` part keeps its box and says nothing rather
   *  than the binding inventing an instant. */
  updatedAt?: string | null;
  dirty?: boolean;
  loading?: boolean;
  onTransition?: (transition: Transition) => void;
  onAssign?: (actor: Actor) => void;
}

/** A summary attribute as text: a select reads its option's label, a date its locale form.
 *
 * @param a - The attribute definition.
 * @param locale - The locale tag.
 * @returns The display text.
 */
function attributeText(a: RecordAttribute, locale: string): string {
  const v = a.current;
  if (a.type === 'select') return (a.options ?? []).find((o: Option) => o.value === String(v))?.label ?? String(v ?? '');
  if ((a.type === 'date' || a.type === 'datetime') && typeof v === 'string' && Number.isFinite(Date.parse(v))) {
    return new Intl.DateTimeFormat(locale, a.type === 'date'
      ? { dateStyle: 'medium' }
      : { dateStyle: 'medium', timeStyle: 'short' }).format(Date.parse(v));
  }
  return String(v ?? '');
}

/**
 * The bar's shape. It is a COLUMN of two bands at every width -- the identity above, the facts below --
 * and never a single row: a bar that holds a title, four attributes, a state, an owner, a deadline and
 * three actions cannot hold them on one line at 768 without painting the title outside its own border
 * (measured: `scrollHeight` 117 against a 56 px box, the toolbar 36 px below the bar). The moves ride
 * the identity band from md up and trail the facts band on a phone.
 * `min-h` is a FLOOR, not a height: the facts band wraps when the data is wider than the bar, so a
 * longer attribute makes the bar taller and never makes it clip.
 *
 * `bg-surface-raised` is OPAQUE, and that is deliberate. A translucent sticky bar puts the title's
 * contrast at the mercy of what scrolls under it, and `backdrop-filter` also makes the element the
 * containing block for every `position: fixed` descendant -- which is exactly what the composed
 * `Popover` panels are, so a blurred root pinned both of them to the bar instead of the viewport.
 */
const ROOT = [
  'relative flex w-full flex-col gap-2 rounded-lg border-[length:var(--border-width-hairline)] border-border-strong bg-surface-raised p-4 shadow-sm',
  'md:min-h-[var(--component-record-header-height)] md:py-2',
].join(' ');

/** The band that holds the facts and the moves. It wraps; it never shrinks a fact to nothing. */
const BAND = 'flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2';

/** §42: the summary, state, owner and deadline render a `skeleton` at their own geometry while the
 *  record is unknown -- one declared part per placeholder, drawn by §18's own `Skeleton`. */
const SKELETON = 'block';

/** One fact's frame: the same box whether it holds a value, a word or a placeholder. */
const PILL = 'inline-flex min-h-[var(--component-field-height)] items-center gap-2 rounded-[var(--component-badge-radius)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-card px-3';

/** A move control. The variant supplies the surface; this carries only the size and the shape both
 *  variants share, so switching a move between `ghost` and `primary` changes no geometry. The floor is
 *  `component.field.height`: `component.button.height.sm` reads 32px, and a control a thumb has to hit
 *  is 44 whatever the button scale says. A BLOCKED move is dimmed: `aria-disabled` alone left it at
 *  opacity 1, in the same ink as the enabled move beside it (measured), so the only signal was the
 *  cursor -- which a touch screen does not have. */
const CONTROL =
  'inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 cursor-pointer ' +
  'items-center justify-center gap-2 rounded-md px-3 text-caption font-medium aria-disabled:opacity-[var(--opacity-disabled)]';

/** The composed parts: every control is §12's Button. */
const CONTROL_PART = { 'data-part': 'control' } as ButtonProps;

export const RecordHeader = forwardRef<HTMLElement, RecordHeaderProps>(function RecordHeader(
  {
    record, state, transitions = [], owner = null, deadline = null, attributes = null, assignees = null,
    updatedAt = null, dirty = false, loading = false, onTransition, onAssign, className, ...rest
  },
  ref,
) {
  const t = translatorFor('record-header');
  const props = {
    record, state, transitions, owner, deadline, attributes, assignees, updatedAt, dirty, loading, now: Date.now(),
  } as unknown as RHProps;
  const { attrs, env, dispatch } = useCore(core, props, (emit) => {
    if (emit.name === 'onTransition') onTransition?.(emit.payload as Transition);
    if (emit.name === 'onAssign') onAssign?.(emit.payload as Actor);
  });

  // Phone folds moves behind a menu; md+ shows controls inline, one tree.
  const wide = useMediaQuery(`(min-width: ${breakpointValue('md', '768px')})`);
  const controls = toolbarControls(props);
  const shown = visibleAttributes(props);
  const candidates = assignmentCandidates(props);
  const sla = slaState(deadline, props.now);
  const ink = lifecycleInk(state);
  const glyph = lifecycleGlyph(state);
  const locale = viewLocale();
  const blocked = (transition: Transition): boolean => (transition as { allowed?: boolean }).allowed === false;
  const reason = (transition: Transition): string => (transition as { blockedReason?: string | null }).blockedReason ?? '';
  // The phone's inline move is the first allowed; order is the caller's.
  const primary = controls.find((x) => !blocked(x)) ?? controls[0];
  const folded = controls.filter((x) => x !== primary);

  /**
   * One move control. A reachable control whose `allowed` is false renders disabled with its
   * `blockedReason` in the accessible description -- never hidden, never a silent no-op. The reason
   * sits BESIDE the control, so it never joins the control's own name.
   */
  const moveControl = (
    transition: Transition,
    index: number,
    variant: ButtonProps['variant'] = 'outline',
    sheet = false,
  ) => {
    const id = `${env.baseId}-blocked-${index}`;
    const why = reason(transition);
    const off = blocked(transition);
    return (
      <span key={`${transition.from}->${transition.to}`} role="none" className="contents">
        <Button
          {...CONTROL_PART}
          type="button"
          {...(controlAttrs(props, transition) as unknown as ButtonProps)}
          aria-disabled={off ? 'true' : undefined}
          aria-describedby={off && why ? id : undefined}
          variant={variant}
          size="sm"
          className={[CONTROL, 'motion-safe:active:scale-[var(--motion-press-scale)] motion-safe:transition-transform', sheet ? 'w-full justify-start!' : ''].filter(Boolean).join(' ')}
          onActivate={() => { if (!off) dispatch({ type: 'transition', transition }); }}
        >
          {/* text: whole -- one line, in full, never wrapped or ellipsised. */}
          <span className="whitespace-nowrap">{transition.label ?? transition.to}</span>
        </Button>
        {off && why ? <span id={id} className="text-caption text-text-muted">{why}</span> : null}
      </span>
    );
  };

  /**
   * The toolbar, rendered ONCE -- above the facts on a phone, trailing them from md up. It is not drawn
   * twice and half-hidden: `wide` picks the tree, so the DOM holds one toolbar and one set of controls.
   */
  const toolbar = () => (
    <div
      data-part="toolbar"
      {...attrs.toolbar}
      className="flex min-w-0 flex-wrap items-center gap-2 md:shrink-0 md:justify-end"
    >
      {attrs.toolbar.hidden ? null : wide ? (
        /* Page order is priority: first reachable move primary, rest outline. */
        controls.map((transition, index) => moveControl(transition, index, transition === primary ? 'primary' : 'outline'))
      ) : (
        <>
          {moveControl(primary!, 0, 'primary')}
          {folded.length > 0 ? (
            <Popover role="group" aria-label={t('actions')} placement="bottom">
              <span className="inline-flex items-center gap-2">
                <Icon name="more-horizontal" size="sm" aria-hidden="true" className="shrink-0" />
                <span className="whitespace-nowrap">{t('actions')}</span>
              </span>
              {/* Sheet rows are full width, starting at the leading edge. */}
              {folded.map((transition, index) => moveControl(transition, index + 1, 'ghost', true))}
            </Popover>
          ) : null}
        </>
      )}
    </div>
  );

  return (
    <header
      {...rest}
      ref={ref}
      {...attrs.root}
      data-ui="record-header"
      data-part="root"
      className={[ROOT, 'ds-suspends', className].filter(Boolean).join(' ')}
    >
      {/* Row 1 -- the identity, with the moves on its trailing edge from md up. */}
      <div className="flex min-w-0 flex-col gap-2 md:flex-row md:items-center md:gap-4">
        <div data-part="summary" {...attrs.summary} className="min-w-0 text-heading font-semibold text-text-heading md:flex-1">
          {/* The title names the record in every frame, skeleton included. */}
          <span className={loading ? 'sr-only' : 'hidden'}>{record.label}</span>
          {loading ? (
            <span {...attrs.skeleton} className={SKELETON + ' w-2/3'}>
              <Skeleton variant="line" />
            </span>
          ) : (
            // One line with ellipsis; full title in name and tooltip.
            <span className="block truncate" title={record.label} aria-label={record.label}>{record.label}</span>
          )}
        </div>

        {toolbar()}
      </div>

      {/* Row 2 -- the facts. */}
      <div className={BAND}>
        {/* 2 px rule: a 1 px pseudo-border antialiases to half colour. */}
        <hr data-part="separator" aria-hidden="true" className="m-0 h-0.5 w-full shrink-0 basis-full border-0 bg-border-default md:hidden" />

        {/* Lifecycle: role and name come from the core; never wrapped or cut. */}
        <span data-part="state" {...attrs.state} className={`${PILL} ds-flag-pop`}>
          {loading ? (
            <span {...attrs.skeleton} className={SKELETON + ' w-6'}>
              <Skeleton variant="line" />
            </span>
          ) : (
            <>
              <Icon name={glyph} size="sm" aria-hidden="true" className="shrink-0" style={{ color: ink }} />
              <span className="whitespace-nowrap font-medium" style={{ color: ink }}>{lifecycleWord(state)}</span>
            </>
          )}
        </span>

        {/* Owner wraps Popover; no popover while loading, so no nameless trigger. */}
        {loading ? (
          <span data-part="actor" {...attrs.actor} className="inline-flex min-h-[var(--component-field-height)] items-center gap-2">
            <span {...attrs.skeleton} className={SKELETON + ' w-6'}>
              <Skeleton variant="line" />
            </span>
            {/* `unassigned` is declared `one`: present in every frame, hidden here. */}
            <span data-part="unassigned" {...attrs.unassigned} hidden />
          </span>
        ) : candidates.length > 0 ? (
          <span data-part="actor" className="inline-flex min-w-0">
            {/* Named group: Popover puts aria-label on root and panel. */}
            <Popover role="group" aria-label={t('owner')} placement="bottom">
              <span className="inline-flex min-w-0 items-center gap-2">
                <Icon name={owner ? 'user' : 'circle-plus'} size="sm" aria-hidden="true" className="shrink-0 text-text-muted" />
                <span data-part="unassigned" {...attrs.unassigned} className="whitespace-nowrap">{t('unassigned')}</span>
                {owner ? <span className="min-w-0 truncate">{owner.name}</span> : null}
                <Icon name="chevron-down" size="sm" aria-hidden="true" className="shrink-0 text-text-muted" />
              </span>
              {candidates.map((actor) => {
                const current = owner !== null && owner.id === actor.id;
                return (
                  <Button
                    key={actor.id}
                    {...CONTROL_PART}
                    type="button"
                    variant="ghost"
                    size="sm"
                    /* Every row states whether it holds the record. */
                    aria-pressed={current}
                    className={CONTROL + ' w-full justify-start!'}
                    onActivate={() => dispatch({ type: 'assign', actor })}
                  >
                    <span className="inline-flex min-w-0 items-center gap-2">
                      <Icon name={current ? 'check' : 'user'} size="sm" aria-hidden="true" className="shrink-0" />
                      <span className="min-w-0 truncate">{actor.name}</span>
                    </span>
                  </Button>
                );
              })}
            </Popover>
          </span>
        ) : (
          /* Nothing to assign: this part is a read, no chevron or popover. */
          <span data-part="actor" {...attrs.actor} className="inline-flex min-h-[var(--component-field-height)] items-center gap-2">
            <Icon name="user" size="sm" aria-hidden="true" className="shrink-0 text-text-muted" />
            <span data-part="unassigned" {...attrs.unassigned} className="whitespace-nowrap">{t('unassigned')}</span>
          </span>
        )}
        {/* Deadline: never ellipsised; sign comes from state word and glyph. */}
        <time
          data-part="deadline"
          {...attrs.deadline}
          className={[PILL, sla ? 'ds-deadline-pulse ds-suspends' : ''].filter(Boolean).join(' ')}
          style={{
            color: sla === 'overdue' ? 'var(--color-state-overdue)'
              : sla === 'at-risk' ? 'var(--color-state-at-risk)'
                : undefined,
          }}
        >
          {loading ? (
            <span {...attrs.skeleton} className={SKELETON + ' w-6'}>
              <Skeleton variant="line" />
            </span>
          ) : deadline ? (
            <>
              {sla ? <Icon name={sla === 'overdue' ? 'circle-alert' : 'triangle-alert'} size="sm" aria-hidden="true" className="shrink-0" /> : null}
              <span className="whitespace-nowrap">
                {relativeDuration(locale, Math.abs(Date.parse(deadline.breachedAt ?? deadline.dueAt) - props.now))}
              </span>
              <span className="sr-only">{formatInstant(locale, Date.parse(deadline.dueAt))}</span>
            </>
          ) : null}
        </time>

        {/* Last change timestamp; rendered only when updatedAt is set. */}
        <time data-part="timestamp" {...attrs.timestamp} className="inline-flex min-h-[var(--component-field-height)] items-center gap-1.5 whitespace-nowrap text-caption text-text-muted">
          {loading ? (
            <span {...attrs.skeleton} className={SKELETON + ' w-6'}>
              <Skeleton variant="line" />
            </span>
          ) : updatedAt ? (
            <>
              {/* Visible label disambiguates the change duration from the deadline. */}
              <span data-part="field-label" className="whitespace-nowrap">{t('updated')}</span>
              {relativeDuration(locale, Math.abs(Date.parse(updatedAt) - props.now))}
              <span className="sr-only">{formatInstant(locale, Date.parse(updatedAt))}</span>
            </>
          ) : null}
        </time>

        {/* Unsaved indicator: word and glyph, not colour alone; no Badge here. */}
        <span
          data-part="indicator"
          {...attrs.indicator}
          className="inline-flex min-h-[var(--component-field-height)] items-center gap-1.5 text-caption font-medium ds-unsaved-wobble ds-suspends"
          style={{ color: 'var(--color-state-dirty)' }}
        >
          <Icon name="circle-alert" size="sm" aria-hidden="true" className="shrink-0" />
          <span className="whitespace-nowrap">{t('unsaved')}</span>
        </span>

        {/* Attributes are elastic: pill value truncates, label is never cut. */}
        {!loading && shown.length > 0 ? (
          <span className="flex min-w-0 flex-wrap items-center gap-2 md:ms-auto md:justify-end">
            {shown.map((a, ai) => (
              <span key={a.key} className="inline-flex min-w-0 max-w-full items-center gap-1 rounded-[var(--component-badge-radius)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-card px-2 py-1 text-caption ds-flag-pop [animation-delay:calc(var(--i)*var(--stagger-step))]" style={{ '--i': Math.min(ai, 8) } as CSSProperties}>
                <span data-part="field-label" className="shrink-0 whitespace-nowrap text-text-muted">{a.label}</span>
                <span data-part="badge" className="min-w-0 truncate text-text-body" title={`${a.label}: ${attributeText(a, locale)}`} aria-label={`${a.label}: ${attributeText(a, locale)}`}>
                  {attributeText(a, locale)}
                </span>
              </span>
            ))}
          </span>
        ) : null}
      </div>
    </header>
  );
});
