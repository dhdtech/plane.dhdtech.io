/**
 * Prose: long-form content styles over the type ramp, headings, captions and prose tokens.
 */
import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';

export type ProseSize = 'sm' | 'base' | 'lg';

export interface ProseProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  /** The prose scale applied to the content. */
  size?: ProseSize;
  children?: ReactNode;
}

const SIZE_CLASS: Record<ProseSize, string> = {
  sm: 'text-prose-sm',
  base: 'text-prose',
  lg: 'text-prose-lg',
};

const ROOT = 'w-full min-w-0 max-w-full text-text-body';
const CHILDREN = [
  '[&_p]:my-3 [&_p]:break-words [&_p]:text-inherit',
  '[&_h1]:mt-6 [&_h1]:mb-3 [&_h1]:font-display [&_h1]:text-heading-1 [&_h1]:text-text-heading',
  'max-sm:[&_h1]:text-heading-1-narrow',
  '[&_h2]:mt-6 [&_h2]:mb-3 [&_h2]:font-display [&_h2]:text-heading-2 [&_h2]:text-text-heading',
  'max-sm:[&_h2]:text-heading-2-narrow',
  '[&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:font-display [&_h3]:text-heading-3 [&_h3]:text-text-heading',
  'max-sm:[&_h3]:text-heading-3-narrow',
  '[&_h4]:mt-4 [&_h4]:mb-2 [&_h4]:font-display [&_h4]:text-heading-4 [&_h4]:text-text-heading',
  'max-sm:[&_h4]:text-heading-4-narrow',
  '[&_h5]:mt-4 [&_h5]:mb-2 [&_h5]:font-display [&_h5]:text-heading-5 [&_h5]:text-text-heading',
  'max-sm:[&_h5]:text-heading-5-narrow',
  '[&_h6]:mt-4 [&_h6]:mb-2 [&_h6]:font-display [&_h6]:text-heading-6 [&_h6]:text-text-heading',
  'max-sm:[&_h6]:text-heading-6-narrow',
  '[&_ul]:my-3 [&_ul]:list-disc [&_ul]:ps-5',
  '[&_ol]:my-3 [&_ol]:list-decimal [&_ol]:ps-5',
  '[&_li]:my-1 [&_li]:break-words',
  '[&_blockquote]:my-4 [&_blockquote]:border-s-[length:var(--border-width-medium)] [&_blockquote]:border-border-selected [&_blockquote]:ps-4 [&_blockquote]:text-text-muted',
  '[&_code]:rounded-sm [&_code]:bg-surface-sunken [&_code]:px-1 [&_code]:py-1 [&_code]:font-mono [&_code]:text-prose-code',
  '[&_pre]:my-4 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-surface-sunken [&_pre]:p-3',
  '[&_pre_code]:bg-transparent [&_pre_code]:p-0',
  '[&_a]:text-text-link [&_a]:underline [&_a]:underline-offset-[var(--component-link-underline-offset)]',
  '[&_strong]:font-semibold [&_strong]:text-text-heading',
  '[&_em]:italic',
  '[&_hr]:my-6 [&_hr]:border-border-default',
  '[&_small]:text-caption-sm [&_small]:text-text-muted',
].join(' ');

export const Prose = forwardRef<HTMLElement, ProseProps>(function Prose(
  { size = 'base', children, className, ...rest },
  ref,
) {
  return (
    <section
      {...rest}
      ref={ref}
      role="article"
      data-ui="prose"
      data-part="root"
      data-size={size}
      className={[ROOT, SIZE_CLASS[size] ?? SIZE_CLASS.base, CHILDREN, className].filter(Boolean).join(' ')}
    >
      {children}
    </section>
  );
});
