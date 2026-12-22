/** Avatar: circular image with initials fallback, optional status dot and accessible name. */
import { forwardRef, useId, useLayoutEffect, useRef, useState, type ComponentType, type HTMLAttributes } from 'react';
import { Circle, CircleCheck, CircleMinus, CircleOff, Clock } from 'lucide-react';
import { useTranslator } from '../messages';

/** §31 — an image with an initials fallback, an accessible name and an optional status dot. */
export interface AvatarProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  src?: string | null;
  name?: string | null;
  /** One of sm/md/lg, or a numeric pixel size for a custom box. */
  size?: string | number | null;
  /** Page/workspace shape: circle (default) or square. */
  shape?: 'circle' | 'square';
  /** Exposes the full name in a tooltip on focus and pointer hover. */
  tooltip?: boolean;
  status?: string | null;
  fallback?: string | null;
  /** Explicit pixel size; wins over `size` when set. */
  sizePx?: number | null;
  /** Forces the pending frame without a live request, so the loading story never waits on the network. */
  loading?: boolean | null;
}

/** The image's own machine, closed: an avatar with a source is pending until the browser settles it. */
type LoadStatus = 'pending' | 'loaded' | 'failed';

/**
 * One glyph per status, and each status has its OWN SHAPE -- the dot is never a colour alone (§31).
 * An unknown status is still a status, so it takes the neutral circle rather than vanishing.
 */
const STATUS: Record<string, { glyph: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>; paint: string }> = {
  online: { glyph: CircleCheck, paint: 'text-presence-available' },
  active: { glyph: CircleCheck, paint: 'text-presence-available' },
  away: { glyph: Clock, paint: 'text-presence-away' },
  idle: { glyph: Clock, paint: 'text-presence-away' },
  busy: { glyph: CircleMinus, paint: 'text-presence-busy' },
  offline: { glyph: CircleOff, paint: 'text-presence-offline' },
  inactive: { glyph: CircleOff, paint: 'text-presence-offline' },
};
const STATUS_DEFAULT = { glyph: Circle, paint: 'text-presence-offline' };

/** One size map: the root takes the token's box, and the initials and the dot derive from it. */
/** Every box, dot and glyph is the avatar's OWN component token, so a re-skin of the field height
 *  or a shared size/spacing primitive no longer resizes an avatar. */
const SIZE: Record<string, { box: string; text: string; dot: string; glyph: string }> = {
  sm: {
    box: 'size-[var(--component-avatar-size-sm)]',
    text: 'text-caption',
    dot: 'size-[var(--component-avatar-dot-sm)]',
    glyph: 'size-[var(--component-avatar-glyph)]',
  },
  md: {
    box: 'size-[var(--component-avatar-size-md)]',
    text: 'text-body',
    dot: 'size-[var(--component-avatar-dot-md)]',
    glyph: 'size-[var(--component-avatar-glyph)]',
  },
  lg: {
    box: 'size-[var(--component-avatar-size-lg)]',
    text: 'text-heading',
    dot: 'size-[var(--component-avatar-dot-lg)]',
    glyph: 'size-[var(--component-avatar-glyph)]',
  },
};
const SIZE_DEFAULT = 'md';

type Segmenter = { segment(value: string): Iterable<{ segment: string }> };
type SegmenterCtor = new (locale?: string, options?: { granularity: 'grapheme' }) => Segmenter;
const SegmenterImpl = (Intl as unknown as { Segmenter?: SegmenterCtor }).Segmenter;

/**
 * Split text into graphemes so diacritics, emoji or RTL names are never split.
 * @param value - Text to segment.
 * @returns Array of grapheme clusters.
 */
function graphemes(value: string): string[] {
  if (SegmenterImpl) return [...new SegmenterImpl('en', { granularity: 'grapheme' }).segment(value)].map((p) => p.segment);
  return [...value];
}

/**
 * Derive one or two uppercase initials from a display name.
 * @param name - Display name, optionally null.
 * @returns Uppercase initials, or an empty string.
 */
function initialsOf(name: string | null | undefined): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  const first = graphemes(words[0]!)[0] ?? '';
  if (words.length === 1) return graphemes(words[0]!).slice(0, 2).join('').toLocaleUpperCase();
  const last = graphemes(words[words.length - 1]!)[0] ?? '';
  return `${first}${last}`.toLocaleUpperCase();
}

const ROOT =
  'relative isolate inline-flex aspect-square shrink-0 items-center justify-center overflow-visible ' +
  'bg-surface-inverse font-medium text-text-inverse select-none ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';

const SHAPE: Record<'circle' | 'square', string> = {
  circle: 'rounded-full',
  square: 'rounded-[var(--radius-sm)]',
};

const TOOLTIP =
  'pointer-events-none absolute start-1/2 top-full z-[var(--layer-popover)] mt-1 -translate-x-1/2 whitespace-nowrap ' +
  'rounded-md bg-[var(--component-tooltip-bg)] px-2 py-1 text-caption text-[var(--component-tooltip-fg)] shadow-md';

export const Avatar = forwardRef<HTMLSpanElement, AvatarProps>(function Avatar(
  { src, name, size = SIZE_DEFAULT, shape = 'circle', tooltip = false, status, fallback, sizePx, loading, className,
    'data-part': callerPart, ...rest }: AvatarProps & { 'data-part'?: string },
  ref,
) {
  const [load, setLoad] = useState<LoadStatus>('pending');
  const [tipOpen, setTipOpen] = useState(false);
  const tooltipId = useId();
  const numeric = typeof size === 'number' && Number.isFinite(size) ? size : sizePx != null && Number.isFinite(sizePx) ? sizePx : null;
  const imageRef = useRef<HTMLImageElement | null>(null);
  const hasSource = src != null && src !== '';

  // New source restarts machine; cached image outcome is read off the element.
  useLayoutEffect(() => {
    setLoad('pending');
    const image = imageRef.current;
    if (image && image.complete) setLoad(image.naturalWidth > 0 ? 'loaded' : 'failed');
  }, [src]);

  /** An explicit pending frame: no request is issued, so the skeleton is deterministic to capture. */
  const pending = loading === true;
  const state = pending ? 'loading' : !hasSource ? undefined : load === 'pending' ? 'loading' : load === 'failed' ? 'error' : undefined;
  const showsImage = !pending && hasSource && load !== 'failed';
  const showsInitials = !pending && (!hasSource || load === 'failed');
  const scale = numeric === null ? SIZE[typeof size === 'string' ? size : SIZE_DEFAULT] ?? SIZE[SIZE_DEFAULT]! : SIZE[SIZE_DEFAULT]!;
  const { glyph: Glyph, paint } = STATUS[status ?? ''] ?? STATUS_DEFAULT;
  const t = useTranslator('avatar');
  const STATUS_KEY: Record<string, string> = { online: 'statusOnline', active: 'statusActive', away: 'statusAway', idle: 'statusIdle', busy: 'statusBusy', offline: 'statusOffline', inactive: 'statusInactive' };
  const statusText = status ? (STATUS_KEY[status] ? t(STATUS_KEY[status]) : status) : '';
  /** A busy or away state is genuinely unresolved, so its dot loops; `online`/`offline` are finished. */
  const unsettled = status === 'busy' || status === 'away' || status === 'idle';

  return (
    <span
      {...rest}
      ref={ref}
      className={[ROOT, numeric === null ? scale.box : '', scale.text, SHAPE[shape] ?? SHAPE.circle, className].filter(Boolean).join(' ')}
      style={numeric !== null ? { width: numeric, height: numeric } : undefined}
      data-ui="avatar"
      data-part="root"
      data-shape={shape}
      data-state={state}
      tabIndex={tooltip ? 0 : rest.tabIndex}
      aria-describedby={tooltip && name ? tooltipId : rest['aria-describedby']}
      onFocus={(event) => { if (tooltip) setTipOpen(true); rest.onFocus?.(event); }}
      onBlur={(event) => { if (tooltip) setTipOpen(false); rest.onBlur?.(event); }}
      onPointerEnter={(event) => { if (tooltip) setTipOpen(true); rest.onPointerEnter?.(event); }}
      onPointerLeave={(event) => { if (tooltip) setTipOpen(false); rest.onPointerLeave?.(event); }}
      /* Name and presence form the label; no name makes the drawing decoration. */
      {...(name
        ? { role: 'img', 'aria-label': (rest['aria-label'] as string | undefined) ?? (status ? t('nameWithStatus', { name, status: statusText }) : name) }
        : { 'aria-hidden': true })}
    >
      {/* The image stays mounted while it can settle, since it reports status. */}
      {showsImage ? (
        <img
          ref={imageRef}
          data-part={callerPart}
          className={['size-full object-cover', SHAPE[shape] ?? SHAPE.circle, load === 'loaded' ? 'ds-list-enter [animation-duration:var(--duration-aggressive)] [animation-timing-function:var(--easing-standard)]' : 'invisible'].join(' ')}
          src={src!}
          alt=""
          aria-hidden="true"
          onLoad={() => setLoad('loaded')}
          onError={() => setLoad('failed')}
        />
      ) : null}
      {/* A pending frame never shows previous content: initials replace it. */}
      {state === 'loading' ? (
        <span
          className={`absolute inset-0 ${SHAPE[shape] ?? SHAPE.circle} bg-surface-mask ds-avatar-shimmer`}
          aria-hidden="true"
          style={{ backgroundImage: 'linear-gradient(90deg, transparent, var(--color-surface-hover), transparent)' }}
        />
      ) : null}
      <span className="sr-only truncate" data-part="label">
        {name}
      </span>
      <span
        key={status ?? ''}
        className={[
          'inline-flex items-center justify-center whitespace-nowrap',
          scale.dot,
          'absolute end-0 bottom-0 rounded-full bg-[var(--component-avatar-badge-bg)] ds-flag-pop',
          paint,
        ].join(' ')}
        data-part="badge"
        hidden={status == null || status === ''}
      >
        <Glyph aria-hidden className={`${scale.glyph} ${unsettled ? 'ds-avatar-status-pulse' : ''}`} />
      </span>
      <span
        data-part="tooltip"
        id={tooltipId}
        role="tooltip"
        hidden={!tooltip || !tipOpen}
        className={TOOLTIP}
      >
        {tooltip ? name : null}
      </span>
      <span
        className="whitespace-nowrap leading-tight"
        data-part="initials"
        hidden={!showsInitials}
        aria-hidden="true"
      >
        {/* Fallback clamps like initials so a long word never spills out. */}
        {fallback ? graphemes(fallback).slice(0, 2).join('') : initialsOf(name)}
      </span>
    </span>
  );
});
