/** Responsive auth container: brand and header before the form, optional banner, light/dark tokens. */
import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { translatorFor } from '../messages';

export interface AdminAuthLayoutProps extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'children'> {
  brandLabel?: string | null;
  title: string;
  description?: string | null;
  banner?: ReactNode;
  children?: ReactNode;
}

export const AdminAuthLayout = forwardRef<HTMLElement, AdminAuthLayoutProps>(function AdminAuthLayout(
  { brandLabel = null, title, description = null, banner = null, children, className, ...rest },
  ref,
) {
  const t = translatorFor('admin-auth-layout');
  return (
    <main
      {...rest}
      ref={ref}
      role="main"
      data-ui="admin-auth-layout"
      data-part="root"
      className={[
        'flex min-h-screen w-full min-w-0 flex-col items-center justify-center gap-[var(--space-5)] bg-surface-default p-[var(--space-4)] text-text-body',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex w-full min-w-0 max-w-[var(--size-message-max)] flex-col gap-[var(--space-4)]">
        <div data-part="brand" className="flex min-w-0 items-center justify-center">
          <span className="min-w-0 break-words text-heading font-semibold">{brandLabel ?? t('brand')}</span>
        </div>
        <header data-part="header" className="flex min-w-0 flex-col gap-[var(--space-1)] text-center">
          <h1 data-part="title" className="m-0 break-words text-heading font-semibold">
            {title}
          </h1>
          <p data-part="description" hidden={!description} className="m-0 break-words text-body text-text-muted">
            {description}
          </p>
        </header>
        {banner ? (
          <div data-part="banner" className="min-w-0">
            {banner}
          </div>
        ) : null}
        <div data-part="content" className="flex min-w-0 flex-col gap-[var(--space-3)]">
          {children}
        </div>
      </div>
    </main>
  );
});
