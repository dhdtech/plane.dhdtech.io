/** Row layout primitive: a horizontal flex group with token-driven gap, alignment and wrapping. */
import { forwardRef, type HTMLAttributes } from 'react';

export type RowGap = 'sm' | 'md' | 'lg';
export type RowAlign = 'start' | 'center' | 'end' | 'stretch';
export type RowJustify = 'start' | 'center' | 'between' | 'end';

export interface RowProps extends HTMLAttributes<HTMLDivElement> {
  gap?: RowGap;
  align?: RowAlign;
  justify?: RowJustify;
  wrap?: boolean;
}

const GAP: Record<RowGap, string> = {
  sm: 'gap-[var(--space-2)]',
  md: 'gap-[var(--space-3)]',
  lg: 'gap-[var(--space-4)]',
};
const ALIGN: Record<RowAlign, string> = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  stretch: 'items-stretch',
};
const JUSTIFY: Record<RowJustify, string> = {
  start: 'justify-start',
  center: 'justify-center',
  between: 'justify-between',
  end: 'justify-end',
};

/**
 * §NAV-07 — the shared Row layout primitive: a horizontal group with token-driven gap and alignment.
 * Content composes as children; the root forwards unknown props.
 */
export const Row = forwardRef<HTMLDivElement, RowProps>(function Row(
  { gap = 'md', align = 'center', justify = 'start', wrap = false, className, children, ...rest },
  ref,
) {
  return (
    <div
      {...rest}
      ref={ref}
      data-ui="row"
      data-part="root"
      role="group"
      className={['flex w-full min-w-0', GAP[gap], ALIGN[align], JUSTIFY[justify], wrap ? 'flex-wrap' : 'flex-nowrap', className]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </div>
  );
});
