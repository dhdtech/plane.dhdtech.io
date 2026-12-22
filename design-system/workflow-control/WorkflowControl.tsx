/**
 * WorkflowControl component: lifecycle chip, transition controls, and rationale panel.
 */
import { forwardRef, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type HTMLAttributes } from 'react';
import { Button, type ButtonProps } from '../button/Button';
import { Divider, type DividerProps } from '../divider/Divider';
import { Icon } from '../icon/Icon';
import { InputTextarea, type InputTextareaProps } from '../input-textarea/InputTextarea';
import { Label, type LabelProps } from '../label/Label';
import { Popover } from '../popover/Popover';
import { Skeleton } from '../skeleton/Skeleton';
import { Spinner } from '../spinner/Spinner';
import { translatorFor } from '../messages';
import { formatInstant, viewLocale } from '../core/_shared/date/relative';
import { lifecycleGlyph, lifecycleInk, lifecycleWord } from '../core/_shared/state/lifecycle';
import type { RecordRef, Transition } from '../types';
import {
  controlAttrs, core, historyRows, openPanel, remaining, type HistoryEntry, type WTransition, type WCProps,
} from '../core/workflow-control/core';
import { breakpointValue, useCore, useMediaQuery } from '../core/_kit/use-core';

export interface WorkflowControlProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onSubmit'> {
  record: RecordRef;
  state: string;
  transitions: readonly Transition[];
  rationaleMinLength?: number;
  history?: readonly HistoryEntry[] | null;
  saving?: boolean;
  error?: string | null;
  /**
   * The states the core cannot derive from the record -- `loading` while the transition set is unknown and
   * `succeeded`/`failed` when the page reports the last move's outcome. The kit's `Host` channel.
   */
  status?: readonly string[];
  onTransition?: (transition: Transition) => void;
  onSubmit?: (payload: { transition: Transition; rationale: string }) => void;
  onCancel?: () => void;
}

/** The mark a decided history row carries -- §27's pack by name, never a glyph imported beside it. */
const MARK: Record<string, string> = { succeeded: 'circle-check', failed: 'circle-x' };

/**
 * The frame. It is §42's and §51's own bar -- the same radius, border, opaque surface, shadow and padding --
 * so a record page reads as one system. `bg-surface-raised` is OPAQUE and that is deliberate: a translucent
 * root puts every declared pair at the mercy of what scrolls under it, and `backdrop-filter` also makes the
 * element the containing block for every `position: fixed` descendant -- which is exactly what the composed
 * `Popover`'s sheet is, so a blurred root pinned the phone sheet to the toolbar instead of the viewport.
 * Both were measured on §42 and removed there for the same two reasons.
 */
const ROOT = 'flex w-full flex-col gap-2 rounded-lg border-[length:var(--border-width-hairline)] border-border-strong bg-surface-raised p-4 shadow-sm ds-suspends';

/** The lifecycle chip: §42's box, §42's word, §42's ink -- one vocabulary, two components. */
const PILL =
  'inline-flex min-h-[var(--component-field-height)] items-center gap-2 rounded-[var(--component-badge-radius)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-card px-3';

/** §42's own move control, character for character: the two toolbars are the same toolbar. */
const CONTROL =
  'inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 cursor-pointer ' +
  'items-center justify-center gap-2 rounded-md px-3 text-caption font-medium aria-disabled:opacity-[var(--opacity-disabled)] motion-safe:transition-transform motion-safe:duration-fast motion-safe:ease-standard motion-safe:active:scale-[var(--motion-press-scale)]';

/** The rationale panel's frame: a card inside the bar, never a second bar. */
const PANEL = 'flex w-full flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-card p-4';

/** The composed parts: every move is §12's Button -- the commit is §12's Button too -- and the rationale
 *  box is §10's InputTextarea under §5's Label. The overflow is §34's Popover, which brings its own
 *  `trigger`, its placement, its sheet, its scroll lock and focus return. */
const CONTROL_PART = { 'data-part': 'control' } as ButtonProps;
const COMMIT_PART = { 'data-part': 'control' } as ButtonProps;
const FIELD_PART = { 'data-part': 'field' } as InputTextareaProps;
const FIELD_LABEL_PART = { 'data-part': 'field-label' } as LabelProps;
const SEPARATOR_PART = { 'data-part': 'separator' } as DividerProps;

/**
 * An instant, in the reader's own locale -- never the raw ISO string, which is a machine's reading.
 *
 * @param locale - Locale tag for formatting.
 * @param iso - ISO instant string.
 * @returns Formatted instant, or null when unparseable.
 */
const instant = (locale: string, iso: string | null | undefined): string | null => {
  const ms = iso ? Date.parse(iso) : Number.NaN;
  return Number.isFinite(ms) ? formatInstant(locale, ms) : null;
};

export const WorkflowControl = forwardRef<HTMLDivElement, WorkflowControlProps>(function WorkflowControl(
  {
    record, state, transitions, rationaleMinLength, history = null, saving = false, error = null, status,
    onTransition, onSubmit, onCancel, className, ...rest
  },
  ref,
) {
  const t = translatorFor('workflow-control');
  /** The composed §10 field's own copy: this catalogue declares no `required` of its own (§45's rule). */
  const fieldT = translatorFor('input-textarea');
  const locale = viewLocale();
  const props = { record, state, transitions, rationaleMinLength, history, saving, error, status } as unknown as WCProps;
  const { attrs, env, state: ui, states, dispatch, press } = useCore(core, props, (emit) => {
    if (emit.name === 'onTransition') onTransition?.(emit.payload as Transition);
    if (emit.name === 'onSubmit') onSubmit?.(emit.payload as { transition: Transition; rationale: string });
    if (emit.name === 'onCancel') onCancel?.();
  });

  // §43: toolbars are two trees; a hidden copy is still keyboard reachable.
  const wide = useMediaQuery(`(min-width: ${breakpointValue('md', '768px')})`);
  const [sheet, setSheet] = useState(false);

  const panel = openPanel(ui, props);
  const reachable = transitions.filter((x) => x.from === state);
  const left = remaining(ui, props);
  const loading = states.includes('loading');
  const busy = states.includes('saving');
  const rows = historyRows(props);
  const last = rows.length - 1;

  const fieldRef = useRef<HTMLTextAreaElement | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const primaryRef = useRef<HTMLButtonElement | null>(null);

  /**
   * §43 (M12): on a phone the toolbar keeps ONE control at the full width, and "a primary label that still
   * does not fit the full-width control moves into the overflow sheet and the next one that fits becomes
   * primary". The measurement runs as a LAYOUT effect, so the frame in which the label overflows is never
   * painted -- and it is keyed to the record and the state, so a new move set is measured again.
   */
  const fitKey = `${record.id}::${state}::${reachable.map((x) => `${x.from}->${x.to}`).join('|')}`;
  const [fit, setFit] = useState<{ key: string; demoted: readonly string[] }>({ key: '', demoted: [] });
  const demoted = fit.key === fitKey ? fit.demoted : [];
  const candidate = reachable.find((x) => !demoted.includes(`${x.from}->${x.to}`));
  const primary = wide ? undefined : candidate;
  const folded = wide ? [] : reachable.filter((x) => x !== primary);

  useLayoutEffect(() => {
    if (wide || !candidate || loading) return;
    const el = primaryRef.current;
    if (!el || el.scrollWidth <= el.clientWidth + 1) return;
    const key = `${candidate.from}->${candidate.to}`;
    setFit((f) => {
      const list = f.key === fitKey ? f.demoted : [];
      return { key: fitKey, demoted: [...list, key] };
    });
  });

  // focus.entry: the rationale field of the panel a transition opened.
  useEffect(() => {
    if (panel) fieldRef.current?.focus();
  }, [panel]);

  // focus.return: the opener gets focus back, else the toolbar's first control.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !panel) {
      const back = opener.current?.isConnected ? opener.current : toolbarRef.current?.querySelector<HTMLElement>('button');
      back?.focus();
    }
    wasOpen.current = panel !== null;
  }, [panel]);

  /**
   * One move control. A reachable move whose `allowed` is false is disabled, never silently inert, and
   * carries its reason in the accessible description -- ONE channel: the reason is `sr-only` text the
   * control points at, never that text plus a duplicate `aria-description`. The wrapper is
   * `role="none"`: inside the sheet the moves are the panel's own children, and a generic element between
   * them and the panel is a role the panel may not hold.
   */
  const moveControl = (transition: WTransition, index: number, opts: { sheet?: boolean; primary?: boolean } = {}) => {
    const id = `${env.baseId}-blocked-${index}`;
    const why = transition.blockedReason ?? '';
    const key = `${transition.from}->${transition.to}`;
    const off = transition.allowed === false || saving;
    return (
      <span key={key} role="none" className="contents">
        <Button
          {...CONTROL_PART}
          ref={opts.primary ? primaryRef : undefined}
          {...(controlAttrs(ui, props, transition) as unknown as ButtonProps)}
          variant="outline"
          size="sm"
          aria-disabled={off ? 'true' : undefined}
          aria-describedby={transition.allowed === false && why ? id : undefined}
          className={[CONTROL, opts.sheet ? 'ds-list-enter w-full justify-start!' : '', opts.primary ? 'min-w-0 flex-1' : ''].filter(Boolean).join(' ')}
          style={opts.sheet ? ({ '--i': Math.min(index, 8) } as CSSProperties) : undefined}
          // Captured event holds the opener focus.return needs; activation dispatches.
          onClickCapture={(event) => {
            if (off) return;
            opener.current = event.currentTarget;
            setSheet(false);
          }}
          onActivate={() => {
            if (off) return;
            dispatch({ type: 'choose', transition });
          }}
        >
          {/* Whole text on one line; unlabelled moves use the cased state word. */}
          <span className="whitespace-nowrap">{transition.label ?? lifecycleWord(transition.to)}</span>
          {/* Active control shows the spinner while the move is in flight. */}
          {busy && ui.active === key ? (
            <Spinner size="sm" tone="current" className="shrink-0 text-state-running" />
          ) : null}
        </Button>
        {transition.allowed === false && why ? <span id={id} className="sr-only">{why}</span> : null}
      </span>
    );
  };

  return (
    <div
      {...rest}
      ref={ref}
      {...attrs.root}
      data-ui="workflow-control"
      data-part="root"
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      {/* Lead band: lifecycle chip outside the toolbar, then the moves. */}
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <span data-part="state" style={{ '--i': 0 } as CSSProperties} className={`ds-field-enter [animation-delay:calc(var(--i)*var(--stagger-step))] ${PILL}`}>
          <Icon
            key={state}
            name={lifecycleGlyph(state)}
            size="sm"
            aria-hidden="true"
            className="ds-flag-pop shrink-0"
            style={{ color: lifecycleInk(state) }}
          />
          <span className="whitespace-nowrap font-medium" style={{ color: lifecycleInk(state) }}>{lifecycleWord(state)}</span>
        </span>

        <div data-part="toolbar" {...attrs.toolbar} ref={toolbarRef} style={{ '--i': 1 } as CSSProperties} className="ds-field-enter [animation-fill-mode:backwards] [animation-delay:calc(var(--i)*var(--stagger-step))] flex min-w-0 flex-wrap items-center gap-2 md:ms-auto md:justify-end">
          {/* Loading shows inert Skeletons; no move can be aimed. */}
          {loading ? (
            <>
              <div data-part="skeleton" {...attrs.skeleton} style={{ '--i': 0 } as CSSProperties} className="ds-icon-travel-in [animation-delay:calc(var(--i)*var(--stagger-step))] flex h-[var(--component-field-height)] w-56 min-w-0 items-center">
                <Skeleton variant="line" />
              </div>
              <div data-part="skeleton" {...attrs.skeleton} style={{ '--i': 1 } as CSSProperties} className="ds-icon-travel-in [animation-delay:calc(var(--i)*var(--stagger-step))] flex h-[var(--component-field-height)] w-28 min-w-0 items-center">
                <Skeleton variant="line" />
              </div>
            </>
          ) : wide ? (
            reachable.map((transition, index) => moveControl(transition, index))
          ) : (
            <>
              {primary ? moveControl(primary, 0, { primary: true }) : null}
              {/* Overflow uses Popover trigger, icon-only, named in heard words. */}
              {folded.length > 0 ? (
                <Popover
                  role="group"
                  aria-label={t('more')}
                  placement="bottom"
                  open={sheet}
                  onOpenChange={setSheet}
                >
                  <span className="inline-flex min-h-[var(--component-field-height)] items-center gap-2">
                    <Icon name="more-horizontal" size="sm" aria-hidden="true" className="shrink-0" />
                    <span className="sr-only">{t('more')}</span>
                  </span>
                  {folded.map((transition, index) => moveControl(transition, index + 1, { sheet: true }))}
                </Popover>
              ) : null}
            </>
          )}
        </div>
      </div>

      {/* Panel is a persistent region, not a Popover, so it stays in the frame. */}
      <div
        data-part="panel"
        {...attrs.panel}
        className={PANEL}
        onKeyDown={(event) => { if (event.key === 'Escape') press('Escape'); }}
      >
        {/* Label is visible; textarea is named by aria-label (WCAG 2.5.3). */}
        <Label {...FIELD_LABEL_PART} {...(attrs['field-label'] as unknown as LabelProps)} className="text-caption font-medium text-text-heading">
          {t('rationale')}
        </Label>
        <InputTextarea
          {...FIELD_PART}
          {...(attrs.field as unknown as InputTextareaProps)}
          ref={fieldRef}
          rows={3}
          enterKeyHint="enter"
          aria-label={t('rationale')}
          // Refusal passes via error prop; required is omitted to avoid a stray marker.
          error={ui.tried && left > 0 ? fieldT('required') : null}
          // Refusal uses primitive's error line; otherwise the field uses the count.
          aria-describedby={ui.tried ? undefined : `${env.baseId}-helper`}
          className="w-full! min-h-[var(--component-field-height)]"
          value={ui.rationale}
          onChange={(text) => dispatch({ type: 'type', text })}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) { event.preventDefault(); press('Mod+Enter'); }
          }}
        />
        {/* Helper id stays in every frame; its aria-live states the count once. */}
        <span key={left} data-part="helper" {...attrs.helper} id={`${env.baseId}-helper`} className="ds-flag-pop whitespace-nowrap text-caption text-text-muted">
          {left > 0 ? t('remaining', { count: left }) : ''}
        </span>
        {/* Commit is secondary Button; raised surface over accent failed contrast. */}
        <Button
          {...COMMIT_PART}
          {...(attrs.commit as unknown as ButtonProps)}
          variant="secondary"
          size="sm"
          className={[CONTROL, 'w-fit'].join(' ')}
          onActivate={() => dispatch({ type: 'submit' })}
        >
          {busy ? <Spinner size="sm" tone="current" className="shrink-0" /> : null}
          <span className="whitespace-nowrap">{t('confirm')}</span>
        </Button>
        <Divider {...SEPARATOR_PART} />
      </div>

      {/* Error sits below toolbar; glyph and words carry signal, not tone alone. */}
      <div data-part="error" {...attrs.error} className="flex items-start gap-1 break-words text-caption text-error">
        {error ? (
          <>
            <Icon name="circle-alert" size="sm" aria-hidden="true" className="shrink-0" style={{ marginTop: 'calc((1lh - var(--icon-size-sm)) / 2)' }} />
            <span key={error} className="ds-field-shake min-w-0">{error}</span>
          </>
        ) : null}
      </div>

      {/* History rows: newest last, last carries outcome mark; each has its reason. */}
      {rows.length > 0 ? (
        <>
          <Divider {...SEPARATOR_PART} />
          <ul className="flex flex-col gap-2">
            {rows.map((row, index) => {
              const mark = index === last && status?.includes('succeeded') ? 'succeeded'
                : index === last && status?.includes('failed') ? 'failed' : null;
              const when = instant(locale, row.at);
              return (
                <li key={`${row.from}->${row.to}-${row.at ?? index}`} data-part="row" data-text="wrap" style={{ '--i': Math.min(index, 8) } as CSSProperties} className="ds-list-enter  flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-text-body">
                  {/* Actor ellipsises in the row; title keeps the full name. */}
                  <span data-part="actor" className="max-w-full min-w-0 truncate" title={row.actor?.name ?? undefined}>{row.actor?.name ?? ''}</span>
                  {when ? (
                    <time data-part="timestamp" dateTime={row.at!} className="whitespace-nowrap text-text-muted">{when}</time>
                  ) : null}
                  <span className="min-w-[6rem] flex-1 break-words">{row.label ?? lifecycleWord(row.to)}</span>
                  <span data-part="badge" className="inline-flex items-center gap-1 whitespace-nowrap font-medium" style={{ color: mark ? `var(--color-state-${mark})` : undefined }}>
                    {mark ? <Icon name={MARK[mark]!} size="sm" aria-hidden="true" className="ds-flag-pop shrink-0" /> : null}
                    {mark ? t(mark) : ''}
                  </span>
                  {/* Rationale takes its own line so it never squeezes the row. */}
                  {row.rationale ? <span className="min-w-0 basis-full break-words text-text-muted">{row.rationale}</span> : null}
                  {/* Failed move retries beside the mark, not in place of it. */}
                  {mark === 'failed' ? (
                    <Button
                      {...CONTROL_PART}
                      variant="outline"
                      size="sm"
                      className={[CONTROL, 'w-fit'].join(' ')}
                      onActivate={() => dispatch({ type: 'choose', transition: row as WTransition })}
                    >
                      <Icon name="rotate-ccw" size="sm" aria-hidden="true" className="shrink-0" data-icon />
                      <span className="whitespace-nowrap">{t('retry')}</span>
                    </Button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </>
      ) : null}

      {/* Running indicator: multiplicity one, hidden when idle. */}
      <span data-part="indicator" {...attrs.indicator} className="inline-flex items-center gap-2 whitespace-nowrap text-caption text-state-running">
        {busy ? (
          <>
            <Spinner size="sm" tone="current" className="shrink-0" />
            <span>{t('saving')}</span>
          </>
        ) : null}
      </span>
    </div>
  );
});
