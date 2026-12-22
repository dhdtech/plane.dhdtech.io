/** Tag: metadata label with outlined or filled surface, semantic tones and ordered sizes. */
import { forwardRef, type HTMLAttributes } from 'react';

export type TagVariant = 'outlined' | 'filled';
export type TagTone = 'neutral' | 'primary' | 'success' | 'warning' | 'error' | 'info' | 'brand';
export type TagSize = 'sm' | 'base' | 'lg' | 'xl';

export interface TagProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  variant?: TagVariant;
  tone?: TagTone;
  size?: TagSize;
  label?: string;
}

const FILLED: Record<TagTone, string> = {
  neutral: 'bg-surface-hover text-text-body border-transparent',
  primary: 'bg-surface-brand text-text-on-brand border-transparent',
  success: 'bg-success text-text-inverse border-transparent',
  warning: 'bg-warning text-text-inverse border-transparent',
  error: 'bg-error text-text-inverse border-transparent',
  info: 'bg-info text-text-inverse border-transparent',
  brand: 'bg-brand-500 text-text-inverse border-transparent',
};

const OUTLINED: Record<TagTone, string> = {
  neutral: 'bg-transparent text-text-body border-border-default',
  primary: 'bg-transparent text-text-link border-surface-brand',
  success: 'bg-transparent text-success border-success',
  warning: 'bg-transparent text-warning border-warning',
  error: 'bg-transparent text-error border-error',
  info: 'bg-transparent text-info border-info',
  brand: 'bg-transparent text-brand-600 border-brand-500',
};

const SIZE: Record<TagSize, string> = {
  sm: 'min-h-5 px-1.5 text-caption',
  base: 'min-h-6 px-2 text-caption',
  lg: 'min-h-7 px-2.5 text-body',
  xl: 'min-h-8 px-3 text-body',
};

const ROOT =
  'inline-flex select-none items-center justify-center gap-1 whitespace-nowrap border-[length:var(--border-width-hairline)] rounded-[var(--radius-sm)] font-medium leading-none';

export const Tag = forwardRef<HTMLSpanElement, TagProps>(function Tag(
  { variant = 'outlined', tone = 'neutral', size = 'base', label, className, ...rest },
  ref,
) {
  const paint = variant === 'filled' ? FILLED[tone] ?? FILLED.neutral : OUTLINED[tone] ?? OUTLINED.neutral;
  return (
    <span
      {...rest}
      ref={ref}
      role="status"
      data-ui="tag"
      data-part="root"
      data-variant={variant}
      data-tone={tone}
      data-size={size}
      className={[ROOT, paint, SIZE[size] ?? SIZE.base, className].filter(Boolean).join(' ')}
    >
      <span data-part="label" className="whitespace-nowrap">{label}</span>
    </span>
  );
});
