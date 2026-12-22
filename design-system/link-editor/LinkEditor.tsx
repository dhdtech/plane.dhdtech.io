/**
 * LinkEditor: inline link preview with copy, edit and remove, safe URL validation,
 * empty-link cleanup and selection restore.
 */
import { forwardRef, useEffect, useRef, useState, type HTMLAttributes } from 'react';
import type { LinkValue } from '../editor-shell/model';
import { isSafeUrl } from '../editor-shell/model';
import { useTranslator } from '../messages';
import { FIELD, FOCUS, GHOST, TARGET } from '../editor-shell/styles';

export interface LinkEditorProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onCopy'> {
  url: string;
  label?: string;
  editing?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  error?: string | null;
  onCopy?: (url: string) => void;
  onEdit?: () => void;
  onRemove?: () => void;
  onApply?: (value: LinkValue) => void;
  onCancel?: () => void;
  ariaLabel?: string;
}

export const LinkEditor = forwardRef<HTMLDivElement, LinkEditorProps>(function LinkEditor(
  {
    url,
    label = '',
    editing,
    readOnly = false,
    invalid = false,
    error = null,
    onCopy,
    onEdit,
    onRemove,
    onApply,
    onCancel,
    ariaLabel,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('link-editor');
  const [editMode, setEditMode] = useState(editing ?? false);
  const [draftUrl, setDraftUrl] = useState(url);
  const [draftText, setDraftText] = useState(label || url);
  const [internalInvalid, setInternalInvalid] = useState(false);
  const [copied, setCopied] = useState(false);
  const urlRef = useRef<HTMLInputElement | null>(null);
  const editRef = useRef<HTMLButtonElement | null>(null);
  const selectionRef = useRef<Range | null>(null);
  const restoreSelection = useRef(false);

  useEffect(() => {
    if (editing !== undefined) setEditMode(editing);
  }, [editing]);
  useEffect(() => {
    setDraftUrl(url);
    setDraftText(label || url);
    setInternalInvalid(false);
  }, [label, url]);
  useEffect(() => {
    if (!editMode) return;
    const input = urlRef.current;
    if (!input) return;
    input.focus();
    input.select();
    if (restoreSelection.current) {
      restoreSelection.current = false;
    }
  }, [editMode]);

  const safe = isSafeUrl(draftUrl);
  const showInvalid = Boolean(invalid || internalInvalid || (draftUrl.trim() !== '' && !safe));
  const states = [
    editMode ? 'editing' : '',
    showInvalid ? 'invalid' : '',
    readOnly ? 'read-only' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const linkText = label || draftText || url || t('emptyLink');
  const errorId = 'link-editor-error';

  const openEdit = () => {
    if (readOnly) return;
    if (typeof window !== 'undefined') {
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0) {
        selectionRef.current = selection.getRangeAt(0).cloneRange();
      }
    }
    setDraftUrl(url);
    setDraftText(label || url);
    setInternalInvalid(false);
    setEditMode(true);
    onEdit?.();
  };

  const closeEdit = () => {
    setEditMode(false);
    setInternalInvalid(false);
    onCancel?.();
    const saved = selectionRef.current;
    if (typeof window !== 'undefined' && saved && saved.startContainer.isConnected) {
      try {
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(saved);
        return;
      } catch {
        /* fall through to trigger focus */
      }
    }
    editRef.current?.focus();
  };

  const apply = () => {
    const nextUrl = draftUrl.trim();
    const nextText = draftText.trim() || nextUrl;
    if (!nextUrl) {
      // Empty-link cleanup keeps the link text and removes the target.
      onApply?.({ url: '', text: nextText || label || url });
      setEditMode(false);
      return;
    }
    if (!isSafeUrl(nextUrl)) {
      setInternalInvalid(true);
      return;
    }
    setInternalInvalid(false);
    onApply?.({ url: nextUrl, text: nextText });
    setEditMode(false);
  };

  return (
    <div
      {...rest}
      ref={ref}
      role="group"
      aria-label={ariaLabel ?? t('ariaLabel')}
      aria-readonly={readOnly || undefined}
      data-ui="link-editor"
      data-part="root"
      data-state={states || undefined}
      className={['relative flex w-full min-w-0 flex-col gap-1 text-text-body', className].filter(Boolean).join(' ')}
    >
      <div data-part="preview" className="flex w-full min-w-0 flex-wrap items-center gap-1">
        <a
          data-part="link"
          href={!readOnly && isSafeUrl(url) ? url : undefined}
          rel="noopener noreferrer"
          className="max-w-full truncate text-text-link underline underline-offset-[var(--component-link-underline-offset)]"
          aria-disabled={!isSafeUrl(url) || undefined}
        >
          {linkText}
        </a>
        {!readOnly ? (
          <>
            <button
              type="button"
              data-part="copy"
              aria-label={t('copy')}
              title={t('copy')}
              className={GHOST}
              onClick={() => {
                onCopy?.(url);
                if (typeof navigator !== 'undefined' && navigator.clipboard && isSafeUrl(url)) {
                  navigator.clipboard.writeText(url).then(() => setCopied(true)).catch(() => setCopied(false));
                }
              }}
            >
              <span aria-hidden="true">{'⎘'}</span>
            </button>
            <button
              ref={editRef}
              type="button"
              data-part="edit"
              aria-label={t('edit')}
              title={t('edit')}
              aria-expanded={editMode}
              className={GHOST}
              onClick={openEdit}
            >
              <span aria-hidden="true">{'✎'}</span>
            </button>
            <button
              type="button"
              data-part="remove"
              aria-label={t('remove')}
              title={t('remove')}
              className={GHOST}
              onClick={() => onRemove?.()}
            >
              <span aria-hidden="true">{'×'}</span>
            </button>
          </>
        ) : null}
        {copied ? (
          <span role="status" aria-live="polite" className="text-[length:var(--font-size-xs)] text-text-muted">
            {t('copied')}
          </span>
        ) : null}
      </div>
      {editMode && !readOnly ? (
        <form
          className="flex w-full min-w-0 flex-wrap items-center gap-2 rounded-[var(--radius-md)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2"
          onSubmit={(event) => {
            event.preventDefault();
            apply();
          }}
        >
          <input
            ref={urlRef}
            data-part="field"
            type="url"
            aria-label={t('url')}
            aria-invalid={showInvalid || undefined}
            aria-describedby={showInvalid ? errorId : undefined}
            placeholder="https://example.com"
            value={draftUrl}
            className={FIELD}
            onChange={(event) => {
              setDraftUrl(event.target.value);
              setInternalInvalid(false);
            }}
            onPaste={(event) => {
              const text = event.clipboardData?.getData('text/plain') ?? '';
              const match = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(text.trim());
              if (!match) return;
              event.preventDefault();
              setDraftText(match[1] ?? '');
              setDraftUrl(match[2] ?? '');
              setInternalInvalid(false);
            }}
            onBlur={() => {
              if (!draftText.trim() && isSafeUrl(draftUrl)) setDraftText(draftUrl.trim());
            }}
          />
          <input
            data-part="field"
            type="text"
            aria-label={t('text')}
            placeholder={t('text')}
            value={draftText}
            className={FIELD}
            onChange={(event) => setDraftText(event.target.value)}
          />
          <button type="submit" data-part="confirm" className={GHOST}>
            {t('save')}
          </button>
          <button type="button" data-part="cancel" className={GHOST} onClick={closeEdit}>
            {t('cancel')}
          </button>
        </form>
      ) : null}
      {showInvalid ? (
        <div id={errorId} data-part="error" role="alert" className="text-[length:var(--font-size-xs)] text-error">
          {error ?? t('invalidUrl')}
        </div>
      ) : null}
    </div>
  );
});
