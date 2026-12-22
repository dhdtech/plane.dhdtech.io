/** ActivityFeed: unified work-item timeline combining comments and typed system events with filter, sort and retry. */
import { forwardRef, useState, type HTMLAttributes } from 'react';
import { ChevronDown, Clock, RefreshCw, Search } from 'lucide-react';
import { translatorFor } from '../messages';
import { FOCUS, TOUCH, cx, formatDateTime, joinStates } from '../core/work-item/ui';
import type { ActivityEventEntry } from '../core/work-item/types';

export type ActivityVariant = 'work-item' | 'inbox';
export type ActivitySort = 'asc' | 'desc';

export interface ActivityFeedProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  id: string;
  events?: ActivityEventEntry[];
  variant?: ActivityVariant;
  loading?: boolean;
  error?: string | null;
  partial?: string | null;
  cleared?: boolean;
  filterTypes?: string[];
  availableTypes?: string[];
  sort?: ActivitySort;
  filterOpen?: boolean;
  onSortChange?: (sort: ActivitySort) => void;
  onFilterOpenChange?: (open: boolean) => void;
  onFilterChange?: (types: string[]) => void;
  onRetry?: () => void;
  onInboxAction?: (id: string, action: string) => void;
}

const KIND_KEY: Record<string, string> = {
  state: 'eventState', assignee: 'eventAssignee', priority: 'eventPriority', name: 'eventName',
  description: 'eventDescription', parent: 'eventParent', relations: 'eventRelations', dates: 'eventDates',
  cycle: 'eventCycle', module: 'eventModule', labels: 'eventLabels', links: 'eventLinks',
  attachments: 'eventAttachments', archive: 'eventArchive', inbox: 'eventInbox', estimate: 'eventEstimate',
  comment: 'eventComment',
};
const KIND_LABEL: Record<string, string> = {
  state: 'typeState', assignee: 'typeAssignee', priority: 'typePriority', name: 'typeName',
  description: 'typeDescription', parent: 'typeParent', relations: 'typeRelations', dates: 'typeDates',
  cycle: 'typeCycle', module: 'typeModule', labels: 'typeLabels', links: 'typeLinks',
  attachments: 'typeAttachments', archive: 'typeArchive', inbox: 'typeInbox', estimate: 'typeEstimate',
  comment: 'typeComment',
};
const ALL_KINDS = Object.keys(KIND_KEY);

export const ActivityFeed = forwardRef<HTMLDivElement, ActivityFeedProps>(function ActivityFeed(
  {
    id, events = [], variant = 'work-item', loading = false, error = null, partial = null, cleared = false,
    filterTypes, availableTypes, sort = 'desc', filterOpen = true, onSortChange, onFilterOpenChange,
    onFilterChange, onRetry, onInboxAction, className, ...rest
  },
  ref,
) {
  const t = translatorFor('activity-feed');
  const kinds = availableTypes && availableTypes.length > 0 ? availableTypes : ALL_KINDS;
  const initialFilter = filterTypes && filterTypes.length > 0 ? filterTypes : kinds;
  const [selectedTypes, setSelectedTypes] = useState<Set<string>>(() => new Set(initialFilter));
  const [sortState, setSortState] = useState<ActivitySort>(sort);
  const [filterOpenState, setFilterOpenState] = useState(filterOpen);
  const [announcement, setAnnouncement] = useState('');

  const sorted = [...events].sort((a, b) =>
    sortState === 'asc' ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt));
  const filtered = sorted.filter((e) => selectedTypes.has(e.kind));
  const noResults = events.length > 0 && !loading && !error && filtered.length === 0;
  const empty = events.length === 0 && !cleared;
  const state = joinStates(
    loading && 'loading',
    Boolean(error) && 'error',
    Boolean(partial) && 'partial',
    empty && 'empty',
    events.length === 0 && cleared && 'cleared',
    noResults && 'no-results',
    sortState === 'asc' && 'sorted-asc',
    sortState === 'desc' && 'sorted-desc',
    variant === 'inbox' && 'inbox',
  );

  const toggleSort = () => {
    const next: ActivitySort = sortState === 'asc' ? 'desc' : 'asc';
    setSortState(next);
    onSortChange?.(next);
  };

  const toggleFilterOpen = () => {
    const next = !filterOpenState;
    setFilterOpenState(next);
    onFilterOpenChange?.(next);
  };

  const toggleType = (kind: string) => {
    if (selectedTypes.has(kind) && selectedTypes.size === 1) {
      setAnnouncement(t('lastTypeKept'));
      onFilterChange?.(Array.from(selectedTypes));
      return;
    }
    const next = new Set(selectedTypes);
    if (next.has(kind)) next.delete(kind);
    else next.add(kind);
    setSelectedTypes(next);
    setAnnouncement('');
    onFilterChange?.(Array.from(next));
  };

  const describe = (event: ActivityEventEntry): string => {
    const props = {
      actor: event.actor,
      from: event.from ?? t('none'),
      to: event.to ?? t('none'),
      workItem: event.workItemLabel ?? t('workItemFallback'),
    };
    return t(KIND_KEY[event.kind] ?? 'eventUnknown', props);
  };

  return (
    <div
      {...rest}
      ref={ref}
      id={id}
      data-ui="activity-feed"
      data-part="root"
      data-state={state}
      data-sort={sortState}
      aria-busy={loading || undefined}
      role="region"
      aria-label={t('rootLabel')}
      className={cx('flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3 text-body text-text-body', className)}
    >
      <header data-part="header" className="flex min-w-0 items-center justify-between gap-2">
        <h2 className="text-subtitle font-medium text-text-heading">{variant === 'inbox' ? t('inboxTitle') : t('title')}</h2>
        <span className="whitespace-nowrap text-caption text-text-muted">{t('count', { count: events.length })}</span>
      </header>

      <div data-part="toolbar" className="flex min-w-0 flex-wrap items-center gap-2">
        <button
          type="button"
          data-part="sort"
          aria-label={t('toggleSort')}
          onClick={toggleSort}
          className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body`}
        >
          <Clock aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          {sortState === 'asc' ? t('sortAsc') : t('sortDesc')}
        </button>
        <button
          type="button"
          data-part="trigger"
          aria-haspopup="menu"
          aria-expanded={filterOpenState}
          onClick={toggleFilterOpen}
          className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body`}
        >
          <Search aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          {t('filter')}
          <ChevronDown aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
        </button>
        <button
          type="button"
          data-part="retry"
          hidden={!error && !partial}
          onClick={() => onRetry?.()}
          className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body`}
        >
          <RefreshCw aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          {t('retry')}
        </button>
        <span data-part="status" role="status" aria-live="polite" className="min-w-0 text-caption text-text-muted">{announcement}</span>
      </div>

      <div
        data-part="panel"
        role="menu"
        aria-label={t('filterTitle')}
        hidden={!filterOpenState}
        className="flex min-w-0 flex-wrap gap-1 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-2"
      >
        {kinds.map((kind) => {
          const active = selectedTypes.has(kind);
          return (
            <button
              key={kind}
              type="button"
              role="menuitemcheckbox"
              data-part="filter-option"
              data-kind={kind}
              aria-checked={active}
              aria-pressed={active}
              onClick={() => toggleType(kind)}
              className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption ${active ? 'border-border-selected bg-surface-selected text-text-body' : 'bg-surface-raised text-text-muted'}`}
            >
              {t(KIND_LABEL[kind] ?? 'typeUnknown')}
            </button>
          );
        })}
      </div>

      {loading && (
        <div data-part="loader" role="status" aria-live="polite" className="flex flex-col gap-2">
          <span className="text-caption text-text-muted">{t('loading')}</span>
          <div data-part="skeleton" className="h-6 w-full rounded-sm bg-surface-sunken" />
          <div data-part="skeleton" className="h-6 w-4/5 rounded-sm bg-surface-sunken" />
        </div>
      )}
      {error && (
        <div data-part="error" role="alert" className="break-words text-caption text-error">{error}</div>
      )}
      {partial && (
        <div data-part="partial-error" role="status" aria-live="polite" className="rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-alert px-2 py-1 text-caption text-state-partial">
          {partial}
        </div>
      )}
      {!loading && !error && empty && (
        <div data-part="empty" data-text="wrap" className="text-caption text-text-muted">{t('empty')}</div>
      )}
      {!loading && !error && events.length === 0 && cleared && (
        <div data-part="empty" data-text="wrap" className="text-caption text-text-muted">{t('cleared')}</div>
      )}
      {noResults && (
        <div data-part="no-results" role="status" aria-live="polite" className="text-caption text-text-muted">{t('noResults')}</div>
      )}

      <div data-part="timeline" role="log" aria-label={t('timelineLabel')} className="flex min-w-0 flex-col gap-2">
        {!loading && !error && filtered.map((event) => {
          if (event.kind === 'comment') {
            return (
              <article key={event.id} data-part="comment" className="flex min-w-0 flex-col gap-1 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-2">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span data-part="actor" className="text-caption font-medium text-text-heading">{event.actor}</span>
                  <time data-part="timestamp" dateTime={event.createdAt} className="whitespace-nowrap text-caption text-text-muted">
                    {formatDateTime(event.createdAt)}
                  </time>
                </div>
                <p data-part="body-text" data-text="wrap" className="min-w-0 break-words text-caption text-text-body">{event.body ?? ''}</p>
              </article>
            );
          }
          return (
            <article key={event.id} data-part="event" data-kind={event.kind} className="flex min-w-0 flex-col gap-1 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-2 text-caption">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span data-part="actor" className="rounded-sm bg-surface-selected px-1 font-medium text-text-heading">{event.actor}</span>
                {(event.workItemLabel || event.workItemId) && (
                  <span data-part="work-item" className="rounded-sm bg-surface-sunken px-1 text-text-body">{event.workItemLabel ?? event.workItemId}</span>
                )}
                <time data-part="timestamp" dateTime={event.createdAt} className="whitespace-nowrap text-text-muted">
                  {formatDateTime(event.createdAt)}
                </time>
              </div>
              <p data-part="body-text" data-text="wrap" className="min-w-0 break-words text-text-body">{describe(event)}</p>
              {event.kind === 'attachments' && (event.assetIds ?? []).map((assetId) => (
                <span key={assetId} data-part="attachment-chip" className="w-fit rounded-sm bg-surface-selected px-1 text-text-body">{assetId}</span>
              ))}
              {variant === 'inbox' && (
                <div className="flex flex-wrap items-center gap-1">
                  <button type="button" data-part="inbox-action" onClick={() => onInboxAction?.(event.id, 'done')} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body`}>
                    {t('inboxDone')}
                  </button>
                  <button type="button" data-part="inbox-action" onClick={() => onInboxAction?.(event.id, 'archive')} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body`}>
                    {t('inboxArchive')}
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
});

