/** Content wrapper primitive: page content width, padding and optional heading/description block. */
import { forwardRef, type HTMLAttributes } from 'react';
import { useTranslator } from '../messages';

export type ContentWrapperSize = 'sm' | 'md' | 'lg' | 'full';
export type ContentWrapperPadding = 'none' | 'sm' | 'md' | 'lg';

export interface ContentWrapperProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  size?: ContentWrapperSize;
  padding?: ContentWrapperPadding;
  heading?: string;
  description?: string;
}

const SIZE: Record<ContentWrapperSize, string> = {
  sm: 'max-w-[var(--component-content-width-sm)]',
  md: 'max-w-[var(--component-content-width-md)]',
  lg: 'max-w-[var(--component-content-width-lg)]',
  full: 'max-w-full',
};
const PADDING: Record<ContentWrapperPadding, string> = {
  none: 'p-0',
  sm: 'p-[var(--space-2)]',
  md: 'p-[var(--space-4)]',
  lg: 'p-[var(--space-6)]',
};

/**
 * §NAV-07 — the shared ContentWrapper primitive: a centred content column with token-driven max width and
 * padding, an optional heading/description header, and a body that renders the page content.
 */
export const ContentWrapper = forwardRef<HTMLDivElement, ContentWrapperProps>(function ContentWrapper(
  { size = 'md', padding = 'md', heading, description, className, children, ...rest },
  ref,
) {
  const t = useTranslator('content-wrapper');
  const hasHeader = heading != null || description != null;

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="content-wrapper"
      data-part="root"
      role="region"
      aria-label={(rest['aria-label'] as string | undefined) ?? heading ?? t('label')}
      className={['block w-full min-w-0', className].filter(Boolean).join(' ')}
    >
      <div className={['mx-auto flex w-full min-w-0 flex-col gap-[var(--space-4)]', SIZE[size], PADDING[padding]].join(' ')}>
        <div data-part="header" hidden={!hasHeader} className="flex flex-col gap-[var(--space-1)]">
          <h2 data-part="title" className="min-w-0 break-words text-heading font-semibold text-text-heading">
            {heading ?? ''}
          </h2>
          <span data-part="caption" hidden={description == null} className="min-w-0 text-body text-text-muted">
            {description ?? ''}
          </span>
        </div>
        <div data-part="body" className="min-w-0 w-full">
          {children}
        </div>
      </div>
    </div>
  );
});
