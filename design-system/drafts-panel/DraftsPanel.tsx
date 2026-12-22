/** DraftsPanel: workspace drafts list with states, quick actions, move-to-project, asset marking and disabled peek. */
import { forwardRef, useState, type HTMLAttributes } from 'react';
import { Eye, FolderInput, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { translatorFor } from '../messages';
import { FOCUS, TOUCH, cx, formatDateTime, joinStates } from '../core/work-item/ui';
import type { DraftEntry } from '../core/work-item/types';

export interface DraftsPanelProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  drafts?: DraftEntry[];
  projectOptions?: string[];
  loading?: boolean;
  error?: string | null;
  cleared?: boolean;
  draftEnabled?: boolean;
  createMore?: boolean;
  onToggleDraft?: (enabled: boolean) => void;
  onToggleCreateMore?: (enabled: boolean) => void;
  onCreateNew?: () => void;
  onOpen?: (id: string) => void;
  onOpenMove?: (id: string) => void;
  onDiscard?: (id: string) => void;
  onMove?: (id: string, project: string) => void;
  onRetryMove?: (id: string) => void;
  onRetry?: () => void;
}

export const DraftsPanel = forwardRef<HTMLDivElement, DraftsPanelProps>(function DraftsPanel(
  {
    drafts = [], projectOptions = ['Web App', 'Mobile App'], loading = false, error = null, cleared = false,
    draftEnabled = true, createMore = false, onToggleDraft, onToggleCreateMore, onCreateNew, onOpen,
    onOpenMove, onDiscard, onMove, onRetryMove, onRetry, className, ...rest
  },
  ref,
) {
  const t = translatorFor('drafts-panel');
  const [draftOn, setDraftOn] = useState(draftEnabled);
  const [createMoreOn, setCreateMoreOn] = useState(createMore);
  const [moveId, setMoveId] = useState<string | null>(null);
  const [moveProject, setMoveProject] = useState(projectOptions[0] ?? '');
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [peekDisabledNote, setPeekDisabledNote] = useState(false);

  const isEmpty = drafts.length === 0 && !loading && !error;
  const state = joinStates(
    loading && 'loading',
    Boolean(error) && 'error',
    isEmpty && !cleared && 'empty',
    isEmpty && cleared && 'cleared',
  );
  const movingDraft = moveId ? drafts.find((d) => d.id === moveId) ?? null : null;

  const toggleDraft = () => {
    const next = !draftOn;
    setDraftOn(next);
    onToggleDraft?.(next);
  };

  const toggleCreateMore = () => {
    const next = !createMoreOn;
    setCreateMoreOn(next);
    onToggleCreateMore?.(next);
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="drafts-panel"
      data-part="root"
      data-state={state}
      role="region"
      aria-label={t('rootLabel')}
      className={cx('flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3 text-body text-text-body', className)}
    >
      <header data-part="header" className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <h2 className="text-subtitle font-medium text-text-heading">{t('title')}</h2>
        <span data-part="path" data-text="single" className="min-w-0 truncate whitespace-nowrap text-caption text-text-muted">{t('path')}</span>
      </header>

      <div data-part="toolbar" className="flex min-w-0 flex-wrap items-center gap-2">
        <button
          type="button"
          data-part="toggle"
          aria-pressed={draftOn}
          onClick={toggleDraft}
          className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption ${draftOn ? 'bg-surface-selected text-text-body' : 'bg-surface-default text-text-muted'}`}
        >
          {t('draftToggle')}
        </button>
        <button
          type="button"
          data-part="create-more"
          aria-pressed={createMoreOn}
          onClick={toggleCreateMore}
          className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption ${createMoreOn ? 'bg-surface-selected text-text-body' : 'bg-surface-default text-text-muted'}`}
        >
          {t('createMore')}
        </button>
        <button
          type="button"
          onClick={() => onCreateNew?.()}
          className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default bg-surface-brand px-2 text-caption text-text-on-brand`}
        >
          <Plus aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          {t('createNew')}
        </button>
      </div>

      {loading && (
        <div role="status" aria-live="polite" className="flex items-center gap-2 text-caption text-text-muted">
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

      <ul data-part="list" className="flex min-w-0 flex-col gap-1">
        {isEmpty && (
          <li data-part="empty" data-text="wrap" className="text-caption text-text-muted">
            {cleared ? t('cleared') : t('empty')}
          </li>
        )}
        {drafts.map((draft) => {
          const moving = Boolean(draft.moving) || draft.status === 'moving';
          const moveErr = draft.moveError;
          return (
            <li key={draft.id} data-part="item" data-moving={moving ? 'true' : undefined} className="flex min-w-0 flex-col gap-1 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-2 text-caption">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span data-part="title" data-text="single" className="min-w-0 flex-1 truncate whitespace-nowrap font-medium text-text-heading">{draft.title}</span>
                <span data-part="meta" className="whitespace-nowrap text-text-muted">{draft.project ?? t('noProject')} · {formatDateTime(draft.updatedAt)}</span>
              </div>
              {moving && (
                <div data-part="asset-mark" role="status" aria-live="polite" className="flex items-center gap-2 text-state-dirty">
                  <RefreshCw aria-hidden="true" className="motion-safe:animate-spin h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
                  {t('moving')}
                  {(draft.assetCount ?? 0) > 0 && <span>{t('assetsTransferring', { count: draft.assetCount ?? 0 })}</span>}
                </div>
              )}
              {moveErr && (
                <div data-part="item-error" role="alert" className="flex flex-wrap items-center gap-2 text-error">
                  <span>{moveErr}</span>
                  <button type="button" data-part="retry" onClick={() => onRetryMove?.(draft.id)} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption`}>
                    {t('retry')}
                  </button>
                </div>
              )}
              <div className="flex min-w-0 flex-wrap items-center gap-1">
                <button
                  type="button"
                  data-part="open"
                  onClick={() => onOpen?.(draft.id)}
                  className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body`}
                >
                  <Pencil aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
                  {t('open')}
                </button>
                <button
                  type="button"
                  data-part="peek"
                  disabled={moving}
                  aria-disabled={moving || undefined}
                  aria-label={moving ? t('peekDisabled') : t('peek')}
                  onClick={() => { if (moving) setPeekDisabledNote(true); }}
                  className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body disabled:opacity-[var(--opacity-disabled)]`}
                >
                  <Eye aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
                  {t('peek')}
                </button>
                <button
                  type="button"
                  data-part="move"
                  disabled={moving}
                  onClick={() => { setMoveId(draft.id); setMoveProject(projectOptions.find((p) => p !== draft.project) ?? projectOptions[0] ?? ''); onOpenMove?.(draft.id); }}
                  className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body disabled:opacity-[var(--opacity-disabled)]`}
                >
                  <FolderInput aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
                  {t('move')}
                </button>
                <button
                  type="button"
                  data-part="discard"
                  onClick={() => setConfirmId(draft.id)}
                  className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-error`}
                >
                  <Trash2 aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
                  {t('discard')}
                </button>
              </div>
              {peekDisabledNote && moving && (
                <div data-part="notice" role="status" className="text-caption text-text-muted">{t('peekDisabled')}</div>
              )}
            </li>
          );
        })}
      </ul>

      {movingDraft && (
        <div data-part="move-modal" role="dialog" aria-modal="true" aria-label={t('moveTitle')} className="flex flex-col gap-2 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-2 text-caption">
          <h3 className="font-medium text-text-heading">{t('moveTitle')}</h3>
          <select
            data-part="move-select"
            aria-label={t('moveTarget')}
            value={moveProject}
            onChange={(e) => setMoveProject(e.target.value)}
            className={`${FOCUS} min-h-[var(--component-field-height)] rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-caption text-text-body`}
          >
            {projectOptions.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-part="move-confirm"
              onClick={() => { onMove?.(movingDraft.id, moveProject); setMoveId(null); }}
              className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default bg-surface-brand px-2 text-caption text-text-on-brand`}
            >
              {t('moveConfirm')}
            </button>
            <button type="button" data-part="move-cancel" onClick={() => setMoveId(null)} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption`}>
              {t('cancel')}
            </button>
          </div>
        </div>
      )}

      {confirmId && (
        <div data-part="confirm-discard" role="alertdialog" aria-label={t('discardTitle')} className="flex flex-wrap items-center gap-2 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-alert p-2 text-caption">
          <span>{t('discardTitle')}</span>
          <button type="button" onClick={() => { onDiscard?.(confirmId); setConfirmId(null); }} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-error`}>
            {t('confirm')}
          </button>
          <button type="button" onClick={() => setConfirmId(null)} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption`}>
            {t('cancel')}
          </button>
        </div>
      )}
    </div>
  );
});

