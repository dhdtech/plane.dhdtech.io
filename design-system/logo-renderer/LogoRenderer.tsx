/** Logo renderer for emoji, icon and color logo kinds. */
import { forwardRef, type HTMLAttributes } from 'react';
import { Icon } from '../icon/Icon';

export interface LogoRendererProps extends Omit<HTMLAttributes<HTMLDivElement>, 'color'> {
  kind?: 'emoji' | 'icon' | 'color';
  emoji?: string | null;
  icon?: string | null;
  color?: string | null;
  label?: string | null;
  size?: 'sm' | 'md' | 'lg';
}

const ROOT = 'inline-flex items-center justify-center align-middle';
const SIZES: Record<string, string> = {
  sm: 'size-[var(--size-6)] text-caption',
  md: 'size-[var(--size-8)] text-body',
  lg: 'size-[var(--size-10)] text-heading',
};
const LOGO = 'inline-flex shrink-0 items-center justify-center rounded-full';

export const LogoRenderer = forwardRef<HTMLDivElement, LogoRendererProps>(function LogoRenderer(
  { kind = 'emoji', emoji = '✅', icon = 'circle', color = 'var(--color-surface-brand)', label = null, size = 'md', className, ...rest },
  ref,
) {
  const name = label ?? (kind === 'emoji' ? emoji ?? 'emoji' : kind === 'icon' ? icon ?? 'icon' : 'color');
  return (
    <div
      {...rest}
      ref={ref}
      data-ui="logo-renderer"
      data-part="root"
      data-kind={kind}
      role="img"
      aria-label={name}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <span
        data-part="logo"
        data-kind={kind}
        className={[LOGO, SIZES[size] ?? SIZES.md].join(' ')}
        style={kind === 'color' ? { backgroundColor: color ?? 'var(--color-surface-brand)' } : undefined}
        aria-hidden="true"
      >
        {kind === 'emoji' ? (emoji ?? '✅') : kind === 'icon' ? <Icon name={icon ?? 'circle'} size={size === 'lg' ? 'lg' : size === 'sm' ? 'sm' : 'md'} aria-hidden="true" /> : null}
      </span>
    </div>
  );
});
