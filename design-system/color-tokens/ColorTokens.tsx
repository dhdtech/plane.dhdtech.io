/**
 * Colour token swatch grid rendered from the contract token set.
 */
import { forwardRef, type CSSProperties, type HTMLAttributes } from 'react';
import { tokens } from '../contract.json' with { type: 'json' };
import { buildGroups, type ColorToken } from './groups';

/**
 * §1 — the token set as a swatch grid: brand, neutral, semantic, text, border and surface, each swatch
 * carrying its light value and — where the token declares one — its dark value.
 *
 * The list is read from `contract.json` at runtime rather than copied, so a token the contract gains
 * appears here without this file changing, and no token the contract carries can go missing.
 */
export type ColorTokensProps = Omit<HTMLAttributes<HTMLElement>, 'children'>;

/** The region's accessible name. The contract declares no `messages` key for this entry, so the one name
 *  §1's `accessibleNameFrom` asks for ("the swatch grid's aria-label") is stated here. */
const GRID_LABEL = 'Color tokens';

/** The swatch groups, read from the contract token set so new token families appear without copying. */
const GROUPS = buildGroups(tokens as Record<string, ColorToken>);

/** Builds the token's custom property reference: `color.brand.500` -> `--color-brand-500`. */
const cssVar = (name: string) => `var(--${name.replace(/\./g, '-')})`;

const ROOT = 'flex w-full flex-col gap-5';
const GROUP = 'flex flex-col gap-2';
/** Two items per row at 320 (M2: the grid wraps, it never scrolls sideways); more columns as it widens. */
const GRID = 'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4';
/** The card is a static surface: the component declares no state and no motion (contract `states: []`,
 *  `motion.states: []`), so it wears no hover shadow, focus ring or keyline motion and never signals an
 *  interaction it does not have. Its fill is the opaque `color.surface.raised` token — a translucent card
 *  is the token's job, never a `/60` class modifier. */
const ITEM = 'flex min-h-[var(--component-field-height)] flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3';
/** The swatch border is the only boundary a near-surface fill has: `border.card` clears 3:1 on the dark
 *  card (4.05:1) where `border.default` does not (2.89:1) — WCAG 1.4.11, a graphical object that carries
 *  meaning. */
const SWATCH = 'block min-h-[var(--size-12)] w-full rounded-sm border-[length:var(--border-width-hairline)] border-border-card';
/** `whole`: a value a modern palette emits — `oklch(62.3% 0.214 259.815)` — wraps inside the card and
 *  never paints past it, so the caption and the dark value are read in full at every width. */
const METER = 'block min-w-0 whitespace-normal [overflow-wrap:anywhere] font-mono text-caption text-text-muted';

export const ColorTokens = forwardRef<HTMLElement, ColorTokensProps>(function ColorTokens(
  { className, ...rest },
  ref,
) {
  return (
    <section
      {...rest}
      ref={ref}
      role="region"
      aria-label={GRID_LABEL}
      data-ui="color-tokens"
      data-part="root"
      className={[ROOT, 'motion-safe:active:animate-[ds-save-pop_var(--duration-slow)_var(--easing-standard)]', className].filter(Boolean).join(' ')}
    >
      {GROUPS.map((group, g) => {
        const groupId = `color-tokens-${group.heading.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
        return (
        <div
          key={group.heading}
          role="group"
          aria-labelledby={groupId}
          className={GROUP}
        >
          {/* group-heading: whole — full-width real heading above its swatches. */}
          <h3
            id={groupId}
            data-part="group-heading"
            style={{ '--i': Math.min(g, 8) } as CSSProperties}
            className="ds-row-enter block w-full whitespace-nowrap text-heading font-semibold text-text-heading"
          >
            {group.heading}
          </h3>
          <div className={GRID}>
            {group.swatches.map(({ name, value, dark }, i) => (
              // The item is a static 44x44 target, not focusable; the label names it.
              <div
                key={name}
                data-part="item"
                data-part-label
                style={{ '--i': Math.min(i, 8) } as CSSProperties}
                className={`${ITEM} ds-list-enter`}
              >
                {/* The swatch always paints light via data-theme="light". */}
                <span aria-hidden="true" data-theme="light" className={SWATCH} style={{ backgroundColor: cssVar(name) }} />
                {/* label: whole — full name wrapped, never hover-only. */}
                <span data-part="label" className="block w-full [overflow-wrap:anywhere] text-caption font-medium text-text-body">
                  {name}
                </span>
                {/* caption: whole — the light value, named, in full, never cut. */}
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-caption text-text-muted">Light</span>
                  <code data-part="caption" className={METER}>
                    {value}
                  </code>
                </span>
                {/* dark-value: whole — named wrapped line beside dark swatch. */}
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-caption text-text-muted">Dark</span>
                  {dark !== null ? (
                    <>
                      <span
                        aria-hidden="true"
                        data-theme="dark"
                        className="ds-bucket-in block size-4 shrink-0 rounded-sm border-[length:var(--border-width-hairline)] border-border-card"
                        style={{ backgroundColor: cssVar(name) }}
                      />
                      <span data-part="dark-value" className={METER}>
                        {dark}
                      </span>
                    </>
                  ) : (
                    <span className="text-caption text-text-muted">same</span>
                  )}
                </span>
              </div>
            ))}
          </div>
        </div>
        );
      })}
    </section>
  );
});
