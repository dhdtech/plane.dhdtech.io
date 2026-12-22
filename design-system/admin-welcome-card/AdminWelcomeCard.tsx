/** Non-modal dismissible welcome card that never traps focus. */
import { forwardRef, useId, useState, type HTMLAttributes } from 'react';
import { X } from 'lucide-react';
import { translatorFor } from '../messages';

export interface AdminWelcomeCardProps extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'children'> {
  title: string;
  description?: string | null;
  dismissible?: boolean;
  dismissLabel?: string | null;
  onDismiss?: () => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const CLOSE =
  `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 items-center justify-center ` +
  `rounded-md border border-transparent text-text-body hover:bg-surface-hover ${FOCUS}`;

export const AdminWelcomeCard = forwardRef<HTMLElement, AdminWelcomeCardProps>(function AdminWelcomeCard(
  { title, description = null, dismissible = false, dismissLabel = null, onDismiss, className, ...rest },
  ref,
) {
  const t = translatorFor('admin-welcome-card');
  const titleId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <section
      {...rest}
      ref={ref}
      role="region"
      aria-labelledby={titleId}
      data-ui="admin-welcome-card"
      data-part="root"
      className={[
        'flex w-full min-w-0 items-start gap-[var(--space-3)] rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-[var(--space-4)] text-text-body',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-[var(--space-1)]">
        <h2 data-part="title" id={titleId} className="m-0 break-words text-heading font-semibold">
          {title}
        </h2>
        <p data-part="description" hidden={!description} className="m-0 break-words text-body text-text-muted">
          {description}
        </p>
      </div>
      {dismissible ? (
        <button
          type="button"
          data-part="close"
          aria-label={dismissLabel ?? t('dismiss')}
          onClick={() => {
            setDismissed(true);
            onDismiss?.();
          }}
          className={CLOSE}
        >
          <X aria-hidden="true" focusable="false" className="size-[var(--icon-size-md)]" />
        </button>
      ) : null}
    </section>
  );
});
