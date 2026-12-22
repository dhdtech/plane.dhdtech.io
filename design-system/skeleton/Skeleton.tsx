/**
 * Skeleton loading placeholder component with responsive layouts per variant.
 */
import { forwardRef, type CSSProperties, type HTMLAttributes } from 'react';
import type { SkeletonLayout } from './layouts';

/** §18 — a loading placeholder that reserves the exact box of the content it replaces. */
export type SkeletonVariant =
  | 'menu'
  | 'table'
  | 'kpi'
  | 'input'
  | 'graph'
  | 'legend'
  | 'line'
  | 'heatmap'
  | 'list'
  | 'kanban-columns'
  | 'calendar-grid'
  | 'gantt-rows'
  | 'settings'
  | 'pages'
  | 'notifications'
  | 'analytics-panels';



export interface SkeletonProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  variant?: SkeletonVariant;
  /** Names one of the eight layout skeletons; wins over variant when set. */
  layout?: SkeletonLayout | null;
}

/** The entry declares no default for a non-required enum, so the house default is the first member. */
const DEFAULT_VARIANT: SkeletonVariant = 'menu';

/** One map per scale, indexed everywhere it is read (D6): what a row is, and what a block is. */
type BlockRole = 'icon' | 'line' | 'column' | 'number' | 'caption' | 'field' | 'node' | 'swatch' | 'word' | 'cell' | 'card' | 'bar' | 'dot' | 'panel';

const LAYOUT: Record<SkeletonVariant, readonly (readonly BlockRole[])[]> = {
  menu: [['icon', 'line'], ['icon', 'line', 'line'], ['icon', 'line'], ['icon', 'line', 'line'], ['icon', 'line']],
  // The narrow frame reserves the card stack the §11 table draws at 320, not one row.
  table: [['column', 'column'], ['column', 'column'], ['column', 'column'], ['column', 'column']],
  kpi: [['number', 'number', 'caption'], ['number', 'number', 'caption'], ['number', 'number', 'caption'], ['number', 'number', 'caption']],
  input: [['caption'], ['field'], ['caption'], ['field'], ['caption'], ['field']],
  // A graph draws cards in columns by depth; each layout row is one depth's cards.
  graph: [['node'], ['node', 'node'], ['node']],
  // A key draws one row per series: the swatch and the word it decodes.
  legend: [['swatch', 'word'], ['swatch', 'word'], ['swatch', 'word']],
  // One line; the caller's box is the line, so no shape of its own is reserved.
  line: [['line']],
  // A heat matrix: one row per band, one cell per x/y pair, at the heat-cell token.
  heatmap: [['cell', 'cell', 'cell', 'cell', 'cell'], ['cell', 'cell', 'cell', 'cell', 'cell'], ['cell', 'cell', 'cell', 'cell', 'cell'], ['cell', 'cell', 'cell', 'cell', 'cell']],
  // Eight named layout skeletons.
  list: [['dot', 'line'], ['dot', 'line'], ['dot', 'line'], ['dot', 'line'], ['dot', 'line']],
  'kanban-columns': [['panel'], ['panel'], ['panel']],
  'calendar-grid': [['cell', 'cell', 'cell', 'cell', 'cell', 'cell', 'cell'], ['cell', 'cell', 'cell', 'cell', 'cell', 'cell', 'cell'], ['cell', 'cell', 'cell', 'cell', 'cell', 'cell', 'cell'], ['cell', 'cell', 'cell', 'cell', 'cell', 'cell', 'cell']],
  'gantt-rows': [['bar', 'bar'], ['bar', 'bar'], ['bar', 'bar'], ['bar', 'bar']],
  settings: [['caption'], ['field'], ['caption'], ['field'], ['caption'], ['field'], ['bar']],
  pages: [['line'], ['card'], ['card']],
  notifications: [['dot', 'line'], ['dot', 'line'], ['dot', 'line'], ['dot', 'line']],
  'analytics-panels': [['card', 'card'], ['card', 'card']],
};

/**
 * The row's reserved box. Every step is a component token, never a number: the placeholder and the
 * content it stands in for read the same value, which is what keeps loading from shifting the layout.
 */
const ITEM: Record<SkeletonVariant, string> = {
  menu: 'flex min-h-[var(--component-nav-row-height)] w-full items-center gap-3 rounded-sm px-2',
  table: 'flex min-h-[var(--component-table-row-height)] w-full items-center gap-3 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-card p-4',
  kpi: 'flex min-h-[var(--component-metric-card-height,var(--component-table-row-height))] w-full items-center gap-3 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-card p-4',
  input: 'flex min-h-[var(--component-field-height)] w-full flex-col justify-center gap-2',
  // One graph depth: cards use the graph row gap and node width token.
  graph: 'flex w-[var(--component-graph-node-width)] shrink-0 flex-col gap-[var(--space-6)]',
  // One key row: the same 44px target, inset and swatch-to-word gap.
  legend: 'flex min-h-[var(--component-legend-row-height,2.75rem)] w-full items-center gap-2 rounded-md px-3 md:w-auto',
  // One line: the caller's box is the reservation; it carries no row floor.
  line: 'flex w-full items-center',
  // One matrix row: cells share one row at the chart's 1px gap.
  heatmap: 'flex w-full items-center gap-px',
  list: 'flex min-h-[var(--component-nav-row-height)] w-full items-center gap-3 rounded-sm px-2',
  'kanban-columns': 'flex min-h-[calc(var(--size-12)*4)] w-full flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-lane p-3',
  'calendar-grid': 'grid w-full grid-cols-7 gap-px',
  'gantt-rows': 'flex min-h-[var(--component-table-row-height)] w-full items-center gap-3 rounded-sm px-2',
  settings: 'flex min-h-[var(--component-field-height)] w-full flex-col justify-center gap-2',
  pages: 'flex w-full flex-col gap-2',
  notifications: 'flex min-h-[var(--component-nav-row-height)] w-full items-center gap-3 rounded-sm px-2',
  'analytics-panels': 'grid w-full grid-cols-2 gap-3',
};

// w-full on a shrinkable flex item shares one row equally, not flex-1.
const BLOCK: Record<BlockRole, string> = {
  icon: 'size-[var(--icon-size-sm)] shrink-0 rounded-full',
  line: 'h-[var(--size-2)] w-full rounded-sm',
  column: 'h-[var(--size-2)] w-full rounded-sm',
  number: 'h-[var(--size-6)] w-full rounded-sm',
  caption: 'h-[var(--size-2)] w-full rounded-sm',
  field: 'h-[var(--component-field-height)] w-full rounded-md',
  // One ghost card at the node-width token; its height is content-driven.
  node: 'h-[var(--size-12)] w-full shrink-0 rounded-md',
  // The key's swatch is the filled square legend draws, never the round icon.
  swatch: 'size-[var(--icon-size-sm)] shrink-0',
  // The key's word: a token width so rows keep a box when horizontal.
  word: 'h-[var(--size-2)] w-[var(--size-10)] shrink-0 rounded-sm',
  // One cell of the heat matrix: the chart's own square, at the heat-cell token.
  cell: 'size-[var(--component-heat-cell-size)] shrink-0 rounded-sm',
  card: 'h-[var(--size-12)] w-full rounded-md',
  bar: 'h-[var(--size-2)] w-1/2 rounded-full',
  dot: 'size-[var(--icon-size-sm)] shrink-0 rounded-full',
  panel: 'h-[var(--size-10)] w-full rounded-sm',
};

const BLOCK_INK =
  // Skeleton ink is its own semantic token, never a shared surface.
  '[background-color:var(--color-skeleton-ink,var(--color-surface-sunken))] ds-skeleton-shimmer group-hover:[animation-duration:var(--duration-fast)] ' +
  '[background-image:linear-gradient(90deg,transparent,color-mix(in_srgb,var(--color-surface-raised)_55%,transparent),transparent)]';

/** One root per variant too: the two shapes a graph asks for stand at the gap their own layout computes,
 *  and the key's root centres exactly as `legend/Legend.tsx` centres. The four original frames keep one
 *  value between them, character for character, so nothing already shipped moves. */
const ROWS = 'flex w-full flex-col gap-2';
const ROOT: Record<SkeletonVariant, string> = {
  menu: ROWS, table: ROWS, kpi: ROWS, input: ROWS,
  // Graph columns use space.4 gaps and node width, centred in the frame.
  graph: 'flex w-full flex-col items-center gap-[var(--space-4)] md:flex-row md:items-start md:justify-center',
  legend: 'flex w-full flex-col gap-2 md:flex-row md:flex-wrap md:items-center md:justify-center md:gap-x-4',
  line: 'flex w-full items-center',
  // The matrix stacks its rows at the same 1 px gap the chart draws between its cells.
  heatmap: 'flex w-full flex-col gap-px',
  list: ROWS,
  'kanban-columns': 'grid w-full grid-cols-3 gap-3',
  'calendar-grid': 'flex w-full flex-col gap-px',
  'gantt-rows': ROWS,
  settings: ROWS,
  pages: ROWS,
  notifications: ROWS,
  'analytics-panels': 'flex w-full flex-col gap-3',
};

/**
 * §18. A skeleton is a loading indicator: it is loading for as long as it is on the screen, so the
 * declared `loading` state is on the root in every frame. The root claims no role of its own
 * (`role="presentation"`) and carries NO global ARIA state, so it stays out of the accessibility tree --
 * a `role="presentation"` defeated by `aria-busy` resolves to an exposed `generic` node instead. The
 * region AROUND the skeleton sets `aria-busy` and does the announcing (contract `a11y.accessibleNameFrom`).
 * The shimmer is declared inside `@media (prefers-reduced-motion: no-preference)`, so under reduced
 * motion the shape stays exactly as reserved.
 */
export const Skeleton = forwardRef<HTMLDivElement, SkeletonProps>(function Skeleton(
  { variant = DEFAULT_VARIANT, layout, className, ...rest },
  ref,
) {
  const active: SkeletonVariant = layout ?? variant;
  const variantKey: SkeletonVariant = active in LAYOUT ? active : DEFAULT_VARIANT;
  return (
    <div
      {...rest}
      ref={ref}
      className={[ROOT[variantKey], 'group ds-suspends motion-safe:transition-colors', className].filter(Boolean).join(' ')}
      data-ui="skeleton"
      data-part="root"
      data-state="loading"
      data-variant={variantKey}
      role="presentation"
    >
      {LAYOUT[variantKey].map((blocks, row) => (
        <div
          key={row}
          data-part="item"
          className={[ITEM[variantKey], 'ds-row-enter', '[animation-delay:calc(var(--i)*var(--stagger-step))]'].join(' ')}
          style={{ '--i': Math.min(row, 8) } as CSSProperties}
        >
          {blocks.map((role, index) => (
            <div
              key={`${role}-${index}`}
              data-part="skeleton"
              data-block={role}
              className={[BLOCK[role], BLOCK_INK, '[animation-delay:calc(var(--i)*var(--stagger-step))]'].join(' ')}
              style={{ '--i': Math.min(row, 8) } as CSSProperties}
            />
          ))}
        </div>
      ))}
    </div>
  );
});
