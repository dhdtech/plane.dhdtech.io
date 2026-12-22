/**
 * §23 — the key for a chart, and the ONE key this library draws.
 *
 * CANONICAL LEGEND SPEC. Every chart pass must comply; `chart/Chart.tsx` carries the recharts side of it.
 *
 * Measured, not chosen: every number below was read off recharts 3.10.1's own rendered key as this library
 * draws it (storybook on :6007, the four chart stories, headless chromium at a 1200 px frame), then restated
 * in this library's tokens so no recharts literal is copied in. The two keys therefore read as one system.
 *
 *   swatch box        16 x 16            --icon-size-sm    recharts `iconSize={16}` (its own default is 14)
 *   swatch shape      filled square, square corners, no border
 *                                      recharts `iconType="square"`; its per-type default is a 14 x 10.5 rect
 *                                      for bar and pie and a stroked line for line and area, so the type is
 *                                      pinned to one shape on both sides
 *   swatch fill       the series token   --color-chart-series-N
 *   swatch -> label   4 px               --space-1 / gap-1   recharts: 4 px, the icon svg's margin-right
 *   label             16 px / 24 px      text-body           (--font-size-base 1rem, --line-height-normal 1.5)
 *   label colour      --color-text-body  text-text-body
 *                                      recharts colours the label with the SERIES colour by default; both sides
 *                                      are pinned to the body token instead, or the contrast pair §23 declares
 *                                      in contract.json (color.text.body on color.surface.default) is not the
 *                                      pair either key actually draws
 *   value badge       14 px / 21 px      text-caption
 *   row -> row        16 px beside the chart, 8 px stacked   --space-4 / --space-2 (md:gap-x-4, gap-2)
 *   group             one centred row under the plot   md:justify-center (recharts: `text-align: center`)
 *
 * Two values recharts draws cannot be matched and are known residuals, not oversights: it spaces its own
 * items 10 px apart (a literal inside its default content — no prop reaches it, so a later pass that wants
 * 10 px has to change the token, not the component), and it draws the key INSIDE the plot frame 5 px from
 * its edges, whereas this list is a 44 px interactive target that sits below the frame.
 */
import { forwardRef, type CSSProperties, type HTMLAttributes } from 'react';
import { Check } from 'lucide-react';
import { Button } from '../button/Button';
import type { LegendItem } from '../types';

/** §23 — the key for a chart: a swatch and a label per series, with an optional value in the badge. */
export interface LegendProps extends Omit<HTMLAttributes<HTMLUListElement>, 'onToggle' | 'hidden'> {
  items?: Array<LegendItem>;
  valueSuffix?: string;
  hidden?: Array<number>;
  onToggle?: (payload: { index: number; hidden: boolean }) => void;
}

/**
 * The swatch rides the token the series stroke rides, by the same index, so the key and the drawing
 * cannot disagree about which line is which. A logical token name (`color.chart.series.1`) resolves to
 * its custom property; a raw `--custom-property` or a literal colour is handed through untouched.
 *
 * @param color - Token name, custom property or CSS colour.
 * @returns Resolved CSS colour value.
 */
function swatchColor(color: string): string {
  const name = typeof color === 'string' ? color.trim() : '';
  if (name === '') return 'transparent';
  if (name.startsWith('--')) return `var(${name})`;
  return /^[a-z][a-z0-9-]*(\.[a-z0-9-]+)+$/i.test(name) ? `var(--${name.replace(/\./g, '-')})` : name;
}

const ROOT =
  // Phone first: entries stack; wide: one centred row. 44 px floor is height.
  'm-0 flex w-full list-none flex-col gap-2 p-0 md:flex-row md:flex-wrap md:items-center md:justify-center md:gap-x-4 ds-suspends';

/**
 * Class for a legend row. The row is a toggle button only when it has `onToggle`;
 * off rows keep full contrast and signal off with a hollow swatch and glyph.
 *
 * @param interactive - Whether the row can be toggled.
 * @returns The class list for the legend row.
 */
const itemClass = (interactive: boolean) =>
  'ds-row-enter inline-flex min-h-[var(--component-legend-row-height)] min-w-11 w-full items-center gap-1 rounded-md px-3 text-start md:w-auto' +
  (interactive
    ? ' transition-[background-color,transform] duration-[var(--duration-fast)] ease-[var(--easing-standard)]' +
      '  motion-safe:active:scale-[var(--motion-press-scale)]' +
      ' hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring' +
      ' focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default'
    : '');

// The swatch is the series key; filled square, no border, never squashes.
const SWATCH = 'inline-flex size-[var(--icon-size-sm)] shrink-0 items-center justify-center ds-flag-breathe ds-suspends';

// text: single -- wraps rather than clips at phone; full text is its name.
const LABEL = 'min-w-0 flex-1 text-body text-text-body md:flex-none';

// text: whole -- the count or value suffix is never ellipsised.
const BADGE = 'shrink-0 whitespace-nowrap text-caption font-medium tabular-nums text-text-muted';

// Check glyph uses text-text-muted: 3:1 floor, avoids series-3 green.
const STATE_GLYPH = 'inline-flex size-[var(--icon-size-sm)] shrink-0 items-center justify-center text-text-muted ds-check-pop';

export const Legend = forwardRef<HTMLUListElement, LegendProps>(function Legend(
  { items, valueSuffix, hidden, onToggle, className, ...rest },
  ref,
) {
  const entries = items ?? [];
  const off = new Set(hidden ?? []);
  const interactive = typeof onToggle === 'function';

  return (
    <ul
      {...rest}
      ref={ref}
      className={[ROOT, className].filter(Boolean).join(' ')}
      data-ui="legend"
      data-part="root"
      role="list"
    >
      {entries.map((item, index) => {
        const isHidden = off.has(index);
        const value = item.value;
        const hasValue = value != null && Number.isFinite(value);
        const style = { '--i': Math.min(index, 8) } as CSSProperties;
        const content = (
          <>
            {/* The swatch is the series key; off goes hollow as a shape signal. */}
            <span
              data-part="icon"
              className={SWATCH}
              style={
                isHidden
                  ? { boxShadow: `inset 0 0 0 2px ${swatchColor(item.color)}` }
                  : { backgroundColor: swatchColor(item.color) }
              }
              aria-hidden="true"
            />
            <span data-part="label" className={LABEL}>
              {item.label}
            </span>
            {/* A declared part is a node in every row; no value hides the badge. */}
            <span data-part="badge" className={BADGE} hidden={hasValue ? undefined : true}>
              {hasValue ? `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value)}${valueSuffix ?? ''}` : null}
            </span>
            {/* Glyph marks a toggle; off uses invisible to keep its 16 px slot. */}
            {interactive ? (
              <span
                data-part="icon"
                className={STATE_GLYPH + (isHidden ? ' invisible' : '')}
                aria-hidden="true"
              >
                <Check className="size-[var(--icon-size-sm)] shrink-0" />
              </span>
            ) : null}
          </>
        );
        // Non-toggle keys are plain list items: no button, focus or pressed state.
        if (!interactive) {
          return (
            <li key={`${index}-${item.label}`} data-part="item" className={itemClass(false)} style={style}>
              {content}
            </li>
          );
        }
        return (
          <li key={`${index}-${item.label}`}>
            <Button
              bare
              data-part="item"
              className={itemClass(true)}
              style={style}
              // Toggle state uses the glyph and aria-pressed, not colour.
              aria-pressed={!isHidden}
              data-state={!isHidden ? 'pressed' : undefined}
              onActivate={() => onToggle?.({ index, hidden: !isHidden })}
            >
              {content}
            </Button>
          </li>
        );
      })}
    </ul>
  );
});
