/** SpaceEditor: public rich/lite editor wrapper with toolbar, mentions, uploads and submission states. */
import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { Button, type ButtonProps } from '../button/Button';
import { Icon } from '../icon/Icon';
import { useTranslator } from '../messages';

export type SpaceEditorVariant = 'rich' | 'lite';
export type SpaceMentionStatus = 'idle' | 'loading' | 'empty' | 'results' | 'error';
export type SpaceConnection = 'online' | 'offline' | 'reconnecting' | 'reconnected';

export interface SpaceUploadRequest {
  name: string;
  type: string;
  size: number;
  accepted: boolean;
  reason: string | null;
}

export interface SpaceUpload {
  id: string;
  name: string;
  status: 'uploading' | 'success' | 'error';
  progress: number;
  message: string | null;
}

export interface SpaceMention {
  id: string;
  name: string;
  avatar: string | null;
}

export interface SpaceEditorProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onSubmit'> {
  variant?: SpaceEditorVariant;
  content?: string;
  placeholder?: string | null;
  activeFormats?: Array<string>;
  mentions?: Array<SpaceMention>;
  mentionStatus?: SpaceMentionStatus;
  mentionOpen?: boolean;
  uploads?: Array<SpaceUpload>;
  uploadAccept?: Array<string>;
  uploadMaxBytes?: number;
  uploadSlot?: ReactNode;
  connection?: SpaceConnection;
  cachedContent?: string | null;
  loading?: boolean;
  error?: string | null;
  empty?: boolean;
  label?: string | null;
  onChange?: (value: string) => void;
  onFormat?: (format: string) => void;
  onSubmit?: (value: string) => void;
  onRetry?: () => void;
  onMentionQuery?: (query: string) => void;
  onMentionSelect?: (id: string) => void;
  onMentionRetry?: () => void;
  onUploadRequest?: (payload: SpaceUploadRequest) => void;
  onUploadRetry?: (id: string) => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const TARGET = 'min-h-[44px] min-w-[44px]';
const ROOT = 'relative flex w-full min-w-0 max-w-full flex-col gap-3 text-text-body';
const TOOLBAR = 'flex w-full min-w-0 flex-wrap items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2';
const TOOL_BUTTON =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border-[length:var(--border-width-hairline)] ' +
  'border-border-default bg-surface-raised px-2 text-caption font-semibold text-text-body ' +
  'aria-pressed:border-border-selected aria-pressed:bg-surface-selected ' + FOCUS;
const EDITOR_WRAP =
  'relative flex w-full min-w-0 flex-col rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised';
const EDITOR =
  'min-h-[44px] w-full min-w-0 whitespace-pre-wrap break-words p-3 text-body text-text-body outline-none ' +
  'empty:before:content-[attr(data-placeholder)] empty:before:text-text-muted ' + FOCUS;
const PLACEHOLDER = 'pointer-events-none absolute start-3 top-3 text-body text-text-muted';
const PANEL =
  'flex w-full min-w-0 flex-col gap-3 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-3';
const STATUS = 'text-caption text-text-muted';
const ERROR_TEXT = 'text-body text-error';
const MENTION_PANEL = 'flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-3';
const MENTION_QUERY =
  'w-full min-h-[44px] min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-default ' +
  'bg-surface-raised px-3 text-body text-text-body placeholder:text-text-muted ' + FOCUS;
const MENTION_OPTION =
  'flex w-full min-h-[44px] min-w-[44px] items-center gap-2 rounded-md bg-transparent px-2 text-start text-body text-text-body ' +
  'hover:bg-surface-hover ' + FOCUS;
const MENTION_AVATAR =
  'inline-flex size-[var(--component-avatar-size-sm,1.5rem)] shrink-0 items-center justify-center overflow-hidden rounded-full ' +
  'bg-surface-sunken text-caption font-semibold text-text-body';
const UPLOAD_SLOT = 'flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-dashed border-border-default p-3 text-caption text-text-muted';
const UPLOAD_LIST = 'flex w-full min-w-0 flex-col gap-2';
const UPLOAD_ROW = 'flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default p-2';
const UPLOAD_PROGRESS = 'relative h-2 w-full overflow-hidden rounded-full bg-surface-sunken';
const UPLOAD_BAR = 'block h-full bg-surface-brand';
const UPLOAD_RETRY =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border-[length:var(--border-width-hairline)] ' +
  'border-border-default bg-surface-raised px-2 text-caption text-text-body ' + FOCUS;
const NOTICE =
  'w-full min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-alert p-3 text-body text-text-body';
const ACTIONS = 'flex w-full min-w-0 flex-wrap items-center gap-2';
const UPLOAD_BUTTON = TOOL_BUTTON;

const PART = (part: string) => ({ 'data-part': part }) as ButtonProps;

/** Only web and in-product avatar URLs are accepted for mention images. */
function safeImage(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const value = raw.trim();
  if (!value || value.startsWith('//') || value.startsWith('\\')) return null;
  if (value.startsWith('/')) return value;
  try {
    const parsed = new URL(value);
    return ['http:', 'https:'].includes(parsed.protocol) ? value : null;
  } catch {
    return null;
  }
}

/** Clamp a percentage into range. */
function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

/** First character of a display name for an avatar fallback. */
function initialOf(name: string): string {
  return ([...name.trim()][0] ?? '').toUpperCase();
}

const FORMATS: Record<SpaceEditorVariant, Array<{ id: string; icon: string }>> = {
  rich: [
    { id: 'bold', icon: 'bold' },
    { id: 'italic', icon: 'italic' },
    { id: 'underline', icon: 'underline' },
    { id: 'link', icon: 'link-2' },
  ],
  lite: [
    { id: 'bold', icon: 'bold' },
    { id: 'italic', icon: 'italic' },
  ],
};

export const SpaceEditor = forwardRef<HTMLDivElement, SpaceEditorProps>(function SpaceEditor(
  {
    variant = 'rich',
    content = '',
    placeholder = null,
    activeFormats = [],
    mentions = [],
    mentionStatus = 'idle',
    mentionOpen = false,
    uploads = [],
    uploadAccept = [],
    uploadMaxBytes = 0,
    uploadSlot = null,
    connection = 'online',
    cachedContent = null,
    loading = false,
    error = null,
    empty = false,
    label = null,
    onChange,
    onFormat,
    onSubmit,
    onRetry,
    onMentionQuery,
    onMentionSelect,
    onMentionRetry,
    onUploadRequest,
    onUploadRetry,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('space-editor');
  const baseId = useId();
  const editorRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const editorHandlerRef = useRef<(value: string) => void>(() => undefined);
  const fileHandlerRef = useRef<(file: File | null) => void>(() => undefined);
  const [draft, setDraft] = useState(content ?? '');
  const [active, setActive] = useState<Set<string>>(() => new Set(activeFormats ?? []));
  const [panelOpen, setPanelOpen] = useState(mentionOpen);
  const [mentionQuery, setMentionQuery] = useState('');
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  editorHandlerRef.current = (value: string) => {
    setDraft(value);
    onChange?.(value);
  };

  fileHandlerRef.current = (file: File | null) => {
    if (!file) {
      onUploadRequest?.({ name: '', type: '', size: 0, accepted: false, reason: 'no-file' });
      return;
    }
    const acceptedType = uploadAccept.length === 0 || uploadAccept.includes(file.type);
    const acceptedSize = uploadMaxBytes <= 0 || file.size <= uploadMaxBytes;
    if (!acceptedType) {
      setUploadNotice(t('uploadTypeError', { type: file.type || t('unknownType') }));
      onUploadRequest?.({ name: file.name, type: file.type, size: file.size, accepted: false, reason: 'type' });
      return;
    }
    if (!acceptedSize) {
      setUploadNotice(t('uploadSizeError'));
      onUploadRequest?.({ name: file.name, type: file.type, size: file.size, accepted: false, reason: 'size' });
      return;
    }
    setUploadNotice(null);
    onUploadRequest?.({ name: file.name, type: file.type, size: file.size, accepted: true, reason: null });
  };

  useEffect(() => {
    setDraft(content ?? '');
  }, [content]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    if (editor.textContent !== draft) editor.textContent = draft;
  }, [draft]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const handle = () => editorHandlerRef.current(editor.textContent ?? '');
    editor.addEventListener('input', handle);
    editor.addEventListener('change', handle);
    return () => {
      editor.removeEventListener('input', handle);
      editor.removeEventListener('change', handle);
    };
  }, []);

  useEffect(() => {
    const input = fileInputRef.current;
    if (!input) return;
    const handle = () => {
      const file = input.files && input.files.length > 0 ? input.files[0]! : null;
      fileHandlerRef.current(file);
    };
    input.addEventListener('change', handle);
    return () => input.removeEventListener('change', handle);
  }, []);

  useEffect(() => {
    setActive(new Set(activeFormats ?? []));
    // The keyed list is the stable identity of the active formats.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [(activeFormats ?? []).join(',')]);

  useEffect(() => {
    setPanelOpen(mentionOpen);
  }, [mentionOpen]);

  const setRef = (node: HTMLDivElement | null) => {
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
  };

  const isEmpty = empty || draft.trim() === '';
  const hasError = Boolean(error);
  const errorText = typeof error === 'string' && error.trim() ? error : error ? t('errorFallback') : '';
  const isOffline = connection === 'offline';
  const showMentions = panelOpen || mentionStatus !== 'idle';
  const retryVisible = hasError || isOffline || connection === 'reconnected';
  const states = [loading ? 'loading' : '', hasError ? 'error' : '', isEmpty ? 'empty' : ''].filter(Boolean);
  const placeholderText = placeholder ?? t('placeholder');
  const connectionText =
    connection === 'reconnecting'
      ? t('reconnecting')
      : connection === 'reconnected'
        ? t('reconnected')
        : connection === 'offline'
          ? t('offline')
          : '';
  const formats = FORMATS[variant] ?? FORMATS.rich;

  const applyFormat = (format: string) => {
    setActive((current) => {
      const next = new Set(current);
      if (next.has(format)) next.delete(format);
      else next.add(format);
      return next;
    });
    onFormat?.(format);
    if (typeof document !== 'undefined' && typeof document.execCommand === 'function') {
      try {
        document.execCommand(format === 'link' ? 'createLink' : format, false);
      } catch {
        // Formatting control state is still reported through aria-pressed.
      }
    }
  };

  const openMentions = () => {
    setPanelOpen(true);
    onMentionQuery?.(mentionQuery);
  };

  const onRootKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') setPanelOpen(false);
  };

  const uploadStatusText = (upload: SpaceUpload): string => {
    const percent = clampPercent(upload.progress);
    if (upload.status === 'success') return t('uploadSuccess', { name: upload.name });
    if (upload.status === 'error') return upload.message ?? t('uploadFailed', { name: upload.name });
    return t('uploading', { name: upload.name, percent });
  };

  return (
    <div
      {...rest}
      ref={setRef}
      role="region"
      aria-label={label ?? t('label')}
      aria-busy={loading || undefined}
      data-ui="space-editor"
      data-part="root"
      data-state={states.join(' ') || undefined}
      data-variant={variant}
      onKeyDown={onRootKeyDown}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <div data-part="toolbar" role="toolbar" aria-label={t('toolbarLabel')} className={TOOLBAR}>
        {formats.map((format) => (
          <button
            key={format.id}
            type="button"
            data-part="format-button"
            aria-label={t(`format_${format.id}`)}
            aria-pressed={active.has(format.id)}
            className={[TOOL_BUTTON, TARGET].join(' ')}
            onClick={() => applyFormat(format.id)}
          >
            <Icon name={format.icon} size="sm" aria-hidden="true" />
          </button>
        ))}
        <button
          type="button"
          data-part="mention-trigger"
          aria-label={t('mention')}
          aria-expanded={showMentions}
          className={[TOOL_BUTTON, TARGET].join(' ')}
          onClick={openMentions}
        >
          <Icon name="at-sign" size="sm" aria-hidden="true" />
        </button>
      </div>

      <div className={EDITOR_WRAP}>
        <div
          ref={editorRef}
          id={`${baseId}-editor`}
          data-part="editor"
          role="textbox"
          aria-multiline="true"
          aria-label={label ?? t('editorLabel')}
          aria-placeholder={placeholderText}
          aria-describedby={hasError ? `${baseId}-error` : undefined}
          contentEditable
          suppressContentEditableWarning
          className={EDITOR}
        />
        <span data-part="placeholder" hidden={!isEmpty} aria-hidden="true" className={PLACEHOLDER}>
          {placeholderText}
        </span>
      </div>

      <p data-part="status" role="status" aria-live="polite" className={STATUS}>
        {loading ? t('saving') : ''}
      </p>

      <p data-part="connection-status" role="status" aria-live="polite" className={STATUS}>
        {connectionText}
      </p>

      <p
        id={`${baseId}-error`}
        data-part="error"
        role={hasError ? 'alert' : undefined}
        hidden={!hasError}
        className={[NOTICE, ERROR_TEXT].join(' ')}
      >
        {errorText}
      </p>

      <div data-part="offline-notice" hidden={!isOffline} className={NOTICE}>
        {t('offlineNotice')}
      </div>

      <p data-part="cached-notice" hidden={!cachedContent} className={NOTICE}>
        {cachedContent ? t('cachedNotice', { content: cachedContent }) : ''}
      </p>

      <div data-part="mention-panel" hidden={!showMentions} className={MENTION_PANEL}>
        <input
          data-part="mention-query"
          type="text"
          value={mentionQuery}
          aria-label={t('mentionSearchLabel')}
          placeholder={t('mentionSearchPlaceholder')}
          className={MENTION_QUERY}
          onChange={(event) => {
            setMentionQuery(event.target.value);
            onMentionQuery?.(event.target.value);
          }}
        />
        <p data-part="mention-status" role="status" aria-live="polite" className={STATUS}>
          {mentionStatus === 'loading'
            ? t('mentionLoading')
            : mentionStatus === 'results'
              ? t('mentionResults', { count: mentions.length })
              : mentionStatus === 'empty'
                ? t('mentionEmpty')
                : mentionStatus === 'error'
                  ? t('mentionError')
                  : ''}
        </p>
        <p data-part="mention-empty" hidden={mentionStatus !== 'empty'} className={STATUS}>
          {t('mentionEmpty')}
        </p>
        <div data-part="mention-error" hidden={mentionStatus !== 'error'} className={PANEL}>
          <p className={ERROR_TEXT}>{t('mentionError')}</p>
          <Button
            {...PART('mention-retry')}
            variant="secondary"
            onActivate={() => onMentionRetry?.()}
          >
            {t('retry')}
          </Button>
        </div>
        {mentionStatus === 'results'
          ? mentions.map((mention) => {
              const avatarSrc = safeImage(mention.avatar);
              return (
                <button
                  key={mention.id}
                  type="button"
                  data-part="mention"
                  className={MENTION_OPTION}
                  onClick={() => onMentionSelect?.(mention.id)}
                >
                  <span data-part="mention-avatar" aria-hidden="true" className={MENTION_AVATAR}>
                    {avatarSrc ? <img src={avatarSrc} alt="" className="size-full object-cover" /> : initialOf(mention.name)}
                  </span>
                  <span data-part="mention-name">{mention.name}</span>
                </button>
              );
            })
          : null}
      </div>

      <div data-part="upload-slot" className={UPLOAD_SLOT}>
        {uploadSlot}
        <input
          ref={fileInputRef}
          data-part="file-input"
          type="file"
          accept={uploadAccept.length > 0 ? uploadAccept.join(',') : undefined}
          aria-label={t('uploadLabel')}
          className="sr-only"
        />
        <button
          type="button"
          data-part="upload-button"
          className={[UPLOAD_BUTTON, TARGET].join(' ')}
          onClick={() => fileInputRef.current?.click()}
        >
          {t('uploadButton')}
        </button>
      </div>

      <p
        data-part="upload-notice"
        role={uploadNotice ? 'alert' : undefined}
        hidden={!uploadNotice}
        className={NOTICE}
      >
        {uploadNotice ?? ''}
      </p>

      <div data-part="upload-list" className={UPLOAD_LIST}>
        {uploads.map((upload) => {
          const percent = clampPercent(upload.progress);
          return (
            <div key={upload.id} data-part="upload" className={UPLOAD_ROW}>
              <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                <span data-part="upload-name" className="min-w-0 break-words text-body text-text-body">
                  {upload.name}
                </span>
                <span data-part="upload-status" className={STATUS}>
                  {uploadStatusText(upload)}
                </span>
              </div>
              <div
                data-part="upload-progress"
                role="progressbar"
                aria-label={t('uploadProgressLabel', { name: upload.name })}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
                className={UPLOAD_PROGRESS}
              >
                <span className={UPLOAD_BAR} style={{ width: `${percent}%` }} />
              </div>
              <button
                type="button"
                data-part="upload-retry"
                hidden={upload.status !== 'error'}
                className={UPLOAD_RETRY}
                onClick={() => onUploadRetry?.(upload.id)}
              >
                {t('retry')}
              </button>
            </div>
          );
        })}
      </div>

      <div className={ACTIONS}>
        <Button
          {...PART('submit')}
          variant="primary"
          loading={loading}
          disabled={isEmpty || loading}
          onActivate={() => onSubmit?.(draft)}
        >
          {loading ? t('saving') : t('submit')}
        </Button>
        <Button {...PART('retry')} variant="secondary" hidden={!retryVisible} onActivate={() => onRetry?.()}>
          {t('retry')}
        </Button>
      </div>
    </div>
  );
});
