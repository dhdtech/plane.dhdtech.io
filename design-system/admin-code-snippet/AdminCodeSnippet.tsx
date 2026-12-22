/** Static, inertly rendered code snippet with an accessible copy action and confirmation. */
import { forwardRef, useId, useState, type HTMLAttributes } from 'react';
import { Copy } from 'lucide-react';
import { translatorFor } from '../messages';

export interface AdminCodeSnippetProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onCopy' | 'children'> {
  code: string;
  language?: string | null;
  copyLabel?: string | null;
  onCopy?: (code: string) => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const COPY =
  `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 items-center justify-center gap-1 ` +
  `rounded-md border-[length:var(--border-width-hairline)] border-border-control bg-surface-raised px-3 text-body text-text-body hover:bg-surface-hover ${FOCUS}`;

export const AdminCodeSnippet = forwardRef<HTMLDivElement, AdminCodeSnippetProps>(function AdminCodeSnippet(
  { code, language = null, copyLabel = null, onCopy, className, ...rest },
  ref,
) {
  const t = translatorFor('admin-code-snippet');
  const labelId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [status, setStatus] = useState<'copied' | 'failed' | null>(null);

  const copy = () => {
    onCopy?.(code);
    const clip = typeof navigator !== 'undefined' ? navigator.clipboard : undefined;
    if (!clip?.writeText) {
      setStatus('copied');
      return;
    }
    void clip.writeText(code).then(
      () => setStatus('copied'),
      () => setStatus('failed'),
    );
  };

  const label = language ? `${t('snippetLabel')}: ${language}` : t('snippetLabel');

  return (
    <div
      {...rest}
      ref={ref}
      role="region"
      aria-label={label}
      data-ui="admin-code-snippet"
      data-part="root"
      className={[
        'flex w-full min-w-0 max-w-full flex-col gap-[var(--space-2)] rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-[var(--space-3)] text-text-body',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div data-part="header" className="flex min-w-0 items-center justify-between gap-[var(--space-2)]">
        <span data-part="language" id={labelId} hidden={!language} className="min-w-0 break-words text-caption text-text-muted">
          {language}
        </span>
        <button type="button" data-part="copy" onClick={copy} className={COPY}>
          <Copy aria-hidden="true" focusable="false" className="size-[var(--icon-size-md)]" />
          <span className="whitespace-nowrap">{copyLabel ?? t('copy')}</span>
        </button>
      </div>
      <pre
        data-part="code"
        className="m-0 block w-full min-w-0 max-w-full overflow-x-auto whitespace-pre-wrap break-words rounded-md bg-surface-sunken p-[var(--space-3)] font-mono text-caption text-text-body"
      >
        {code}
      </pre>
      <span data-part="status" role="status" aria-live="polite" className="min-w-0 break-words text-caption text-text-muted">
        {status === 'copied' ? t('copied') : status === 'failed' ? t('copyFailed') : ''}
      </span>
    </div>
  );
});
