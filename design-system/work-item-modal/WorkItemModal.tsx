/** WorkItemModal: create/edit work-item dialog surface with fields, draft states, templates and move-to-project. */
import { forwardRef, useRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { translatorFor } from '../messages';
import { FOCUS, TOUCH, cx, joinStates } from '../core/work-item/ui';
import type { WorkItemPropertyValue } from '../core/work-item/types';

export interface WorkItemModalProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  mode?: 'create' | 'edit';
  open?: boolean;
  project?: string;
  projectOptions?: string[];
  title?: string;
  description?: string;
  descriptionSlot?: ReactNode;
  properties?: WorkItemPropertyValue[];
  ticketType?: string;
  allowedChildTypes?: string[];
  defaultChildType?: string | null;
  parentTag?: string | null;
  templates?: string[];
  validationError?: string | null;
  loading?: boolean;
  saving?: boolean;
  error?: string | null;
  draft?: boolean;
  offline?: boolean;
  createMore?: boolean;
  moveLoading?: boolean;
  moveError?: string | null;
  onSelectTemplate?: (name: string) => void;
  onSubmit?: () => void;
  onClose?: () => void;
  onMove?: (project: string) => void;
  onRetryAutosave?: () => void;
  onDiscard?: () => void;
  onUndo?: () => void;
  onRetryMove?: () => void;
}

export const WorkItemModal = forwardRef<HTMLDivElement, WorkItemModalProps>(function WorkItemModal(
  {
    mode = 'create', open = true, project = 'Web App', projectOptions = ['Web App', 'Mobile App'],
    title: titleProp = '', description: descriptionProp = '', descriptionSlot, properties = [],
    ticketType = 'task', allowedChildTypes = [], defaultChildType = null, parentTag = null, templates = [],
    validationError = null, loading = false, saving = false, error = null, draft = false, offline = false,
    createMore = false, moveLoading = false, moveError = null, onSelectTemplate, onSubmit, onClose, onMove,
    onRetryAutosave, onDiscard, onUndo, onRetryMove, className, ...rest
  },
  ref,
) {
  const t = translatorFor('work-item-modal');
  const initialTitle = useRef(titleProp);
  const initialDescription = useRef(descriptionProp);
  const [title, setTitle] = useState(titleProp);
  const [description, setDescription] = useState(descriptionProp);
  const [currentProject, setCurrentProject] = useState(project);
  const [createMoreState, setCreateMoreState] = useState(createMore);
  const [localError, setLocalError] = useState<string | null>(null);
  const [createdNotice, setCreatedNotice] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [undoAvailable, setUndoAvailable] = useState(false);
  const [moveTarget, setMoveTarget] = useState(projectOptions.find((p) => p !== project) ?? project);
  const [moveErrorLocal, setMoveErrorLocal] = useState<string | null>(null);
  const [lastTemplate, setLastTemplate] = useState<string | null>(null);

  const rewritten = allowedChildTypes.length > 0 && !allowedChildTypes.includes(ticketType);
  const effectiveType = rewritten ? (defaultChildType ?? allowedChildTypes[0] ?? ticketType) : ticketType;
  const showError = error ?? validationError ?? localError;
  const dirty = title !== initialTitle.current || description !== initialDescription.current;
  const state = joinStates(
    open && 'open',
    loading && 'loading',
    Boolean(showError) && 'error',
    saving && 'saving',
    draft && 'draft',
    offline && 'offline',
  );

  const submit = () => {
    if (!title.trim()) { setLocalError(t('titleRequired')); return; }
    if (!currentProject.trim()) { setLocalError(t('projectRequired')); return; }
    setLocalError(null);
    if (createMoreState) {
      setTitle('');
      setDescription('');
      setCreatedNotice(true);
    } else {
      onSubmit?.();
    }
  };

  const requestClose = () => {
    if (draft && dirty && !confirmDiscard) { setConfirmDiscard(true); return; }
    onClose?.();
  };

  const confirmDiscardNow = () => {
    setConfirmDiscard(false);
    setUndoAvailable(true);
    setTitle('');
    setDescription('');
    onDiscard?.();
  };

  const pickTemplate = (name: string) => {
    setLastTemplate(name);
    setCreatedNotice(false);
    onSelectTemplate?.(name);
  };

  const confirmMove = () => {
    setMoveErrorLocal(null);
    onMove?.(moveTarget);
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="work-item-modal"
      data-part="root"
      data-state={state}
      role="dialog"
      aria-modal="true"
      aria-label={t(mode === 'edit' ? 'editTitle' : 'createTitle')}
      className={cx('flex w-full min-w-0 flex-col rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised text-body text-text-body shadow-md', className)}
    >
      <header data-part="header" className="flex shrink-0 items-center justify-between gap-2 border-b-[length:var(--border-width-hairline)] border-border-default px-4 py-2">
        <h2 className="min-w-0 truncate text-subtitle font-medium text-text-heading">
          {t(mode === 'edit' ? 'editTitle' : 'createTitle')}
        </h2>
        <button
          type="button"
          data-part="close"
          aria-label={t('close')}
          onClick={requestClose}
          className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-text-body`}
        >
          <X aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
        </button>
      </header>

      <div data-part="body" className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {loading && (
          <div data-part="notice" role="status" aria-live="polite" className="mb-2 flex items-center gap-2 text-caption text-text-muted">
            <RefreshCw aria-hidden="true" className="motion-safe:animate-spin h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
            {t('loading')}
          </div>
        )}
        <div className="mb-3 flex flex-col gap-1">
          <label htmlFor={`${rest.id ?? 'wim'}-project`} className="text-caption text-text-muted">{t('project')}</label>
          <select
            id={`${rest.id ?? 'wim'}-project`}
            data-part="project"
            value={currentProject}
            onChange={(e) => setCurrentProject(e.target.value)}
            className={`${FOCUS} min-h-[var(--component-field-height)] w-full rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-default px-2 text-body text-text-body`}
          >
            {projectOptions.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>

        <div className="mb-3 flex flex-col gap-1">
          <label htmlFor={`${rest.id ?? 'wim'}-title`} className="text-caption text-text-muted">{t('title')}</label>
          <input
            id={`${rest.id ?? 'wim'}-title`}
            data-part="title"
            type="text"
            value={title}
            onChange={(e) => { setTitle(e.target.value); setLocalError(null); }}
            placeholder={t('titlePlaceholder')}
            className={`${FOCUS} min-h-[var(--component-field-height)] w-full rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-default px-2 text-body text-text-body`}
          />
        </div>

        <div className="mb-3 flex flex-col gap-1">
          <span className="text-caption text-text-muted">{t('description')}</span>
          <div data-part="description" data-text="wrap" className="min-w-0 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-1">
            {descriptionSlot ?? (
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t('descriptionPlaceholder')}
                rows={4}
                className={`${FOCUS} min-h-[var(--component-field-height)] w-full resize-y rounded-sm border-0 bg-surface-default px-1 text-body text-text-body`}
              />
            )}
          </div>
        </div>

        <div data-part="property-bar" className="mb-3 flex flex-wrap items-center gap-2">
          <span className="text-caption text-text-muted">{t('properties')}</span>
          <span className="rounded-sm bg-surface-selected px-2 py-1 text-caption text-text-body">{effectiveType}</span>
          {properties.map((prop) => (
            <span key={prop.kind} data-part="property" className="rounded-sm border-[length:var(--border-width-hairline)] border-border-default px-2 py-1 text-caption text-text-body">
              {prop.label}: {prop.value}
            </span>
          ))}
        </div>

        <div data-part="parent-tag" className="mb-3 flex flex-wrap items-center gap-2 text-caption text-text-body">
          <span className="text-text-muted">{t('parentTag')}</span>
          <span>{parentTag ?? t('noParent')}</span>
        </div>

        {rewritten && (
          <div data-part="notice" role="status" aria-live="polite" className="mb-2 text-caption text-state-dirty">
            {t('typeRewritten', { type: effectiveType })}
          </div>
        )}

        {templates.length > 0 && (
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="text-caption text-text-muted">{t('templates')}</span>
            {templates.map((name) => (
              <button
                key={name}
                type="button"
                data-part="template"
                disabled={loading}
                onClick={() => pickTemplate(name)}
                className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body disabled:opacity-[var(--opacity-disabled)]`}
              >
                {name}
              </button>
            ))}
            {lastTemplate && <span data-part="notice" role="status" className="text-caption text-text-muted">{t('templateSelected', { name: lastTemplate })}</span>}
          </div>
        )}

        {showError && (
          <div data-part="error" role="alert" data-text="wrap" className="mb-2 break-words text-caption text-error">
            {showError}
          </div>
        )}
        {saving && (
          <div data-part="notice" role="status" aria-live="polite" className="mb-2 text-caption text-text-muted">{t('saving')}</div>
        )}
        {draft && (
          <div data-part="draft-status" role="status" aria-live="polite" className="mb-2 flex flex-wrap items-center gap-2 text-caption text-text-muted">
            <span>{offline ? t('draftOffline') : t('draftSaved')}</span>
            {(offline || error) && (
              <button type="button" onClick={() => onRetryAutosave?.()} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption`}>
                {t('retry')}
              </button>
            )}
          </div>
        )}
        {createdNotice && (
          <div data-part="notice" role="status" aria-live="polite" className="mb-2 text-caption text-state-committed">{t('created')}</div>
        )}
        {undoAvailable && (
          <div data-part="notice" role="status" aria-live="polite" className="mb-2 flex items-center gap-2 text-caption text-text-body">
            <span>{t('discarded')}</span>
            <button type="button" data-part="undo" onClick={() => { setTitle(initialTitle.current); setDescription(initialDescription.current); setUndoAvailable(false); onUndo?.(); }} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption`}>
              {t('undo')}
            </button>
          </div>
        )}
        {confirmDiscard && (
          <div data-part="confirm-discard" role="alertdialog" aria-label={t('discardTitle')} className="mb-2 flex flex-wrap items-center gap-2 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-alert p-2 text-caption text-text-body">
            <span>{t('discardTitle')}</span>
            <button type="button" data-part="confirm" onClick={confirmDiscardNow} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption`}>
              {t('discard')}
            </button>
            <button type="button" data-part="cancel" onClick={() => setConfirmDiscard(false)} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption`}>
              {t('cancel')}
            </button>
          </div>
        )}
        {moveLoading && (
          <div data-part="move-status" role="status" aria-live="polite" className="mb-2 flex items-center gap-2 text-caption text-text-muted">
            <RefreshCw aria-hidden="true" className="motion-safe:animate-spin h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
            {t('moving')}
          </div>
        )}
        {(moveError ?? moveErrorLocal) && (
          <div data-part="move-status" role="alert" className="mb-2 flex flex-wrap items-center gap-2 text-caption text-error">
            <span>{moveError ?? moveErrorLocal}</span>
            <button type="button" data-part="retry" onClick={() => { setMoveErrorLocal(null); (onRetryMove ?? confirmMove)(); }} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption`}>
              {t('retry')}
            </button>
          </div>
        )}
      </div>

      <footer data-part="footer" className="flex shrink-0 flex-wrap items-center gap-2 border-t-[length:var(--border-width-hairline)] border-border-default px-4 py-2">
        <label className="inline-flex min-h-[var(--component-field-height)] items-center gap-2 text-caption text-text-body">
          <input
            data-part="create-more"
            type="checkbox"
            checked={createMoreState}
            onChange={(e) => setCreateMoreState(e.target.checked)}
            className={FOCUS}
          />
          {t('createMore')}
        </label>
        <span className="min-w-0 flex-1" />
        <select
          data-part="move-select"
          aria-label={t('moveTo')}
          value={moveTarget}
          onChange={(e) => setMoveTarget(e.target.value)}
          className={`${FOCUS} min-h-[var(--component-field-height)] rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-default px-2 text-caption text-text-body`}
        >
          {projectOptions.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <button
          type="button"
          data-part="move-button"
          disabled={moveLoading}
          onClick={confirmMove}
          className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body disabled:opacity-[var(--opacity-disabled)]`}
        >
          {t('move')}
        </button>
        <button
          type="button"
          data-part="submit"
          disabled={saving || loading}
          onClick={submit}
          className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default bg-surface-brand px-3 text-caption text-text-on-brand disabled:opacity-[var(--opacity-disabled)]`}
        >
          {t(mode === 'edit' ? 'save' : 'create')}
        </button>
      </footer>
    </div>
  );
});

