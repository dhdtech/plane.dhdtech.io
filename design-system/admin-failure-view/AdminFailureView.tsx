/** Admin failure view with illustration, message and a retry action that focuses the result. */
import { forwardRef, useId, useRef, type HTMLAttributes } from 'react';
import { translatorFor } from '../messages';

export interface AdminFailureViewProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: string | null;
  message?: string | null;
  illustrationLabel?: string | null;
  retryLabel?: string | null;
  loading?: boolean;
  onRetry?: () => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const RETRY =
  `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-center rounded-md ` +
  `border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-4 text-body text-text-body hover:bg-surface-hover ${FOCUS} ` +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';

export const AdminFailureView = forwardRef<HTMLDivElement, AdminFailureViewProps>(function AdminFailureView(
  { title = null, message = null, illustrationLabel = null, retryLabel = null, loading = false, onRetry, className, ...rest },
  ref,
) {
  const t = translatorFor('admin-failure-view');
  const titleId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const statusRef = useRef<HTMLDivElement | null>(null);

  const retry = () => {
    if (loading) return;
    onRetry?.();
    statusRef.current?.focus({ preventScroll: true });
  };

  return (
    <div
      {...rest}
      ref={ref}
      role="alert"
      aria-labelledby={titleId}
      data-ui="admin-failure-view"
      data-part="root"
      data-state={loading ? 'loading' : undefined}
      className={[
        'flex w-full min-w-0 flex-col items-center gap-[var(--space-3)] rounded-lg border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-[var(--space-5)] text-center text-text-body',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div
        data-part="illustration"
        role={illustrationLabel ? 'img' : undefined}
        aria-label={illustrationLabel ?? undefined}
        aria-hidden={illustrationLabel ? undefined : true}
        className="flex size-[var(--size-12)] items-center justify-center rounded-full bg-surface-sunken text-text-muted"
      >
        <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false" className="size-[var(--icon-size-lg)]">
          <circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" strokeWidth="3" />
          <path d="M24 14v13" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <circle cx="24" cy="33" r="2" fill="currentColor" />
        </svg>
      </div>
      <h2 data-part="title" id={titleId} className="m-0 break-words text-heading font-semibold">
        {title ?? t('title')}
      </h2>
      <p data-part="message" className="m-0 max-w-[var(--size-message-max)] break-words text-body text-text-muted">
        {message ?? t('message')}
      </p>
      <button
        type="button"
        data-part="retry"
        disabled={loading}
        aria-busy={loading || undefined}
        onClick={retry}
        className={RETRY}
      >
        {loading ? t('retrying') : retryLabel ?? t('retry')}
      </button>
      <div data-part="status" ref={statusRef} tabIndex={-1} role="status" aria-live="polite" className="min-h-[var(--space-2)] text-caption text-text-muted outline-none">
        {loading ? t('retrying') : ''}
      </div>
    </div>
  );
});
