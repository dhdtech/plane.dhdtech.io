/** Brand lockup loading indicator with a busy status and a stable layout. */
import { forwardRef, type HTMLAttributes } from 'react';
import { Logo } from '../logo/Logo';
import { translatorFor } from '../messages';

export interface AdminLoadingMarkProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
  brandLabel?: string | null;
  label?: string | null;
  loading?: boolean;
}

export const AdminLoadingMark = forwardRef<HTMLDivElement, AdminLoadingMarkProps>(function AdminLoadingMark(
  { brandLabel = null, label = null, loading = true, className, ...rest },
  ref,
) {
  const t = translatorFor('admin-loading-mark');
  return (
    <div
      {...rest}
      ref={ref}
      role="status"
      aria-live="polite"
      aria-busy={loading || undefined}
      data-ui="admin-loading-mark"
      data-part="root"
      data-state={loading ? 'loading' : undefined}
      className={[
        'inline-flex w-fit max-w-full items-center gap-[var(--space-3)] text-text-body',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div data-part="brand" className="flex min-w-0 items-center">
        <Logo variant="full" size="md" alt={brandLabel ?? t('brand')} />
      </div>
      <span
        data-part="indicator"
        aria-hidden="true"
        className={[
          'inline-block size-[var(--icon-size-md)] shrink-0 rounded-full border-[length:var(--border-width-thin)] border-current border-t-transparent',
          loading ? 'motion-safe:animate-spin' : 'hidden',
        ]
          .filter(Boolean)
          .join(' ')}
      />
      <span data-part="label" className="min-w-0 break-words text-body text-text-muted">
        {label ?? t('loading')}
      </span>
    </div>
  );
});
