/** Icon component: renders one glyph from the extensible icon registry. */
import { forwardRef, type SVGProps } from 'react';
import { glyphFor, isDirectional } from './registry';

/** `size` indexes the `icon.size.*` scale and nothing else; an unknown step falls back to the declared default. */
const SIZE: Record<string, string> = {
  sm: 'w-[var(--icon-size-sm)] h-[var(--icon-size-sm)]',
  md: 'w-[var(--icon-size-md)] h-[var(--icon-size-md)]',
  lg: 'w-[var(--icon-size-lg)] h-[var(--icon-size-lg)]',
};

// The root is the slot: glyph fills it; shrink-0, aspect-square, overflow-visible.
const ROOT = 'inline-block shrink-0 aspect-square align-middle overflow-visible';

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  /** A glyph name from the registry: `trash`, `check`, `chevron-right`, or one a project registered. */
  name: string;
  /** One `icon.size.*` step: `sm`, `md` (default) or `lg`. */
  size?: string;
}

/**
 * One glyph from a curated, extensible registry.
 *
 * `name` resolves against roughly 300 glyphs, grouped by the domains a product actually uses:
 * navigation and arrows, actions, files and media, communication, commerce and finance, data and
 * analytics, development and infrastructure, security, people and org, time and calendar, maps and
 * location, status and alerts, editing and formatting, devices, weather and nature, transport,
 * health, and settings. Every historically shipped name still resolves, and a better lucide name
 * for an existing concept is available as an alias rather than a rename.
 *
 * A project whose domains run past that set registers its own glyphs instead of editing this file:
 *
 * ```tsx
 * import { registerIcons } from 'design-system';
 *
 * const Hexagon = (props: SVGProps<SVGSVGElement>) => (
 *   <svg viewBox="0 0 24 24" {...props}><path d="M12 2 20 6.5v11L12 22 4 17.5v-11Z" /></svg>
 * );
 *
 * registerIcons({ 'brand-hexagon': Hexagon }); // once, at module scope
 * <Icon name="brand-hexagon" />
 * ```
 *
 * A registered name may not silently replace a shipped one: `registerIcons` throws on a collision
 * unless the caller passes `{ override: true }`. `iconNames()` lists everything currently
 * available, shipped plus registered. A name the registry does not carry renders an empty box --
 * never a throw, never a glyph standing in for the one that was asked for.
 *
 * Directional glyphs mirror under `dir="rtl"` (see `registry.ts`); the rest never do.
 *
 * With an `aria-label` (or `aria-labelledby`) the root is an `img` carrying that name; without one
 * the glyph is decorative and hidden from assistive tech -- which is what a control that labels it
 * in words needs, since the glyph would otherwise be a second, nameless image beside the label.
 */
export const Icon = forwardRef<SVGSVGElement, IconProps>(function Icon(
  { name, size = 'md', className, ...rest },
  ref,
) {
  const Glyph = glyphFor(name);
  // A caller's data-part wins; no aria-label here, the caller names the glyph.
  const declared = (rest as { 'data-part'?: string })['data-part'];
  const named = rest['aria-label'] != null || rest['aria-labelledby'] != null;
  const a11y: SVGProps<SVGSVGElement> = named
    ? { role: rest.role ?? 'img' }
    : { role: rest.role, 'aria-hidden': rest['aria-hidden'] ?? true };
  // Loader glyphs spin; standalone glyphs enter once; composed glyphs stay still.
  const spins = name === 'loader' || name === 'loader-circle' || name === 'refresh-cw' || name === 'rotate-ccw';
  const composed = declared != null;
  const rootClassName = [
    ROOT,
    SIZE[size] ?? SIZE.md,
    isDirectional(name) ? 'rtl:-scale-x-100' : '',
    spins
      ? 'ds-spin'
      : composed
        ? ''
        : 'motion-safe:[animation:ds-link-enter_var(--duration-aggressive)_var(--easing-standard)_backwards]',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <svg
      {...rest}
      {...a11y}
      ref={ref}
      data-ui="icon"
      data-part={declared ?? 'root'}
      className={rootClassName}
    >
      {/* Fill the slot, never clip: a nested svg defaults to overflow: hidden. */}
      {Glyph ? <Glyph width="100%" height="100%" className="overflow-visible" /> : null}
    </svg>
  );
});
