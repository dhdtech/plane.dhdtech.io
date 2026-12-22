/** Shared auth page shell: brand/header, title, card content slot and footer, mobile-reflow safe. */
import { forwardRef, useId, type HTMLAttributes, type ReactNode } from 'react';
import { useTranslator } from '../messages';

export interface AuthScreenShellProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: string | null;
  description?: string | null;
  /** Brand name or logo surface rendered in the header slot. */
  brand?: ReactNode;
  /** Footer content (links, legal copy). */
  footer?: ReactNode;
  children?: ReactNode;
}

const ROOT = 'flex min-h-full w-full max-w-full flex-col items-center gap-6 px-4 py-8 text-text-body';
const SHELL = 'flex w-full min-w-0 max-w-[var(--size-widget-max)] flex-col gap-6';
const HEADER = 'flex w-full min-w-0 flex-col gap-2';
const BRAND = 'flex min-h-[var(--component-field-height)] w-full min-w-0 items-center gap-2 text-body font-medium text-text-heading';
const TITLE = 'm-0 text-heading text-text-heading';
const DESC = 'm-0 text-caption text-text-muted';
const CARD = 'flex w-full min-w-0 flex-col gap-4 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-4 shadow-sm sm:p-6';
const FOOTER = 'flex w-full min-w-0 flex-wrap items-center justify-center gap-2 text-caption text-text-muted';

export const AuthScreenShell = forwardRef<HTMLDivElement, AuthScreenShellProps>(function AuthScreenShell(
  { title = null, description = null, brand = null, footer = null, children = null, className, ...rest },
  ref,
) {
  const t = useTranslator('auth-screen-shell');
  const titleId = useId().replace(/[^a-zA-Z0-9_-]/g, '') + '-title';
  return (
    <div
      {...rest}
      ref={ref}
      data-ui="auth-screen-shell"
      data-part="root"
      role="region"
      aria-labelledby={titleId}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <div className={SHELL}>
        <div data-part="header" className={HEADER}>
          <div data-part="brand" className={BRAND}>{brand ?? t('brand')}</div>
          <h1 id={titleId} data-part="title" className={TITLE}>{title ?? t('title')}</h1>
          <p data-part="description" className={DESC}>{description ?? t('description')}</p>
        </div>
        <div data-part="card" className={CARD}>{children}</div>
        <div data-part="footer" className={FOOTER}>{footer ?? t('footer')}</div>
      </div>
    </div>
  );
});
