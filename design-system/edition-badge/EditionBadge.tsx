/** Edition and upgrade badge pattern for free, pro, business and enterprise workspaces. */
import { forwardRef, useMemo, type HTMLAttributes } from 'react';
import { Button } from '../button/Button';
import { translatorFor } from '../messages';

export interface EditionBadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  edition?: 'free' | 'pro' | 'business' | 'enterprise';
  upgrade?: boolean;
  label?: string | null;
  onUpgrade?: () => void;
}

const ROOT =
  'inline-flex min-h-[var(--component-badge-size)] max-w-full items-center gap-2 rounded-[var(--component-badge-radius)] border-[length:var(--border-width-hairline)] px-2 text-badge font-semibold uppercase tracking-[0.05em]';
const FREE = 'border-border-default bg-surface-sunken text-text-body';
const PAID =
  'border-[color:color-mix(in_srgb,var(--color-surface-brand)_40%,transparent)] bg-[color:color-mix(in_srgb,var(--color-surface-brand)_12%,var(--color-surface-raised))] text-text-heading';
const LABEL = 'whitespace-nowrap';
const ACTION =
  'min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer rounded-[var(--component-badge-radius)] px-2 text-caption text-text-link underline underline-offset-[0.2em] focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring';
const EDITION_KEY: Record<string, string> = {
  free: 'editionFree',
  pro: 'editionPro',
  business: 'editionBusiness',
  enterprise: 'editionEnterprise',
};

export const EditionBadge = forwardRef<HTMLSpanElement, EditionBadgeProps>(function EditionBadge(
  { edition = 'free', upgrade = false, label = null, onUpgrade, className, ...rest },
  ref,
) {
  const t = useMemo(() => translatorFor('edition-badge'), []);
  const editionLabel = label ?? t(EDITION_KEY[edition] ?? 'editionFree');

  return (
    <span
      {...rest}
      ref={ref}
      data-ui="edition-badge"
      data-part="root"
      data-edition={edition}
      role="group"
      aria-label={editionLabel}
      className={[ROOT, edition === 'free' ? FREE : PAID, className].filter(Boolean).join(' ')}
    >
      <span data-part="label" className={LABEL}>
        {editionLabel}
      </span>
      {upgrade ? (
        <Button bare data-part="action" className={ACTION} onActivate={() => onUpgrade?.()}>
          {t('upgrade')}
        </Button>
      ) : null}
    </span>
  );
});
