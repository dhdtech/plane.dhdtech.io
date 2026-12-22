/**
 * DocumentSync: library-owned live document sync state surface.
 * Renders host-supplied load, sync, actor, permission, title debounce, presence,
 * event broadcast, retry and force-close states without performing any network or storage work.
 */
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type HTMLAttributes,
} from 'react';
import { Button, type ButtonProps } from '../button/Button';
import { translatorFor } from '../messages';
import type { Actor } from '../types';

export type SyncStatus = 'connecting' | 'awaiting-sync' | 'synced' | 'reconnecting' | 'disconnected' | 'offline';
export type SyncPageType = 'project' | 'core';
export type SyncBroadcastMode = 'stateful' | 'stateless';
export type SyncEventKind = 'update' | 'message' | 'error';
export type CursorColor =
  | 'brand'
  | 'accent'
  | 'info'
  | 'success'
  | 'warning'
  | 'series-1'
  | 'series-2'
  | 'series-3'
  | 'series-4'
  | 'series-5'
  | 'series-6';

/** A collaborator present in the document session, with the contract cursor colour key. */
export interface SyncCollaborator {
  id: string;
  name: string;
  avatar?: string | null;
  color: CursorColor;
}

/** A broadcast event scoped to one document (and optionally one page type). */
export interface SyncEvent {
  id: string;
  kind: SyncEventKind;
  documentId: string;
  scope?: SyncPageType | null;
  message: string;
  at?: string | null;
}

export interface DocumentSyncProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'content'> {
  documentId: string;
  title?: string;
  pageType?: SyncPageType;
  actor?: Actor | null;
  readOnly?: boolean;
  syncStatus?: SyncStatus;
  loading?: boolean;
  empty?: boolean;
  error?: string | null;
  closed?: boolean;
  collaborators?: Array<SyncCollaborator>;
  events?: Array<SyncEvent>;
  broadcastMode?: SyncBroadcastMode;
  content?: string | null;
  cachedContent?: string | null;
  locale?: string;
  titleDebounceMs?: number;
  canForceClose?: boolean;
  onTitleSave?: (title: string) => void | Promise<void>;
  onEmptyAction?: () => void;
  onRetry?: () => void;
  onReload?: () => void;
  onForceClose?: () => void;
}

type TitleSaveState = 'idle' | 'saving' | 'saved' | 'error';

const ROOT =
  'flex w-full min-w-0 flex-col gap-3 rounded-md border-[length:var(--border-width-hairline)] border-border-default ' +
  'bg-surface-card p-4 text-body text-text-body';
const HEADER = 'flex flex-wrap items-center gap-2';
const BADGE =
  'inline-flex min-h-6 items-center rounded-full border-[length:var(--border-width-hairline)] px-2 py-0.5 text-caption whitespace-nowrap';
const FIELD_ROW = 'flex w-full min-w-0 flex-col gap-1';
const LABEL = 'text-caption font-medium text-text-body';
const CONTROL =
  'min-h-11 w-full min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 py-2 ' +
  'text-body text-text-body placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] ' +
  'focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const NOTICE =
  'w-full rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken p-3 text-body break-words';
const PRESENCE = 'flex w-full min-w-0 flex-wrap items-center gap-2';
const MEMBER = 'inline-flex min-h-6 max-w-full items-center gap-1 rounded-full border-[length:var(--border-width-hairline)] border-border-default px-2 py-0.5 text-caption';
const CURSOR = 'inline-block size-2.5 shrink-0 rounded-full';
const EVENT = 'w-full break-words text-caption';
const CONTENT = 'w-full min-w-0 whitespace-pre-wrap break-words text-body';
const EMPTY = 'flex w-full flex-col items-start gap-2';
const ACTIONS = 'flex flex-wrap items-center gap-2';

const PART = {
  retry: { 'data-part': 'retry' } as ButtonProps,
  reload: { 'data-part': 'reload' } as ButtonProps,
  emptyAction: { 'data-part': 'empty-action' } as ButtonProps,
  forceClose: { 'data-part': 'force-close' } as ButtonProps,
};

const CONTROL_SIZE = 'min-h-11 min-w-11 px-4';

const CURSOR_CLASS: Record<CursorColor, string> = {
  brand: 'bg-[var(--color-surface-brand)]',
  accent: 'bg-[var(--color-surface-accent)]',
  info: 'bg-[var(--color-info)]',
  success: 'bg-[var(--color-success)]',
  warning: 'bg-[var(--color-warning)]',
  'series-1': 'bg-[var(--color-chart-series-1)]',
  'series-2': 'bg-[var(--color-chart-series-2)]',
  'series-3': 'bg-[var(--color-chart-series-3)]',
  'series-4': 'bg-[var(--color-chart-series-4)]',
  'series-5': 'bg-[var(--color-chart-series-5)]',
  'series-6': 'bg-[var(--color-chart-series-6)]',
};

const SYNC_KEY: Record<SyncStatus, string> = {
  connecting: 'statusConnecting',
  'awaiting-sync': 'statusAwaitingSync',
  synced: 'statusSynced',
  reconnecting: 'statusReconnecting',
  disconnected: 'statusDisconnected',
  offline: 'statusOffline',
};

const SYNC_TONE: Record<SyncStatus, string> = {
  connecting: 'border-border-default text-text-muted',
  'awaiting-sync': 'border-info text-info',
  synced: 'border-success text-success',
  reconnecting: 'border-warning text-warning',
  disconnected: 'border-warning text-warning',
  offline: 'border-warning text-warning',
};

/**
 * Format an ISO timestamp with Intl for the host locale, falling back to the raw text.
 * @param value - ISO date string.
 * @param locale - BCP 47 locale.
 * @returns Formatted time or the original string.
 */
function formatTime(value: string, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(new Date(value));
  } catch {
    return value;
  }
}

export const DocumentSync = forwardRef<HTMLDivElement, DocumentSyncProps>(function DocumentSync(
  {
    documentId,
    title = '',
    pageType = 'project',
    actor = null,
    readOnly = false,
    syncStatus = 'synced',
    loading = false,
    empty = false,
    error = null,
    closed = false,
    collaborators = [],
    events = [],
    broadcastMode = 'stateful',
    content = null,
    cachedContent = null,
    locale = 'en-US',
    titleDebounceMs = 400,
    canForceClose = false,
    onTitleSave,
    onEmptyAction,
    onRetry,
    onReload,
    onForceClose,
    className,
    'aria-label': ariaLabel,
    ...rest
  },
  ref,
) {
  const t = translatorFor('document-sync');
  const inputId = useId();
  const emptyHeadingId = useId();
  const [draft, setDraft] = useState(title ?? '');
  const [saveState, setSaveState] = useState<TitleSaveState>('idle');
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const lastSavedRef = useRef(title ?? '');
  const lastTitlePropRef = useRef(title ?? '');
  const saveCallbackRef = useRef(onTitleSave);
  saveCallbackRef.current = onTitleSave;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const completionRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Adopt a host title change without discarding a draft the host did not send.
  useEffect(() => {
    const next = title ?? '';
    if (next !== lastTitlePropRef.current) {
      lastTitlePropRef.current = next;
      lastSavedRef.current = next;
      setDraft(next);
      draftRef.current = next;
      setSaveState('idle');
    }
  }, [title]);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (completionRef.current) clearTimeout(completionRef.current);
    },
    [],
  );

  const completeSave = useCallback((value: string) => {
    lastSavedRef.current = value;
    if (completionRef.current) clearTimeout(completionRef.current);
    // The completion lands on the next task so the saving announcement always renders first.
    completionRef.current = setTimeout(() => {
      completionRef.current = null;
      if (draftRef.current === value) setSaveState('saved');
    }, 0);
  }, []);

  const commitTitle = useCallback(
    (value: string) => {
      if (readOnly) return;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setSaveState('saving');
      let outcome: void | Promise<void>;
      try {
        outcome = saveCallbackRef.current?.(value);
      } catch {
        setSaveState('error');
        return;
      }
      if (outcome && typeof (outcome as Promise<void>).then === 'function') {
        Promise.resolve(outcome).then(() => completeSave(value)).catch(() => setSaveState('error'));
      } else {
        completeSave(value);
      }
    },
    [readOnly, completeSave],
  );

  const handleInput = (event: ChangeEvent<HTMLInputElement>) => {
    if (readOnly) return;
    const next = event.target.value;
    setDraft(next);
    draftRef.current = next;
    setSaveState('idle');
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      if (draftRef.current === lastSavedRef.current) return;
      commitTitle(draftRef.current);
    }, Math.max(0, titleDebounceMs));
  };

  const flushOnBlur = () => {
    if (readOnly) return;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
      if (draftRef.current !== lastSavedRef.current) commitTitle(draftRef.current);
    }
  };

  const isEmpty = empty === true || (!loading && !error && !closed && !content && !cachedContent);
  const hasError = Boolean(error);
  const busySync = syncStatus === 'offline' || syncStatus === 'reconnecting' || syncStatus === 'disconnected';
  const cachedShown = Boolean(cachedContent) && (busySync || closed || hasError);
  const contentText = cachedShown ? (cachedContent ?? '') : (content ?? '');
  const showRetry = !readOnly && (hasError || saveState === 'error' || syncStatus === 'offline' || syncStatus === 'disconnected');
  const statusText = t(SYNC_KEY[syncStatus]);
  const state = [
    syncStatus,
    loading ? 'loading' : '',
    isEmpty ? 'empty' : '',
    hasError ? 'error' : '',
    readOnly ? 'read-only' : '',
    closed ? 'closed' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const regionLabel = ariaLabel ?? (title || documentId);
  const scopeText = pageType === 'core' ? t('pageCore') : t('pageProject');
  const permissionText = readOnly ? t('readOnly') : t('canEdit');
  const actorText = actor ? t('actorLabel', { name: actor.name }) : t('noActor');

  // Events are scoped to this document and page type only; stateless mode keeps no history.
  const matchingEvents = useMemo(
    () =>
      (events ?? []).filter(
        (event) =>
          event != null &&
          event.documentId === documentId &&
          (event.scope == null || event.scope === pageType),
      ),
    [events, documentId, pageType],
  );
  const displayedEvents = broadcastMode === 'stateful' ? matchingEvents : matchingEvents.slice(-1);
  const uniqueCollaborators = useMemo(() => {
    const seen = new Set<string>();
    return (collaborators ?? []).filter((member) => {
      if (!member || seen.has(member.id)) return false;
      seen.add(member.id);
      return true;
    });
  }, [collaborators]);

  const retryOrSave = () => {
    if (saveState === 'error') {
      commitTitle(draftRef.current);
      return;
    }
    onRetry?.();
  };

  return (
    <div
      {...rest}
      ref={ref}
      role="region"
      aria-label={regionLabel}
      data-ui="document-sync"
      data-part="root"
      data-state={state}
      data-document-id={documentId}
      data-page-type={pageType}
      data-broadcast-mode={broadcastMode}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <div data-part="header" className={HEADER}>
        <span data-part="scope" className={BADGE}>
          {scopeText}
        </span>
        <span
          data-part="status"
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className={`${BADGE} ${SYNC_TONE[syncStatus]}`}
        >
          {statusText}
        </span>
        <span data-part="permission" className={BADGE}>
          {permissionText}
        </span>
        <span data-part="actor" className="min-w-0 break-words text-caption text-text-muted">
          {actorText}
        </span>
      </div>

      <div className={FIELD_ROW}>
        <label htmlFor={inputId} data-part="field-label" className={LABEL}>
          {t('titleLabel')}
        </label>
        <input
          id={inputId}
          data-part="control"
          type="text"
          value={draft}
          onChange={handleInput}
          onBlur={flushOnBlur}
          disabled={readOnly}
          aria-readonly={readOnly || undefined}
          className={CONTROL}
        />
        <span
          data-part="title-status"
          role={saveState === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          aria-atomic="true"
          hidden={saveState === 'idle'}
          className="w-full break-words text-caption text-text-muted"
        >
          {saveState === 'saving'
            ? t('titleSaving')
            : saveState === 'saved'
              ? t('titleSaved')
              : saveState === 'error'
                ? t('titleError')
                : ''}
        </span>
      </div>

      <div data-part="presence" className={PRESENCE} hidden={uniqueCollaborators.length === 0}>
        {uniqueCollaborators.map((member) => (
          <span key={member.id} data-part="member" className={MEMBER}>
            <span
              data-part="cursor"
              aria-hidden="true"
              className={`${CURSOR} ${CURSOR_CLASS[member.color] ?? CURSOR_CLASS.brand}`}
            />
            <span className="min-w-0 break-words">{member.name}</span>
          </span>
        ))}
      </div>

      <div data-part="notice" hidden={!cachedShown} className={NOTICE}>
        {cachedShown ? t('cachedNotice') : null}
      </div>

      <div data-part="error" role="alert" hidden={!hasError} className={NOTICE}>
        {error}
      </div>

      <div data-part="closed" role="alert" hidden={!closed} className={NOTICE}>
        <p className="m-0">{t('closedMessage')}</p>
        <Button
          {...PART.reload}
          variant="primary"
          hidden={!closed}
          className={`${CONTROL_SIZE} mt-2`}
          onActivate={() => onReload?.()}
        >
          {t('reload')}
        </Button>
      </div>

      <div
        data-part="content"
        hidden={isEmpty || contentText === ''}
        className={CONTENT}
      >
        {isEmpty ? null : contentText}
      </div>

      <div
        data-part="empty"
        role="group"
        aria-labelledby={emptyHeadingId}
        hidden={!isEmpty}
        className={EMPTY}
      >
        <h3 id={emptyHeadingId} data-part="empty-heading" className="m-0 text-body font-semibold text-text-heading">
          {t('emptyHeading')}
        </h3>
        <p data-part="empty-body" className="m-0 break-words text-body text-text-muted">
          {t('emptyBody')}
        </p>
        <Button
          {...PART.emptyAction}
          variant="primary"
          hidden={!isEmpty}
          className={CONTROL_SIZE}
          onActivate={() => onEmptyAction?.()}
        >
          {t('emptyAction')}
        </Button>
      </div>

      <div
        data-part="broadcast"
        role="status"
        aria-live="polite"
        aria-atomic="false"
        hidden={displayedEvents.length === 0}
        className="flex w-full min-w-0 flex-col gap-1"
      >
        <ul className="m-0 flex w-full min-w-0 list-none flex-col gap-1 p-0">
          {displayedEvents.map((event) => (
            <li
              key={event.id}
              data-part="event"
              role={event.kind === 'error' ? 'alert' : undefined}
              className={`${EVENT} ${event.kind === 'error' ? 'text-error' : 'text-text-body'}`}
            >
              <span>{event.message}</span>
              {event.at ? (
                <time dateTime={event.at} className="ms-2 text-text-muted">
                  {formatTime(event.at, locale)}
                </time>
              ) : null}
            </li>
          ))}
        </ul>
      </div>

      <div data-part="actions" className={ACTIONS}>
        <Button
          {...PART.retry}
          variant="outline"
          hidden={!showRetry}
          className={CONTROL_SIZE}
          onActivate={retryOrSave}
        >
          {t('retry')}
        </Button>
        <Button
          {...PART.forceClose}
          variant="danger"
          hidden={!(canForceClose && !closed && !readOnly)}
          className={CONTROL_SIZE}
          onActivate={() => onForceClose?.()}
        >
          {t('forceClose')}
        </Button>
      </div>
    </div>
  );
});
