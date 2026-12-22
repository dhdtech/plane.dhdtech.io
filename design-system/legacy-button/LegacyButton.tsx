/** LegacyButton: compatibility wrapper mapping legacy Plane button variants and sizes to Button. */
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Button, type ButtonVariant } from '../button/Button';
import type { Slot } from '../types';

/** Legacy button variant names covered by PRIM-02. */
export type LegacyButtonVariant =
  | 'accent-primary'
  | 'outline-primary'
  | 'neutral-primary'
  | 'link-primary'
  | 'link'
  | 'danger'
  | 'accent-danger'
  | 'outline-danger'
  | 'link-danger'
  | 'tertiary-danger';

/** Legacy size names; md maps to modern base. */
export type LegacyButtonSize = 'sm' | 'md' | 'lg' | 'xl';

export interface LegacyButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  variant?: LegacyButtonVariant;
  size?: LegacyButtonSize;
  loading?: boolean;
  disabled?: boolean;
  block?: boolean;
  leadingIcon?: Slot;
  trailingIcon?: Slot;
  onActivate?: () => void;
  children?: ReactNode;
}

const VARIANT_MAP: Record<LegacyButtonVariant, ButtonVariant> = {
  'accent-primary': 'primary',
  'outline-primary': 'outline',
  'neutral-primary': 'secondary',
  'link-primary': 'link',
  'link': 'link',
  'danger': 'error-fill',
  'accent-danger': 'error-outline',
  'outline-danger': 'error-outline',
  'link-danger': 'link',
  'tertiary-danger': 'tertiary',
};

const SIZE_MAP: Record<LegacyButtonSize, string> = {
  sm: 'sm',
  md: 'base',
  lg: 'lg',
  xl: 'xl',
};

export const LegacyButton = forwardRef<HTMLButtonElement, LegacyButtonProps>(function LegacyButton(
  { variant = 'accent-primary', size = 'md', leadingIcon, trailingIcon, ...rest },
  ref,
) {
  const modern = VARIANT_MAP[variant] ?? 'primary';
  const modernSize = SIZE_MAP[size] ?? 'base';
  return (
    <Button
      {...rest}
      ref={ref}
      role="button"
      data-ui="legacy-button"
      data-modern-variant={modern}
      data-modern-size={modernSize}
      variant={modern}
      size={modernSize}
      leadingIcon={leadingIcon}
      trailingIcon={trailingIcon}
    />
  );
});
