/**
 * IconFont: renders a glyph from the declared icon font family, its size scale and its fallback family.
 */
import { forwardRef, type HTMLAttributes } from 'react';

export type IconFontSize = 'sm' | 'md' | 'lg';

export interface IconFontProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** The icon-font ligature or glyph name to render. */
  name: string;
  /** One step of the icon font size scale. */
  size?: IconFontSize;
  /** The accessible name; unset, the glyph is decorative. */
  label?: string | null;
  /** Declared fallback text rendered with the fallback font family at the same size. */
  fallback?: string | null;
}

const SIZE_CLASS: Record<IconFontSize, string> = {
  sm: 'text-icon-sm',
  md: 'text-icon-md',
  lg: 'text-icon-lg',
};

const ROOT = 'inline-flex items-center gap-1 align-middle text-text-body';
const GLYPH = 'font-icon inline-block whitespace-nowrap leading-none';
const FALLBACK = 'font-icon-fallback inline-block whitespace-nowrap leading-none text-text-muted';

export const IconFont = forwardRef<HTMLSpanElement, IconFontProps>(function IconFont(
  { name, size = 'md', label = null, fallback = null, className, ...rest },
  ref,
) {
  const sizeClass = SIZE_CLASS[size] ?? SIZE_CLASS.md;
  const named = typeof label === 'string' && label.length > 0;
  return (
    <span
      {...rest}
      ref={ref}
      role="img"
      aria-label={named ? label : undefined}
      aria-hidden={named ? undefined : true}
      data-ui="icon-font"
      data-part="root"
      data-size={size}
      className={[ROOT, sizeClass, className].filter(Boolean).join(' ')}
    >
      <span data-part="glyph" className={`${GLYPH} ${sizeClass}`}>
        {name}
      </span>
      <span data-part="fallback" hidden={fallback === null || fallback === ''} className={`${FALLBACK} ${sizeClass}`}>
        {fallback}
      </span>
    </span>
  );
});
