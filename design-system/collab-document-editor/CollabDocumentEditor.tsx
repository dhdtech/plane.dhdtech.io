/**
 * CollabDocumentEditor: collaborative document shell owning sync/session states,
 * offline and stale badges, cached/fallback content, collaborator presence and
 * conflict recovery while preserving local edits.
 */
import { forwardRef, useMemo, useRef, useState, type HTMLAttributes } from 'react';
import type { CollabPeer } from '../editor-shell/model';
import { useRichEditor } from '../editor-shell/useRichEditor';
import { RichDocument } from '../editor-shell/RichDocument';
import { useTranslator } from '../messages';
import { FOCUS, GHOST, ROOT, TARGET } from '../editor-shell/styles';

export interface CollabDocumentEditorProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  syncState?: 'connecting' | 'awaiting-sync' | 'synced' | 'reconnecting' | 'disconnected';
  cachedContent?: string;
  fallbackContent?: string;
  peers?: Array<CollabPeer>;
  conflicted?: boolean;
  pendingSave?: boolean;
  remoteUpdate?: string | null;
  readOnly?: boolean;
  onRecover?: (choice: 'keep-local' | 'accept-remote' | 'retry-save') => void;
  onRetrySync?: () => void;
  ariaLabel?: string;
}

const SYNC_KEY: Record<string, string> = {
  connecting: 'syncConnecting',
  'awaiting-sync': 'syncAwaiting',
  synced: 'syncSynced',
  reconnecting: 'syncReconnecting',
  disconnected: 'syncDisconnected',
};

export const CollabDocumentEditor = forwardRef<HTMLDivElement, CollabDocumentEditorProps>(function CollabDocumentEditor(
  {
    value,
    defaultValue,
    onChange,
    syncState = 'synced',
    cachedContent,
    fallbackContent,
    peers = [],
    conflicted = false,
    pendingSave = false,
    remoteUpdate = null,
    readOnly = false,
    onRecover,
    onRetrySync,
    ariaLabel,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('collab-document-editor');
  const [editedLocally, setEditedLocally] = useState(false);
  const provided = value ?? defaultValue;
  const hasProvided = provided !== undefined && provided.length > 0;
  const usingCached = !hasProvided && Boolean(cachedContent);
  const usingFallback = !hasProvided && !usingCached && Boolean(fallbackContent);
  const seed = hasProvided ? (provided as string) : cachedContent ?? fallbackContent ?? '';
  const features = useMemo(() => ['headings', 'marks', 'lists', 'tasks', 'quotes', 'codeBlocks', 'links', 'markdownPaste'], []);
  const editor = useRichEditor({
    value,
    defaultValue: seed,
    readOnly,
    features,
    onChange: (next) => {
      setEditedLocally(true);
      onChange?.(next);
    },
  });
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const hasConflict = conflicted || (Boolean(remoteUpdate) && (pendingSave || editedLocally));
  const stale = syncState === 'reconnecting' || syncState === 'awaiting-sync';
  const offline = syncState === 'disconnected';
  const states = [
    syncState,
    hasConflict ? 'conflicted' : '',
    readOnly ? 'read-only' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const label = ariaLabel ?? t('ariaLabel');

  const recover = (choice: 'keep-local' | 'accept-remote' | 'retry-save') => {
    if (choice === 'accept-remote' && typeof remoteUpdate === 'string') {
      editor.setText(remoteUpdate);
      setEditedLocally(false);
    }
    onRecover?.(choice);
  };

  return (
    <div
      {...rest}
      ref={ref}
      role="region"
      aria-label={label}
      aria-busy={syncState === 'connecting' || syncState === 'awaiting-sync' || undefined}
      data-ui="collab-document-editor"
      data-part="root"
      data-state={states}
      data-sync={syncState}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1" role="status" aria-live="polite">
          <span
            data-part="badge"
            className={[
              'inline-flex items-center gap-1 rounded-[var(--radius-full)] border-[length:var(--border-width-hairline)] px-2 py-0.5 text-[length:var(--font-size-xs)]',
              offline
                ? 'border-warning text-warning'
                : stale
                  ? 'border-warning text-warning'
                  : syncState === 'synced'
                    ? 'border-success text-success'
                    : 'border-border-default text-text-muted',
            ].join(' ')}
          >
            {t(SYNC_KEY[syncState] ?? 'syncSynced')}
          </span>
          {offline ? (
            <span data-part="badge" className="inline-flex items-center rounded-[var(--radius-full)] border-[length:var(--border-width-hairline)] border-warning px-2 py-0.5 text-[length:var(--font-size-xs)] text-warning">
              {t('offlineBadge')}
            </span>
          ) : null}
          {pendingSave ? (
            <span data-part="badge" className="inline-flex items-center rounded-[var(--radius-full)] border-[length:var(--border-width-hairline)] border-border-default px-2 py-0.5 text-[length:var(--font-size-xs)] text-text-muted">
              {t('pendingSave')}
            </span>
          ) : null}
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-1">
          {peers.map((peer) => (
            <span key={peer.id} className="inline-flex items-center gap-1">
              <span
                data-part="avatar"
                title={peer.name}
                aria-label={peer.name}
                className="inline-flex size-[var(--icon-size-md)] shrink-0 items-center justify-center rounded-full text-[length:var(--font-size-xs)] font-semibold text-text-inverse"
                style={{ backgroundColor: peer.color }}
              >
                {peer.name.slice(0, 1).toUpperCase()}
              </span>
              {peer.cursor ? (
                <span
                  data-part="cursor"
                  aria-label={t('cursor', { name: peer.name })}
                  className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] px-1 text-[length:var(--font-size-xs)]"
                  style={{ borderInlineStart: `2px solid ${peer.color}`, color: 'var(--color-text-body)' }}
                >
                  {peer.cursor}
                </span>
              ) : null}
            </span>
          ))}
          <button
            ref={triggerRef}
            type="button"
            data-part="action"
            aria-label={t('syncNow')}
            className={GHOST}
            onClick={() => onRetrySync?.()}
          >
            {t('syncNow')}
          </button>
        </div>
      </div>
      {offline ? (
        <div data-part="notice" role="status" className="rounded-[var(--radius-sm)] border-[length:var(--border-width-hairline)] border-warning bg-surface-raised px-2 py-1 text-[length:var(--font-size-xs)] text-warning">
          {t('offlineNotice')}
        </div>
      ) : null}
      {!offline && stale ? (
        <div data-part="notice" role="status" className="rounded-[var(--radius-sm)] border-[length:var(--border-width-hairline)] border-warning bg-surface-raised px-2 py-1 text-[length:var(--font-size-xs)] text-warning">
          {syncState === 'reconnecting' ? t('reconnectingNotice') : t('awaitingNotice')}
        </div>
      ) : null}
      {usingCached ? (
        <div data-part="notice" role="status" className="text-[length:var(--font-size-xs)] text-text-muted">
          {t('cachedNotice')}
        </div>
      ) : null}
      {usingFallback ? (
        <div data-part="notice" role="status" className="text-[length:var(--font-size-xs)] text-text-muted">
          {t('fallbackNotice')}
        </div>
      ) : null}
      {hasConflict ? (
        <div
          data-part="notice"
          role="alert"
          className="flex w-full min-w-0 flex-col gap-2 rounded-[var(--radius-md)] border-[length:var(--border-width-hairline)] border-warning bg-surface-raised p-2 text-[length:var(--font-size-sm)] text-text-body"
        >
          <span className="font-medium text-warning">{t('conflictTitle')}</span>
          <span>{t('conflictBody')}</span>
          <div className="flex w-full min-w-0 flex-wrap items-center gap-1">
            <button type="button" data-part="action" className={GHOST} onClick={() => recover('keep-local')}>
              {t('keepLocal')}
            </button>
            <button type="button" data-part="action" className={GHOST} onClick={() => recover('accept-remote')}>
              {t('acceptRemote')}
            </button>
            <button type="button" data-part="action" className={GHOST} onClick={() => recover('retry-save')}>
              {t('retrySave')}
            </button>
          </div>
        </div>
      ) : null}
      <span
        data-part="placeholder"
        hidden={readOnly || editor.text.length > 0}
        aria-hidden={readOnly || editor.text.length > 0 || undefined}
        className="pointer-events-none text-[length:var(--font-size-sm)] text-text-muted"
      >
        {t('empty')}
      </span>
      {readOnly ? (
        editor.text ? <RichDocument text={editor.text} features={features} /> : null
      ) : (
        <div
          ref={editor.ref}
          data-part="editor"
          role="textbox"
          aria-multiline="true"
          aria-label={label}
          aria-readonly={false}
          contentEditable
          suppressContentEditableWarning
          spellCheck
          className={`min-h-[var(--component-editor-min-height)] w-full min-w-0 whitespace-pre-wrap break-words rounded-[var(--radius-md)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 py-2 text-[length:var(--font-size-base)] leading-[var(--line-height-relaxed)] text-text-body outline-none ${FOCUS}`}
          onInput={editor.handlers.onInput}
          onPaste={editor.handlers.onPaste}
          onKeyDown={editor.handlers.onKeyDown}
          onFocus={editor.handlers.onFocus}
          onBlur={editor.handlers.onBlur}
        />
      )}
      {!readOnly ? (
        <span className="sr-only" aria-live="polite">
          {t(SYNC_KEY[syncState] ?? 'syncSynced')}
        </span>
      ) : null}
    </div>
  );
});
