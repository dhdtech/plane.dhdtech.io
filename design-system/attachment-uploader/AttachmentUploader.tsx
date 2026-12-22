/**
 * AttachmentUploader: image and attachment uploader with host upload adapter.
 *
 * Owns validation, drag/drop/paste/picker input, per-file upload states, retry,
 * duplicate asset handling, image alignment/fullscreen controls and announcements.
 * It never performs a network request itself.
 */
import { forwardRef, useEffect, useRef, useState, type DragEvent, type HTMLAttributes } from 'react';
import type { UploadFile } from '../editor-shell/model';
import { useTranslator } from '../messages';
import { FOCUS, GHOST, ROOT, TARGET } from '../editor-shell/styles';

export interface AttachmentUploaderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  accept?: Array<string>;
  maxSize?: number;
  files?: Array<UploadFile>;
  upload?: (file: File) => Promise<string>;
  align?: 'left' | 'center' | 'right';
  onAlign?: (align: 'left' | 'center' | 'right') => void;
  onFullscreen?: () => void;
  onAdd?: (file: File) => void;
  onUploaded?: (file: UploadFile) => void;
  onReject?: (reason: 'type' | 'size', file: File) => void;
  onRetry?: (file: UploadFile) => void;
  onRemove?: (file: UploadFile) => void;
  onDuplicate?: (file: UploadFile) => void;
  loading?: boolean;
  error?: string | null;
  dropTarget?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  fullscreen?: boolean;
  pageListeners?: boolean;
  ariaLabel?: string;
}

const FILE_STATE_KEY: Record<string, string> = {
  uploading: 'stateUploading',
  uploaded: 'stateUploaded',
  error: 'stateError',
  duplicating: 'stateDuplicating',
};

const ALIGN_KEY: Record<string, string> = {
  left: 'alignLeft',
  center: 'alignCenter',
  right: 'alignRight',
};

/**
 * Whether a file matches one of the host's accepted rules.
 *
 * @param file - Candidate file.
 * @param accept - Accepted MIME types, wildcards or extensions.
 * @returns True when the file is accepted.
 */
function matchesAccept(file: File, accept: Array<string>): boolean {
  if (!accept.length) return true;
  const type = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  return accept.some((raw) => {
    const rule = raw.trim().toLowerCase();
    if (!rule) return false;
    if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, rule.length - 1));
    if (rule.startsWith('.')) return name.endsWith(rule);
    return type === rule;
  });
}

/**
 * Format a byte count for display.
 *
 * @param bytes - Size in bytes.
 * @returns Human-readable size.
 */
function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Build a stable local id for a newly accepted file.
 *
 * @param seed - Index seed.
 * @returns Unique id.
 */
let seq = 0;
function nextId(): string {
  seq += 1;
  return `upload-${seq}`;
}

export const AttachmentUploader = forwardRef<HTMLDivElement, AttachmentUploaderProps>(function AttachmentUploader(
  {
    accept = [],
    maxSize = 10 * 1024 * 1024,
    files,
    upload,
    align = 'left',
    onAlign,
    onFullscreen,
    onAdd,
    onUploaded,
    onReject,
    onRetry,
    onRemove,
    onDuplicate,
    loading = false,
    error = null,
    dropTarget = false,
    disabled = false,
    readOnly = false,
    fullscreen = false,
    pageListeners = false,
    ariaLabel,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('attachment-uploader');
  const [local, setLocal] = useState<Array<UploadFile>>(files ?? []);
  const [rejection, setRejection] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [pageDrag, setPageDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const fileMap = useRef(new Map<string, File>());
  const uploadRef = useRef(upload);
  uploadRef.current = upload;

  useEffect(() => {
    if (files) setLocal(files);
  }, [files]);

  useEffect(() => {
    if (!pageListeners || disabled || readOnly || typeof window === 'undefined') return undefined;
    const onOver = (event: globalThis.DragEvent) => {
      event.preventDefault();
      setPageDrag(true);
    };
    const onLeave = (event: globalThis.DragEvent) => {
      if (event.relatedTarget === null) setPageDrag(false);
    };
    const onDrop = (event: globalThis.DragEvent) => {
      event.preventDefault();
      setPageDrag(false);
      if (event.dataTransfer?.files?.length) void ingest(event.dataTransfer.files);
    };
    window.addEventListener('dragover', onOver);
    window.addEventListener('dragleave', onLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragover', onOver);
      window.removeEventListener('dragleave', onLeave);
      window.removeEventListener('drop', onDrop);
    };
  });

  const fail = (file: File, message: string, reason: 'type' | 'size') => {
    setRejection(message);
    setAnnouncement(message);
    onReject?.(reason, file);
  };

  const runUpload = (entry: UploadFile, file: File) => {
    const adapter = uploadRef.current;
    if (!adapter) {
      const done: UploadFile = { ...entry, state: 'uploaded', progress: 100 };
      setLocal((prev) => prev.map((item) => (item.id === entry.id ? done : item)));
      setAnnouncement(t('uploaded', { name: entry.name }));
      onUploaded?.(done);
      return;
    }
    Promise.resolve()
      .then(() => adapter(file))
      .then((url) => {
        const done: UploadFile = { ...entry, state: 'uploaded', progress: 100, url, error: null };
        setLocal((prev) => prev.map((item) => (item.id === entry.id ? done : item)));
        setAnnouncement(t('uploaded', { name: entry.name }));
        onUploaded?.(done);
      })
      .catch(() => {
        const failed: UploadFile = { ...entry, state: 'error', progress: 0, error: t('uploadFailed') };
        setLocal((prev) => prev.map((item) => (item.id === entry.id ? failed : item)));
        setAnnouncement(t('uploadFailed'));
      });
  };

  const ingest = async (list: FileList | Array<File>) => {
    if (disabled || readOnly) return;
    const chosen = Array.from(list);
    for (const file of chosen) {
      onAdd?.(file);
      if (!matchesAccept(file, accept)) {
        fail(file, t('unsupportedType', { name: file.name }), 'type');
        continue;
      }
      if (file.size > maxSize) {
        fail(file, t('tooLarge', { name: file.name, max: formatBytes(maxSize) }), 'size');
        continue;
      }
      setRejection(null);
      const duplicate = local.find(
        (item) => item.state === 'uploaded' && item.name === file.name && item.size === file.size && item.type === file.type,
      );
      const id = nextId();
      fileMap.current.set(id, file);
      if (duplicate) {
        const copy: UploadFile = {
          id,
          name: file.name,
          size: file.size,
          type: file.type,
          state: 'duplicating',
          progress: 0,
          error: null,
          url: duplicate.url,
        };
        setLocal((prev) => [...prev, copy]);
        setAnnouncement(t('duplicating', { name: file.name }));
        onDuplicate?.(copy);
        await Promise.resolve();
        const reused: UploadFile = { ...copy, state: 'uploaded', progress: 100 };
        setLocal((prev) => prev.map((item) => (item.id === id ? reused : item)));
        setAnnouncement(t('duplicated', { name: file.name }));
        continue;
      }
      const entry: UploadFile = {
        id,
        name: file.name,
        size: file.size,
        type: file.type,
        state: 'uploading',
        progress: 25,
        error: null,
        url: null,
      };
      setLocal((prev) => [...prev, entry]);
      setAnnouncement(t('uploading', { name: file.name }));
      runUpload(entry, file);
    }
  };

  const retry = (item: UploadFile) => {
    if (disabled || readOnly) return;
    const entry: UploadFile = { ...item, state: 'uploading', progress: 25, error: null };
    setLocal((prev) => prev.map((current) => (current.id === item.id ? entry : current)));
    setAnnouncement(t('uploading', { name: item.name }));
    onRetry?.(item);
    const original = fileMap.current.get(item.id) ?? new File([], item.name, { type: item.type });
    runUpload(entry, original);
  };

  const remove = (item: UploadFile) => {
    if (disabled || readOnly) return;
    setLocal((prev) => prev.filter((current) => current.id !== item.id));
    setAnnouncement(t('removed', { name: item.name }));
    onRemove?.(item);
  };

  const isDrop = dropTarget || dragActive || pageDrag;
  const states = [
    loading ? 'loading' : '',
    error || rejection ? 'error' : '',
    disabled ? 'disabled' : '',
    readOnly ? 'read-only' : '',
    fullscreen ? 'fullscreen' : '',
    isDrop ? 'drop-target' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const label = ariaLabel ?? t('ariaLabel');
  const inert = disabled || readOnly;

  return (
    <div
      {...rest}
      ref={ref}
      role="region"
      aria-label={label}
      aria-busy={loading || undefined}
      data-ui="attachment-uploader"
      data-part="root"
      data-state={states || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
      onPaste={(event) => {
        if (inert) return;
        const pasted = event.clipboardData?.files;
        if (pasted && pasted.length) {
          event.preventDefault();
          void ingest(pasted);
        }
      }}
    >
      <div
        data-part="dropzone"
        tabIndex={inert ? -1 : 0}
        className={[
          'flex w-full min-w-0 flex-col items-center gap-2 rounded-[var(--radius-md)] border-[length:var(--border-width-thin)] border-dashed p-3 text-center',
          isDrop ? 'border-border-selected bg-surface-selected' : 'border-border-default bg-surface-raised',
          inert ? 'opacity-[var(--opacity-disabled)]' : '',
          FOCUS,
        ].join(' ')}
        onDragEnter={(event: DragEvent<HTMLDivElement>) => {
          if (inert) return;
          event.preventDefault();
          setDragActive(true);
        }}
        onDragOver={(event: DragEvent<HTMLDivElement>) => {
          if (inert) return;
          event.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(event: DragEvent<HTMLDivElement>) => {
          if (inert) return;
          event.preventDefault();
          setDragActive(false);
          if (event.dataTransfer?.files?.length) void ingest(event.dataTransfer.files);
        }}
      >
        <span className="text-[length:var(--font-size-sm)] text-text-muted">
          {isDrop ? t('dropHere') : t('dropHint')}
        </span>
        <button
          type="button"
          data-part="control"
          disabled={inert}
          className={GHOST}
          onClick={() => inputRef.current?.click()}
        >
          {t('choose')}
        </button>
        <input
          ref={inputRef}
          type="file"
          hidden
          multiple
          accept={accept.join(',') || undefined}
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            if (event.target.files?.length) void ingest(event.target.files);
            event.target.value = '';
          }}
        />
      </div>
      <div data-part="status" role="status" aria-live="polite" className="min-h-4 text-[length:var(--font-size-xs)] text-text-muted">
        {announcement}
      </div>
      {error || rejection ? (
        <div data-part="error" role="alert" className="text-[length:var(--font-size-xs)] text-error">
          {rejection ?? (typeof error === 'string' ? error : t('uploadFailed'))}
        </div>
      ) : null}
      {local.length ? (
        <ul className="flex w-full min-w-0 flex-col gap-2" aria-label={t('files')}>
          {local.map((item) => {
            const isImage = item.type.startsWith('image/');
            return (
              <li
                key={item.id}
                data-part="file"
                data-state={item.state}
                className="flex w-full min-w-0 flex-col gap-1 rounded-[var(--radius-md)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2"
              >
                <div className="flex w-full min-w-0 flex-wrap items-center gap-2">
                  {isImage && item.url ? (
                    <span data-part="thumb" className="inline-flex size-[var(--icon-size-lg)] shrink-0 overflow-hidden rounded-[var(--radius-sm)] border-[length:var(--border-width-hairline)] border-border-default">
                      <img src={item.url} alt={item.name} className="size-full object-cover" />
                    </span>
                  ) : null}
                  <span className="min-w-0 flex-1 truncate text-[length:var(--font-size-sm)] text-text-body">{item.name}</span>
                  <span className="text-[length:var(--font-size-xs)] text-text-muted">{formatBytes(item.size)}</span>
                  <span className="text-[length:var(--font-size-xs)] text-text-muted">{t(FILE_STATE_KEY[item.state] ?? 'stateError')}</span>
                  {item.state === 'error' ? (
                    <button type="button" data-part="retry" className={GHOST} onClick={() => retry(item)}>
                      {t('retry')}
                    </button>
                  ) : null}
                  {!inert ? (
                    <button
                      type="button"
                      data-part="close"
                      aria-label={t('remove', { name: item.name })}
                      className={GHOST}
                      onClick={() => remove(item)}
                    >
                      <span aria-hidden="true">{'×'}</span>
                    </button>
                  ) : null}
                </div>
                {item.state === 'uploading' || item.state === 'duplicating' ? (
                  <div
                    data-part="progress"
                    role="progressbar"
                    aria-label={t('progress', { name: item.name })}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={item.progress}
                    className="h-1 w-full overflow-hidden rounded-full bg-surface-sunken"
                  >
                    <span
                      className="block h-full bg-surface-brand motion-safe:transition-[width] motion-safe:duration-base"
                      style={{ width: `${Math.max(0, Math.min(100, item.progress))}%` }}
                    />
                  </div>
                ) : null}
                {item.error ? (
                  <div data-part="error" role="alert" className="text-[length:var(--font-size-xs)] text-error">
                    {item.error}
                  </div>
                ) : null}
                {isImage && item.state === 'uploaded' && !inert ? (
                  <div data-part="toolbar" role="toolbar" aria-label={t('imageTools')} className="flex w-full min-w-0 flex-wrap items-center gap-1">
                    {(['left', 'center', 'right'] as const).map((side) => (
                      <button
                        key={side}
                        type="button"
                        data-part="action"
                        aria-label={t(ALIGN_KEY[side] ?? 'alignLeft')}
                        aria-pressed={align === side}
                        className={GHOST}
                        onClick={() => onAlign?.(side)}
                      >
                        <span aria-hidden="true">{side === 'left' ? '≡' : side === 'center' ? '≡' : '≡'}</span>
                      </button>
                    ))}
                    <button type="button" data-part="action" aria-label={t('fullscreen')} className={GHOST} onClick={() => onFullscreen?.()}>
                      <span aria-hidden="true">{'⛶'}</span>
                    </button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
});
