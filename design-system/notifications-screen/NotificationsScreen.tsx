/** Notifications screen: tabs, filter menu, card states, mark read/unread/archive/snooze and split peek panel. */
import { forwardRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import { Badge } from '../badge/Badge';
import { Button } from '../button/Button';
import { Dialog } from '../dialog/Dialog';
import { EmptyState } from '../empty-state/EmptyState';
import { InlineAlert } from '../inline-alert/InlineAlert';
import { InputText } from '../input-text/InputText';
import { translatorFor } from '../messages';

export type NotificationTab = 'all' | 'mentions';
export type NotificationFilter = 'assigned' | 'created' | 'subscribed';

export interface NotificationSnoozePreset {
  id: string;
  label: string;
  until: string;
}

export interface NotificationsScreenItem {
  id: string;
  title: string;
  description?: string | null;
  timestamp?: string;
  read: boolean;
  mentioned?: boolean;
  snoozedUntil?: string | null;
  archived?: boolean;
  assigned?: boolean;
  created?: boolean;
  subscribed?: boolean;
}

export interface NotificationsScreenProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onSelect'> {
  notifications?: Array<NotificationsScreenItem>;
  tab?: NotificationTab;
  onTabChange?: (tab: NotificationTab) => void;
  filter?: Array<NotificationFilter>;
  onFilterChange?: (filter: Array<NotificationFilter>) => void;
  onClearFilters?: () => void;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  onMarkRead?: (id: string) => void;
  onMarkUnread?: (id: string) => void;
  onArchive?: (id: string) => void;
  onRequestSnooze?: (id: string) => void;
  onSnooze?: (id: string, until: string) => void;
  onRefresh?: () => void;
  snoozePresets?: Array<NotificationSnoozePreset>;
  detail?: ReactNode;
  split?: boolean;
  loading?: boolean;
  error?: boolean;
  disabled?: boolean;
}

const EN: Record<string, string> = {
  title: 'Notifications',
  tabsLabel: 'Notification tabs',
  all: 'All',
  mentions: 'Mentions',
  filters: 'Filters',
  filterMenu: 'Filter notifications',
  assigned: 'Assigned to me',
  created: 'Created by me',
  subscribed: 'Subscribed',
  appliedFilters: 'Applied filters',
  removeFilter: 'Remove filter {filter}',
  clearFilters: 'Clear filters',
  refresh: 'Refresh',
  read: 'Read',
  unread: 'Unread',
  markRead: 'Mark as read',
  markUnread: 'Mark as unread',
  archive: 'Archive',
  snooze: 'Snooze',
  snoozedUntil: 'Snoozed until {until}',
  archived: 'Archived',
  selectNotification: 'Select a notification',
  detailHint: 'Choose a notification to see its details here.',
  emptyTitle: 'You are all caught up',
  emptyBody: 'New notifications about your work will appear here.',
  noResults: 'No notifications match the current filter.',
  loading: 'Loading notifications',
  error: 'Could not load notifications.',
  snoozeTitle: 'Snooze notifications',
  snoozeBody: 'Choose when notifications should return, or enter a custom time.',
  presetLabel: 'Preset times',
  customTime: 'Custom time',
  confirm: 'Snooze',
  cancel: 'Cancel',
  listLabel: 'Notifications list',
  detailLabel: 'Notification detail',
  emptyState: 'No notifications',
};

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-4 text-text-body';
const HEADER = 'flex w-full min-w-0 flex-wrap items-center justify-between gap-2';
const TITLE = 'm-0 text-heading font-semibold text-text-heading';
const TABS = 'flex w-full min-w-0 flex-wrap gap-1';
const TAB = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center gap-2 rounded-md px-2 text-body text-text-body hover:bg-surface-hover aria-pressed:bg-surface-selected ${FOCUS}`;
const TOOLBAR = 'flex w-full min-w-0 flex-wrap items-center gap-2';
const MENU = 'flex w-full min-w-0 flex-wrap gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-2';
const CHIP = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body aria-pressed:bg-surface-selected ${FOCUS}`;
const LAYOUT = 'flex w-full min-w-0 flex-col gap-4 md:flex-row';
const LIST_COLUMN = 'flex min-w-0 flex-1 flex-col gap-3';
const LIST = 'm-0 flex w-full list-none flex-col gap-2 p-0';
const CARD = 'flex w-full min-w-0 flex-col gap-2 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-3';
const CARD_TOP = 'flex w-full min-w-0 flex-wrap items-start justify-between gap-2';
const CARD_TITLE = 'min-w-0 flex-1 text-body font-semibold text-text-body';
const CARD_DESC = 'm-0 text-body text-text-muted break-words';
const CARD_ACTIONS = 'flex w-full min-w-0 flex-wrap items-center gap-2';
const TEXT_BUTTON = `min-w-0 flex-1 text-start text-body text-text-body ${FOCUS}`;
const DETAIL = 'flex w-full min-w-0 flex-col gap-3 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4 md:w-80';
const MUTED = 'text-caption text-text-muted';
const EMPTY_CARD = 'flex min-h-[var(--component-field-height)] w-full min-w-0 flex-col items-center justify-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default p-4';

/**
 * Notifications screen with tabs, filter menu, card actions, snooze dialog and detail panel.
 */
export const NotificationsScreen = forwardRef<HTMLDivElement, NotificationsScreenProps>(function NotificationsScreen(
  {
    notifications = [],
    tab: initialTab = 'all',
    onTabChange,
    filter: initialFilter = [],
    onFilterChange,
    onClearFilters,
    selectedId = null,
    onSelect,
    onMarkRead,
    onMarkUnread,
    onArchive,
    onRequestSnooze,
    onSnooze,
    onRefresh,
    snoozePresets = [],
    detail,
    split = true,
    loading = false,
    error = false,
    disabled = false,
    className,
    ...rest
  },
  ref,
) {
  const source = translatorFor('notifications-screen');
  const t = (key: string, params?: Record<string, string | number>) => {
    const v = source(key);
    if (v !== key) return source(key, params);
    let out = EN[key] ?? key;
    if (params) for (const [k, val] of Object.entries(params)) out = out.replaceAll(`{${k}}`, String(val));
    return out;
  };
  const states = [loading && 'loading', error && 'error', disabled && 'disabled'].filter(Boolean).join(' ');
  const [items, setItems] = useState<Array<NotificationsScreenItem>>(notifications);
  const [tab, setTab] = useState<NotificationTab>(initialTab);
  const [filters, setFilters] = useState<Array<NotificationFilter>>(initialFilter);
  const [selected, setSelected] = useState<string | null>(selectedId ?? notifications[0]?.id ?? null);
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [snoozeOpen, setSnoozeOpen] = useState(false);
  const [snoozeTargetId, setSnoozeTargetId] = useState<string | null>(null);
  const [presetUntil, setPresetUntil] = useState<string | null>(null);
  const [customUntil, setCustomUntil] = useState('');

  const counts = {
    all: items.length,
    mentions: items.filter((item) => item.mentioned).length,
  };

  const matches = (item: NotificationsScreenItem): boolean => {
    if (tab === 'mentions' && !item.mentioned) return false;
    for (const f of filters) if (!item[f]) return false;
    return true;
  };
  const filtered = items.filter(matches);
  const selectedItem = selected ? items.find((item) => item.id === selected) ?? null : null;
  const noResults = items.length > 0 && filtered.length === 0;

  const changeTab = (next: NotificationTab) => {
    setTab(next);
    onTabChange?.(next);
  };

  const toggleFilter = (value: NotificationFilter) => {
    const next = filters.includes(value) ? filters.filter((f) => f !== value) : [...filters, value];
    setFilters(next);
    onFilterChange?.(next);
  };

  const clearFilters = () => {
    setFilters([]);
    onFilterChange?.([]);
    onClearFilters?.();
  };

  const markRead = (item: NotificationsScreenItem) => {
    setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)));
    onMarkRead?.(item.id);
  };

  const markUnread = (item: NotificationsScreenItem) => {
    setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, read: false } : n)));
    onMarkUnread?.(item.id);
  };

  const archive = (item: NotificationsScreenItem) => {
    setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, archived: true } : n)));
    onArchive?.(item.id);
  };

  const openSnooze = (item: NotificationsScreenItem) => {
    setSnoozeTargetId(item.id);
    setSnoozeOpen(true);
    setPresetUntil(null);
    setCustomUntil('');
    onRequestSnooze?.(item.id);
  };

  const confirmSnooze = () => {
    if (!snoozeTargetId) return;
    const until = customUntil || presetUntil || snoozePresets[0]?.until || '';
    setItems((prev) => prev.map((n) => (n.id === snoozeTargetId ? { ...n, snoozedUntil: until || null } : n)));
    onSnooze?.(snoozeTargetId, until);
    setSnoozeOpen(false);
    setSnoozeTargetId(null);
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="notifications-screen"
      data-part="root"
      data-state={states || undefined}
      data-split={split}
      role="region"
      aria-label={t('title')}
      aria-busy={loading || undefined}
      aria-disabled={disabled || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <header data-part="header" className={HEADER}>
        <h2 data-part="title" className={TITLE}>{t('title')}</h2>
        <Button variant="secondary" data-part="refresh" loading={loading} disabled={disabled} onClick={() => onRefresh?.()}>
          {t('refresh')}
        </Button>
      </header>

      {loading ? <span className="sr-only" role="status">{t('loading')}</span> : null}
      {error ? <InlineAlert tone="error" title={t('error')} /> : null}

      <div data-part="tabs" role="group" aria-label={t('tabsLabel')} className={TABS}>
        {(['all', 'mentions'] as const).map((option) => (
          <button
            key={option}
            type="button"
            data-part="tab"
            aria-pressed={tab === option}
            className={TAB}
            onClick={() => changeTab(option)}
          >
            <span>{t(option)}</span>
            <Badge tone="neutral" count={counts[option]} label={t(option)} />
          </button>
        ))}
      </div>

      <div data-part="toolbar" className={TOOLBAR}>
        <Button
          variant="secondary"
          data-part="filter-toggle"
          aria-expanded={filterMenuOpen}
          disabled={disabled}
          onClick={() => setFilterMenuOpen((v) => !v)}
        >
          {t('filters')}
        </Button>
        <Button variant="ghost" data-part="clear-filters" hidden={filters.length === 0} disabled={disabled} onClick={clearFilters}>
          {t('clearFilters')}
        </Button>
      </div>

      <div data-part="filter-menu" hidden={!filterMenuOpen} role="group" aria-label={t('filterMenu')} className={MENU}>
        {(['assigned', 'created', 'subscribed'] as const).map((value) => (
          <button
            key={value}
            type="button"
            data-part="filter-option"
            aria-pressed={filters.includes(value)}
            disabled={disabled}
            className={CHIP}
            onClick={() => toggleFilter(value)}
          >
            {t(value)}
          </button>
        ))}
      </div>

      <div data-part="filter-bar" aria-label={t('appliedFilters')} className={TOOLBAR}>
        {filters.map((value) => (
          <button
            key={value}
            type="button"
            data-part="filter-chip"
            aria-label={t('removeFilter', { filter: t(value) })}
            disabled={disabled}
            className={CHIP}
            onClick={() => toggleFilter(value)}
          >
            {t(value)} ×
          </button>
        ))}
      </div>

      <div className={LAYOUT}>
        <div className={LIST_COLUMN}>
          {items.length === 0 ? (
            <div data-part="empty-state" className={EMPTY_CARD}>
              <EmptyState title={t('emptyTitle')} description={t('emptyBody')} action={onRefresh} actionLabel={onRefresh ? t('refresh') : null} />
            </div>
          ) : noResults ? (
            <div data-part="no-results" role="status" className={EMPTY_CARD}>
              <p className="m-0 text-body text-text-muted">{t('noResults')}</p>
              <Button variant="secondary" data-part="clear-results" disabled={disabled} onClick={clearFilters}>
                {t('clearFilters')}
              </Button>
            </div>
          ) : (
            <ul data-part="list" aria-label={t('listLabel')} className={LIST}>
              {filtered.map((item) => {
                const cardStates = [
                  item.read ? 'read' : 'unread',
                  item.id === selected && 'selected',
                  Boolean(item.snoozedUntil) && 'snoozed',
                  item.archived && 'archived',
                ].filter(Boolean).join(' ');
                return (
                  <li key={item.id} data-part="item" data-state={cardStates} className={CARD}>
                    <div className={CARD_TOP}>
                      <button
                        type="button"
                        data-part="select"
                        className={TEXT_BUTTON}
                        onClick={() => {
                          setSelected(item.id);
                          onSelect?.(item.id);
                        }}
                      >
                        <span data-part="item-title" className={CARD_TITLE}>{item.title}</span>
                      </button>
                      <div className="flex min-w-0 items-center gap-2">
                        {!item.read ? <Badge tone="info" label={t('unread')} /> : null}
                        {item.snoozedUntil ? (
                          <Badge tone="warning" label={t('snoozedUntil', { until: item.snoozedUntil })} />
                        ) : null}
                        {item.archived ? <Badge tone="neutral" label={t('archived')} /> : null}
                      </div>
                    </div>
                    {item.description ? <p data-part="item-description" className={CARD_DESC}>{item.description}</p> : null}
                    <div data-part="actions" className={CARD_ACTIONS}>
                      {item.read ? (
                        <Button variant="ghost" data-part="mark-unread" disabled={disabled} onClick={() => markUnread(item)}>
                          {t('markUnread')}
                        </Button>
                      ) : (
                        <Button variant="ghost" data-part="mark-read" disabled={disabled} onClick={() => markRead(item)}>
                          {t('markRead')}
                        </Button>
                      )}
                      <Button variant="ghost" data-part="archive" disabled={disabled || item.archived} onClick={() => archive(item)}>
                        {t('archive')}
                      </Button>
                      <Button variant="ghost" data-part="snooze-open" disabled={disabled} onClick={() => openSnooze(item)}>
                        {t('snooze')}
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <aside data-part="detail" aria-label={t('detailLabel')} className={[DETAIL, split ? 'hidden md:flex' : 'flex'].join(' ')}>
          {selectedItem ? (
            <>
              <strong data-part="detail-title" className="text-body font-semibold text-text-heading">{selectedItem.title}</strong>
              {selectedItem.description ? <p className="m-0 text-body text-text-body">{selectedItem.description}</p> : null}
              {selectedItem.timestamp ? <span className={MUTED}>{selectedItem.timestamp}</span> : null}
              <div data-part="detail-body" className="flex min-w-0 flex-col gap-2">
                {detail ?? <span className={MUTED}>{t('detailHint')}</span>}
              </div>
            </>
          ) : (
            <p className="m-0 text-body text-text-muted">{t('detailHint')}</p>
          )}
        </aside>
      </div>

      <Dialog
        open={snoozeOpen}
        onOpenChange={(open) => {
          if (!open) {
            setSnoozeOpen(false);
            setSnoozeTargetId(null);
          }
        }}
        title={t('snoozeTitle')}
        content={
          <div className="flex w-full min-w-0 flex-col gap-3">
            <p className="m-0 text-body text-text-body">{t('snoozeBody')}</p>
            <div className="flex w-full min-w-0 flex-wrap gap-2" role="group" aria-label={t('presetLabel')}>
              {snoozePresets.map((preset) => (
                <Button
                  key={preset.id}
                  variant={presetUntil === preset.until ? 'primary' : 'secondary'}
                  aria-pressed={presetUntil === preset.until}
                  onClick={() => setPresetUntil(preset.until)}
                >
                  {preset.label}
                </Button>
              ))}
            </div>
            <InputText label={t('customTime')} value={customUntil} onChange={setCustomUntil} />
          </div>
        }
        footer={
          <div className={TOOLBAR}>
            <Button variant="secondary" onClick={() => setSnoozeOpen(false)}>
              {t('cancel')}
            </Button>
            <Button disabled={disabled} onClick={confirmSnooze}>
              {t('confirm')}
            </Button>
          </div>
        }
      />
    </div>
  );
});
