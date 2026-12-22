/** Layout-specific skeleton loaders sharing one geometry contract of token-sized reserved boxes. */
import { forwardRef, useMemo, type HTMLAttributes, type ReactNode } from 'react';
import { translatorFor } from '../messages';

export interface LayoutSkeletonProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  layout?: 'list' | 'kanban-columns' | 'calendar-grid' | 'gantt-rows' | 'settings' | 'pages' | 'notifications' | 'analytics-panels';
  rows?: number;
  columns?: number;
  label?: string | null;
}

type BlockRole = 'icon' | 'line' | 'cell' | 'card' | 'field' | 'bar' | 'number' | 'graph';
type Layout = NonNullable<LayoutSkeletonProps['layout']>;

const INK = 'bg-[var(--color-skeleton-ink,var(--color-surface-sunken))] ds-skeleton-shimmer';
const ROOT = 'flex w-full min-w-0 flex-col gap-3';
const ITEM_ROW = 'flex min-h-[var(--component-table-row-height)] w-full items-center gap-3';
const COLUMN = 'flex min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3';
const CARD = 'min-h-[var(--size-12)] w-full rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-card p-2';
const PANEL = 'flex min-h-[var(--size-12)] min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3';
const GRID_COLS: Record<number, string> = {
  1: 'grid w-full grid-cols-1 gap-3',
  2: 'grid w-full grid-cols-1 gap-3 sm:grid-cols-2',
  3: 'grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4',
};

/** Shared geometry contract: every role maps to a component or space token, never a literal. */
const BLOCK: Record<BlockRole, string> = {
  icon: 'size-[var(--icon-size-md)] shrink-0 rounded-full',
  line: 'h-[var(--size-2)] w-full rounded-sm',
  cell: 'min-h-[var(--component-table-row-height)] w-full rounded-md',
  card: 'min-h-[var(--size-12)] w-full rounded-md',
  field: 'min-h-[var(--component-field-height)] w-full rounded-md',
  bar: 'h-[var(--size-2)] rounded-full',
  number: 'h-[var(--size-6)] w-1/2 rounded-sm',
  graph: 'min-h-[var(--size-12)] w-full rounded-md',
};

const blockClass = (role: BlockRole, extra = '') => [BLOCK[role], INK, extra].filter(Boolean).join(' ');

/**
 * One placeholder block.
 *
 * @param props - Block role and optional extra classes.
 * @returns The skeleton block element.
 */
const Block = ({ role, extra = '' }: { role: BlockRole; extra?: string }) => (
  <div data-part="skeleton" data-block={role} aria-hidden="true" className={blockClass(role, extra)} />
);

/**
 * Clamps a count into the supported geometry range.
 *
 * @param value - Requested count.
 * @param min - Minimum.
 * @param max - Maximum.
 * @param fallback - Fallback when not finite.
 * @returns Clamped count.
 */
const countOf = (value: number, min: number, max: number, fallback: number): number => {
  const n = Number.isFinite(value) ? Math.trunc(value) : fallback;
  return Math.min(max, Math.max(min, n));
};

export const LayoutSkeleton = forwardRef<HTMLDivElement, LayoutSkeletonProps>(function LayoutSkeleton(
  { layout = 'list', rows = 4, columns = 3, label = null, className, ...rest },
  ref,
) {
  const t = useMemo(() => translatorFor('layout-skeleton'), []);
  const rowCount = countOf(rows, 1, 12, 4);
  const colCount = countOf(columns, 1, 4, 3);

  const renderBlocks = (): ReactNode => {
    if (layout === 'kanban-columns') {
      return (
        <div className={GRID_COLS[colCount]}>
          {Array.from({ length: colCount }, (_, column) => (
            <div key={column} data-part="item" className={COLUMN}>
              <Block role="line" extra="w-1/2" />
              {Array.from({ length: rowCount }, (_, row) => (
                <div key={row} className={CARD}>
                  <Block role="card" />
                </div>
              ))}
            </div>
          ))}
        </div>
      );
    }
    if (layout === 'calendar-grid') {
      return (
        <div className="grid w-full grid-cols-7 gap-1">
          {Array.from({ length: rowCount * 7 }, (_, index) => (
            <div key={index} data-part="item" className="min-w-0">
              <Block role="cell" />
            </div>
          ))}
        </div>
      );
    }
    if (layout === 'gantt-rows') {
      return (
        <div className="flex w-full flex-col gap-2">
          {Array.from({ length: rowCount }, (_, index) => (
            <div key={index} data-part="item" className={ITEM_ROW}>
              <Block role="line" extra="w-1/4 shrink-0" />
              <div className="min-w-0 flex-1">
                <Block role="bar" extra={index % 2 === 0 ? 'w-2/3' : 'w-1/2'} />
              </div>
            </div>
          ))}
        </div>
      );
    }
    if (layout === 'settings') {
      return (
        <div className="flex w-full flex-col gap-3">
          {Array.from({ length: rowCount }, (_, index) => (
            <div key={index} data-part="item" className="flex w-full min-w-0 flex-col gap-2">
              <Block role="line" extra="w-1/3" />
              <Block role="field" />
            </div>
          ))}
        </div>
      );
    }
    if (layout === 'pages') {
      return (
        <div className="flex w-full flex-col gap-3">
          <div data-part="item" className="flex min-h-[var(--component-table-row-height)] items-center">
            <Block role="number" />
          </div>
          {Array.from({ length: rowCount }, (_, index) => (
            <div key={index} data-part="item" className="flex w-full min-w-0 flex-col gap-2">
              <Block role="line" />
              <Block role="line" extra={index % 2 === 0 ? 'w-5/6' : 'w-3/4'} />
            </div>
          ))}
        </div>
      );
    }
    if (layout === 'notifications') {
      return (
        <div className="flex w-full flex-col gap-2">
          {Array.from({ length: rowCount }, (_, index) => (
            <div key={index} data-part="item" className={ITEM_ROW}>
              <Block role="icon" />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Block role="line" />
                <Block role="line" extra="w-2/3" />
              </div>
            </div>
          ))}
        </div>
      );
    }
    if (layout === 'analytics-panels') {
      return (
        <div className={GRID_COLS[colCount]}>
          {Array.from({ length: colCount }, (_, index) => (
            <div key={index} data-part="item" className={PANEL}>
              <Block role="number" />
              <Block role="graph" />
              <Block role="line" extra="w-2/3" />
            </div>
          ))}
        </div>
      );
    }
    return (
      <div className="flex w-full flex-col gap-2">
        {Array.from({ length: rowCount }, (_, index) => (
          <div key={index} data-part="item" className={ITEM_ROW}>
            <Block role="icon" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Block role="line" extra="w-1/3" />
              <Block role="line" extra="w-2/3" />
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="layout-skeleton"
      data-part="root"
      data-layout={layout}
      data-state="loading"
      role="status"
      aria-busy="true"
      aria-label={label ?? t('loading')}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      {renderBlocks()}
    </div>
  );
});
