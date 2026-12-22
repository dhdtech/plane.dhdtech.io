/** Copyable link field with safe-protocol validation, confirmation and reject-by-default behaviour. */
import { forwardRef, useId, useState, type HTMLAttributes } from 'react';
import { Copy } from 'lucide-react';
import { translatorFor } from '../messages';

export interface AdminLinkFieldProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onCopy' | 'children'> {
  label?: string | null;
  value: string;
  linkLabel?: string | null;
  description?: string | null;
  error?: string | null;
  copyLabel?: string | null;
  onCopy?: (value: string) => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const CONTROL =
  'flex min-h-[var(--component-field-height)] w-full min-w-0 max-w-full items-center rounded-md border-[length:var(--border-width-hairline)] ' +
  'border-border-control bg-surface-raised px-3 py-2 text-body text-text-body';
const COPY =
  `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 items-center justify-center gap-1 ` +
  `rounded-md border-[length:var(--border-width-hairline)] border-border-control bg-surface-raised px-3 text-body text-text-body hover:bg-surface-hover ${FOCUS}`;
const LABEL = 'flex min-w-0 items-baseline gap-1 text-caption font-medium text-text-heading';
const HELP = 'm-0 block w-full max-w-full break-words text-caption text-text-muted';
const ERROR = 'm-0 block w-full max-w-full break-words text-caption text-error';

/**
 * Accept only http, https and mailto links; reject javascript:, data: and vbscript: before activation.
 * @param raw - Candidate URL string.
 * @returns True when the value is a safe absolute URL or mailto target.
 */
function isSafeLink(raw: string): boolean {
  const value = raw.trim();
  if (!value) return false;
  if (/^(javascript|data|vbscript):/i.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' || url.protocol === 'mailto:';
  } catch {
    return false;
  }
}

export const AdminLinkField = forwardRef<HTMLDivElement, AdminLinkFieldProps>(function AdminLinkField(
  { label = null, value, linkLabel = null, description = null, error = null, copyLabel = null, onCopy, className, ...rest },
  ref,
) {
  const t = translatorFor('admin-link-field');
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const labelId = `${baseId}-label`;
  const descId = `${baseId}-description`;
  const errorId = `${baseId}-error`;
  const [status, setStatus] = useState<'copied' | 'failed' | null>(null);
  const safe = isSafeLink(value);
  const hasError = Boolean(error) || !safe;
  const errorText = typeof error === 'string' && error ? error : !safe ? t('unsafeProtocol') : '';
  const display = linkLabel ?? value;
  const states = hasError ? 'error' : undefined;

  const copy = () => {
    onCopy?.(value);
    const clip = typeof navigator !== 'undefined' ? navigator.clipboard : undefined;
    if (!clip?.writeText) {
      setStatus('copied');
      return;
    }
    void clip.writeText(value).then(
      () => setStatus('copied'),
      () => setStatus('failed'),
    );
  };

  return (
    <div
      {...rest}
      ref={ref}
      role="group"
      aria-labelledby={labelId}
      data-ui="admin-link-field"
      data-part="root"
      data-state={states}
      className={['flex w-full min-w-0 max-w-full flex-col gap-1 text-text-body', className].filter(Boolean).join(' ')}
    >
      <label data-part="label" id={labelId} className={label ? LABEL : 'hidden'}>
        <span className="min-w-0 break-words">{label ?? t('linkLabel')}</span>
      </label>
      <div data-part="control" aria-describedby={[description ? descId : '', errorText ? errorId : ''].filter(Boolean).join(' ') || undefined} className={CONTROL}>
        {safe ? (
          <a
            data-part="link"
            href={value.trim()}
            target={value.trim().toLowerCase().startsWith('mailto:') ? undefined : '_blank'}
            rel="noopener noreferrer"
            className={`min-w-0 break-all rounded-sm text-text-link underline ${FOCUS}`}
          >
            {display}
          </a>
        ) : (
          <span data-part="value" className="min-w-0 break-all text-text-body">
            {display}
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-[var(--space-2)]">
        <button type="button" data-part="copy" onClick={copy} className={COPY}>
          <Copy aria-hidden="true" focusable="false" className="size-[var(--icon-size-md)]" />
          <span className="whitespace-nowrap">{copyLabel ?? t('copy')}</span>
        </button>
        <span data-part="status" role="status" aria-live="polite" className="min-w-0 break-words text-caption text-text-muted">
          {status === 'copied' ? t('copied') : status === 'failed' ? t('copyFailed') : ''}
        </span>
      </div>
      <p data-part="description" id={descId} hidden={!description} className={HELP}>
        {description}
      </p>
      <p data-part="error" id={errorId} role={errorText ? 'alert' : undefined} hidden={!errorText} className={ERROR}>
        {errorText}
      </p>
    </div>
  );
});
