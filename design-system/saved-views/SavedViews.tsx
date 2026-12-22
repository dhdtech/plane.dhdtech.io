/**
 * SavedViews — saved views and project views management (PLAN-11).
 * View list/header/row states, a combined work-item and display filter form, icon/emoji picker,
 * layout/access/visibility/publish controls, order-by, save-as-view transitions and quick actions.
 */
import { Check, Copy, Eye, Pencil, Save, Star, Trash2 } from 'lucide-react';
import {
  forwardRef, useCallback, useEffect, useRef, useState,
  type FormEvent, type HTMLAttributes, type ReactNode,
} from 'react';
import { translatorFor } from '../messages';

export interface ViewFilterField {
  id: string;
  label: string;
  type: 'text' | 'select' | 'date';
  value: string;
  options?: ReadonlyArray<string>;
}

export interface SavedView {
  id: string;
  name: string;
  layout?: string | null;
  access?: string | null;
  visibility?: string | null;
  published?: boolean;
  icon?: string | null;
  emoji?: string | null;
  orderBy?: string | null;
}

export interface SavedViewInput {
  name: string;
  layout: string;
  access: string;
  visibility: string;
  published: boolean;
  orderBy: string;
}

export interface ViewOption {
  value: string;
  label: string;
}

export interface SavedViewsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'onSelect'> {
  id: string;
  views: ReadonlyArray<SavedView>;
  activeViewId?: string | null;
  workItemFilters?: ReadonlyArray<ViewFilterField>;
  displayFilters?: ReadonlyArray<ViewFilterField>;
  iconOptions?: ReadonlyArray<ViewOption>;
  layoutOptions?: ReadonlyArray<ViewOption>;
  accessOptions?: ReadonlyArray<ViewOption>;
  visibilityOptions?: ReadonlyArray<ViewOption>;
  orderByOptions?: ReadonlyArray<ViewOption>;
  unsaved?: boolean;
  saving?: boolean;
  failed?: boolean;
  success?: boolean;
  conflict?: boolean;
  loading?: boolean;
  error?: string | null;
  onSelectView?: (payload: { id: string }) => void;
  onFilterChange?: (payload: { filterId: string; value: string }) => void;
  onSave?: (payload: SavedViewInput) => void;
  onSaveAs?: (payload: SavedViewInput) => void;
  onRetry?: () => void;
  onDuplicate?: (payload: { id: string }) => void;
  onDelete?: (payload: { id: string }) => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const TOUCH = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md ${FOCUS}`;
const INPUT = `${TOUCH} w-full min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-body text-text-body ${FOCUS}`;

export const SavedViews = forwardRef<HTMLDivElement, SavedViewsProps>(function SavedViews(
  {
    id, views, activeViewId = null, workItemFilters = [], displayFilters = [],
    iconOptions = [], layoutOptions = [], accessOptions = [], visibilityOptions = [], orderByOptions = [],
    unsaved = false, saving = false, failed = false, success = false, conflict = false,
    loading = false, error = null, onSelectView, onFilterChange, onSave, onSaveAs, onRetry,
    onDuplicate, onDelete, className, ...rest
  },
  ref,
) {
  const t = translatorFor('saved-views');
  const [picked, setPicked] = useState<string | null>(null);
  const [dirty, setDirty] = useState(unsaved);
  useEffect(() => { if (unsaved) setDirty(true); }, [unsaved]);
  const [mode, setMode] = useState<'view' | 'save-as'>('view');
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [layout, setLayout] = useState(layoutOptions[0]?.value ?? 'board');
  const [access, setAccess] = useState(accessOptions[0]?.value ?? 'workspace');
  const [visibility, setVisibility] = useState(visibilityOptions[0]?.value ?? 'public');
  const [published, setPublished] = useState(false);
  const [orderBy, setOrderBy] = useState(orderByOptions[0]?.value ?? 'manual');
  const [icon, setIcon] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [announce, setAnnounce] = useState('');
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries([...workItemFilters, ...displayFilters].map((f) => [f.id, f.value])));
  const nameRef = useRef<HTMLInputElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const attach = useCallback((node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
  }, [ref]);

  const current = views.find((v) => v.id === (activeViewId ?? picked)) ?? views[0] ?? null;
  const editable = !loading;
  const say = (text: string): void => { setAnnounce(text); };

  useEffect(() => { if (success) say(t('savedSuccess')); }, [success]);

  const changeFilter = (filter: ViewFilterField, value: string): void => {
    setValues((prev) => ({ ...prev, [filter.id]: value }));
    setDirty(true);
    onFilterChange?.({ filterId: filter.id, value });
  };

  const openSaveAs = (): void => {
    setMode('save-as');
    setName('');
    setNameError(null);
  };

  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (saving) return;
    if (mode === 'save-as' && name.trim() === '') {
      setNameError(t('nameRequired'));
      nameRef.current?.focus();
      say(t('nameRequired'));
      return;
    }
    setNameError(null);
    const payload: SavedViewInput = { name: name.trim(), layout, access, visibility, published, orderBy };
    if (mode === 'save-as') {
      onSaveAs?.(payload);
      setDirty(false);
      say(t('savedSuccess'));
    } else {
      onSave?.(payload);
      setDirty(false);
      say(t('savedSuccess'));
    }
  };

  const filterField = (field: ViewFilterField): ReactNode => {
    const value = values[field.id] ?? field.value;
    const fieldId = `${id}-${field.id}`;
    return (
      <div key={field.id} data-part="filter-field" className="flex min-w-0 flex-col gap-1">
        <label data-part="filter-label" htmlFor={fieldId} className="text-caption text-text-body">{field.label}</label>
        {field.type === 'select' ? (
          <select
            id={fieldId}
            data-part="filter-control"
            value={value}
            disabled={!editable}
            onChange={(e) => changeFilter(field, e.target.value)}
            className={INPUT}
          >
            {(field.options ?? []).map((o) => <option key={o} value={o}>{o}</option>)}
            {value !== '' && !(field.options ?? []).includes(value) && <option value={value}>{value}</option>}
          </select>
        ) : (
          <input
            id={fieldId}
            type={field.type === 'date' ? 'date' : 'text'}
            data-part="filter-control"
            value={value}
            disabled={!editable}
            onChange={(e) => changeFilter(field, e.target.value)}
            className={INPUT}
          />
        )}
      </div>
    );
  };

  const states = [
    activeViewId !== null || picked !== null ? 'selected' : null,
    loading ? 'loading' : null,
    views.length === 0 && !loading ? 'empty' : null,
    error !== null ? 'error' : null,
    saving ? 'saving' : null,
    dirty || unsaved ? 'dirty' : null,
    failed ? 'failed' : null,
    success ? 'success' : null,
    conflict ? 'conflicted' : null,
    nameError !== null ? 'invalid' : null,
  ].filter((s): s is string => s !== null);

  return (
    <div
      {...rest}
      ref={attach}
      id={id}
      role="region"
      aria-label={t('views')}
      aria-busy={loading ? 'true' : undefined}
      data-ui="saved-views"
      data-part="root"
      data-state={states.join(' ')}
      className={`flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-3 text-text-body ${className ?? ''}`}
    >
      <div data-part="header" className="flex flex-wrap items-center gap-2">
        <h2 data-part="title" className="min-w-0 flex-1 truncate text-heading text-text-heading">
          {current?.name ?? t('views')}
        </h2>
        {current?.emoji ? <span data-part="view-icon" aria-hidden="true">{current.emoji}</span> : null}
        {current?.icon ? <span data-part="view-icon" aria-hidden="true">{current.icon}</span> : null}
        {dirty || unsaved ? <span data-part="view-badge" className="rounded-full bg-surface-hover px-2 text-caption text-text-muted">{t('unsaved')}</span> : null}
        {current?.access ? <span data-part="view-badge" className="rounded-full bg-surface-hover px-2 text-caption text-text-muted">{current.access}</span> : null}
        {saving && <span data-part="view-badge" role="status" className="text-caption text-text-muted">{t('saving')}</span>}
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            data-part="quick-action"
            data-action="duplicate"
            disabled={!editable || current === null}
            aria-label={t('duplicate')}
            onClick={() => { if (current) onDuplicate?.({ id: current.id }); }}
            className={`${TOUCH} px-1 text-text-muted`}
          >
            <Copy aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          </button>
          <button
            type="button"
            data-part="quick-action"
            data-action="delete"
            disabled={!editable || current === null}
            aria-label={t('delete')}
            onClick={() => { if (current) setConfirmDelete(current.id); }}
            className={`${TOUCH} px-1 text-text-muted`}
          >
            <Trash2 aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          </button>
          <button
            type="button"
            data-part="save"
            disabled={!editable || saving}
            onClick={() => { setMode('view'); if (current) setName(current.name); }}
            className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body`}
          >
            <Save aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
            <span>{t('save')}</span>
          </button>
          <button
            type="button"
            data-part="save-as"
            disabled={!editable || saving}
            onClick={openSaveAs}
            className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand`}
          >
            <span>{t('saveAs')}</span>
          </button>
        </div>
      </div>

      {confirmDelete !== null && (
        <div data-part="confirm" role="alertdialog" aria-label={t('deleteTitle')} className="flex flex-wrap items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-overlay p-2">
          <span className="min-w-0 flex-1 text-body text-text-body">{t('deleteConfirm', { name: views.find((v) => v.id === confirmDelete)?.name ?? '' })}</span>
          <button
            type="button"
            data-part="confirm-action"
            onClick={() => {
              const target = confirmDelete;
              setConfirmDelete(null);
              if (target !== null) { onDelete?.({ id: target }); say(t('deleted')); }
            }}
            className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}
          >
            {t('confirm')}
          </button>
          <button
            type="button"
            data-part="cancel-action"
            onClick={() => setConfirmDelete(null)}
            className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}
          >
            {t('cancel')}
          </button>
        </div>
      )}

      {loading ? (
        <div aria-hidden="true" className="flex flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <span key={i} data-part="skeleton" className="block h-[var(--component-field-height)] w-full rounded-md bg-surface-sunken opacity-[var(--opacity-surface-faint)] ds-pulse" />
          ))}
        </div>
      ) : views.length === 0 ? (
        <div data-part="empty" data-text="wrap" className="flex flex-col items-start gap-2 rounded-md border-[length:var(--border-width-hairline)] border-dashed border-border-default p-4">
          <p className="break-words text-body text-text-muted">{t('empty')}</p>
          <button type="button" data-part="empty-action" onClick={openSaveAs} className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}>
            {t('createView')}
          </button>
        </div>
      ) : (
        <ul data-part="view-list" aria-label={t('views')} className="flex min-w-0 flex-col gap-1">
          {views.map((v) => {
            const selected = current?.id === v.id;
            return (
              <li key={v.id} data-part="view-row" data-view-id={v.id} data-state={selected ? 'selected' : undefined} className={`flex min-w-0 items-center gap-1 rounded-md ${selected ? 'bg-surface-selected' : 'bg-surface-raised hover:bg-surface-hover'}`}>
                <button
                  type="button"
                  data-part="view-trigger"
                  aria-current={selected ? 'true' : undefined}
                  onClick={() => { setPicked(v.id); onSelectView?.({ id: v.id }); }}
                  className={`${TOUCH} min-w-0 flex-1 justify-start px-2 text-start text-body text-text-body ${FOCUS}`}
                >
                  {v.emoji ? <span aria-hidden="true">{v.emoji}</span> : v.icon ? <span aria-hidden="true">{v.icon}</span> : <Star aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0 text-text-muted" />}
                  <span data-part="view-name" className="min-w-0 flex-1 truncate">{v.name}</span>
                  {v.layout ? <span data-part="view-badge" className="rounded-full bg-surface-hover px-2 text-caption text-text-muted">{v.layout}</span> : null}
                  {v.access ? <span data-part="view-badge" className="rounded-full bg-surface-hover px-2 text-caption text-text-muted">{v.access}</span> : null}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {error !== null && (
        <div data-part="error" role="alert" data-text="wrap" className="break-words rounded-sm bg-surface-alert p-2 text-body text-error">{error}</div>
      )}
      {failed && (
        <div data-part="error" role="alert" className="flex flex-wrap items-center gap-2 rounded-sm bg-surface-alert p-2 text-caption text-error">
          <span className="min-w-0 flex-1 break-words">{t('saveFailed')}</span>
          <button type="button" data-part="retry" onClick={() => onRetry?.()} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>
            {t('retry')}
          </button>
        </div>
      )}
      {conflict && (
        <div data-part="conflict" role="alert" className="flex flex-wrap items-center gap-2 rounded-sm bg-surface-alert p-2 text-caption text-error">
          <span className="min-w-0 flex-1 break-words">{t('conflict')}</span>
          <button type="button" data-part="recovery" onClick={() => onRetry?.()} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>
            {t('refresh')}
          </button>
        </div>
      )}
      {success && (
        <div data-part="success" role="status" className="flex items-center gap-1 rounded-sm bg-surface-selected p-2 text-caption text-text-body">
          <Check aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          <span>{t('savedSuccess')}</span>
        </div>
      )}

      {mode === 'save-as' || current !== null ? (
        <form data-part="form" onSubmit={submit} className="flex min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2">
          {mode === 'save-as' && (
            <div data-part="filter-field" className="flex min-w-0 flex-col gap-1">
              <label data-part="name-label" htmlFor={`${id}-view-name`} className="text-caption text-text-body">{t('viewName')}</label>
              <input
                id={`${id}-view-name`}
                data-part="name-field"
                ref={nameRef}
                value={name}
                aria-invalid={nameError !== null}
                aria-describedby={nameError !== null ? `${id}-view-name-error` : undefined}
                onChange={(e) => { setName(e.target.value); if (nameError) setNameError(null); }}
                className={INPUT}
              />
              {nameError !== null && (
                <span id={`${id}-view-name-error`} data-part="field-error" role="alert" className="text-caption text-error">{nameError}</span>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {[...workItemFilters, ...displayFilters].map((f) => filterField(f))}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div data-part="filter-field" className="flex min-w-0 flex-col gap-1">
              <label htmlFor={`${id}-layout`} className="text-caption text-text-body">{t('layout')}</label>
              <select id={`${id}-layout`} data-part="layout-field" value={layout} onChange={(e) => { setLayout(e.target.value); setDirty(true); }} className={INPUT}>
                {(layoutOptions.length ? layoutOptions : [{ value: 'board', label: t('board') }, { value: 'list', label: t('list') }]).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div data-part="filter-field" className="flex min-w-0 flex-col gap-1">
              <label htmlFor={`${id}-access`} className="text-caption text-text-body">{t('access')}</label>
              <select id={`${id}-access`} data-part="access-field" value={access} onChange={(e) => { setAccess(e.target.value); setDirty(true); }} className={INPUT}>
                {(accessOptions.length ? accessOptions : [{ value: 'workspace', label: t('workspace') }, { value: 'private', label: t('private') }]).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div data-part="filter-field" className="flex min-w-0 flex-col gap-1">
              <label htmlFor={`${id}-visibility`} className="text-caption text-text-body">{t('visibility')}</label>
              <select id={`${id}-visibility`} data-part="visibility-field" value={visibility} onChange={(e) => { setVisibility(e.target.value); setDirty(true); }} className={INPUT}>
                {(visibilityOptions.length ? visibilityOptions : [{ value: 'public', label: t('public') }, { value: 'private', label: t('private') }]).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div data-part="filter-field" className="flex min-w-0 flex-col gap-1">
              <label htmlFor={`${id}-order-by`} className="text-caption text-text-body">{t('orderBy')}</label>
              <select id={`${id}-order-by`} data-part="order-by-field" value={orderBy} onChange={(e) => { setOrderBy(e.target.value); setDirty(true); }} className={INPUT}>
                {(orderByOptions.length ? orderByOptions : [{ value: 'manual', label: t('manual') }, { value: 'priority', label: t('priority') }, { value: 'updated', label: t('updated') }]).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <label className="flex min-h-[var(--component-field-height)] items-center gap-2 text-caption text-text-body">
              <input
                type="checkbox"
                data-part="publish-toggle"
                checked={published}
                onChange={(e) => { setPublished(e.target.checked); setDirty(true); }}
                className="h-[var(--icon-size-md)] w-[var(--icon-size-md)]"
              />
              <Eye aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
              <span>{t('publish')}</span>
            </label>
          </div>

          {iconOptions.length > 0 && (
            <div data-part="icon-picker" role="group" aria-label={t('icon')} className="flex flex-wrap gap-1">
              {iconOptions.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  data-part="icon-option"
                  aria-pressed={icon === o.value}
                  aria-label={o.label}
                  onClick={() => { setIcon(o.value); setDirty(true); }}
                  className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] ${icon === o.value ? 'border-focus-ring bg-surface-selected' : 'border-border-default'} px-2 text-body ${FOCUS}`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              data-part="save-submit"
              disabled={saving || !editable}
              aria-busy={saving || undefined}
              className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}
            >
              <Pencil aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
              <span>{saving ? t('saving') : mode === 'save-as' ? t('saveAs') : t('save')}</span>
            </button>
            {mode === 'save-as' && (
              <button
                type="button"
                data-part="cancel"
                onClick={() => { setMode('view'); setNameError(null); }}
                className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}
              >
                {t('cancel')}
              </button>
            )}
          </div>
        </form>
      ) : null}

      <span data-part="status" role="status" aria-live="polite" className="sr-only">{announce}</span>
    </div>
  );
});
