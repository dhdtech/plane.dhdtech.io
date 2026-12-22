/** Progress: linear progress bar, determinate from value or indeterminate. */
import { forwardRef, useEffect, useId, useRef, type HTMLAttributes } from 'react';
import { translatorFor } from '../messages';

/** One data segment of a segmented linear progress bar. */
export interface ProgressSegment {
  label: string;
  value: number;
  tone?: string | null;
}

/** §17 — progress: linear (default), circular or radial, determinate or indeterminate; linear bars may carry data segments. */
export interface ProgressProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  value?: number;
  indeterminate?: boolean;
  size?: string;
  tone?: string;
  /** linear (default), circular ring or radial ring with its value at the centre. */
  shape?: 'linear' | 'circular' | 'radial';
  /** Data segments for a segmented linear bar; each exposes its label, value and tooltip. */
  segments?: ProgressSegment[] | null;
}

/** One scale, indexed everywhere it is read (D6): three track thicknesses off the spacing scale. */
const SIZE: Record<string, string> = { sm: 'h-1', md: 'h-2', lg: 'h-3' };
const DEFAULT_SIZE = 'md';

/** The fill and the track it is measured against -- the declared pair is `default`. */
const FILL: Record<string, string> = { default: 'bg-surface-brand', inverse: 'bg-text-inverse' };
const TRACK: Record<string, string> = { default: 'bg-[var(--component-rail)]', inverse: 'bg-surface-brand' };
/** The inverse tone paints its own ground (ROOT_BG), so both text parts -- and only there -- carry the
 *  on-brand ink, the pair the library measures against `bg-surface-brand` and nowhere else. */
const LABEL_INK: Record<string, string> = { default: 'text-text-muted', inverse: 'text-text-on-brand' };
const VALUE_INK: Record<string, string> = { default: 'text-text-body', inverse: 'text-text-on-brand' };
/** The ground the inverse tone paints, so its ink is measured against a surface the component owns. */
const ROOT_BG: Record<string, string> = { default: '', inverse: 'bg-surface-brand' };
const DEFAULT_TONE = 'default';

/** The width the indeterminate indicator keeps while it sweeps its track. */
const SWEEP_WIDTH = 'var(--component-progress-sweep-width, 40%)';
/** One sweep of the indeterminate loop -- the loading indication reduced motion keeps. The shipped value,
 *  read as the fallback until `--component-progress-sweep-duration` is declared in the token layer. */
const SWEEP_DURATION_MS = 1400;

/** Column below the breakpoint; at `md` the naming row leads and the bar follows it on the same line,
 *  wrapping back above it whenever the two do not fit (components-reference.md §17). */
const ROOT = 'relative flex min-w-[var(--size-12)] max-w-full flex-col gap-2 overflow-hidden md:flex-row md:flex-wrap md:items-center md:gap-3';

export const Progress = forwardRef<HTMLDivElement, ProgressProps>(function Progress(
  { value, indeterminate, size = DEFAULT_SIZE, tone = DEFAULT_TONE, shape = 'linear', segments, className, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy, ...rest },
  ref,
) {
  const segs = Array.isArray(segments) && segments.length > 0 ? segments : null;
  const segmentTotal = segs ? segs.reduce((sum, seg) => sum + (Number.isFinite(seg.value) ? seg.value : 0), 0) : null;
  const effectiveValue = typeof value === 'number' && Number.isFinite(value) ? value : segmentTotal;
  const byValue = typeof effectiveValue === 'number' && Number.isFinite(effectiveValue) && indeterminate !== true;
  const percent = byValue ? Math.min(100, Math.max(0, effectiveValue as number)) : null;
  const loading = percent === null;
  const circular = shape === 'circular' || shape === 'radial';
  const RADIUS = 20;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
  const dash = percent === null ? 0 : (percent / 100) * CIRCUMFERENCE;
  // The accessible name and visible label are one fact, never the percentage (D16).
  const label = typeof ariaLabel === 'string' ? ariaLabel : '';
  // A caller naming the bar from its own region keeps that name.
  const labelledBy = typeof ariaLabelledBy === 'string' && ariaLabelledBy.trim() ? ariaLabelledBy : undefined;
  const labelId = useId();
  const indicatorRef = useRef<HTMLDivElement | null>(null);
  const t = translatorFor('progress');

  useEffect(() => {
    const node = indicatorRef.current;
    if (!node || !loading) return;
    // Web Animations sweep: reduced-motion cannot reach it; cleanup cancels.
    const cs = getComputedStyle(node);
    const duration = parseFloat(cs.getPropertyValue('--component-progress-sweep-duration')) || SWEEP_DURATION_MS;
    const easing = cs.getPropertyValue('--component-progress-sweep-easing').trim() || 'linear';
    const sweep = node.animate([{ transform: 'translateX(-100%)' }, { transform: 'translateX(150%)' }], {
      duration,
      easing,
      iterations: Infinity,
    });
    return () => sweep.cancel();
  }, [loading]);

  const rootClassName = [
    ROOT,
    loading ? 'w-full' : 'w-[var(--component-progress-track-width)] md:w-full',
    ROOT_BG[tone] ?? ROOT_BG[DEFAULT_TONE],
    'ds-suspends',
    loading ? '' : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <div
      {...rest}
      ref={ref}
      role="progressbar"
      className={rootClassName}
      data-ui="progress"
      data-part="root"
      data-state={loading ? 'loading' : undefined}
      data-tone={tone}
      data-shape={shape}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent ?? undefined}
      aria-label={label || undefined}
      // The caller's naming channel wins; the label drives the name only when set.
      aria-labelledby={labelledBy ?? (label ? labelId : undefined)}
    >
      <div className="flex items-baseline justify-between gap-2">
        {/* text: single -- the label gives way; aria-labelledby keeps full text. */}
        <span data-part="label" id={labelId} className={['min-w-0 truncate text-caption ds-icon-travel-in', LABEL_INK[tone] ?? LABEL_INK[DEFAULT_TONE]].join(' ')}>
          {label}
        </span>
        {/* text: whole -- the percentage never gives way or is cut. */}
        <span
          data-part="value"
          className={[
            'shrink-0 whitespace-nowrap text-caption',
            VALUE_INK[tone] ?? VALUE_INK[DEFAULT_TONE],
            percent === null ? 'hidden' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {percent === null ? '' : t('percent', { percent })}
        </span>
      </div>
      {circular ? (
        <div data-part="indicator" className="relative inline-flex shrink-0 items-center justify-center" style={{ width: 'var(--size-12)', height: 'var(--size-12)' }}>
          <svg viewBox="0 0 48 48" className="size-full -rotate-90" aria-hidden="true" focusable="false">
            <circle cx="24" cy="24" r={RADIUS} fill="none" stroke="var(--component-rail)" strokeWidth="6" />
            <circle
              cx="24"
              cy="24"
              r={RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={`${dash} ${CIRCUMFERENCE}`}
              className={['text-surface-brand', tone === 'inverse' ? 'text-text-on-brand' : ''].filter(Boolean).join(' ')}
            />
          </svg>
          {shape === 'radial' ? (
            <span
              data-center-value={percent ?? undefined}
              className={['absolute inset-0 flex items-center justify-center text-caption font-medium', VALUE_INK[tone] ?? VALUE_INK[DEFAULT_TONE]].join(' ')}
            >
              {percent === null ? '' : t('percent', { percent })}
            </span>
          ) : null}
        </div>
      ) : segs ? (
        <div className={['relative flex w-full overflow-hidden rounded-full', SIZE[size] ?? SIZE[DEFAULT_SIZE], TRACK[tone] ?? TRACK[DEFAULT_TONE]].filter(Boolean).join(' ')}>
          {segs.map((seg, i) => (
            <div
              key={`${seg.label}-${i}`}
              data-part="segment"
              data-label={seg.label}
              data-value={seg.value}
              data-tone={seg.tone ?? 'default'}
              title={`${seg.label}: ${seg.value}%`}
              aria-label={`${seg.label}: ${seg.value}%`}
              role="img"
              className={['relative flex h-full items-center justify-center overflow-hidden', FILL[seg.tone ?? tone] ?? FILL[tone] ?? FILL[DEFAULT_TONE]].join(' ')}
              style={{ width: `${Math.max(0, seg.value)}%` }}
            >
              <span data-part="segment-tooltip" role="tooltip" data-label={seg.label} data-value={seg.value} className="sr-only">
                {`${seg.label}: ${seg.value}%`}
              </span>
            </div>
          ))}
        </div>
      ) : (
      <div
        className={[
          'relative w-full overflow-hidden rounded-full',
          // §17: indeterminate fills; determinate keeps its track token width.
          loading ? 'md:flex-1' : 'md:w-[var(--component-progress-track-width)] md:shrink-0',
          SIZE[size] ?? SIZE[DEFAULT_SIZE],
          TRACK[tone] ?? TRACK[DEFAULT_TONE],
          'motion-safe:origin-center motion-safe:transition-transform motion-safe:duration-[var(--duration-base)] motion-safe:ease-standard',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <div
          ref={indicatorRef}
          data-part="indicator"
          className={['h-full rounded-full', FILL[tone] ?? FILL[DEFAULT_TONE]].join(' ')}
          style={{ width: percent === null ? SWEEP_WIDTH : `${percent}%` }}
        />
        {loading ? (
          <div
            aria-hidden="true"
            className={[
              'pointer-events-none absolute inset-y-0 start-0 rounded-full opacity-[var(--opacity-disabled)] ds-sweep [animation-delay:var(--duration-fast)]',
              FILL[tone] ?? FILL[DEFAULT_TONE],
            ].join(' ')}
            style={{ width: SWEEP_WIDTH }}
          />
        ) : null}
      </div>
      )}
    </div>
  );
});
