/** AttachmentsWidget: work-item file upload dropzone, upload states, metadata list, preview/download and delete confirm. */
import { forwardRef, useRef, useState, type DragEvent, type HTMLAttributes, type KeyboardEvent } from 'react';
import {
  CircleAlert, Download, Eye, FileText, Image as ImageIcon, Paperclip, RefreshCw, Trash2, Upload,
} from 'lucide-react';
import { translatorFor } from '../messages';
import { FOCUS, TOUCH, cx, formatBytes, formatDateTime, joinStates } from '../core/work-item/ui';
import type { AttachmentEntry } from '../core/work-item/types';

export interface AttachmentsWidgetProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  attachments?: AttachmentEntry[];
  allowedTypes?: string[];
  maxSize?: number;
  loading?: boolean;
  error?: string | null;
  dropTarget?: boolean;
  rejected?: string | null;
  progress?: number | null;
  onUpload?: (files: File[]) => void;
  onOpenFilePicker?: () => void;
  onPreview?: (entry: AttachmentEntry) => void;
  onDownload?: (entry: AttachmentEntry) => void;
  onDelete?: (id: string) => void;
  onRetry?: () => void;
}

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];

export const AttachmentsWidget = forwardRef<HTMLDivElement, AttachmentsWidgetProps>(function AttachmentsWidget(
  {
    attachments = [], allowedTypes = [], maxSize = 25 * 1024 * 1024, loading = false, error = null,
    dropTarget = false, rejected = null, progress = null, onUpload, onOpenFilePicker, onPreview,
    onDownload, onDelete, onRetry, className, ...rest
  },
  ref,
) {
  const t = translatorFor('attachments-widget');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [rejectLocal, setRejectLocal] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const rejectText = typeof rejected === 'string' && rejected ? rejected : rejected ? t('rejected') : rejectLocal;
  const activeDrop = dropTarget || dragging;
  const state = joinStates(
    loading && 'loading',
    Boolean(error) && 'error',
    attachments.length === 0 && 'empty',
    activeDrop && 'drop-target',
    Boolean(rejectText) && 'rejected',
  );

  const accepts = (file: File): boolean => {
    if (allowedTypes.length > 0 && !allowedTypes.includes(file.type)) return false;
    if (Number.isFinite(maxSize) && maxSize > 0 && file.size > maxSize) return false;
    return true;
  };

  const handleFiles = (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;
    const good: File[] = [];
    const bad: File[] = [];
    for (const file of list) {
      if (accepts(file)) good.push(file);
      else bad.push(file);
    }
    if (bad.length > 0) {
      const names = bad.map((f) => f.name).join(', ');
      setRejectLocal(t('rejected', { name: names, maxSize: formatBytes(maxSize) }));
    } else {
      setRejectLocal(null);
    }
    if (good.length > 0) onUpload?.(good);
  };

  const openPicker = () => {
    onOpenFilePicker?.();
    inputRef.current?.click();
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer?.files?.length) handleFiles(event.dataTransfer.files);
  };

  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openPicker();
    }
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="attachments-widget"
      data-part="root"
      data-state={state}
      role="region"
      aria-label={t('rootLabel')}
      className={cx('relative flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3 text-body text-text-body', className)}
    >
      <header data-part="header" className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-subtitle font-medium text-text-heading">
          <Paperclip aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          {t('title')}
        </h2>
        <span data-part="count" className="whitespace-nowrap text-caption text-text-muted">{t('count', { count: attachments.length })}</span>
      </header>

      {activeDrop && (
        <div data-part="overlay" aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-md border-[length:var(--border-width-medium)] border-border-selected bg-surface-selected text-body text-text-body">
          {t('dropActive')}
        </div>
      )}

      <div
        data-part="dropzone"
        role="button"
        tabIndex={0}
        aria-label={t('dropzoneLabel')}
        onClick={openPicker}
        onKeyDown={onKey}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`${TOUCH} flex min-h-[var(--component-field-height)] w-full flex-col items-center justify-center gap-1 rounded-md border-[length:var(--border-width-medium)] border-dashed border-border-default bg-surface-default p-3 text-center text-caption text-text-body`}
      >
        <Upload aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
        <span>{t('dropzone')}</span>
        <span className="text-text-muted">{t('limits', { types: allowedTypes.length ? allowedTypes.join(', ') : t('anyType'), size: formatBytes(maxSize) })}</span>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={allowedTypes.length ? allowedTypes.join(',') : undefined}
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => { if (e.target.files) handleFiles(e.target.files); e.target.value = ''; }}
        />
      </div>

      {loading && (
        <div data-part="loading" role="status" aria-live="polite" className="flex items-center gap-2 text-caption text-text-muted">
          <RefreshCw aria-hidden="true" className="motion-safe:animate-spin h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          {t('loading')}
        </div>
      )}
      {typeof progress === 'number' && (
        <div data-part="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)} aria-label={t('progressLabel')} className="h-2 w-full overflow-hidden rounded-full bg-surface-sunken">
          <div className="h-full bg-surface-brand motion-safe:transition-[width]" style={{ width: `${Math.max(0, Math.min(100, progress))}%` }} />
        </div>
      )}
      {(error || rejectText) && (
        <div data-part="error" role="alert" className="flex flex-wrap items-center gap-2 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-alert px-2 py-1 text-caption text-error">
          <CircleAlert aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          <span className="min-w-0 break-words">{rejectText ?? error}</span>
          {error && (
            <button type="button" onClick={() => onRetry?.()} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption`}>
              {t('retry')}
            </button>
          )}
        </div>
      )}

      <ul data-part="list" className="flex min-w-0 flex-col gap-1">
        {attachments.length === 0 && !loading && !error && (
          <li data-part="empty" data-text="wrap" className="text-caption text-text-muted">{t('empty')}</li>
        )}
        {attachments.map((entry) => {
          const isImage = IMAGE_TYPES.includes(entry.type) || entry.type.startsWith('image/');
          return (
            <li key={entry.id} data-part="item" className="flex min-w-0 flex-wrap items-center gap-2 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-default px-2 py-1 text-caption">
              <span data-part="icon" aria-hidden="true" className="inline-flex shrink-0 items-center text-text-muted">
                {isImage ? <ImageIcon className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" /> : <FileText className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />}
              </span>
              <span data-part="name" data-text="single" className="min-w-0 flex-1 truncate whitespace-nowrap font-medium text-text-heading">{entry.name}</span>
              <span data-part="type" className="whitespace-nowrap text-text-muted">{entry.type || t('unknownType')}</span>
              <span data-part="size" className="whitespace-nowrap text-text-muted">{formatBytes(entry.size)}</span>
              <time data-part="date" dateTime={entry.uploadedAt} className="whitespace-nowrap text-text-muted">{formatDateTime(entry.uploadedAt)}</time>
              <button
                type="button"
                data-part="preview"
                aria-label={t('previewNamed', { name: entry.name })}
                onClick={() => onPreview?.(entry)}
                className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-1 text-text-body`}
              >
                <Eye aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
              </button>
              <button
                type="button"
                data-part="download"
                aria-label={t('downloadNamed', { name: entry.name })}
                onClick={() => onDownload?.(entry)}
                className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-1 text-text-body`}
              >
                <Download aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
              </button>
              <button
                type="button"
                data-part="delete"
                aria-label={t('deleteNamed', { name: entry.name })}
                onClick={() => setConfirmId(entry.id)}
                className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-1 text-error`}
              >
                <Trash2 aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
              </button>
            </li>
          );
        })}
      </ul>

      {confirmId && (
        <div data-part="confirm" role="alertdialog" aria-label={t('deleteConfirm')} className="flex flex-wrap items-center gap-2 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-alert p-2 text-caption text-text-body">
          <span>{t('deleteConfirm')}</span>
          <button type="button" data-part="confirm-delete" onClick={() => { onDelete?.(confirmId); setConfirmId(null); }} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-error`}>
            {t('confirmDelete')}
          </button>
          <button type="button" onClick={() => setConfirmId(null)} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption`}>
            {t('cancel')}
          </button>
        </div>
      )}
    </div>
  );
});

