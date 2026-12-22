/** Card grid with masonry, infinite, truncated, list and recent-activity layouts. */
import { forwardRef, useMemo, type HTMLAttributes } from 'react';
import { Button } from '../button/Button';
import { EntityCard, type EntityCardMeta } from '../entity-card/EntityCard';
import { translatorFor } from '../messages';
import type { RowAction } from '../types';

export interface EntityCardItem {
  id: string;
  variant: 'project' | 'cycle' | 'module';
  title: string;
  identifier?: string | null;
  description?: string | null;
  cover?: string | null;
  logo?: string | null;
  metadata?: Array<EntityCardMeta>;
  progress?: number | null;
  quickActions?: Array<RowAction>;
  actor?: string | null;
  timestamp?: string | null;
}

export interface CardGridProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  layout?: 'grid' | 'masonry' | 'infinite' | 'truncated' | 'list' | 'recent';
  items: Array<EntityCardItem>;
  columns?: number;
  maxItems?: number;
  loading?: boolean;
  label?: string | null;
  onItemActivate?: (id: string) => void;
  onQuickAction?: (event: { id: string; action: string }) => void;
  onLoadMore?: () => void;
}

const RING =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const ROOT = 'relative flex w-full min-w-0 flex-col gap-3 text-text-body';
const GRID = 'w-full min-w-0';
const COLS: Record<number, string> = {
  1: 'grid grid-cols-1 gap-4',
  2: 'grid grid-cols-1 gap-4 sm:grid-cols-2',
  3: 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4',
};
const MASONRY: Record<number, string> = {
  1: 'columns-1 gap-4',
  2: 'columns-1 gap-4 sm:columns-2',
  3: 'columns-1 gap-4 sm:columns-2 lg:columns-3',
  4: 'columns-1 gap-4 sm:columns-2 lg:columns-4',
};
const COLUMN_ITEM = 'mb-4 break-inside-avoid';
const LIST = 'flex w-full min-w-0 flex-col gap-2';
const ROW =
  'flex w-full min-w-0 flex-wrap items-center gap-3 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-3 text-text-body';
const MARK =
  'inline-flex size-[var(--icon-size-lg)] shrink-0 items-center justify-center rounded-full bg-surface-inverse text-caption font-medium text-text-inverse';
const ROW_BODY = 'flex min-w-0 flex-1 flex-col gap-1';
const ROW_TITLE =
  'min-w-0 cursor-pointer bg-transparent p-0 text-start text-caption font-semibold text-text-heading focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring';
const ROW_DESC = 'min-w-0 break-words text-caption text-text-body';
const ROW_META = 'flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-text-muted';
const LOAD_MORE =
  'min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer self-center rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 text-caption text-text-body hover:bg-surface-hover';
const QUICK =
  'min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-caption text-text-body hover:bg-surface-hover';
const SKELETON = 'min-h-[var(--size-12)] w-full rounded-lg bg-surface-mask';
const EMPTY_WRAP = 'mx-auto flex w-full max-w-[min(100%,var(--size-message-max))] flex-col items-center gap-2 p-4 text-center';

/**
 * Picks the static grid or masonry column class for the requested column count.
 *
 * @param map - Column class map.
 * @param columns - Requested column count.
 * @returns The class list for the layout.
 */
const classesFor = (map: Record<number, string>, columns: number): string =>
  map[Math.min(4, Math.max(1, Math.trunc(columns) || 3))] ?? map[3]!;

export const CardGrid = forwardRef<HTMLDivElement, CardGridProps>(function CardGrid(
  {
    layout = 'grid',
    items = [],
    columns = 3,
    maxItems = 4,
    loading = false,
    label = null,
    onItemActivate,
    onQuickAction,
    onLoadMore,
    className,
    ...rest
  },
  ref,
) {
  const t = useMemo(() => translatorFor('card-grid'), []);
  const isEmpty = !loading && items.length === 0;
  const stateList = [loading ? 'loading' : null, isEmpty ? 'empty' : null].filter(Boolean) as Array<string>;
  const displayItems = layout === 'truncated' ? items.slice(0, Math.max(0, Math.trunc(maxItems) || 4)) : items;
  const truncated = layout === 'truncated' && items.length > displayItems.length;
  const rowLayout = layout === 'list' || layout === 'recent';
  const containerClass = rowLayout
    ? LIST
    : layout === 'masonry'
      ? `w-full min-w-0 ${classesFor(MASONRY, columns)}`
      : `w-full min-w-0 ${classesFor(COLS, columns)}`;

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="card-grid"
      data-part="root"
      data-layout={layout}
      data-state={stateList.length ? stateList.join(' ') : undefined}
      role="region"
      aria-label={label ?? t('label')}
      aria-busy={loading || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <div data-part="grid" role={rowLayout ? 'list' : undefined} className={containerClass}>
        {loading
          ? [0, 1, 2, 3].map((index) => (
              <div key={`skeleton-${index}`} data-part="skeleton" className={SKELETON} aria-hidden="true" />
            ))
          : rowLayout
            ? displayItems.map((item) => (
                <div key={item.id} data-part="row" role="listitem" className={ROW}>
                  <span data-part="mark" aria-hidden="true" className={MARK}>
                    {item.title.trim().charAt(0).toUpperCase()}
                  </span>
                  <div className={ROW_BODY}>
                    <Button
                      bare
                      data-part="trigger"
                      className={ROW_TITLE}
                      onActivate={() => onItemActivate?.(item.id)}
                    >
                      <span data-part="title" className="break-words">
                        {item.title}
                      </span>
                    </Button>
                    {item.description ? (
                      <span data-part="description" className={ROW_DESC}>
                        {item.description}
                      </span>
                    ) : null}
                    <span className={ROW_META}>
                      {layout === 'recent' && item.actor ? <span data-part="actor">{item.actor}</span> : null}
                      {layout === 'recent' && item.timestamp ? (
                        <time data-part="timestamp" dateTime={item.timestamp}>
                          {item.timestamp}
                        </time>
                      ) : null}
                      {(item.metadata ?? []).map((entry) => (
                        <span key={`${entry.label}-${entry.value}`} data-part="metadata">
                          {entry.label}: {entry.value}
                        </span>
                      ))}
                    </span>
                  </div>
                  <span className="flex flex-wrap items-center gap-2">
                    {(item.quickActions ?? []).map((action) => (
                      <Button
                        key={action.id}
                        bare
                        data-part="quick-action"
                        className={`${QUICK} ${RING}`}
                        aria-label={`${action.label} ${item.title}`}
                        onActivate={() => onQuickAction?.({ id: item.id, action: action.id })}
                      >
                        {action.label}
                      </Button>
                    ))}
                  </span>
                </div>
              ))
            : displayItems.map((item) => (
                <div
                  key={item.id}
                  data-part="item"
                  className={layout === 'masonry' ? COLUMN_ITEM : undefined}
                >
                  <EntityCard
                    id={item.id}
                    variant={item.variant}
                    title={item.title}
                    identifier={item.identifier ?? null}
                    description={item.description ?? null}
                    cover={item.cover ?? null}
                    logo={item.logo ?? null}
                    metadata={item.metadata ?? []}
                    progress={item.progress ?? null}
                    quickActions={item.quickActions ?? []}
                    onActivate={onItemActivate}
                    onQuickAction={onQuickAction}
                  />
                </div>
              ))}
      </div>

      {!loading && !rowLayout && (layout === 'infinite' || truncated) ? (
        <Button bare data-part="load-more" className={LOAD_MORE} onActivate={() => onLoadMore?.()}>
          {truncated ? t('showAll') : t('loadMore')}
        </Button>
      ) : null}

      <div data-part="empty" hidden={!isEmpty} className="w-full">
        {isEmpty ? (
          <div className={EMPTY_WRAP}>
            <p className="text-body font-semibold text-text-heading">{t('emptyTitle')}</p>
            <p className="text-caption text-text-muted">{t('emptyDescription')}</p>
          </div>
        ) : null}
      </div>
    </div>
  );
});
