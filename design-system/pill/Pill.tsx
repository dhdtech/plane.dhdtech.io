/** Pill: compact status chip with square or circle radius, semantic tones and ordered sizes. */
import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';

export type PillTone = 'default' | 'primary' | 'success' | 'warning' | 'error' | 'info';
export type PillSize = 'xs' | 'sm' | 'base' | 'lg';
export type PillRadius = 'square' | 'circle';

export interface PillProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  tone?: PillTone;
  size?: PillSize;
  radius?: PillRadius;
  label?: string;
  children?: ReactNode;
}

const TONE: Record<PillTone, string> = {
  default: 'bg-surface-hover text-text-body border-border-default',
  primary: 'bg-surface-brand text-text-on-brand border-transparent',
  success: 'bg-[color-mix(in_srgb,var(--color-success)_14%,transparent)] text-success border-success',
  warning: 'bg-[color-mix(in_srgb,var(--color-warning)_14%,transparent)] text-warning border-warning',
  error: 'bg-[color-mix(in_srgb,var(--color-error)_14%,transparent)] text-error border-error',
  info: 'bg-[color-mix(in_srgb,var(--color-info)_14%,transparent)] text-info border-info',
};

const SIZE: Record<PillSize, string> = {
  xs: 'min-h-4 px-1.5 text-[10px]',
  sm: 'min-h-5 px-2 text-caption',
  base: 'min-h-6 px-2.5 text-caption',
  lg: 'min-h-7 px-3 text-body',
};

const RADIUS: Record<PillRadius, string> = {
  square: 'rounded-[var(--radius-sm)]',
  circle: 'rounded-full',
};

const ROOT =
  'inline-flex select-none items-center justify-center gap-1 whitespace-nowrap border-[length:var(--border-width-hairline)] font-medium leading-none';

export const Pill = forwardRef<HTMLSpanElement, PillProps>(function Pill(
  { tone = 'default', size = 'base', radius = 'circle', label, children, className, ...rest },
  ref,
) {
  return (
    <span
      {...rest}
      ref={ref}
      role="status"
      data-ui="pill"
      data-part="root"
      data-tone={tone}
      data-size={size}
      data-radius={radius}
      className={[ROOT, TONE[tone] ?? TONE.default, SIZE[size] ?? SIZE.base, RADIUS[radius] ?? RADIUS.circle, className].filter(Boolean).join(' ')}
    >
      <span data-part="label" className="whitespace-nowrap">{children ?? label}</span>
    </span>
  );
});
