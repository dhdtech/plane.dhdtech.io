/**
 * FilterBar — work-item filter wrapper and save-view action surface for project and workspace contexts (FILT-03).
 * Renders host-supplied initial filter items as applied chips, hides filters unsupported by the current layout,
 * emits one host update per filter change, and owns the save-as-view flow, save-view toggle, readiness and
 * recovery states without storing, fetching or deciding authorization.
 */
import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
} from 'react';
import { Icon } from '../icon/Icon';
import { useTranslator } from '../messages';
import type { Option } from '../types';

/** One applied filter item supplied by the host. */
export interface FilterBarItem {
  id: string;
  propertyId: string;
  label: string;
  value: string;
  color?: string | null;
  icon?: string | null;
  invalid?: boolean;
  /** Layouts this item is restricted to; omitted uses the documented layout mapping. */
  layouts?: Array<string>;
}

/** The save-as-view request confirmed by the host. */
export interface SaveViewRequest {
  name: string;
  scope: string;
  filters: Array<FilterBarItem>;
}

export interface FilterBarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'title'> {
  /** Project surfaces show project filters; workspace surfaces show workspace filters. */
  context?: 'project' | 'workspace';
  /** Current layout; filters unsupported by the layout are hidden and not applied. */
  layout?: 'kanban' | 'list' | 'spreadsheet' | 'calendar' | 'gantt';
  /** Host-supplied initial filter items. */
  items?: Array<FilterBarItem>;
  /** Scope choices for save-as-view; defaults to Project and Workspace. */
  scopes?: Array<Option> | null;
  /** Opens the save-as-view dialog (controlled when supplied). */
  saveOpen?: boolean;
  /** Initial name in the save-as-view form. */
  saveName?: string | null;
  /** Initial scope in the save-as-view form. */
  saveScope?: string | null;
  /** Whether a saved view exists; the save-view toggle is pressed when saved and not dirty. */
  saved?: boolean;
  dirty?: boolean;
  /** Host-marked read-only saved view: save and update are disabled with an explanation. */
  readOnly?: boolean;
  /** Host allows saving; false disables the save-view toggle with a reason. */
  canSave?: boolean;
  disabled?: boolean;
  loading?: boolean;
  invalid?: boolean;
  /** Host-reported save outcome readiness. */
  readiness?: 'ready' | 'saving' | 'saved' | 'failed';
  saving?: boolean;
  failed?: boolean;
  success?: boolean;
  /** Host reports a concurrent query-state conflict or offline state. */
  conflicted?: boolean;
  offline?: boolean;
  /** Accessible reason shown when the host disables saving. */
  saveDisabledReason?: string | null;
  /** Accessible host error copy; entered values are preserved. */
  error?: string | null;
  onFiltersChange?: (filters: Array<FilterBarItem>) => void;
  onClear?: () => void;
  onSaveViewToggle?: (open: boolean) => void;
  onSaveViewConfirm?: (request: SaveViewRequest) => void;
  onRetry?: () => void;
  onReloadHost?: () => void;
  onKeepEditing?: () => void;
}

/** Documented layout-to-filter visibility mapping (AS-2); null means every filter is supported. */
const LAYOUT_FILTERS: Record<string, Array<string> | null> = {
  kanban: null,
  list: null,
  spreadsheet: null,
  calendar: ['date', 'member'],
  gantt: ['date', 'priority', 'state', 'member', 'label'],
};

const ROOT =
  'flex w-full min-w-0 max-w-full flex-col gap-2 text-text-body focus-visible:outline-none';
const BAR =
  'flex w-full min-w-0 flex-wrap items-center justify-between gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2';
const CONTENT = 'flex w-full min-w-0 flex-col gap-2';
const ACTION =
  'inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-2 rounded-md border-[length:var(--border-width-hairline)] ' +
  'border-border-default bg-surface-default px-3 text-sm text-text-body hover:bg-surface-hover ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default ' +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] motion-safe:transition-colors motion-safe:duration-fast';
const PRIMARY = `${ACTION} border-transparent bg-surface-brand text-text-on-brand hover:bg-brand-600`;
const CHIP =
  'inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-full border-[length:var(--border-width-hairline)] ' +
  'border-border-default bg-surface-default pl-3 pr-1 text-sm text-text-body';
const PANEL =
  'flex w-full max-w-full flex-col gap-3 rounded-lg border-[length:var(--border-width-hairline)] border-border-default ' +
  'bg-surface-overlay p-4 shadow-lg focus-visible:outline-none';
const FIELD =
  'min-h-[44px] w-full min-w-[44px] rounded-md border-[length:var(--border-width-hairline)] border-border-default ' +
  'bg-surface-default px-3 text-sm text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default ' +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const SKELETON = 'h-[var(--size-6)] w-full max-w-full rounded-sm bg-surface-sunken motion-safe:animate-pulse';
const NOTICE = 'flex w-full min-w-0 flex-wrap items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-2 text-sm text-text-body';
const ERROR = 'w-full text-sm text-error';

/**
 * Keep Tab focus inside the open dialog so focus cannot escape to background controls.
 *
 * @param event - The dialog's keydown event.
 * @param container - The dialog element.
 */
const trapTab = (event: KeyboardEvent<HTMLElement>, container: HTMLElement | null): void => {
  if (event.key !== 'Tab' || !container) return;
  const focusable = Array.from(
    container.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'),
  );
  if (focusable.length === 0) {
    event.preventDefault();
    return;
  }
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
};

/**
 * Serialize filter items for change detection without depending on object identity.
 *
 * @param items - Filter items to serialize.
 * @returns A stable string key.
 */
const serialize = (items: Array<FilterBarItem>): string => items.map((item) => `${item.id}:${item.propertyId}:${item.value}`).join('|');

export const FilterBar = forwardRef<HTMLDivElement, FilterBarProps>(function FilterBar(
  {
    context = 'project',
    layout = 'list',
    items,
    scopes = null,
    saveOpen,
    saveName,
    saveScope,
    saved = false,
    dirty = false,
    readOnly = false,
    canSave = true,
    disabled = false,
    loading = false,
    invalid = false,
    readiness = 'ready',
    saving = false,
    failed = false,
    success = false,
    conflicted = false,
    offline = false,
    saveDisabledReason = null,
    error = null,
    onFiltersChange,
    onClear,
    onSaveViewToggle,
    onSaveViewConfirm,
    onRetry,
    onReloadHost,
    onKeepEditing,
    onSelect: _onSelect,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('filter-bar');
  const sourceItems = items ?? [];
  const scopeOptions: Array<Option> =
    scopes && scopes.length > 0
      ? scopes
      : [
          { value: 'project', label: t('scopeProject') },
          { value: 'workspace', label: t('scopeWorkspace') },
        ];

  const [applied, setApplied] = useState<Array<FilterBarItem>>(sourceItems);
  const [localDirty, setLocalDirty] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(saveOpen ?? false);
  const [name, setName] = useState(saveName ?? '');
  const [scope, setScope] = useState(saveScope ?? scopeOptions[0]?.value ?? '');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [hostConflict, setHostConflict] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState('');
  const [hostItems, setHostItems] = useState<Array<FilterBarItem>>(sourceItems);

  const toggleRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const nameRef = useRef<HTMLInputElement | null>(null);
  const inFlight = useRef(false);
  const pendingRequest = useRef<SaveViewRequest | null>(null);
  const lastSerialized = useRef<string | null>(null);

  useEffect(() => {
    if (saveOpen !== undefined) setDialogOpen(saveOpen);
  }, [saveOpen]);

  useEffect(() => {
    if (saveName !== undefined && saveName !== null) setName(saveName);
  }, [saveName]);

  useEffect(() => {
    if (saveScope !== undefined && saveScope !== null) setScope(saveScope);
  }, [saveScope]);

  useEffect(() => {
    if (readiness !== 'saving' && readiness !== 'ready') {
      inFlight.current = false;
      setSubmitting(false);
    }
  }, [readiness]);

  // Reconcile host-supplied items: identical state stays in sync, while a concurrent host update during an
  // open form or local edit preserves the user draft and announces the conflict instead of overwriting it.
  useEffect(() => {
    const next = items ?? [];
    const nextKey = serialize(next);
    if (lastSerialized.current === null) {
      lastSerialized.current = nextKey;
      return;
    }
    if (lastSerialized.current === nextKey) return;
    lastSerialized.current = nextKey;
    setHostItems(next);
    if (serialize(applied) === nextKey) return;
    if (dialogOpen || localDirty) {
      setHostConflict(true);
      setStatus(t('hostUpdated'));
      return;
    }
    setApplied(next);
  }, [items, dialogOpen, localDirty, applied, t]);

  useEffect(() => {
    if (!dialogOpen) return;
    const node = nameRef.current;
    if (node) node.focus({ preventScroll: true });
  }, [dialogOpen]);

  const isVisible = (item: FilterBarItem): boolean => {
    if (item.layouts && item.layouts.length > 0) return item.layouts.includes(layout);
    const allowed = LAYOUT_FILTERS[layout];
    return allowed === null || allowed === undefined ? true : allowed.includes(item.propertyId);
  };

  const visibleApplied = applied.filter(isVisible);
  const hasInvalid = invalid || visibleApplied.some((item) => item.invalid || !item.propertyId || !item.value);
  const blocked = loading || disabled;
  const effectiveDirty = dirty || localDirty;
  const conflict = conflicted || hostConflict;
  const failedOutcome = failed || readiness === 'failed';
  const showRecovery = Boolean(conflict || offline || failedOutcome);
  const disabledReason = readOnly
    ? t('readOnlyReason')
    : !canSave
      ? saveDisabledReason ?? t('savingUnavailable')
      : hasInvalid
        ? saveDisabledReason ?? t('invalidFilters')
        : blocked
          ? t('loading')
          : null;

  const rootStates = [
    loading ? 'loading' : '',
    disabled ? 'disabled' : '',
    hasInvalid ? 'invalid' : '',
    effectiveDirty ? 'dirty' : '',
    saving || readiness === 'saving' || submitting ? 'saving' : '',
    failedOutcome ? 'failed' : '',
    success || readiness === 'saved' ? 'success' : '',
    conflict ? 'conflicted' : '',
    offline ? 'offline' : '',
    readOnly ? 'read-only' : '',
  ].filter(Boolean);

  const helperId = `${context}-${layout}-filter-bar-reason`;
  const panelTitleId = `${context}-${layout}-filter-bar-save-title`;
  const recoveryText = hostConflict || conflicted
    ? t('conflictNotice')
    : offline
      ? t('offlineNotice')
      : failedOutcome
        ? t('failedNotice')
        : '';
  const displayError = fieldError ?? error;
  const displayStatus = loading
    ? t('loading')
    : offline
      ? t('offline')
      : readiness === 'saving'
        ? t('saving')
        : readiness === 'saved'
          ? t('savedView')
          : readiness === 'failed'
            ? t('failedSave')
            : status;

  const emit = (next: Array<FilterBarItem>) => {
    setApplied(next);
    setLocalDirty(true);
    onFiltersChange?.(next.filter(isVisible));
  };

  const removeChip = (id: string) => {
    if (blocked || readOnly) return;
    const next = applied.filter((item) => item.id !== id);
    emit(next);
    setStatus(t('filterRemoved'));
  };

  const clearAll = () => {
    if (blocked || readOnly) return;
    setApplied([]);
    setLocalDirty(true);
    setStatus(t('cleared'));
    onFiltersChange?.([]);
    onClear?.();
  };

  const toggleSaveView = () => {
    if (disabledReason) return;
    const next = !dialogOpen;
    setDialogOpen(next);
    onSaveViewToggle?.(next);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    toggleRef.current?.focus({ preventScroll: true });
  };

  const confirmSave = () => {
    if (blocked || readOnly) return;
    const missing: Array<string> = [];
    if (name.trim() === '') missing.push(t('nameField'));
    if (scope.trim() === '') missing.push(t('scopeField'));
    if (missing.length > 0) {
      setFieldError(t('missingFields', { fields: missing.join(', ') }));
      setStatus(t('missingFields', { fields: missing.join(', ') }));
      return;
    }
    if (hasInvalid) {
      setFieldError(t('invalidFilters'));
      setStatus(t('invalidFilters'));
      return;
    }
    if (inFlight.current) return;
    const request: SaveViewRequest = { name: name.trim(), scope, filters: visibleApplied };
    pendingRequest.current = request;
    inFlight.current = true;
    setSubmitting(true);
    setFieldError(null);
    setStatus(t('saving'));
    onSaveViewConfirm?.(request);
  };

  const retry = () => {
    if (inFlight.current) {
      onRetry?.();
      return;
    }
    if (pendingRequest.current && !blocked) {
      inFlight.current = true;
      setSubmitting(true);
      setStatus(t('saving'));
      onSaveViewConfirm?.(pendingRequest.current);
    }
    onRetry?.();
  };

  const reloadHost = () => {
    setApplied(hostItems);
    setHostConflict(false);
    setLocalDirty(false);
    setStatus(t('hostReloaded'));
    onReloadHost?.();
  };

  const keepEditing = () => {
    setHostConflict(false);
    setStatus(t('keptEditing'));
    onKeepEditing?.();
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="filter-bar"
      data-part="root"
      data-state={rootStates.length ? rootStates.join(' ') : undefined}
      data-context={context}
      data-layout={layout}
      role="region"
      aria-label={t('regionLabel')}
      aria-busy={loading || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <div data-part="header" className="flex w-full min-w-0 flex-wrap items-center gap-2">
        <span data-part="title" className="min-w-0 truncate text-sm font-medium text-text-heading">
          {t(context === 'workspace' ? 'workspaceTitle' : 'projectTitle')}
        </span>
      </div>

      <div data-part="content" className={CONTENT}>
        {loading ? (
          <div className="flex w-full flex-col gap-2" aria-hidden="true">
            {[0, 1].map((i) => (
              <div key={i} data-part="skeleton" className={SKELETON} />
            ))}
          </div>
        ) : null}

        <div data-part="toolbar" className={BAR}>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <span data-part="filter-count" className="text-sm text-text-muted">
              {t('filterCount', { count: visibleApplied.length })}
            </span>
            {visibleApplied.map((item) => (
              <div key={item.id} data-part="chip" className={CHIP}>
                {item.icon ? <Icon name={item.icon} size="sm" data-part="icon" /> : null}
                <span
                  data-part="indicator"
                  aria-hidden="true"
                  className="size-2 shrink-0 rounded-full bg-border-default"
                  style={item.color ? { backgroundColor: item.color } : undefined}
                />
                <span data-part="property" className="max-w-[12rem] truncate font-medium">{item.label}</span>
                <span data-part="value" className="max-w-[12rem] truncate text-text-muted">{item.value}</span>
                <button
                  type="button"
                  data-part="chip-remove"
                  className={ACTION}
                  aria-label={t('removeChip', { label: item.label })}
                  disabled={blocked || readOnly}
                  onClick={() => removeChip(item.id)}
                >
                  {t('remove')}
                </button>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-part="clear-filters"
              className={ACTION}
              disabled={blocked || readOnly || visibleApplied.length === 0}
              onClick={clearAll}
            >
              {t('clear')}
            </button>
            <button
              type="button"
              ref={toggleRef}
              data-part="save-view"
              className={ACTION}
              aria-pressed={saved && !effectiveDirty}
              aria-haspopup="dialog"
              aria-expanded={dialogOpen}
              aria-describedby={disabledReason ? helperId : undefined}
              disabled={disabledReason !== null}
              onClick={toggleSaveView}
            >
              {saved && !effectiveDirty ? t('savedView') : t('saveView')}
            </button>
          </div>
        </div>

        <p data-part="helper" id={helperId} className="w-full text-sm text-text-muted">
          {disabledReason ?? ''}
        </p>

        <div data-part="notice" role="status" className={NOTICE} hidden={!showRecovery}>
          <span className="min-w-0 flex-1">{recoveryText}</span>
          <button type="button" data-part="retry" className={ACTION} onClick={retry}>
            {t('retry')}
          </button>
          <button type="button" data-part="reload" className={ACTION} onClick={reloadHost}>
            {t('reload')}
          </button>
          <button type="button" data-part="keep-editing" className={ACTION} onClick={keepEditing}>
            {t('keepEditing')}
          </button>
        </div>

        <div
          ref={panelRef}
          data-part="panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby={panelTitleId}
          aria-hidden={!dialogOpen}
          hidden={!dialogOpen}
          className={PANEL}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              closeDialog();
              return;
            }
            trapTab(event, event.currentTarget);
          }}
        >
          <span data-part="panel-title" id={panelTitleId} className="text-sm font-medium text-text-heading">
            {t('saveAsView')}
          </span>
          <label className="flex w-full flex-col gap-1 text-sm text-text-body">
            <span>{t('nameField')}</span>
            <input
              ref={nameRef}
              data-part="field"
              type="text"
              className={FIELD}
              value={name}
              aria-label={t('nameField')}
              aria-invalid={fieldError ? true : undefined}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <label className="flex w-full flex-col gap-1 text-sm text-text-body">
            <span>{t('scopeField')}</span>
            <select
              data-part="select"
              className={FIELD}
              value={scope}
              aria-label={t('scopeField')}
              onChange={(event) => setScope(event.target.value)}
            >
              <option value="">{t('selectScope')}</option>
              {scopeOptions.map((option) => (
                <option key={option.value} value={option.value} disabled={option.disabled}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <div className="flex w-full flex-wrap items-center justify-end gap-2">
            <button type="button" data-part="cancel" className={ACTION} onClick={closeDialog}>
              {t('cancel')}
            </button>
            <button
              type="button"
              data-part="confirm"
              className={PRIMARY}
              disabled={blocked || readOnly}
              onClick={confirmSave}
            >
              {t('confirmSave')}
            </button>
          </div>
        </div>

        <div data-part="error" role="alert" className={ERROR} hidden={!displayError}>
          {displayError ?? ''}
        </div>

        <span data-part="status" role="status" aria-live="polite" className="text-sm text-text-muted">
          {displayStatus}
        </span>
      </div>
    </div>
  );
});
