/** SLA indicator showing remaining or elapsed time against a commitment axis. */
import { forwardRef, useEffect, useRef, useState, type CSSProperties, type HTMLAttributes } from 'react';
import { Icon } from '../icon/Icon';
import { Link } from '../link/Link';
import { Tooltip } from '../tooltip/Tooltip';
import { breakpointValue, useMediaQuery } from '../core/_kit/use-core';
import { translatorFor } from '../messages';
import { formatInstant, relativeDuration, viewLocale } from '../core/_shared/date/relative';
import type { RecordRef, SlaSpec } from '../types';

/** §51 -- how much time is left, where that sits on the axis, and how much of the commitment is spent. */
export type SlaMode = 'remaining' | 'elapsed';
export type SlaState = 'current' | 'at-risk' | 'breached' | 'overdue' | 'resolved' | 'on-hold';

export interface SlaIndicatorProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  spec: SlaSpec;
  now?: number | string | null;
  /**
   * How often the countdown re-reads the clock, when `now` is not supplied. §51 says the reading is
   * live -- the declared at-risk -> breached transition fires on its own -- but a render body is not a
   * clock: it is the interval that advances it. Ignored when `now` is supplied (deterministic frames
   * never tick), cleared on unmount, and skipped while the document is hidden.
   */
  refreshInterval?: number;
  mode?: SlaMode;
  /**
   * The record this commitment belongs to. It is what makes the `link` part a real target: §51 requires
   * the record link at ≥ 44×44, and the contract's `keyboard.Enter` ("opens the record the commitment
   * belongs to") and `focus.return` have no target at all without it. Unset, the part keeps its box and
   * is hidden -- a record nobody named is not a record a reader can open.
   */
  record?: RecordRef | null;
  onThresholdCross?: (payload: { state: 'at-risk' | 'breached' | 'overdue' }) => void;
}

/**
 * The glyph per state: position first, word second, glyph third -- and never the colour on its own.
 * §51's three words are named in the pack's own registry (`icon/Icon.tsx`), never imported from the
 * pack's library here: a direct import loses the `icon.size.*` scale, the `DIRECTIONAL` RTL rule and
 * the one-glyph-one-baseline behaviour every other component in the library gets.
 */
const GLYPH: Record<SlaState, string> = {
  current: 'clock',
  'at-risk': 'triangle-alert',
  breached: 'circle-slash',
  overdue: 'circle-dashed',
  resolved: 'circle-check',
  'on-hold': 'pause',
};

/** `color.state.*` as a token reference, never a literal: the word, the glyph, the fill and the marker all read it. */
const INK: Record<SlaState, string> = {
  current: 'var(--color-text-muted)',
  'at-risk': 'var(--color-state-at-risk)',
  breached: 'var(--color-state-breached)',
  overdue: 'var(--color-state-overdue)',
  resolved: 'var(--color-state-resolved)',
  'on-hold': 'var(--color-state-on-hold)',
};

/** The declared word per state. `current` is the resting frame and the vocabulary names no word for it. */
const WORD: Partial<Record<SlaState, string>> = {
  'at-risk': 'atRisk',
  breached: 'breached',
  overdue: 'overdue',
  resolved: 'met',
  'on-hold': 'onHold',
};

/**
 * The frame. It is §42's own bar -- the same radius, border, opaque surface, shadow and padding -- so a
 * reader sees one system on a record detail page, plus the widget's own floor and ceiling from the
 * contract's `sizing`. `bg-surface-raised` is OPAQUE and that is deliberate: a translucent surface puts
 * the declared `color.text.body on color.surface.raised` pair at the mercy of whatever scrolls under it,
 * and `backdrop-filter` also makes this element the containing block for every `position: fixed`
 * descendant. Both were measured on §42 and removed there for the same reason.
 */
const ROOT =
  'flex w-full min-w-[var(--size-widget-min)] max-w-[var(--size-widget-max)] flex-col gap-2 rounded-lg ' +
  'border-[length:var(--border-width-hairline)] border-border-strong bg-surface-raised p-4 shadow-sm';

/** The identity band: the record, then the commitment it is under. It never drives the widget wider. */
const BAND = 'flex min-w-0 flex-col gap-1';

/**
 * The record link. §51: everything interactive is ≥ 44×44 and 8 px from the next target. It is §8's
 * `Link`, never a hand-rolled anchor: the primitive carries the hover, pressed, visited and
 * `(hover:none)` affordances a re-skin centralises there -- so the record is never distinguishable by
 * colour alone -- plus the 44×44 stand-alone floor and the `focus-visible` ring. Only the layout and
 * type the widget adds ride on top.
 */
const LINK = 'text-body font-medium';

/**
 * The axis. It is the contract (§51): a track with a bounded tail past the deadline, and four markers on
 * it. `border-text-muted` is the boundary ink because it is the one registered value that clears 3:1
 * against the widget's own surface in BOTH themes (5.96:1 light, 7.05:1 dark) -- `border-default` is
 * 3.38:1 light but 2.79:1 dark, and `border-strong` fails both.
 */
const TRACK = 'relative h-2 w-full rounded-full border-[length:var(--border-width-hairline)] border-text-muted bg-surface-mask';

/** The spent share of the commitment. It eases to its new position (the declared motion), and jumps there under reduced motion. */
const FILL =
  'absolute inset-y-0 start-0 rounded-full ' +
  'motion-safe:transition-[inset-inline-start,width] motion-safe:duration-base motion-safe:ease-standard motion-reduce:transition-none';

/**
 * The four markers. Each is separated from whatever it crosses by a ring in the widget's OWN surface,
 * because a marker drawn in the same ink as the fill it sits on measures 1.00:1 against it, and the
 * deadline line measures 1.97:1 against a breached fill (light) -- both below WCAG 1.4.11's 3:1 floor,
 * in exactly the frames the axis exists to make readable. The ring is the separating signal; the ink is
 * the reading against the track. Their heights differ too, so the three are told apart with no colour.
 */
const BOUND = 'absolute -top-1 -bottom-1 w-[var(--sla-bound-w)] rounded-full bg-text-muted ring-1 ring-surface-raised';
const DEADLINE = 'absolute -top-1 -bottom-1 w-[var(--sla-deadline-w)] rounded-full bg-text-heading ring-1 ring-surface-raised';
const MARKER =
  'absolute -top-2 -bottom-2 w-[var(--sla-marker-w)] rounded-full ring-[length:var(--focus-ring-width)] ring-surface-raised ' +
  'motion-safe:transition-[inset-inline-start] motion-safe:duration-base motion-safe:ease-standard motion-reduce:transition-none';

/**
 * Choose visible classes or the hidden utility for a part.
 *
 * @param visible - whether the part is visible.
 * @param classes - classes used when visible.
 * @returns the visible classes or the hidden utility.
 */
const slot = (visible: boolean, classes: string): string => (visible ? classes : 'hidden');

const HOUR_MS = 3_600_000;
/**
 * The clock's own cadence, used only when the caller supplied no `now`. The reading is stated to the
 * second, so one second is the resolution it is read at; the interval is the widget's API default and
 * is overridable through `refreshInterval`.
 */
const REFRESH_MS = 1000;
/** The window a commitment is never shorter than, so a spec with equal instants still has an axis. */
const WINDOW_FLOOR_MS = 60_000;
/**
 * Parse an instant value, or null when it is not an instant.
 *
 * @param v - numeric or string instant.
 * @returns the parsed milliseconds, or null.
 */
function instantOf(v: number | string | null | undefined): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string') {
    const ms = Date.parse(v);
    return Number.isFinite(ms) ? ms : null;
  }
  return null;
}

export const SlaIndicator = forwardRef<HTMLDivElement, SlaIndicatorProps>(function SlaIndicator(
  { spec, now = null, refreshInterval = REFRESH_MS, mode = 'remaining', record = null, onThresholdCross, className, style, ...rest },
  ref,
) {
  const t = translatorFor('sla-indicator');
  const locale = viewLocale();
  // §51: injectable now makes the frame deterministic and never reads the clock.
  const injected = now !== null && now !== undefined;
  /**
   * The live clock. A render body is not a clock -- `Date.now()` there renders one instant and never
   * advances, so the declared at-risk -> breached transition could never fire on its own. The clock is
   * STATE, advanced by an interval and read from state below. The interval is cleared on unmount and
   * skipped while the document is hidden, so a backgrounded tab is not counting
   * (job-monitor/JobMonitor.tsx holds the same rule).
   */
  const [clock, setClock] = useState<number>(() => Date.now());
  useEffect(() => {
    if (injected || !(refreshInterval > 0)) return;
    const tick = () => { if (typeof document === 'undefined' || document.visibilityState !== 'hidden') setClock(Date.now()); };
    const timer = setInterval(tick, refreshInterval);
    const onVisible = () => { if (document.visibilityState !== 'hidden') tick(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [injected, refreshInterval]);
  const nowMs = injected ? instantOf(now) : clock;

  const started = instantOf(spec.startedAt);
  const due = instantOf(spec.dueAt);
  /**
   * §51: "A missing threshold is not defaulted." An absent `spec.atRiskAt` means the at-risk state is
   * simply unreachable, and an absent `spec.breachedAt` the same for overdue -- the component never
   * invents a threshold the model did not declare. (§42's own `slaState` reads the model the same way.)
   */
  const atRisk = instantOf(spec.atRiskAt);
  const breach = instantOf(spec.breachedAt);
  const met = instantOf(spec.metAt);

  /**
   * The pause instant. The model carries `held` and no `heldAt`, so the frame freezes at the first
   * instant it sees the hold: a ref written once keeps it stable across every later render, and it
   * clears the moment the clock runs again.
   */
  const frozen = useRef<number | null>(null);
  if (!spec.held) frozen.current = null;
  else if (frozen.current === null && nowMs !== null) frozen.current = nowMs;

  // Unreadable instants render every part but offer no reading, never a clock guess.
  const readable = started !== null && due !== null && nowMs !== null;

  let state: SlaState = 'current';
  if (readable && started !== null && due !== null && nowMs !== null) {
    state = met !== null
      ? 'resolved'
      : spec.held
        ? 'on-hold'
        : breach !== null && nowMs >= breach
          ? 'overdue'
          : nowMs >= due
            ? 'breached'
            : atRisk !== null && nowMs >= atRisk
              ? 'at-risk'
              : 'current';
  }

  /**
   * The instant the reading and the fill are anchored to. §51: `resolved` caps the fill at the
   * completion marker, `on-hold` freezes it, and every other frame reads the clock.
   */
  const anchor = !readable || nowMs === null
    ? 0
    : met !== null
      ? met
      : spec.held && frozen.current !== null
        ? frozen.current
        : nowMs;

  const window = started !== null && due !== null ? Math.max(WINDOW_FLOOR_MS, due - started) : WINDOW_FLOOR_MS;
  // Axis ends at the furthest of deadline, breach, and now; markers stay bounded.
  const domainEnd = readable && started !== null && due !== null && nowMs !== null
    ? Math.max(due, nowMs, breach ?? started + window, started + window)
    : 1;
  const span = Math.max(1, domainEnd - (started ?? 0));
  const pct = (v: number): number =>
    readable && started !== null ? Math.min(100, Math.max(0, ((v - started) / span) * 100)) : 0;

  const target = mode === 'elapsed' ? (started ?? 0) : (due ?? 0);
  const reading = !readable
    ? null
    : mode === 'elapsed'
      ? Math.max(0, anchor - started!)
      : Math.abs(due! - anchor);
  const value = reading === null ? '' : relativeDuration(locale, reading);
  const word = WORD[state] ? t(WORD[state] as string) : '';
  // Unreadable claims no state: a clock would lie about an unstated instant.
  const glyph = readable ? GLYPH[state] : 'circle';
  const ink = INK[state];

  /**
   * §51's phone boundary. The axis steps down to two markers when the width cannot carry more, and every
   * threshold the narrow frame DROPS is still stated in the accessible name below -- on a wide frame it is
   * drawn on the axis, and naming it a second time only lengthens what a reader hears on every state change.
   */
  const wide = useMediaQuery(`(min-width: ${breakpointValue('sm', '640px')})`);
  const bounds = [
    atRisk !== null ? { key: 'at-risk', at: atRisk } : null,
    breach !== null ? { key: 'breached', at: breach } : null,
  ].filter((b): b is { key: string; at: number } => b !== null);

  /**
   * The accessible name. It names the RECORD and the commitment, and it carries the instants the narrow
   * axis drops, so no threshold becomes unreachable (§51). It never carries the reading: §51's rule is that
   * the countdown updates and the name does not, and the name is what announces a state change. Joined by
   * `Intl.ListFormat`, never by an authored separator -- a built-in string is a `messages` key (§12), and
   * this one is locale-correct for free.
   */
  const named = [record?.label, spec.policy, word, readable && due !== null ? formatInstant(locale, due) : '']
    .concat(!wide && atRisk !== null ? [formatInstant(locale, atRisk)] : [])
    .concat(!wide && breach !== null ? [formatInstant(locale, breach)] : [])
    .filter((x): x is string => Boolean(x));
  const name = new Intl.ListFormat(locale, { style: 'long', type: 'unit' }).format(named);

  // Crossing fires once on change; payload names only a state entering the frame.
  const previous = useRef<SlaState>(state);
  const [crossed, setCrossed] = useState<SlaState | null>(null);
  useEffect(() => {
    if (previous.current === state) return;
    previous.current = state;
    setCrossed(state);
  }, [state]);
  useEffect(() => {
    if (crossed === null) return;
    if (crossed === 'at-risk' || crossed === 'breached' || crossed === 'overdue') onThresholdCross?.({ state: crossed });
    setCrossed(null);
  }, [crossed, onThresholdCross]);

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="sla-indicator"
      data-part="root"
      data-state={state}
      role="timer"
      aria-label={name}
      className={[ROOT, 'ds-suspends', className].filter(Boolean).join(' ')}
      style={{
        ...style,
        '--sla-ink': ink,
        // One width token drives class and centring offset; markers never drift.
        '--sla-bound-w': '1px',
        '--sla-deadline-w': '2px',
        '--sla-marker-w': 'var(--space-1)',
      } as CSSProperties}
    >
      {/* Band 1 -- who and what. */}
      <div className={BAND}>
        {/* Single line, ellipsised; full label through §29 (§51). */}
        <Link
          data-part="link"
          href={record?.href ?? undefined}
          variant="underline-on-hover"
          // Suppress Link's own icon part; only the state glyph remains.
          hideExternalIcon
          // Unnamed record keeps its node and hides; hidden! beats Link's inline-flex.
          className={Boolean(record?.href) ? LINK : 'hidden!'}
        >
          <Icon name="arrow-right" size="sm" aria-hidden="true" className="shrink-0" />
          <Tooltip content={record?.label} className="min-w-0 max-w-full!">
            <span className="min-w-0 truncate">{record?.label}</span>
          </Tooltip>
        </Link>
        <span data-part="label" className="min-w-0 truncate text-caption text-text-muted">
          <Tooltip content={spec.policy} className="min-w-0 max-w-full! [&>[data-part=trigger]]:block!">
            {spec.policy}
          </Tooltip>
        </span>
      </div>

      {/* Band 2: state word and glyph, then magnitude; phone first (§51). */}
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <span className="flex shrink-0 items-center gap-2">
          {/* No word for current; keep the box and hide. */}
          <span
            data-part="state"
            hidden={word === ''}
            className="shrink-0 whitespace-nowrap text-body font-semibold"
            style={{ color: 'var(--sla-ink)' }}
          >
            {word}
          </span>
          <Icon
            data-part="icon"
            name={glyph}
            size="sm"
            aria-hidden="true"
            className="shrink-0"
            style={{ color: 'var(--sla-ink)' }}
          />
        </span>
        {/* Whole: duration never ellipsises; full reading sits in the name. */}
        <time
          data-part="value"
          dateTime={readable ? new Date(target).toISOString() : undefined}
          hidden={!readable}
          className={slot(readable, 'min-w-0 shrink-0 basis-full whitespace-nowrap text-metric-value font-semibold tabular-nums text-text-heading max-sm:text-metric-value-narrow sm:ms-auto sm:basis-auto motion-safe:transition-opacity motion-safe:duration-base motion-safe:ease-standard motion-reduce:transition-none')}
        >
          {value}
        </time>
      </div>

      {/* Band 3: axis, fill and markers; unreadable instants draw no axis. */}
      <div data-part="axis" aria-hidden="true" className={slot(readable, TRACK)}>
        <div className={FILL} style={{ width: `${pct(anchor)}%`, background: 'var(--sla-ink)' }} />
        {bounds.map((b, bi) => (
          <div
            key={b.key}
            data-part="bound"
            data-state={b.key}
            hidden={!wide}
            className={`${BOUND} ds-flag-pop [animation-delay:calc(var(--i)*var(--stagger-step))]`}
            style={{ insetInlineStart: `calc(${pct(b.at)}% - var(--sla-bound-w)/2)`, '--i': Math.min(bi, 8) } as CSSProperties}
          />
        ))}
        <div
          data-part="deadline"
          className={[DEADLINE, state === 'at-risk' || state === 'overdue' ? 'ds-deadline-pulse ds-suspends' : ''].filter(Boolean).join(' ')}
          style={{ insetInlineStart: `calc(${pct(due ?? 0)}% - var(--sla-deadline-w)/2)` }}
        />
        <div
          data-part="marker"
          className={[MARKER, state === 'at-risk' || state === 'overdue' ? 'ds-marker-breathe ds-suspends' : ''].filter(Boolean).join(' ')}
          style={{ insetInlineStart: `calc(${pct(anchor)}% - var(--sla-marker-w)/2)`, background: 'var(--sla-ink)' }}
        />
      </div>

      {/* Live region for the state word only; countdown ticks stay silent. */}
      {readable && word !== '' ? <span role="status" aria-live="polite" className="sr-only">{word}</span> : null}
    </div>
  );
});
