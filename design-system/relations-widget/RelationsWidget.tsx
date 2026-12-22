/** RelationsWidget: relation groups, chips/counts, target search with no-results and relation selector. */
import { forwardRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import { ArrowUp, Ban, CircleDot, CornerDownRight, Plus, RefreshCw, Search, Trash2 } from 'lucide-react';
import { translatorFor } from '../messages';
import { FOCUS, TOUCH, cx, joinStates } from '../core/work-item/ui';
import type { RelationEntry } from '../core/work-item/types';

export type RelationType = 'blocks' | 'blocked' | 'relates';

export interface RelationsWidgetProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  relations?: RelationEntry[];
  searchQuery?: string;
  searchResults?: RelationEntry[];
  searchLoading?: boolean;
  loading?: boolean;
  error?: string | null;
  defaultType?: RelationType;
  onSearch?: (query: string) => void;
  onAdd?: (targetId: string, type: string) => void;
  onRemove?: (id: string) => void;
  onRetry?: () => void;
}

const TYPES: RelationType[] = ['blocks', 'blocked', 'relates'];
const TYPE_KEY: Record<RelationType, string> = { blocks: 'typeBlocks', blocked: 'typeBlocked', relates: 'typeRelates' };
const ICON: Record<RelationType, ReactNode> = {
  blocks: <Ban aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
  blocked: <ArrowUp aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
  relates: <CornerDownRight aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
};

export const RelationsWidget = forwardRef<HTMLDivElement, RelationsWidgetProps>(function RelationsWidget(
  {
    relations = [], searchQuery = '', searchResults = [], searchLoading = false, loading = false, error = null,
    defaultType = 'blocks', onSearch, onAdd, onRemove, onRetry, className, ...rest
  },
  ref,
) {
  const t = translatorFor('relations-widget');
  const [query, setQuery] = useState(searchQuery);
  const [relationType, setRelationType] = useState<RelationType>(defaultType);
  const trimmed = query.trim();
  const noResults = trimmed.length > 0 && searchResults.length === 0;
  const state = joinStates(
    loading && 'loading',
    Boolean(error) && 'error',
    relations.length === 0 && 'empty',
    searchLoading && 'searching',
    noResults && 'no-results',
  );

  const countOf = (type: RelationType) => relations.filter((r) => r.type === type).length;

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="relations-widget"
      data-part="root"
      data-state={state}
      role="region"
      aria-label={t('rootLabel')}
      className={cx('flex w-full min-w-0 flex-col gap-3 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3 text-body text-text-body', className)}
    >
      <header data-part="header" className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <h2 className="text-subtitle font-medium text-text-heading">{t('title')}</h2>
        <div className="flex flex-wrap items-center gap-1">
          {TYPES.map((type) => (
            <span key={type} data-part="chip" className="inline-flex items-center gap-1 rounded-sm bg-surface-selected px-2 py-1 text-caption text-text-body">
              {ICON[type]}
              {t(TYPE_KEY[type])}
              <span aria-label={t('countOf', { type: t(TYPE_KEY[type]), count: countOf(type) })}>{countOf(type)}</span>
            </span>
          ))}
        </div>
      </header>

      {loading && (
        <div data-part="loading" role="status" aria-live="polite" className="text-caption text-text-muted">{t('loading')}</div>
      )}
      {error && (
        <div data-part="error" role="alert" className="flex flex-wrap items-center gap-2 text-caption text-error">
          <span>{error}</span>
          <button type="button" data-part="retry" onClick={() => onRetry?.()} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption`}>
            {t('retry')}
          </button>
        </div>
      )}

      <div data-part="groups" className="flex min-w-0 flex-col gap-2">
        {!loading && relations.length === 0 && !error && (
          <div data-part="empty" data-text="wrap" className="text-caption text-text-muted">{t('emptyFirstUse')}</div>
        )}
        {TYPES.map((type) => {
          const rows = relations.filter((r) => r.type === type);
          if (rows.length === 0) return null;
          return (
            <section key={type} data-part="group" className="flex min-w-0 flex-col gap-1">
              <h3 data-part="group-heading" className="flex items-center gap-1 text-caption font-medium text-text-heading">
                {ICON[type]}
                {t(TYPE_KEY[type])}
              </h3>
              <ul className="flex min-w-0 flex-col gap-1">
                {rows.map((relation) => (
                  <li key={relation.id} data-part="relation" className="flex min-w-0 flex-wrap items-center gap-2 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-default px-2 py-1 text-caption">
                    <span data-part="relation-title" data-text="single" className="min-w-0 flex-1 truncate whitespace-nowrap text-text-body">
                      {relation.identifier} {relation.label}
                    </span>
                    <button
                      type="button"
                      data-part="remove"
                      aria-label={t('removeNamed', { title: relation.label })}
                      onClick={() => onRemove?.(relation.id)}
                      className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-1 text-error`}
                    >
                      <Trash2 aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <section data-part="selector" className="flex min-w-0 flex-col gap-2 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-2">
        <h3 className="text-caption font-medium text-text-heading">{t('selectorLabel')}</h3>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <label className="flex min-w-0 flex-1 items-center gap-1 text-caption text-text-muted">
            <Search aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />
            <input
              data-part="search"
              type="search"
              aria-label={t('searchLabel')}
              placeholder={t('searchPlaceholder')}
              value={query}
              onChange={(e) => { setQuery(e.target.value); onSearch?.(e.target.value); }}
              className={`${FOCUS} min-h-[var(--component-field-height)] min-w-0 flex-1 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-caption text-text-body`}
            />
          </label>
          <select
            data-part="type-select"
            aria-label={t('typeSelectLabel')}
            value={relationType}
            onChange={(e) => setRelationType(e.target.value as RelationType)}
            className={`${FOCUS} min-h-[var(--component-field-height)] rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-caption text-text-body`}
          >
            {TYPES.map((type) => <option key={type} value={type}>{t(TYPE_KEY[type])}</option>)}
          </select>
        </div>
        {searchLoading && (
          <div role="status" aria-live="polite" className="flex items-center gap-2 text-caption text-text-muted">
            <RefreshCw aria-hidden="true" className="motion-safe:animate-spin h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
            {t('searching')}
          </div>
        )}
        {noResults && !searchLoading && (
          <div data-part="no-results" role="status" aria-live="polite" className="text-caption text-text-muted">
            {t('noResults', { query: trimmed })}
          </div>
        )}
        {searchResults.length > 0 && (
          <ul className="flex min-w-0 flex-col gap-1">
            {searchResults.map((target) => (
              <li key={target.id} className="flex min-w-0 items-center gap-2">
                <button
                  type="button"
                  data-part="result"
                  onClick={() => onAdd?.(target.targetId, relationType)}
                  className={`${TOUCH} min-w-0 flex-1 justify-start border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body`}
                >
                  <Plus aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />
                  <span className="min-w-0 truncate whitespace-nowrap">{target.identifier} {target.label}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
});

