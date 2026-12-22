/** Admin card layout with header, description, content and an optional actions region. */
import { forwardRef, useId, type HTMLAttributes, type ReactNode } from 'react';

export interface AdminCardProps extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'children'> {
  title: string;
  description?: string | null;
  actions?: ReactNode;
  children?: ReactNode;
}

export const AdminCard = forwardRef<HTMLElement, AdminCardProps>(function AdminCard(
  { title, description = null, actions = null, children, className, ...rest },
  ref,
) {
  const titleId = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <article
      {...rest}
      ref={ref}
      role="region"
      aria-labelledby={titleId}
      data-ui="admin-card"
      data-part="root"
      className={[
        'flex w-full min-w-0 flex-col gap-[var(--space-3)] rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-[var(--space-4)] text-text-body',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div data-part="header" className="flex min-w-0 flex-wrap items-start justify-between gap-[var(--space-3)]">
        <div className="flex min-w-0 flex-1 flex-col gap-[var(--space-1)]">
          <h2 data-part="title" id={titleId} className="m-0 break-words text-heading font-semibold">
            {title}
          </h2>
          <p data-part="description" hidden={!description} className="m-0 break-words text-body text-text-muted">
            {description}
          </p>
        </div>
        {actions ? (
          <div data-part="actions" className="flex min-w-0 flex-wrap items-center gap-[var(--space-2)]">
            {actions}
          </div>
        ) : null}
      </div>
      <div data-part="content" className="flex min-w-0 flex-col gap-[var(--space-2)]">
        {children}
      </div>
    </article>
  );
});
