/** LinksWidget: compact links list with copy, add/edit/delete modal composition, loading/error and empty states. */
import { forwardRef, useRef, useState, type HTMLAttributes } from 'react';
import { Copy, ExternalLink, Link2, Pencil, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { translatorFor } from '../messages';
import { FOCUS, TOUCH, cx, isSafeUrl, joinStates } from '../core/work-item/ui';
import type { LinkEntry } from '../core/work-item/types';

export interface LinksWidgetProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onCopy'> {
  links?: LinkEntry[];
  loading?: boolean;
  error?: string | null;
  readOnly?: boolean;
  cleared?: boolean;
  onOpenAdd?: () => void;
  onCopy?: (url: string) => void;
  onSaveLink?: (payload: { id?: string; title: string; url: string }) => void;
  onDelete?: (id: string) => void;
  onRetry?: () => void;
}

export const LinksWidget = forwardRef<HTMLDivElement, LinksWidgetProps>(function LinksWidget(
  {
    links = [], loading = false, error = null, readOnly = false, cleared = false, onOpenAdd, onCopy,
    onSaveLink, onDelete, onRetry, className, ...rest
  },
  ref,
) {
  const t = translatorFor('links-widget');
  const urlRef = useRef<HTMLInputElement | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formUrl, setFormUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const state = joinStates(
    loading && 'loading',
    Boolean(error) && 'error',
    links.length === 0 && !loading && !error && 'empty',
    links.length === 0 && cleared && 'cleared',
    readOnly && 'read-only',
  );

  const openAdd = () => {
    if (readOnly) return;
    setEditingId(null);
    setFormTitle('');
    setFormUrl('');
    setFormError(null);
    setModalOpen(true);
    onOpenAdd?.();
  };

  const openEdit = (link: LinkEntry) => {
    if (readOnly) return;
    setEditingId(link.id);
    setFormTitle(link.title);
    setFormUrl(link.url);
    setFormError(null);
    setModalOpen(true);
  };

  const save = () => {
    if (!isSafeUrl(formUrl.trim())) {
      setFormError(t('invalidUrl'));
      urlRef.current?.focus();
      return;
    }
    setFormError(null);
    onSaveLink?.({ id: editingId ?? undefined, title: formTitle.trim() || formUrl.trim(), url: formUrl.trim() });
    setModalOpen(false);
  };

  const copy = (link: LinkEntry) => {
    setCopiedId(link.id);
    onCopy?.(link.url);
    void Promise.resolve().then(() => {
      try { void navigator.clipboard?.writeText(link.url); } catch { /* clipboard is host-owned */ }
    });
  };

  const confirmDelete = (id: string) => {
    onDelete?.(id);
    setConfirmId(null);
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="links-widget"
      data-part="root"
      data-state={state}
      role="region"
      aria-label={t('rootLabel')}
      className={cx('flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3 text-body text-text-body', className)}
    >
      <header data-part="header" className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <h2 className="text-subtitle font-medium text-text-heading">{t('title')}</h2>
        <span className="whitespace-nowrap text-caption text-text-muted">{t('count', { count: links.length })}</span>
        <button
          type="button"
          data-part="add-button"
          disabled={readOnly}
          aria-disabled={readOnly || undefined}
          onClick={openAdd}
          className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default bg-surface-brand px-2 text-caption text-text-on-brand disabled:opacity-[var(--opacity-disabled)]`}
        >
          <Plus aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          {t('add')}
        </button>
      </header>

      {readOnly && (
        <div role="status" className="text-caption text-text-muted">{t('readOnly')}</div>
      )}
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

      <ul data-part="list" className="flex min-w-0 flex-col gap-1">
        {!loading && links.length === 0 && !error && (
          <li data-part="empty" data-text="wrap" className="flex flex-wrap items-center gap-2 text-caption text-text-muted">
            <Link2 aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
            {cleared ? t('emptyCleared') : t('emptyFirstUse')}
          </li>
        )}
        {links.map((link) => {
          const href = isSafeUrl(link.url) ? link.url : null;
          return (
            <li key={link.id} data-part="item" className="flex min-w-0 flex-wrap items-center gap-2 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-default px-2 py-1 text-caption">
              <span data-part="link-title" data-text="single" className="min-w-0 truncate whitespace-nowrap font-medium text-text-heading">{link.title}</span>
              {href ? (
                <a href={href} target="_blank" rel="noreferrer" data-part="link-url" className={`${FOCUS} min-w-0 truncate whitespace-nowrap text-text-link`}>
                  {link.url}
                </a>
              ) : (
                <span data-part="link-url" className="min-w-0 truncate whitespace-nowrap text-text-muted">{link.url}</span>
              )}
              <span className="min-w-0 flex-1" />
              <button
                type="button"
                data-part="copy"
                aria-label={t('copyNamed', { title: link.title })}
                onClick={() => copy(link)}
                className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-1 text-text-body`}
              >
                <Copy aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
                {copiedId === link.id && <span className="sr-only">{t('copied')}</span>}
              </button>
              <button
                type="button"
                data-part="edit"
                aria-label={t('editNamed', { title: link.title })}
                disabled={readOnly}
                onClick={() => openEdit(link)}
                className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-1 text-text-body disabled:opacity-[var(--opacity-disabled)]`}
              >
                <Pencil aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
              </button>
              <button
                type="button"
                data-part="delete"
                aria-label={t('deleteNamed', { title: link.title })}
                disabled={readOnly}
                onClick={() => setConfirmId(link.id)}
                className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-1 text-error disabled:opacity-[var(--opacity-disabled)]`}
              >
                <Trash2 aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
              </button>
            </li>
          );
        })}
      </ul>

      {modalOpen && (
        <div data-part="modal" role="dialog" aria-modal="true" aria-label={editingId ? t('editTitle') : t('addTitle')} className="flex min-w-0 flex-col gap-2 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-caption font-medium text-text-heading">{editingId ? t('editTitle') : t('addTitle')}</h3>
            <button type="button" aria-label={t('close')} onClick={() => setModalOpen(false)} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-1 text-text-body`}>
              <X aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
            </button>
          </div>
          <input
            data-part="form-title"
            type="text"
            aria-label={t('titleLabel')}
            placeholder={t('titlePlaceholder')}
            value={formTitle}
            onChange={(e) => setFormTitle(e.target.value)}
            className={`${FOCUS} min-h-[var(--component-field-height)] rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-caption text-text-body`}
          />
          <input
            ref={urlRef}
            data-part="form-url"
            type="text"
            aria-label={t('urlLabel')}
            placeholder={t('urlPlaceholder')}
            value={formUrl}
            aria-invalid={formError ? true : undefined}
            aria-describedby={formError ? 'links-url-error' : undefined}
            onChange={(e) => { setFormUrl(e.target.value); setFormError(null); }}
            className={`${FOCUS} min-h-[var(--component-field-height)] rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-caption text-text-body`}
          />
          {formError && (
            <span id="links-url-error" data-part="form-error" role="alert" className="text-caption text-error">{formError}</span>
          )}
          <div className="flex items-center justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption`}>
              {t('cancel')}
            </button>
            <button type="button" onClick={save} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default bg-surface-brand px-2 text-caption text-text-on-brand`}>
              {t('save')}
            </button>
          </div>
        </div>
      )}

      {confirmId && (
        <div data-part="confirm" role="alertdialog" aria-label={t('deleteConfirm')} className="flex flex-wrap items-center gap-2 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-alert p-2 text-caption text-text-body">
          <span>{t('deleteConfirm')}</span>
          <button type="button" data-part="delete-confirm" onClick={() => confirmDelete(confirmId)} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-error`}>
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

