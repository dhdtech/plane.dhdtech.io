/** IntakePreview: intake/inbox work-item preview, list/sidebar/header, status workflow, action modals and embed mode. */
import { forwardRef, useState, type HTMLAttributes } from 'react';
import { Check, CircleAlert, Clock, Inbox, RefreshCw, Trash2, X } from 'lucide-react';
import { translatorFor } from '../messages';
import { FOCUS, TOUCH, cx, joinStates } from '../core/work-item/ui';
import type { IntakeEntry } from '../core/work-item/types';

export type IntakeRole = 'owner' | 'admin' | 'guest';
export type IntakeVariant = 'full' | 'embed';

export interface IntakePreviewProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  item: IntakeEntry;
  items?: IntakeEntry[];
  role?: IntakeRole;
  variant?: IntakeVariant;
  editable?: boolean;
  loading?: boolean;
  error?: string | null;
  saveError?: string | null;
  onSelectItem?: (id: string) => void;
  onOpenAction?: (action: string) => void;
  onAction?: (action: string) => void;
  onSave?: (payload: { title: string; description: string; priority: string }) => void;
  onRetry?: () => void;
}

const STATUSES = ['pending', 'declined', 'snoozed', 'accepted'] as const;
const STATUS_KEY: Record<string, string> = {
  pending: 'statusPending', declined: 'statusDeclined', snoozed: 'statusSnoozed', accepted: 'statusAccepted',
};

function actionsForStatus(status: string): string[] {
  if (status === 'declined') return ['accept', 'duplicate', 'delete'];
  if (status === 'snoozed') return ['accept', 'snooze', 'duplicate', 'delete'];
  if (status === 'accepted') return ['duplicate', 'delete'];
  return ['accept', 'decline', 'snooze', 'duplicate', 'delete'];
}

function allowedForRole(role: IntakeRole): string[] {
  if (role === 'guest') return ['accept'];
  return ['accept', 'decline', 'snooze', 'duplicate', 'delete'];
}

const ACTION_KEY: Record<string, string> = {
  accept: 'actionAccept', decline: 'actionDecline', snooze: 'actionSnooze', duplicate: 'actionDuplicate', delete: 'actionDelete',
};

export const IntakePreview = forwardRef<HTMLDivElement, IntakePreviewProps>(function IntakePreview(
  {
    item, items = [], role = 'owner', variant = 'full', editable = true, loading = false, error = null,
    saveError = null, onSelectItem, onOpenAction, onAction, onSave, onRetry, className, ...rest
  },
  ref,
) {
  const t = translatorFor('intake-preview');
  const baseItem: IntakeEntry = item ?? { id: '', title: '', status: 'pending' };
  const [selectedId, setSelectedId] = useState(baseItem.id);
  const [status, setStatus] = useState<string>(baseItem.status);
  const [title, setTitle] = useState(baseItem.title);
  const [description, setDescription] = useState(baseItem.description ?? '');
  const [priority, setPriority] = useState(baseItem.priority ?? 'medium');
  const [localError, setLocalError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [returnDate, setReturnDate] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const showError = error ?? saveError ?? localError;
  const embed = variant === 'embed';
  const state = joinStates(
    status,
    loading && 'loading',
    Boolean(showError) && 'error',
    embed && 'embed',
  );
  const listItems = items.length > 0 ? items : [baseItem];
  const allowedActions = allowedForRole(role);
  const available = actionsForStatus(status);
  const current = listItems.find((x) => x.id === selectedId) ?? baseItem;

  const selectItem = (id: string) => {
    setSelectedId(id);
    onSelectItem?.(id);
  };

  const requestAction = (action: string) => {
    if (!allowedActions.includes(action)) return;
    setPendingAction(action);
    onOpenAction?.(action);
  };

  const confirmAction = () => {
    const action = pendingAction;
    if (!action) return;
    if (action === 'accept') setStatus('accepted');
    else if (action === 'decline') setStatus('declined');
    else if (action === 'snooze') setStatus('snoozed');
    setAnnouncement(t('applied', { action: t(ACTION_KEY[action] ?? 'actionDefault') }));
    onAction?.(action);
    setPendingAction(null);
  };

  const save = () => {
    if (!title.trim()) {
      setLocalError(t('titleRequired'));
      return;
    }
    setLocalError(null);
    setSavedNotice(true);
    onSave?.({ title: title.trim(), description, priority });
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="intake-preview"
      data-part="root"
      data-state={state}
      data-role={role}
      data-variant={variant}
      role="region"
      aria-label={t('rootLabel')}
      className={cx('flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3 text-body text-text-body', className)}
    >
      <header data-part="header" className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-subtitle font-medium text-text-heading">
          <Inbox aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          {embed ? t('embedLabel') : t('listTitle')}
        </h2>
        <span data-part="count" className="whitespace-nowrap text-caption text-text-muted">{t('count', { count: listItems.length })}</span>
        <span className="whitespace-nowrap rounded-sm bg-surface-selected px-2 text-caption text-text-body">{t(`role_${role}`)}</span>
      </header>

      {loading && (
        <div data-part="loading" role="status" aria-live="polite" className="flex items-center gap-2 text-caption text-text-muted">
          <RefreshCw aria-hidden="true" className="motion-safe:animate-spin h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          {t('loading')}
        </div>
      )}
      {error && (
        <div data-part="error" role="alert" className="flex flex-wrap items-center gap-2 text-caption text-error">
          <span>{error}</span>
          <button type="button" onClick={() => onRetry?.()} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption`}>
            {t('retry')}
          </button>
        </div>
      )}
      {announcement && (
        <div data-part="notice" role="status" aria-live="polite" className="text-caption text-state-committed">{announcement}</div>
      )}

      <div className={embed ? 'flex min-w-0 flex-col gap-2' : 'flex min-w-0 flex-col gap-3 md:flex-row'}>
        {!embed && (
          <aside data-part="sidebar" aria-label={t('sidebarTitle')} className="flex w-full shrink-0 flex-col gap-1 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-2 md:w-44">
            <h3 className="text-caption font-medium text-text-heading">{t('sidebarTitle')}</h3>
            {STATUSES.map((s) => (
              <span key={s} data-part="group" className="flex items-center justify-between gap-2 text-caption text-text-body">
                <span data-part="label">{t(STATUS_KEY[s] ?? 'statusPending')}</span>
                <span data-part="summary" className="text-text-muted">{listItems.filter((x) => x.status === s).length}</span>
              </span>
            ))}
          </aside>
        )}

        {!embed && (
          <ul data-part="list" className="flex min-w-0 flex-1 flex-col gap-1">
            {listItems.length === 0 && <li data-part="empty" className="text-caption text-text-muted">{t('empty')}</li>}
            {listItems.map((entry) => {
              const active = entry.id === selectedId;
              return (
                <li key={entry.id}>
                  <button
                    type="button"
                    data-part="list-item"
                    data-state={active ? 'selected' : undefined}
                    aria-pressed={active}
                    onClick={() => selectItem(entry.id)}
                    className={`${FOCUS} flex min-h-[var(--component-field-height)] w-full min-w-0 items-center gap-2 rounded-sm border-[length:var(--border-width-hairline)] border-border-default px-2 text-left text-caption ${active ? 'border-border-selected bg-surface-selected' : 'bg-surface-default'}`}
                  >
                    <span className="min-w-0 flex-1 truncate whitespace-nowrap text-text-body">{entry.title}</span>
                    <span data-part="badge" className="whitespace-nowrap rounded-sm bg-surface-sunken px-1 text-text-muted">{t(STATUS_KEY[entry.status] ?? 'statusPending')}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <section data-part="preview" aria-label={t('previewLabel')} className="flex min-w-0 flex-1 flex-col gap-2 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span data-part="status" role="status" className="rounded-sm bg-surface-selected px-2 text-caption font-medium text-text-body">
              {t(STATUS_KEY[status] ?? 'statusPending')}
            </span>
            {role === 'guest' && <span className="min-w-0 text-caption text-text-muted">{t('gated')}</span>}
          </div>
          <div data-part="content" className="flex min-w-0 flex-col gap-2">
            <label className="flex flex-col gap-1 text-caption text-text-muted">
              {t('editTitle')}
              <input
                data-part="title"
                type="text"
                value={title}
                readOnly={!editable}
                disabled={!editable}
                onChange={(e) => { setTitle(e.target.value); setLocalError(null); setSavedNotice(false); }}
                className={`${FOCUS} min-h-[var(--component-field-height)] rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-caption text-text-body disabled:opacity-[var(--opacity-disabled)]`}
              />
            </label>
            <label className="flex flex-col gap-1 text-caption text-text-muted">
              {t('editDescription')}
              <textarea
                data-part="description"
                rows={3}
                value={description}
                readOnly={!editable}
                disabled={!editable}
                onChange={(e) => { setDescription(e.target.value); setLocalError(null); setSavedNotice(false); }}
                className={`${FOCUS} min-h-[var(--component-field-height)] resize-y rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2 text-caption text-text-body disabled:opacity-[var(--opacity-disabled)]`}
              />
            </label>
            <div data-part="properties" className="flex min-w-0 flex-wrap items-center gap-2">
              <label className="flex items-center gap-1 text-caption text-text-muted">
                {t('editPriority')}
                <select
                  data-part="priority"
                  value={priority}
                  disabled={!editable}
                  onChange={(e) => { setPriority(e.target.value); setSavedNotice(false); }}
                  className={`${FOCUS} min-h-[var(--component-field-height)] rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-caption text-text-body disabled:opacity-[var(--opacity-disabled)]`}
                >
                  <option value="low">{t('priorityLow')}</option>
                  <option value="medium">{t('priorityMedium')}</option>
                  <option value="high">{t('priorityHigh')}</option>
                </select>
              </label>
              <button
                type="button"
                data-part="save"
                disabled={!editable}
                onClick={save}
                className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default bg-surface-brand px-2 text-caption text-text-on-brand disabled:opacity-[var(--opacity-disabled)]`}
              >
                {t('save')}
              </button>
              {savedNotice && <span role="status" className="text-caption text-state-committed">{t('saved')}</span>}
            </div>
            {showError && (
              <div data-part="error" role="alert" aria-describedby="intake-error" className="break-words text-caption text-error">{showError}</div>
            )}
          </div>

          <div data-part="actions" className="flex min-w-0 flex-wrap items-center gap-1">
            {available.map((action) => {
              const allowed = allowedActions.includes(action);
              return (
                <button
                  key={action}
                  type="button"
                  data-part="action-button"
                  data-action={action}
                  disabled={!allowed}
                  aria-disabled={!allowed || undefined}
                  onClick={() => requestAction(action)}
                  className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption ${action === 'delete' ? 'text-error' : 'text-text-body'} disabled:opacity-[var(--opacity-disabled)]`}
                >
                  {action === 'accept' && <Check aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />}
                  {action === 'decline' && <X aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />}
                  {action === 'snooze' && <Clock aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />}
                  {action === 'delete' && <Trash2 aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />}
                  {t(ACTION_KEY[action] ?? 'actionDefault')}
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {pendingAction && (
        <div data-part="modal" role="alertdialog" aria-modal="true" aria-label={t('confirmTitle', { action: t(ACTION_KEY[pendingAction] ?? 'actionDefault') })} className="flex flex-col gap-2 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-alert p-2 text-caption text-text-body">
          <span className="flex items-center gap-1">
            <CircleAlert aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
            {t('confirmTitle', { action: t(ACTION_KEY[pendingAction] ?? 'actionDefault') })}
          </span>
          {pendingAction === 'snooze' && (
            <input
              data-part="return-date"
              type="date"
              aria-label={t('snoozeDate')}
              value={returnDate}
              onChange={(e) => setReturnDate(e.target.value)}
              className={`${FOCUS} min-h-[var(--component-field-height)] rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-caption text-text-body`}
            />
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" data-part="modal-confirm" onClick={confirmAction} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption`}>
              {t('confirm')}
            </button>
            <button type="button" data-part="modal-cancel" onClick={() => setPendingAction(null)} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption`}>
              {t('cancel')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
});

