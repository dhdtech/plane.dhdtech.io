/** Authentication method card reflecting host-provided state without inferring authorization. */
import { forwardRef, useId, type HTMLAttributes, type ReactNode } from 'react';
import { Lock } from 'lucide-react';
import { translatorFor } from '../messages';

export interface AuthMethodCardProps extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'children'> {
  name: string;
  description?: string | null;
  icon?: ReactNode;
  configured?: boolean;
  unconfigured?: boolean;
  unavailable?: boolean;
  disabled?: boolean;
  enabled?: boolean;
  editLabel?: string | null;
  configureLabel?: string | null;
  onEnabledChange?: (enabled: boolean) => void;
  onConfigure?: (name: string) => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const ACTION =
  `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-center rounded-md ` +
  `border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 text-body text-text-body hover:bg-surface-hover ${FOCUS} ` +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const SWITCH =
  `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-center rounded-md ` +
  `border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-body text-text-body ${FOCUS} ` +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';

export const AuthMethodCard = forwardRef<HTMLElement, AuthMethodCardProps>(function AuthMethodCard(
  {
    name,
    description = null,
    icon = null,
    configured = false,
    unconfigured = false,
    unavailable = false,
    disabled = false,
    enabled = false,
    editLabel = null,
    configureLabel = null,
    onEnabledChange,
    onConfigure,
    className,
    ...rest
  },
  ref,
) {
  const t = translatorFor('auth-method-card');
  const titleId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const statusState = disabled ? 'disabled' : unavailable ? 'unavailable' : unconfigured ? 'unconfigured' : configured ? 'configured' : 'unconfigured';
  const operable = statusState === 'configured';
  const toggled = operable && enabled;
  const locked = statusState === 'unavailable' || statusState === 'disabled';
  const statusText =
    statusState === 'configured'
      ? t('configured')
      : statusState === 'unavailable'
        ? t('unavailable')
        : statusState === 'disabled'
          ? t('disabled')
          : t('notConfigured');
  const actionText = statusState === 'configured' ? editLabel ?? t('edit') : configureLabel ?? t('configure');

  return (
    <article
      {...rest}
      ref={ref}
      role="region"
      aria-labelledby={titleId}
      data-ui="auth-method-card"
      data-part="root"
      data-state={statusState}
      className={[
        'flex w-full min-w-0 flex-col gap-[var(--space-3)] rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-[var(--space-4)] text-text-body',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex min-w-0 items-start gap-[var(--space-3)]">
        <span
          data-part="icon"
          aria-hidden="true"
          className="inline-flex size-[var(--icon-size-lg)] shrink-0 items-center justify-center text-text-muted"
        >
          {icon ?? <Lock focusable="false" className="size-full" />}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-[var(--space-1)]">
          <h3 data-part="title" id={titleId} className="m-0 break-words text-heading font-semibold">
            {name}
          </h3>
          <p data-part="description" hidden={!description} className="m-0 break-words text-body text-text-muted">
            {description}
          </p>
        </div>
      </div>
      <div data-part="actions" className="flex min-w-0 flex-wrap items-center justify-between gap-[var(--space-2)]">
        <span data-part="status" className="min-w-0 break-words text-caption text-text-muted">
          {statusText}
        </span>
        <div className="flex min-w-0 flex-wrap items-center gap-[var(--space-2)]">
          <button
            type="button"
            data-part="toggle"
            role="switch"
            aria-checked={toggled}
            aria-label={toggled ? t('disableToggle', { name }) : t('enableToggle', { name })}
            disabled={!operable}
            onClick={() => {
              if (!operable) return;
              onEnabledChange?.(!toggled);
            }}
            className={SWITCH}
          >
            <span className="whitespace-nowrap text-caption text-text-muted">{toggled ? t('on') : t('off')}</span>
          </button>
          <button
            type="button"
            data-part="action"
            disabled={locked}
            onClick={() => {
              if (locked) return;
              onConfigure?.(name);
            }}
            className={ACTION}
          >
            <span className="whitespace-nowrap">{actionText}</span>
          </button>
        </div>
      </div>
    </article>
  );
});
