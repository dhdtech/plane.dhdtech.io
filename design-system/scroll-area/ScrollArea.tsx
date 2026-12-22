/** ScrollArea: focusable scroll viewport with orientation, scroll type and size controls. */
import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';

export type ScrollAreaOrientation = 'vertical' | 'horizontal' | 'both';
export type ScrollAreaType = 'always' | 'scroll' | 'hover';
export type ScrollAreaSize = 'sm' | 'md' | 'lg';

export interface ScrollAreaProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  orientation?: ScrollAreaOrientation;
  scrollType?: ScrollAreaType;
  size?: ScrollAreaSize;
  /** Accessible name for the focusable scroll region. */
  'aria-label'?: string;
  children?: ReactNode;
}

const ORIENTATION: Record<ScrollAreaOrientation, string> = {
  vertical: 'overflow-y-auto overflow-x-hidden touch-pan-y',
  horizontal: 'overflow-x-auto overflow-y-hidden touch-pan-x',
  both: 'overflow-auto',
};

const SIZE: Record<ScrollAreaSize, string> = {
  sm: 'max-h-[var(--size-40,10rem)]',
  md: 'max-h-[var(--size-96,24rem)]',
  lg: 'max-h-[var(--size-160,40rem)]',
};

const SCROLL_TYPE: Record<ScrollAreaType, string> = {
  always: '[scrollbar-gutter:stable]',
  scroll: '',
  hover: '[scrollbar-width:none] hover:[scrollbar-width:auto]',
};

const ROOT = 'relative w-full rounded-[var(--radius-md)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-default';

const VIEWPORT =
  'h-full w-full overscroll-contain rounded-[inherit] p-2 focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default [webkit-overflow-scrolling:touch]';

export const ScrollArea = forwardRef<HTMLDivElement, ScrollAreaProps>(function ScrollArea(
  { orientation = 'vertical', scrollType = 'scroll', size = 'md', className, children, 'aria-label': ariaLabel, ...rest },
  ref,
) {
  return (
    <div
      {...rest}
      ref={ref}
      data-ui="scroll-area"
      data-part="root"
      data-orientation={orientation}
      data-scroll-type={scrollType}
      data-size={size}
      className={[ROOT, 'w-full', className].filter(Boolean).join(' ')}
    >
      <div
        data-part="viewport"
        tabIndex={0}
        role="region"
        aria-label={ariaLabel}
        className={[VIEWPORT, ORIENTATION[orientation] ?? ORIENTATION.vertical, SIZE[size] ?? SIZE.md, SCROLL_TYPE[scrollType] ?? SCROLL_TYPE.scroll]
          .filter(Boolean)
          .join(' ')}
      >
        {children}
      </div>
    </div>
  );
});
