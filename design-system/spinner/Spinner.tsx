/** Spinner: indeterminate circular loading indicator sized on the icon scale. */
import { forwardRef, type HTMLAttributes } from 'react';
import { translatorFor } from '../messages';

export interface SpinnerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** One `icon.size.*` step: `sm`, `md` (default) or `lg`. */
  size?: string;
  /** `default` for a surface, `inverse` over a dark one, `current` inside a control. */
  tone?: string;
}

/** The ring's own slot: the root measures exactly what the ring measures, so it sits inside a line of
 *  text or a host's icon slot without inflating either. A spinner is a passive indicator, not a control,
 *  so it carries no touch floor of its own — and it carries no animation of its own either, so the box
 *  the ring is measured against is never the entrance's scale(.7). */
const ROOT = 'inline-flex items-center justify-center align-middle';

/** The ring's own box, from the same `icon.size.*` scale the contract points §17 at. */
const SIZE: Record<string, string> = {
  sm: 'w-[var(--icon-size-sm)] h-[var(--icon-size-sm)]',
  md: 'w-[var(--icon-size-md)] h-[var(--icon-size-md)]',
  lg: 'w-[var(--icon-size-lg)] h-[var(--icon-size-lg)]',
};

// default on surface.default; current inside a Button, inverse on dark surface.
const TONE: Record<string, string> = {
  default: 'text-surface-brand',
  inverse: 'text-text-inverse',
  current: 'text-current',
};

/**
 * §17 — indeterminate circular loading. The ring is one dash of the full circle so every painted
 * pixel is the tone's own ink; a faint track would be the only ink below the 3:1 a graphic owes.
 *
 * One rotation, one source: the loop is the `motion.loop.duration` token, so a re-skin retimes it by
 * changing a token alone. Under reduced motion the rotation is dropped and the ring holds a static
 * frame — loading is carried by the ring's presence, `aria-busy` and the accessible label, which is
 * the library's unconditional gate: no animation keeps running under `prefers-reduced-motion: reduce`.
 */
export const Spinner = forwardRef<HTMLDivElement, SpinnerProps>(function Spinner(
  { size = 'md', tone = 'default', className, ...rest },
  ref,
) {
  const t = translatorFor('spinner');

  return (
    <div
      {...rest}
      ref={ref}
      role="status"
      aria-busy="true"
      aria-label={rest['aria-label'] ?? t('loading')}
      data-ui="spinner"
      data-part="root"
      data-state="loading"
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      {/* overflow-visible: rotating SVG box inflates; ink stays in the slot. */}
      <svg
        data-part="indicator"
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 24 24"
        fill="none"
        className={[SIZE[size] ?? SIZE.md, TONE[tone] ?? TONE.default, 'shrink-0 overflow-visible']
          .filter(Boolean)
          .join(' ')}
      >
        {/* 2πr=62.83; rotate the circle, not the box; inline the arc animation. */}
        <circle className="origin-center motion-safe:animate-[spin_var(--motion-loop-duration)_linear_infinite,ds-sp-arc_var(--duration-cinematic)_ease-in-out_infinite]" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="44 18.83" />
      </svg>
    </div>
  );
});
