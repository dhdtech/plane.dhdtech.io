/** Diff view comparing before and after versions, with modes, decisions and stale state. */
import { forwardRef, useCallback, useEffect, useRef, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type MutableRefObject, type ReactNode } from 'react';
import { Button, EmptyState, ErrorState, Icon, SegmentedControl, Skeleton } from '../index';
import type { SegmentedControlProps } from '../segmented-control/SegmentedControl';
import {
  core as diffCore, decisionOf, deltaSpans, effectiveMode, gapAttrs, isStale, lineAttrs, MARK, modeControl,
  rowId, rows as rowsOf,
  type Decision, type DiffChange, type DiffSide, type DVAction, type DVProps, type DVState, type Kind, type Mode, type Row,
} from '../core/diff-view/core';
import type { Attrs } from '../core/_kit/core';
import { useCore } from '../core/_kit/use-core';
import { translatorFor } from '../messages';

export interface DiffViewProps extends Omit<HTMLAttributes<HTMLElement>, 'id'> {
  id: string;
  before: DiffSide;
  after: DiffSide;
  changes: ReadonlyArray<DiffChange>;
  mode?: Mode;
  contextLines?: number;
  allowDecision?: boolean;
  wordLevel?: boolean;
  loading?: boolean;
  error?: string | null;
  currentVersion?: string | null;
  narrow?: boolean;
  onModeChange?: (mode: Mode) => void;
  onDecision?: (decision: { changeId: string; decision: 'accepted' | 'rejected' }) => void;
  onRetry?: () => void;
}

const MODES: ReadonlyArray<Mode> = ['inline', 'side-by-side'];

/** The composed `SegmentedControl` is the mode switch: it owns the roving tabindex, ArrowLeft/ArrowRight,
 *  Home/End and the narrow form. A hand-rolled pair of `role="radio"` buttons has none of that.
 *
 * @param t - The translation function.
 * @returns The mode options.
 */
const MODE_OPTIONS = (t: (key: string, vars?: Readonly<Record<string, string | number>>) => string) =>
  MODES.map((m) => ({ value: m, label: t(m === 'inline' ? 'inline' : 'sideBySide') }));

/** One line's own ink, from its token -- never a literal, and never the only signal: the gutter glyph and
 *  the screen-reader word carry the same fact. */
const TONE: Record<Kind, string> = {
  added: 'text-diff-added', removed: 'text-diff-removed', changed: 'text-diff-changed', unchanged: 'text-text-muted',
};
/** The same fact as a fill. `unchanged` is deliberately transparent: context is the absence of a change. */
const TINT: Record<Kind, string> = {
  added: 'bg-[color:color-mix(in_srgb,var(--color-diff-added)_calc(var(--opacity-tint)*100%),transparent)]', removed: 'bg-[color:color-mix(in_srgb,var(--color-diff-removed)_calc(var(--opacity-tint)*100%),transparent)]', changed: 'bg-[color:color-mix(in_srgb,var(--color-diff-changed)_calc(var(--opacity-tint)*100%),transparent)]', unchanged: 'bg-transparent',
};
/** Which half of a changed line a stacked row is: the before half wears the removed mark, the after half the
 *  added one. It names the half's KIND -- its glyph and its screen-reader word -- and never its INK. A changed
 *  line is ONE kind and wears ONE ink, `text-diff-changed`, in both frames: inline used to ink its halves with
 *  this map while side by side inked both panes `changed`, so toggling the mode repainted every changed line.
 *  The red/green pair is reserved for a line that really was removed or added. */
const HALF: Record<'before' | 'after', Kind> = { before: 'removed', after: 'added' };
/** The word a kind is announced by. `unchanged` carries none -- context is nothing that is not a difference. */
const WORD: Record<Kind, 'added' | 'removed' | 'changed' | null> = {
  added: 'added', removed: 'removed', changed: 'changed', unchanged: null,
};

/**
 * The frame. It is §42's and §51's own bar -- the same radius, border, surface, shadow and padding -- so a
 * record page reads as one system. `bg-surface-raised` is OPAQUE and that is deliberate: this contract's
 * own `contrastPair` is `color.diff.added on color.surface.raised` at 4.5:1, and a translucent root has
 * one contrast per backdrop that scrolls under it -- measured at 3.12:1 over a dark one, against 5.90:1 on
 * the declared surface. `backdrop-filter` additionally makes the element the containing block for every
 * `position: fixed` descendant.
 */
const ROOT = 'relative isolate flex w-full min-w-0 flex-col gap-3 rounded-lg border-[length:var(--border-width-hairline)] border-border-strong bg-surface-raised p-4 text-text-body shadow-sm';

/**
 * The root's scoped motion: the press kick only. The ambient opacity breath does NOT sit here: an
 * `opacity` on the frame multiplies onto every descendant, so the frame's own text composited at the
 * breath's low frame (0.85) and each muted value token fell under the 4.5:1 floor -- `text-text-muted`
 * measured 4.28, `diff-changed` 4.34, `diff-added` 4.18, against those tokens clearing 5.86 / 5.95 / 5.66
 * at rest. The breath is unchanged as an effect (same `ds-flag-breathe` keyframe, same `--duration-ambient`
 * rhythm, same 0.85<->1.0); it now rides the gutter's own mark glyph -- the decorative status mark the
 * fade was decorating, which carries no text and so can breathe without dimming a word.
 */

/** The row's floor: `component.diff.line.height`, the token this component declares for a diff LINE, in
 *  BOTH modes. It used to swap to `component.field.height` -- an INPUT field's token -- whenever
 *  `allowDecision` was on, which made the declared line height inert for the component's primary use. A
 *  row that carries the 44 px decision controls is taller than this floor on its own: the control
 *  container declares the control floor, and the row grows around it. */
const FLOOR = 'min-h-[var(--component-diff-line-height)]';

/** The room the value COLUMN keeps before it will let a row squeeze it. A monospace character measure, NOT
 *  a pixel: it tracks the type scale, so a re-skin that resizes the mono text moves the floor with it. It
 *  sits on the column (the flex item that wraps), not on the value inside it -- a floor on the inner node
 *  would overflow the column instead of making the row yield. Measured at 390 px with no floor: the column
 *  resolved to ~0 and `currency = "BRL"` stacked one character per line down a 20 px column.
 *  Capped at the row's own width: 24ch is 303 px once a reader raises the root font to 150 %, and an
 *  uncapped floor paints a 320 px frame 51 px wider than itself. At the cap the row moves the value to
 *  its own line, which is the same yield the floor asks for. */
const VALUE_MIN = 'min-w-[min(24ch,100%)]';

/** The vertical rule between two columns of one line: a real `hr`, 1 px, in the border token. It is NOT
 *  the `Divider` primitive: that is a horizontal BLOCK rule (`w-full h-[var(--size-6)]`, drawn by a
 *  `before:` pseudo-element) and this is a vertical INLINE one, so composing it took five `!` overrides
 *  that switched the primitive off entirely. It is decorative: the panes are named by the row's own
 *  gutter, and a screen reader does not need a "separator" between every pair of columns.  *
 *  gutter, and a screen reader does not need a "separator" between every pair of columns.
 * @returns The vertical rule element.
 */
const Rule = () => (
  <hr data-part="separator" aria-hidden="true" className="w-px shrink-0 self-stretch border-0 bg-border-default" />
);

/**
 * A value, with only the changed token spans highlighted -- a one-character edit never repaints the line.
 *
 * @param props - The value props.
 * @returns The rendered value.
 */
function Value({ text, spans, tone }: { text: string; spans: ReadonlyArray<{ from: number; to: number }>; tone: string }): ReactNode {
  const out: ReactNode[] = [];
  let at = 0;
  spans.forEach((s, i) => {
    const from = Math.max(at, Math.min(s.from, text.length));
    const to = Math.max(from, Math.min(s.to, text.length));
    if (from > at) out.push(<span key={`p${i}`}>{text.slice(at, from)}</span>);
    if (to > from) {
      out.push(
        // Underline is the non-colour signal; declare ink so mark is not UA marktext.
        <mark key={`m${i}`} data-part="delta" data-text="wrap" className="rounded-sm bg-[color:color-mix(in_srgb,var(--color-diff-changed)_calc(var(--opacity-tint-strong)*100%),transparent)] px-0.5 text-text-body underline decoration-current decoration-2 underline-offset-2">
          {text.slice(from, to)}
        </mark>,
      );
    }
    at = to;
  });
  if (at < text.length) out.push(<span key="tail">{text.slice(at)}</span>);
  return (
    <span
      data-part="value"
      data-text="wrap"
      className={`min-w-0 flex-1 break-words font-mono leading-[var(--component-diff-line-height)] ${tone}`}
    >
      {out}
    </span>
  );
}

export const DiffView = forwardRef<HTMLElement, DiffViewProps>(function DiffView(
  {
    id, before, after, changes, mode = 'inline', contextLines = 3, allowDecision = false, wordLevel = true,
    loading = false, error = null, currentVersion = null, narrow = false,
    onModeChange, onDecision, onRetry, className, ...rest
  },
  ref,
) {
  const t = translatorFor('diff-view');
  const props: DVProps = {
    id, before, after, changes, mode, contextLines, allowDecision, wordLevel, loading, error, currentVersion, narrow,
  };
  const { state, attrs, env, dispatch, press } = useCore<DVProps, DVState, DVAction>(diffCore, props, (e) => {
    if (e.name === 'onModeChange') onModeChange?.(e.payload as Mode);
    else if (e.name === 'onDecision') onDecision?.(e.payload as { changeId: string; decision: 'accepted' | 'rejected' });
    else if (e.name === 'onRetry') onRetry?.();
  });

  const host = useRef<HTMLElement | null>(null);
  const attach = useCallback((node: HTMLElement | null) => {
    host.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as MutableRefObject<HTMLElement | null>).current = node;
  }, [ref]);

  const list = rowsOf(state, props);
  const frame = effectiveMode(state, props);
  const stale = isStale(props);
  const body = !loading && error === null;
  const changed = changes.filter((c) => c.kind !== 'unchanged');
  const empty = body && changed.length === 0;
  const paths = [...new Set(changes.map((c) => c.path))];
  const mc = modeControl(state, props, env);
  const labelId = `${id}-label`;

  /**
   * `focus.entry` -- the contract's: the first decision control when `allowDecision` is on, otherwise the
   * first collapsed run's expander. Both are ROWS: the row is what takes the tab stop, and the decision
   * control inside it is where the arrow key lands.
   */
  const entry = allowDecision
    ? (list.find((r) => r.type === 'line' && r.change.kind !== 'unchanged') ?? list.find((r) => r.type === 'gap') ?? list[0])
    : (list.find((r) => r.type === 'gap') ?? list[0]);
  const entryId = entry ? rowId(entry) : null;
  useEffect(() => {
    if (state.focus === null && entryId !== null) dispatch({ type: 'focus', id: entryId });
  }, [state.focus, entryId, dispatch]);

  /**
   * The move keys are the CORE's (`core.ts` keyboard map), and focus follows the roving index. The one
   * key set this frame must not claim is the one a control inside it owns: the composed mode switch is a
   * radiogroup, and `ArrowDown` on one of its radios used to throw the reader out of the group and into
   * the diff body, while `ArrowRight` -- the key a radiogroup is supposed to answer -- did nothing.
   */
  const movePending = useRef(false);
  const moveTo = useCallback((rowKey: string | null) => {
    if (rowKey === null) return;
    const row = host.current?.querySelector<HTMLElement>(`[data-line-id="${CSS.escape(rowKey)}"]`);
    if (!row) return;
    const control = allowDecision && row.getAttribute('data-part') === 'diff-line'
      ? row.querySelector<HTMLElement>('[data-part="control"]')
      : null;
    (control ?? row).focus();
  }, [allowDecision]);
  // Focus follows in an effect only when a key asked for it, never for a pointer.
  useEffect(() => {
    if (!movePending.current) return;
    movePending.current = false;
    moveTo(state.focus);
  }, [state.focus, moveTo]);

  const onKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    // Keys owned by an inner control are not the frame's.
    const target = e.target as HTMLElement | null;
    // The mode switch is a radiogroup and owns its own arrow keys.
    if (target?.closest('[data-ui="segmented-control"]')) return;
    // Native buttons own Enter and Space; move keys still belong to the frame.
    if ((e.key === ' ' || e.key === 'Enter') && target?.closest('[data-part="control"]')) return;
    // The core keys its map by contract key NAME; the DOM reports the spacebar as ' '.
    if (!press(e.key === ' ' ? 'Space' : e.key)) return;
    e.preventDefault();
    movePending.current = true;
  };

  /** One gutter cell: the kind's mark, and -- unless a sibling cell already carries the word -- the word
   *  it stands for, for the reader who cannot see a glyph. `tone` is the INK, which is the line's own kind
   *  except on a changed line's two halves: they wear the changed ink while their mark and word still say
   *  which half they are. */
  const gutter = (kind: Kind, markerAttrs: Attrs | undefined, tone: Kind = kind) => (
    <span
      data-part="marker"
      {...(markerAttrs ?? {})}
      className={`flex w-[var(--icon-size-md)] shrink-0 items-center justify-center self-stretch font-mono text-body font-semibold ds-icon-travel-in ${TONE[tone]}`}
    >
      <span aria-hidden="true" className="ds-flag-breathe">{MARK[kind]}</span>
      {WORD[kind] !== null && <span className="sr-only">{t(WORD[kind]!)}</span>}
    </span>
  );

  const fieldOf = (path: string) => (
    // Single-line ellipsised path; absent below sm, width capped at 24ch.
    <span data-part="field" title={path} className="hidden min-w-0 max-w-[24ch] shrink truncate self-center text-caption text-text-muted sm:inline">
      {path}
    </span>
  );

  /** One stacked value line inside an inline row: the before half of a change, or the after half, or the
   *  single line of a line that is not a change. `glyph` says what leads the line -- `none` (the row's own
   *  gutter already names the kind), `mark` (the kind's mark alone), or `named` (the mark AND its word, for
   *  a changed line's half, where the side is the one thing nothing else states). `tone` is the ink: a
   *  changed line's halves wear `changed`, never the red/green pair. */
  const stacked = (
    kind: Kind, text: string | null, marks: ReadonlyArray<{ from: number; to: number }>,
    glyph: 'none' | 'mark' | 'named', tone: Kind = kind,
  ) => (
    <div className={`flex w-full min-w-0 items-center gap-x-2 rounded-sm px-2 ${TINT[tone]}`}>
      {glyph === 'none'
        ? <span aria-hidden="true" className="w-[var(--icon-size-md)] shrink-0" />
        : gutter(kind, undefined, tone)}
      {text === null ? null : <Value text={text} spans={marks} tone={TONE[tone]} />}
    </div>
  );

  const pane = (side: 'before' | 'after', text: string | null, paneAttrs: Attrs | undefined, spans: ReadonlyArray<{ from: number; to: number }>, kind: Kind) => {
    const absent = text === null;
    return (
      <div
        data-part="diff-field"
        {...(paneAttrs as Attrs)}
        data-empty={absent ? 'true' : undefined}
        // Nothing on this side: the recess says so and is decorative.
        aria-hidden={absent ? true : undefined}
        className={`flex min-w-0 flex-1 items-center gap-2 rounded-sm px-2 ${absent ? 'self-stretch bg-[color:color-mix(in_srgb,var(--color-surface-sunken)_calc(var(--opacity-surface-ghost)*100%),transparent)]' : ''}`}
      >
        {/* Which side this is, named with the same label the toolbar uses. */}
        <span className="sr-only">{side === 'before' ? before.label : after.label}</span>
        {absent ? null : <Value text={text} spans={side === 'after' ? spans : []} tone={TONE[kind]} />}
      </div>
    );
  };

  const renderChange = (c: DiffChange, index: number) => {
    const { parts, fields } = lineAttrs(state, props, env, c);
    const decision: Decision = decisionOf(state, c);
    // deltaSpans owns both switches: wordLevel and change kind.
    const spans = c.kind === 'changed' ? deltaSpans(props, c) : [];
    const beforeText = c.before?.content ?? null;
    const afterText = c.after?.content ?? null;
    const sideBySide = frame === 'side-by-side';

    return (
      <div
        key={c.id}
        data-part="diff-line"
        data-part-label=""
        {...parts['diff-line']}
        data-line-id={c.id}
        tabIndex={state.focus === c.id ? 0 : -1}
        onFocus={() => dispatch({ type: 'focus', id: c.id })}
        style={{ '--i': Math.min(index, 8) } as Record<string, number>}
        className={`flex w-full min-w-0 flex-col gap-y-2 rounded-sm px-2 text-caption ds-link-enter [animation-delay:calc(var(--i)*var(--stagger-step))] sm:flex-row sm:flex-wrap sm:items-stretch sm:gap-x-2 sm:gap-y-1 ${FLOOR} ${
          sideBySide ? TINT[c.kind] : ''
        } focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-raised`}
      >
        {/* One flex item holds the reading so narrow frames wrap instead. */}
        <div className={`flex w-full min-w-0 flex-1 flex-wrap items-stretch gap-x-2 gap-y-1 ${VALUE_MIN}`}>
          {gutter(c.kind, parts.marker)}
          <Rule />
          {fieldOf(c.path)}

          {sideBySide ? (
            <div className="flex min-w-0 flex-1 items-stretch gap-x-2">
              {pane('before', beforeText, fields[0]?.['diff-field'], spans, c.kind)}
              <Rule />
              {pane('after', afterText, fields[1]?.['diff-field'], spans, c.kind)}
            </div>
          ) : (
            <div className={`flex ${VALUE_MIN} flex-1 flex-col`}>
              {c.kind === 'changed' ? (
                <>
                  {stacked(HALF.before, beforeText, [], 'named', 'changed')}
                  {stacked(HALF.after, afterText, spans, 'named', 'changed')}
                </>
              ) : (
                stacked(c.kind, afterText ?? beforeText, [], 'none')
              )}
            </div>
          )}
        </div>

        {parts.control && (
          <div className="flex w-full min-h-[var(--component-field-height)] shrink-0 flex-wrap items-center justify-end gap-2 sm:w-auto sm:self-center">
            {/* aria-pressed and name differ per control; derived here. */}
            <Button
              data-part="control"
              {...parts.control}
              variant={decision === 'accepted' ? 'secondary' : 'outline'}
              size="sm"
              className="cursor-pointer motion-safe:transition-transform motion-safe:duration-[var(--duration-base)] ease-[var(--easing-standard)] motion-safe:active:scale-[var(--motion-press-scale)]"
              aria-pressed={decision === 'accepted'}
              onActivate={() => dispatch({ type: 'decide', changeId: c.id, decision: 'accepted' })}
            >
              <span className="whitespace-nowrap">{t('accept')}</span>
            </Button>
            <Button
              data-part="control"
              {...parts.control}
              variant={decision === 'rejected' ? 'secondary' : 'outline'}
              size="sm"
              className="cursor-pointer motion-safe:transition-transform motion-safe:duration-[var(--duration-base)] ease-[var(--easing-standard)] motion-safe:active:scale-[var(--motion-press-scale)]"
              aria-pressed={decision === 'rejected'}
              onActivate={() => dispatch({ type: 'decide', changeId: c.id, decision: 'rejected' })}
            >
              <span className="whitespace-nowrap">{t('reject')}</span>
            </Button>

            {/* Outcome badge rides with the controls that produced it. */}
            {parts.badge && decision !== 'pending' && (
              <span
                data-part="badge"
                {...parts.badge}
                className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[var(--component-badge-radius)] border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption ds-flag-pop ${
                  decision === 'accepted' ? 'text-state-approved' : 'text-state-rejected'
                }`}
              >
                {/* Glyph is the second signal beside the word. */}
                <Icon name={decision === 'accepted' ? 'check' : 'x'} size="sm" aria-hidden="true" className="shrink-0" />
                {t(decision)}
              </span>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <section
      {...rest}
      ref={attach}
      id={id}
      role="region"
      aria-labelledby={labelId}
      data-ui="diff-view"
      data-part="root"
      {...attrs.root}
      data-mode={frame}
      onKeyDown={onKeyDown}
      className={`${ROOT} ${className ?? ''}`}
    >
      {/* Stale ribbon is its own status region; InlineAlert is not used here. */}
      <span
        data-part="indicator"
        {...attrs.indicator}
        hidden={!stale}
        className="flex min-w-0 items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-s-[length:var(--border-width-heavy)] border-border-default border-s-warning bg-[color:color-mix(in_srgb,var(--color-warning)_calc(var(--opacity-tint)*100%),transparent)] px-3 py-2 text-caption font-medium text-warning ds-list-enter"
      >
        <Icon name="triangle-alert" size="sm" aria-hidden="true" className="shrink-0" />
        <span className="whitespace-nowrap">{t('outOfDate')}</span>
      </span>

      <div data-part="toolbar" {...attrs.toolbar} className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
        {/* Region name: versions, file and change count, as the toolbar text. */}
        <span id={labelId} className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1 text-caption font-medium text-text-heading">
          <span className="whitespace-nowrap">{before.label}</span>
          <span className="whitespace-nowrap font-mono text-text-muted">{before.version}</span>
          <Icon name="arrow-right" size="sm" aria-hidden="true" className="shrink-0 self-center text-text-muted" />
          <span className="whitespace-nowrap">{after.label}</span>
          <span className="whitespace-nowrap font-mono text-text-muted">{after.version}</span>
          {paths.length === 1 && <span className="min-w-0 truncate text-text-muted" title={paths[0]}>{paths[0]}</span>}
          <span className="whitespace-nowrap text-text-muted">{t('changeCount', { count: changed.length })}</span>
        </span>

        {/* Mode switch: absent, not disabled, on a narrow frame. */}
        {mc && (
          <span className="flex min-w-0 flex-wrap items-center gap-2 sm:ms-auto sm:justify-end">
            <SegmentedControl
              {...(mc.control as unknown as SegmentedControlProps)}
              options={MODE_OPTIONS(t)}
              className="[--segmented-gap:var(--space-3)]"
              value={frame}
              onChange={(next) => dispatch({ type: 'setMode', mode: next as Mode })}
            />
          </span>
        )}
      </div>

      {/* One pitch between rows on the spacing scale. */}
      <div className="flex min-w-0 flex-col gap-2">
        {body &&
          list.map((r: Row, index: number) =>
            r.type === 'gap' ? (
              <Button
                key={`gap-${r.id}`}
                variant="ghost"
                size="sm"
                data-part="control"
                data-part-label=""
                data-line-id={r.id}
                style={{ '--i': Math.min(index, 8) } as Record<string, number>}
                {...gapAttrs(env, r).control}
                onFocus={() => dispatch({ type: 'focus', id: r.id })}
                onActivate={() => dispatch({ type: 'toggleGap', id: r.id })}
                className="w-full min-w-0 cursor-pointer justify-start ds-list-enter [animation-delay:calc(var(--i)*var(--stagger-step))]"
              >
                <Icon
                  name={r.expanded ? 'chevron-down' : 'chevron-right'}
                  size="sm"
                  data-icon
                  aria-hidden="true"
                  className="shrink-0"
                />
                <span className="whitespace-nowrap">{t('unchangedLines', { count: r.count })}</span>
              </Button>
            ) : (
              renderChange(r.change, index)
            ),
          )}
      </div>

      {/* Empty state: composed component names its own region. */}
      <div data-part="empty" hidden={!empty} data-text="wrap" className="w-full">
        <EmptyState {...(attrs.empty as unknown as { 'aria-label'?: string })} description={t('empty')} />
      </div>

      {/* Error state: composed component with retry control. */}
      <div data-part="error" hidden={error === null} data-text="wrap" className="w-full">
        <ErrorState message={error ?? t('error')} retryPart="control" onRetry={() => dispatch({ type: 'retry' })} />
      </div>

      {/* Loading skeleton: decorative, inert, reserving the body row geometry. */}
      <div hidden={!loading} className="flex flex-col gap-1">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} data-part="skeleton" {...attrs.skeleton} className={`flex w-full items-center px-2 ${FLOOR}`}>
            <Skeleton variant="line" />
          </div>
        ))}
      </div>
    </section>
  );
});
