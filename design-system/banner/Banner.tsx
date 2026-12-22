/** Banner: inline message banner with tone, message, action and dismiss slots, including the admin banner mapping. */
import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import { translatorFor } from '../messages';

export type BannerTone = 'success' | 'error' | 'warning' | 'info';
export type BannerVariant = 'default' | 'admin';

export interface BannerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  tone?: BannerTone;
  variant?: BannerVariant;
  message: string;
  actionLabel?: string | null;
  onAction?: () => void;
  dismissible?: boolean;
  onDismiss?: () => void;
}

const TONE: Record<BannerTone, string> = {
  success: 'border-success bg-[color-mix(in_srgb,var(--color-success)_10%,transparent)] text-text-body',
  error: 'border-error bg-[color-mix(in_srgb,var(--color-error)_10%,transparent)] text-text-body',
  warning: 'border-warning bg-[color-mix(in_srgb,var(--color-warning)_10%,transparent)] text-text-body',
  info: 'border-info bg-[color-mix(in_srgb,var(--color-info)_10%,transparent)] text-text-body',
};

const ICON: Record<BannerTone, { glyph: typeof Info; ink: string }> = {
  success: { glyph: CircleCheck, ink: 'text-success' },
  error: { glyph: CircleAlert, ink: 'text-error' },
  warning: { glyph: TriangleAlert, ink: 'text-warning' },
  info: { glyph: Info, ink: 'text-info' },
};

const ROOT =
  'flex w-full flex-wrap items-center gap-2 rounded-[var(--radius-md)] border-[length:var(--border-width-hairline)] p-3 text-body';

const ACTION =
  'inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-center rounded-[var(--radius-md)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 text-body font-medium text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';

export const Banner = forwardRef<HTMLDivElement, BannerProps>(function Banner(
  { tone = 'info', variant = 'default', message, actionLabel, onAction, dismissible = false, onDismiss, className, ...rest },
  ref,
) {
  const t = translatorFor('banner');
  const { glyph: Glyph, ink } = ICON[tone] ?? ICON.info;
  const hasAction = typeof onAction === 'function' || Boolean(actionLabel);
  return (
    <div
      {...rest}
      ref={ref}
      role="status"
      data-ui="banner"
      data-part="root"
      data-tone={tone}
      data-variant={variant}
      className={[ROOT, TONE[tone] ?? TONE.info, className].filter(Boolean).join(' ')}
    >
      <span aria-hidden="true" className={`inline-flex shrink-0 items-center justify-center ${ink}`}>
        <Glyph className="size-[var(--icon-size-md)]" />
      </span>
      <span data-part="message" className="min-w-0 flex-1 text-body text-text-body">{message}</span>
      <button
        type="button"
        data-part="action"
        hidden={!hasAction}
        className={ACTION}
        onClick={() => onAction?.()}
      >
        {actionLabel ?? t('action')}
      </button>
      <button
        type="button"
        data-part="dismiss"
        hidden={!dismissible}
        aria-label={t('dismiss')}
        className={`${ACTION} px-2`}
        onClick={() => onDismiss?.()}
      >
        <span aria-hidden="true">×</span>
      </button>
    </div>
  );
});
