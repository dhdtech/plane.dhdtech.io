import { forwardRef, useContext, type HTMLAttributes } from 'react';
import { useSurface, type Surface } from '../core/_kit/theme';
import { LogoAssetsContext, type LogoAssets } from './assets';

/**
 * §79 — the logo the user supplied, and only that: three forms, two theme cuts, five heights. A requested
 * form the run supplied no asset for falls back to the full lockup; a full lockup with no asset renders the
 * app name as plain text — the `fallback` state — so no frame draws a placeholder or a broken image.
 */
export type LogoVariant = 'full' | 'mark' | 'wordmark';
export type LogoTone = 'auto' | 'light' | 'dark';
export type LogoSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface LogoProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  variant?: LogoVariant;
  tone?: LogoTone;
  /** The mark's height, and the title's step beside it. */
  size?: LogoSize;
  alt: string;
}

const DEFAULT_VARIANT: LogoVariant = 'full';
const DEFAULT_TONE: LogoTone = 'auto';
const DEFAULT_SIZE: LogoSize = 'md';

/** The cut the requested form and tone read on this surface, and the form that actually draws: the requested
 *  one, the full lockup when the requested form has no asset, or none at all when there is no full lockup. */
function resolve(
  variant: LogoVariant,
  tone: LogoTone,
  surface: Surface,
  supplied: LogoAssets,
): { source: string | null; variant: LogoVariant } {
  const cut = tone === 'auto' ? surface : tone;
  const requested = supplied[variant]?.[cut];
  if (requested) return { source: requested, variant };
  const full = supplied.full?.[cut];
  if (full) return { source: full, variant: 'full' };
  return { source: null, variant };
}

/**
 * One map: the mark's height is that rung's token, and the title steps with it through the library's own type
 * steps — each step carries its own weight, and display and heading step one size down at or below
 * `breakpoint.sm` (M2, M5) exactly as every other specimen does. Five heights meet four title sizes, so the
 * two largest share `text-display` — the library declares no title size above it.
 */
const SIZE: Record<LogoSize, { image: string; title: string }> = {
  xs: { image: 'h-[var(--component-logo-size-xs)]', title: 'text-caption' },
  sm: { image: 'h-[var(--component-logo-size-sm)]', title: 'text-body' },
  md: { image: 'h-[var(--component-logo-size-md)]', title: 'text-heading max-sm:text-heading-narrow' },
  lg: { image: 'h-[var(--component-logo-size-lg)]', title: 'text-display max-sm:text-display-narrow' },
  xl: { image: 'h-[var(--component-logo-size-xl)]', title: 'text-display max-sm:text-display-narrow' },
};

const ROOT = 'inline-flex max-w-full items-center gap-2 text-text-heading';
const IMAGE = 'w-auto max-w-full shrink-0 object-contain';

export const Logo = forwardRef<HTMLSpanElement, LogoProps>(function Logo(
  { variant = DEFAULT_VARIANT, tone = DEFAULT_TONE, size = DEFAULT_SIZE, alt, className, ...rest },
  ref,
) {
  const surface = useSurface();
  const supplied = useContext(LogoAssetsContext);
  const { source, variant: drawn } = resolve(variant, tone, surface, supplied);
  const scale = SIZE[size];
  const rootClassName = [ROOT, className].filter(Boolean).join(' ');
  const fallback = source === null;

  return (
    <span
      {...rest}
      ref={ref}
      data-ui="logo"
      data-part="root"
      data-variant={drawn}
      data-tone={tone}
      data-size={size}
      data-state={fallback ? 'fallback' : undefined}
      role="img"
      aria-label={alt}
      className={rootClassName}
    >
      {/* The name is the root's, so the mark is drawn as decoration: one accessible name, never two. */}
      {source ? (
        <img data-part="image" src={source} alt="" className={[IMAGE, scale.image, 'ds-flag-pop [animation-delay:var(--duration-fast)]'].join(' ')} />
      ) : null}
      {/* The full lockup draws the name beside the mark; the fallback draws it alone, as plain text. */}
      {drawn === 'full' || fallback ? (
        <span data-part="title" className={[scale.title, 'ds-icon-travel-in [animation-delay:var(--duration-base)]'].join(' ')}>
          {alt}
        </span>
      ) : null}
    </span>
  );
});
