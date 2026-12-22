/** LegacyBadge: compatibility wrapper mapping the 15 legacy Plane badge variants and sizes to Badge. */
import { forwardRef, type HTMLAttributes } from 'react';
import { Badge, type BadgeProps } from '../badge/Badge';
import {
  LEGACY_BADGE_SIZE_MAP,
  LEGACY_BADGE_VARIANT_MAP,
  type LegacyBadgeVariantName,
} from '../badge/legacy';

/** Legacy badge sizes map sm/md/lg/xl -> sm/base/lg/xl. */
export type LegacyBadgeSize = 'sm' | 'md' | 'lg' | 'xl';

export interface LegacyBadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'onChange'> {
  /** One of the 15 legacy badge variant names. */
  variant?: LegacyBadgeVariantName;
  /** Legacy size; md maps to the modern base size. */
  size?: LegacyBadgeSize;
  label?: string;
  disabled?: boolean;
}

export const LegacyBadge = forwardRef<HTMLSpanElement, LegacyBadgeProps>(function LegacyBadge(
  { variant = 'accent-primary', size = 'md', ...rest },
  ref,
) {
  const mapping = LEGACY_BADGE_VARIANT_MAP[variant] ?? LEGACY_BADGE_VARIANT_MAP['primary'];
  const modernSize = LEGACY_BADGE_SIZE_MAP[size] ?? 'base';
  const badgeProps = rest as BadgeProps;
  return (
    <Badge
      {...badgeProps}
      ref={ref}
      data-ui="legacy-badge"
      data-modern-tone={mapping.tone}
      data-modern-variant={mapping.variant}
      data-modern-size={modernSize}
      tone={mapping.tone as BadgeProps['tone']}
      variant={mapping.variant as BadgeProps['variant']}
      size={modernSize as BadgeProps['size']}
    />
  );
});
