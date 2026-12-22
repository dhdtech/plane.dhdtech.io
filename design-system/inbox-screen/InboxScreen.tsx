/** Inbox and intake work-item screen: sidebar list, tabs, filters, intake properties/editor, action modals and role gating. */
import { forwardRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import { Badge } from '../badge/Badge';
import { Button } from '../button/Button';
import { Dialog } from '../dialog/Dialog';
import { EmptyState } from '../empty-state/EmptyState';
import { InlineAlert } from '../inline-alert/InlineAlert';
import { InputSearch } from '../input-search/InputSearch';
import { InputText } from '../input-text/InputText';
import { InputTextarea } from '../input-textarea/InputTextarea';
import { translatorFor } from '../messages';

export type InboxStatus = 'pending' | 'accepted' | 'declined' | 'snoozed';
export type InboxRole = 'owner' | 'admin' | 'guest';
export type InboxTab = 'all' | 'pending' | 'accepted' | 'declined' | 'snoozed';
export type InboxOrder = 'newest' | 'oldest';

export interface InboxItem {
  id: string;
  title: string;
  status: InboxStatus;
  issueType?: string;
  priority?: string;
  createdAt?: string;
  description?: string;
}

export interface InboxProperty {
  label: string;
  value: string;
}

export interface InboxSnoozePreset {
  id: string;
  label: string;
  until: string;
}

export interface InboxNotification {
  title: string;
  body?: string;
}

export interface InboxDraft {
  title: string;
  description?: string;
  issueType?: string;
}

export interface InboxScreenProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onSelect'> {
  items?: Array<InboxItem>;
  selectedId?: string | null;
  onSelectItem?: (id: string) => void;
  tab?: InboxTab;
  onTabChange?: (tab: InboxTab) => void;
  search?: string;
  onSearchChange?: (value: string) => void;
  filter?: string;
  onFilterChange?: (value: string) => void;
  order?: InboxOrder;
  onOrderChange?: (order: InboxOrder) => void;
  onClearFilters?: () => void;
  role?: InboxRole;
  properties?: Array<InboxProperty>;
  editor?: ReactNode;
  notification?: InboxNotification | null;
  snoozePresets?: Array<InboxSnoozePreset>;
  onRequestAccept?: (id: string) => void;
  onRequestDecline?: (id: string) => void;
  onRequestSnooze?: (id: string) => void;
  onRequestCreate?: () => void;
  onAccept?: (id: string) => void;
  onDecline?: (id: string, reason?: string) => void;
  onSnooze?: (id: string, until: string) => void;
  onCreate?: (draft: InboxDraft) => void;
  loading?: boolean;
  error?: boolean;
  disabled?: boolean;
}

const EN: Record<string, string> = {
  title: 'Inbox',
  tabsLabel: 'Inbox tabs',
  all: 'All',
  pending: 'Pending',
  accepted: 'Accepted',
  declined: 'Declined',
  snoozed: 'Snoozed',
  search: 'Search inbox',
  filter: 'Filter',
  filterLabel: 'Filter text',
  order: 'Order',
  newest: 'Newest',
  oldest: 'Oldest',
  clearFilters: 'Clear filters',
  create: 'New intake item',
  emptyTitle: 'Your inbox is empty',
  emptyBody: 'New intake requests will appear here for triage.',
  noResults: 'No intake items match the current search or filter.',
  selectHint: 'Select an intake item to review it.',
  accept: 'Accept',
  decline: 'Decline',
  snooze: 'Snooze',
  acceptTitle: 'Accept intake item',
  declineTitle: 'Decline intake item',
  snoozeTitle: 'Snooze intake item',
  acceptBody: 'Accepting moves this item into the project backlog.',
  declineBody: 'Decline this item and optionally add a reason.',
  snoozeBody: 'Snooze until a preset time or a custom time.',
  declineReason: 'Reason (optional)',
  customTime: 'Custom snooze time',
  confirm: 'Confirm',
  cancel: 'Cancel',
  createTitle: 'Create intake item',
  itemTitle: 'Title',
  itemDescription: 'Description',
  itemType: 'Type',
  createConfirm: 'Create item',
  properties: 'Intake properties',
  editorLabel: 'Intake editor',
  guestNotice: 'Guests can view intake items but cannot accept, decline or snooze them.',
  loading: 'Loading inbox',
  error: 'Could not load the inbox.',
  embedLabel: 'Notification',
  statusLabel: 'Status',
  snoozeUntil: 'Snoozed until {until}',
};

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-4 text-text-body';
const LAYOUT = 'flex w-full min-w-0 flex-col gap-4 md:flex-row';
const SIDEBAR = 'flex w-full min-w-0 flex-col gap-3 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-3 md:w-80';
const TABS = 'flex w-full min-w-0 flex-wrap gap-1';
const TAB = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center rounded-md px-2 text-caption text-text-body hover:bg-surface-hover aria-pressed:bg-surface-selected ${FOCUS}`;
const TOOLBAR = 'flex w-full min-w-0 flex-wrap items-center gap-2';
const LIST = 'm-0 flex w-full list-none flex-col gap-2 p-0';
const ITEM = `flex min-h-[var(--component-field-height)] w-full min-w-0 flex-col items-start gap-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 py-2 text-start text-body text-text-body hover:bg-surface-hover aria-pressed:bg-surface-selected ${FOCUS}`;
const CONTENT = 'flex min-w-0 flex-1 flex-col gap-3 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4';
const CONTENT_HEADER = 'flex w-full min-w-0 flex-wrap items-center justify-between gap-2';
const TITLE = 'm-0 text-heading font-semibold text-text-heading';
const ACTIONS = 'flex w-full min-w-0 flex-wrap items-center gap-2';
const TEXT = 'min-w-0 flex-1 text-body text-text-body break-words';
const MUTED = 'text-caption text-text-muted';
const PROPS = 'flex w-full min-w-0 flex-col gap-2';
const PROP = 'flex min-h-[var(--component-field-height)] w-full min-w-0 items-center justify-between gap-2';
const EMBED = 'flex w-full min-w-0 flex-col gap-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default p-3';
const STATUS_TONE: Record<InboxStatus, 'warning' | 'success' | 'error' | 'info'> = {
  pending: 'warning',
  accepted: 'success',
  declined: 'error',
  snoozed: 'info',
};

/**
 * Inbox and intake screen with status-driven action modals and host role gating.
 */
export const InboxScreen = forwardRef<HTMLDivElement, InboxScreenProps>(function InboxScreen(
  {
    items = [],
    selectedId = null,
    onSelectItem,
    tab: initialTab = 'all',
    onTabChange,
    search: initialSearch = '',
    onSearchChange,
    filter: initialFilter = '',
    onFilterChange,
    order: initialOrder = 'newest',
    onOrderChange,
    onClearFilters,
    role = 'owner',
    properties = [],
    editor,
    notification = null,
    snoozePresets = [],
    onRequestAccept,
    onRequestDecline,
    onRequestSnooze,
    onRequestCreate,
    onAccept,
    onDecline,
    onSnooze,
    onCreate,
    loading = false,
    error = false,
    disabled = false,
    className,
    ...rest
  },
  ref,
) {
  const source = translatorFor('inbox-screen');
  const t = (key: string, params?: Record<string, string | number>) => {
    const v = source(key);
    if (v !== key) return source(key, params);
    let out = EN[key] ?? key;
    if (params) for (const [k, val] of Object.entries(params)) out = out.replaceAll(`{${k}}`, String(val));
    return out;
  };
  const states = [loading && 'loading', error && 'error', disabled && 'disabled'].filter(Boolean).join(' ');
  const [itemsState, setItemsState] = useState<Array<InboxItem>>(items);
  const [selected, setSelected] = useState<string | null>(selectedId ?? items[0]?.id ?? null);
  const [tab, setTab] = useState<InboxTab>(initialTab);
  const [search, setSearch] = useState(initialSearch);
  const [filter, setFilter] = useState(initialFilter);
  const [order, setOrder] = useState<InboxOrder>(initialOrder);
  const [pendingAction, setPendingAction] = useState<'accept' | 'decline' | 'snooze' | null>(null);
  const [declineReason, setDeclineReason] = useState('');
  const [presetUntil, setPresetUntil] = useState<string | null>(null);
  const [customUntil, setCustomUntil] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftDescription, setDraftDescription] = useState('');

  const canAct = role !== 'guest';
  const blocked = disabled || !canAct;
  const selectedItem = selected ? itemsState.find((item) => item.id === selected) ?? null : null;

  const matches = (item: InboxItem): boolean => {
    if (tab !== 'all' && item.status !== tab) return false;
    if (search && !item.title.toLowerCase().includes(search.toLowerCase())) return false;
    if (filter && !(item.title.toLowerCase().includes(filter.toLowerCase()) || (item.issueType ?? '').toLowerCase().includes(filter.toLowerCase()))) return false;
    return true;
  };
  const filtered = itemsState.filter(matches).slice().sort((a, b) => {
    const at = a.createdAt ?? '';
    const bt = b.createdAt ?? '';
    return order === 'newest' ? bt.localeCompare(at) : at.localeCompare(bt);
  });
  const noResults = itemsState.length > 0 && filtered.length === 0;

  const changeTab = (next: InboxTab) => {
    setTab(next);
    onTabChange?.(next);
  };

  const changeSearch = (value: string) => {
    setSearch(value);
    onSearchChange?.(value);
  };

  const changeFilter = (value: string) => {
    setFilter(value);
    onFilterChange?.(value);
  };

  const changeOrder = (next: InboxOrder) => {
    setOrder(next);
    onOrderChange?.(next);
  };

  const clearFilters = () => {
    setSearch('');
    setFilter('');
    onSearchChange?.('');
    onFilterChange?.('');
    onClearFilters?.();
  };

  const decide = () => {
    if (!selectedItem || !pendingAction) return;
    const id = selectedItem.id;
    if (pendingAction === 'accept') {
      setItemsState((prev) => prev.map((item) => (item.id === id ? { ...item, status: 'accepted' } : item)));
      onAccept?.(id);
    } else if (pendingAction === 'decline') {
      setItemsState((prev) => prev.map((item) => (item.id === id ? { ...item, status: 'declined' } : item)));
      onDecline?.(id, declineReason || undefined);
    } else {
      const until = customUntil || presetUntil || snoozePresets[0]?.until || '';
      setItemsState((prev) => prev.map((item) => (item.id === id ? { ...item, status: 'snoozed' } : item)));
      onSnooze?.(id, until);
    }
    setPendingAction(null);
    setDeclineReason('');
    setPresetUntil(null);
    setCustomUntil('');
  };

  const openAction = (action: 'accept' | 'decline' | 'snooze') => {
    if (blocked || !selectedItem) return;
    setPendingAction(action);
    if (action === 'accept') onRequestAccept?.(selectedItem.id);
    if (action === 'decline') onRequestDecline?.(selectedItem.id);
    if (action === 'snooze') onRequestSnooze?.(selectedItem.id);
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="inbox-screen"
      data-part="root"
      data-state={states || undefined}
      role="region"
      aria-label={t('title')}
      aria-busy={loading || undefined}
      aria-disabled={disabled || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      {loading ? <span className="sr-only" role="status">{t('loading')}</span> : null}
      {error ? <InlineAlert tone="error" title={t('error')} /> : null}
      {!canAct ? <InlineAlert tone="info" title={t('guestNotice')} /> : null}

      <div data-part="notification-embed" hidden={!notification} className={EMBED} aria-label={t('embedLabel')}>
        {notification ? (
          <>
            <strong className="text-body font-semibold text-text-heading">{notification.title}</strong>
            {notification.body ? <span className="text-body text-text-body">{notification.body}</span> : null}
          </>
        ) : null}
      </div>

      <div className={LAYOUT}>
        <aside data-part="sidebar" className={SIDEBAR}>
          <div data-part="tabs" role="group" aria-label={t('tabsLabel')} className={TABS}>
            {(['all', 'pending', 'accepted', 'declined', 'snoozed'] as const).map((option) => (
              <button
                key={option}
                type="button"
                data-part="tab"
                aria-pressed={tab === option}
                className={TAB}
                onClick={() => changeTab(option)}
              >
                {t(option)}
              </button>
            ))}
          </div>

          <InputSearch label={t('search')} value={search} disabled={disabled} onSearch={changeSearch} />
          <InputText label={t('filterLabel')} value={filter} disabled={disabled} onChange={changeFilter} />

          <div data-part="toolbar" className={TOOLBAR}>
            {(['newest', 'oldest'] as const).map((option) => (
              <button
                key={option}
                type="button"
                data-part="order-option"
                aria-pressed={order === option}
                className={TAB}
                onClick={() => changeOrder(option)}
              >
                {option === 'newest' ? t('newest') : t('oldest')}
              </button>
            ))}
            <Button variant="ghost" data-part="clear-filters" hidden={!noResults} onClick={clearFilters}>
              {t('clearFilters')}
            </Button>
          </div>

          <Button data-part="create" disabled={blocked} onClick={() => { setCreateOpen(true); onRequestCreate?.(); }}>
            {t('create')}
          </Button>

          {itemsState.length === 0 ? (
            <EmptyState title={t('emptyTitle')} description={t('emptyBody')} />
          ) : noResults ? (
            <div data-part="no-results" role="status" className="flex w-full min-w-0 flex-col gap-2">
              <p className="m-0 text-body text-text-muted">{t('noResults')}</p>
            </div>
          ) : (
            <ul data-part="item-list" className={LIST}>
              {filtered.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    data-part="item"
                    aria-pressed={item.id === selected}
                    className={ITEM}
                    onClick={() => {
                      setSelected(item.id);
                      onSelectItem?.(item.id);
                    }}
                  >
                    <span className="w-full min-w-0 truncate text-body text-text-body">{item.title}</span>
                    <Badge tone={STATUS_TONE[item.status]} label={t(item.status)} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <section data-part="content" className={CONTENT}>
          {selectedItem ? (
            <>
              <header data-part="content-header" className={CONTENT_HEADER}>
                <h2 data-part="content-title" className={TITLE}>{selectedItem.title}</h2>
                <span data-part="status" aria-label={t('statusLabel')}>
                  <Badge tone={STATUS_TONE[selectedItem.status]} label={t(selectedItem.status)} />
                </span>
              </header>

              <div data-part="actions" className={ACTIONS}>
                {selectedItem.status === 'pending' ? (
                  <>
                    <Button data-part="action-accept" disabled={blocked} onClick={() => openAction('accept')}>
                      {t('accept')}
                    </Button>
                    <Button variant="secondary" data-part="action-decline" disabled={blocked} onClick={() => openAction('decline')}>
                      {t('decline')}
                    </Button>
                    <Button variant="secondary" data-part="action-snooze" disabled={blocked} onClick={() => openAction('snooze')}>
                      {t('snooze')}
                    </Button>
                  </>
                ) : null}
              </div>

              {selectedItem.description ? <p className="m-0 text-body text-text-body">{selectedItem.description}</p> : null}

              <div data-part="properties-list" aria-label={t('properties')} className={PROPS}>
                {properties.map((prop) => (
                  <div key={prop.label} data-part="property" className={PROP}>
                    <span className={MUTED}>{prop.label}</span>
                    <span className="min-w-0 text-body text-text-body">{prop.value}</span>
                  </div>
                ))}
              </div>

              <div data-part="editor" aria-label={t('editorLabel')} className="flex w-full min-w-0 flex-col gap-2">
                {editor ?? <p className="m-0 text-body text-text-muted">{t('editorLabel')}</p>}
              </div>
            </>
          ) : (
            <p className="m-0 text-body text-text-muted">{t('selectHint')}</p>
          )}
        </section>
      </div>

      <Dialog
        open={pendingAction !== null}
        onOpenChange={(open) => {
          if (!open) setPendingAction(null);
        }}
        title={pendingAction === 'accept' ? t('acceptTitle') : pendingAction === 'decline' ? t('declineTitle') : t('snoozeTitle')}
        content={
          <div className="flex w-full min-w-0 flex-col gap-3">
            <p className="m-0 text-body text-text-body">
              {pendingAction === 'accept' ? t('acceptBody') : pendingAction === 'decline' ? t('declineBody') : t('snoozeBody')}
            </p>
            {pendingAction === 'decline' ? (
              <InputText label={t('declineReason')} value={declineReason} onChange={setDeclineReason} />
            ) : null}
            {pendingAction === 'snooze' ? (
              <>
                <div className="flex w-full min-w-0 flex-wrap gap-2">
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
              </>
            ) : null}
          </div>
        }
        footer={
          <div className={ACTIONS}>
            <Button variant="secondary" onClick={() => setPendingAction(null)}>
              {t('cancel')}
            </Button>
            <Button disabled={disabled} onClick={decide}>
              {t('confirm')}
            </Button>
          </div>
        }
      />

      <Dialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title={t('createTitle')}
        content={
          <div className="flex w-full min-w-0 flex-col gap-3">
            <InputText label={t('itemTitle')} value={draftTitle} onChange={setDraftTitle} />
            <InputTextarea label={t('itemDescription')} value={draftDescription} onChange={setDraftDescription} />
          </div>
        }
        footer={
          <div className={ACTIONS}>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              {t('cancel')}
            </Button>
            <Button
              disabled={disabled}
              onClick={() => {
                onCreate?.({ title: draftTitle, description: draftDescription || undefined });
                setDraftTitle('');
                setDraftDescription('');
                setCreateOpen(false);
              }}
            >
              {t('createConfirm')}
            </Button>
          </div>
        }
      />
    </div>
  );
});
