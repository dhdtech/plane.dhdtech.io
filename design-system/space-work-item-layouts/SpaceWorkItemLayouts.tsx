/** SpaceWorkItemLayouts: read-only public board and list with display properties and load-more. */
import { forwardRef, useEffect, useRef, type HTMLAttributes } from 'react';
import { Button, type ButtonProps } from '../button/Button';
import { useTranslator } from '../messages';

export interface SpaceReaction {
  id: string;
  label: string;
  count: number;
  selected: boolean;
}

export interface SpaceWorkItem {
  id: string;
  identifier: string;
  title: string;
  state: string;
  labels: Array<string>;
  priority: string | null;
  dueDate: string | null;
  reactions: Array<SpaceReaction>;
  votes: number;
  voted: boolean;
}

export interface SpaceWorkItemGroup {
  id: string;
  label: string;
  items: Array<SpaceWorkItem>;
}

export interface SpaceReactionChange {
  itemId: string;
  reactionId: string;
  selected: boolean;
}

export interface SpaceVoteChange {
  itemId: string;
  voted: boolean;
  votes: number;
}

export interface SpaceWorkItemLayoutsProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  layout?: 'board' | 'list';
  variant?: 'auto' | 'mobile' | 'desktop';
  groups: Array<SpaceWorkItemGroup>;
  properties?: Array<string>;
  hasMore?: boolean;
  loading?: boolean;
  error?: string | null;
  empty?: boolean;
  emptyMessage?: string | null;
  label?: string;
  onPeek?: (id: string) => void;
  onReaction?: (payload: SpaceReactionChange) => void;
  onVote?: (payload: SpaceVoteChange) => void;
  onLoadMore?: () => void;
  onRetry?: () => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const TARGET = 'min-h-[44px] min-w-[44px]';
const ROOT = 'relative flex w-full min-w-0 max-w-full flex-col gap-4 text-text-body';
const BOARD = 'flex w-full min-w-0 gap-3';
const COLUMN = 'flex min-w-0 flex-1 shrink-0 flex-col gap-2 rounded-md bg-surface-lane p-3 sm:min-w-[var(--size-12)]';
const GROUP_HEADING = 'min-w-0 break-words text-body font-semibold text-text-heading';
const CARD = 'flex min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-card p-3';
const ROW = 'flex min-w-0 flex-col gap-2 border-b-[length:var(--border-width-hairline)] border-border-default p-3 last:border-b-0';
const TRIGGER =
  'flex w-full min-w-0 flex-col items-start gap-1 rounded-sm text-start ' + FOCUS;
const IDENTIFIER = 'text-caption font-mono font-semibold text-text-muted';
const TITLE = 'min-w-0 break-words text-body font-medium text-text-heading';
const META = 'flex min-w-0 flex-wrap items-center gap-2 text-caption text-text-muted';
const STATE =
  'inline-flex min-h-[var(--component-badge-size)] items-center rounded-full bg-surface-sunken px-2 text-badge font-semibold text-text-body';
const LABELS = 'flex min-w-0 flex-wrap items-center gap-1';
const CHIP = 'inline-flex items-center rounded-sm bg-surface-sunken px-2 py-1 text-caption text-text-body';
const CHIP_BUTTON =
  'inline-flex min-h-[44px] min-w-[44px] items-center gap-1 rounded-sm border-[length:var(--border-width-hairline)] ' +
  'border-border-default bg-surface-raised px-2 text-caption text-text-body ' +
  'aria-pressed:border-border-selected aria-pressed:bg-surface-selected ' + FOCUS;
const VOTE_BUTTON =
  'inline-flex min-h-[44px] min-w-[44px] items-center gap-1 rounded-sm border-[length:var(--border-width-hairline)] ' +
  'border-border-default bg-surface-raised px-2 text-caption text-text-body ' +
  'aria-pressed:border-border-selected aria-pressed:bg-surface-selected ' + FOCUS;
const REACTIONS = 'flex min-w-0 flex-wrap items-center gap-2';
const PANEL =
  'flex w-full min-w-0 flex-col gap-3 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4';
const STATUS = 'text-caption text-text-muted';
const LIST = 'flex min-w-0 flex-col';
const SENTINEL = 'h-1 w-full';

const PART = (part: string) => ({ 'data-part': part }) as ButtonProps;

/** Locale-aware medium date for an ISO string; invalid input stays as supplied text. */
function formatDue(raw: string): string {
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
}

export const SpaceWorkItemLayouts = forwardRef<HTMLElement, SpaceWorkItemLayoutsProps>(function SpaceWorkItemLayouts(
  {
    layout = 'board',
    variant = 'auto',
    groups,
    properties = ['identifier', 'state', 'labels', 'priority', 'dueDate'],
    hasMore = false,
    loading = false,
    error = null,
    empty = false,
    emptyMessage = null,
    label = null,
    onPeek,
    onReaction,
    onVote,
    onLoadMore,
    onRetry,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('space-work-item-layouts');
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const hasError = Boolean(error);
  const errorText = typeof error === 'string' && error.trim() ? error : error ? t('errorFallback') : '';
  const itemCount = groups.reduce((total, group) => total + group.items.length, 0);
  const isEmpty = empty || itemCount === 0;
  const states = [loading ? 'loading' : '', hasError ? 'error' : '', isEmpty ? 'empty' : ''].filter(Boolean);
  const show = (key: string) => properties.includes(key);
  const boardClass = [
    BOARD,
    variant === 'mobile' ? 'flex-col' : variant === 'desktop' ? 'flex-row overflow-x-auto' : 'flex-col md:flex-row md:overflow-x-auto',
  ].join(' ');

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore || loading || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) onLoadMore?.();
      },
      { rootMargin: '0px 0px var(--space-4) 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loading, onLoadMore]);

  const reactionList = (item: SpaceWorkItem) => (
    <div data-part="reactions" className={REACTIONS}>
      {item.reactions.map((reaction) => (
        <button
          key={reaction.id}
          type="button"
          data-part="reaction"
          aria-pressed={reaction.selected}
          aria-label={t('reactionLabel', { label: reaction.label, count: reaction.count })}
          className={CHIP_BUTTON}
          onClick={() =>
            onReaction?.({
              itemId: item.id,
              reactionId: reaction.id,
              selected: !reaction.selected,
            })
          }
        >
          <span aria-hidden="true">{reaction.label}</span>
          <span aria-hidden="true">{reaction.count}</span>
        </button>
      ))}
      <button
        type="button"
        data-part="vote"
        aria-pressed={item.voted}
        aria-label={t('voteLabel', { count: item.votes })}
        className={VOTE_BUTTON}
        onClick={() =>
          onVote?.({
            itemId: item.id,
            voted: !item.voted,
            votes: item.voted ? Math.max(0, item.votes - 1) : item.votes + 1,
          })
        }
      >
        <span aria-hidden="true">{t('votes', { count: item.votes })}</span>
      </button>
    </div>
  );

  const itemBody = (item: SpaceWorkItem) => (
    <>
      <button
        type="button"
        data-part="trigger"
        aria-label={t('openPeek', { identifier: item.identifier, title: item.title })}
        className={TRIGGER}
        onClick={() => onPeek?.(item.id)}
      >
        <span data-part="identifier" className={IDENTIFIER}>
          {item.identifier}
        </span>
        <span data-part="title" className={TITLE}>
          {item.title}
        </span>
      </button>

      <div className={META}>
        {show('state') ? (
          <span data-part="state" className={STATE}>
            {item.state}
          </span>
        ) : null}
        {show('labels') ? (
          <span data-part="labels" className={LABELS}>
            {item.labels.map((value) => (
              <span key={value} data-part="chip" className={CHIP}>
                {value}
              </span>
            ))}
          </span>
        ) : null}
        {show('priority') && item.priority ? (
          <span data-part="priority" className={CHIP}>
            {item.priority}
          </span>
        ) : null}
        {show('dueDate') && item.dueDate ? (
          <time data-part="due-date" dateTime={item.dueDate} className={CHIP}>
            {formatDue(item.dueDate)}
          </time>
        ) : null}
      </div>

      {reactionList(item)}
    </>
  );

  return (
    <section
      {...rest}
      ref={ref}
      role="region"
      aria-label={label ?? t('label')}
      aria-busy={loading || undefined}
      aria-readonly="true"
      data-ui="space-work-item-layouts"
      data-part="root"
      data-state={states.join(' ') || undefined}
      data-layout={layout}
      data-variant={variant}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <p data-part="status" role="status" aria-live="polite" className={STATUS}>
        {loading ? t('loading') : t('resultCount', { count: itemCount })}
      </p>

      <div data-part="loading" hidden={!loading} className={PANEL}>
        {t('loading')}
      </div>

      <div data-part="error" role={hasError ? 'alert' : undefined} hidden={!hasError} className={PANEL}>
        <p className="text-body text-error">{errorText}</p>
        <Button {...PART('retry')} variant="secondary" hidden={!hasError} onActivate={() => onRetry?.()}>
          {t('retry')}
        </Button>
      </div>

      <div data-part="empty" hidden={!isEmpty} className={PANEL}>
        {emptyMessage ?? t('empty')}
      </div>

      <div data-part="board" role="list" hidden={layout !== 'board' || isEmpty} className={boardClass}>
        {groups.map((group) => (
          <section
            key={group.id}
            data-part="board-column"
            role="listitem"
            aria-label={group.label}
            className={COLUMN}
          >
            <h3 data-part="group-heading" className={GROUP_HEADING}>
              {group.label}
            </h3>
            <ul data-part="card-list" role="list" className="flex min-w-0 flex-col gap-2">
              {group.items.map((item) => (
                <li key={item.id} data-part="card" className={CARD}>
                  {itemBody(item)}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div hidden={layout !== 'list' || isEmpty} className="flex min-w-0 flex-col gap-4">
        {groups.map((group) => (
          <section key={group.id} aria-label={group.label} className={PANEL}>
            <h3 data-part="group-heading" className={GROUP_HEADING}>
              {group.label}
            </h3>
            <ul data-part="list" role="list" className={LIST}>
              {group.items.map((item) => (
                <li key={item.id} data-part="row" className={ROW}>
                  {itemBody(item)}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div ref={sentinelRef} data-part="sentinel" hidden={!hasMore} className={SENTINEL} aria-hidden="true" />

      <Button
        {...PART('load-more')}
        variant="outline"
        hidden={!hasMore}
        loading={loading}
        onActivate={() => onLoadMore?.()}
      >
        {t('loadMore')}
      </Button>
    </section>
  );
});
