/** ControlLink: a link-shaped control with active and disabled states and a safe destination. */
import { forwardRef, type AnchorHTMLAttributes, type MouseEvent } from 'react';

export interface ControlLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'children'> {
  href?: string;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onActivate?: () => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const ROOT = `relative inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer items-center gap-2 rounded-md px-2 text-body text-text-body hover:bg-surface-hover aria-current:bg-surface-selected aria-current:font-medium aria-current:text-text-heading aria-disabled:cursor-not-allowed aria-disabled:[opacity:var(--opacity-disabled)] ${FOCUS}`;

/**
 * Accept only safe destinations: relative paths and http(s)/mailto/tel.
 *
 * @param href - Caller destination.
 * @returns The destination or undefined when rejected.
 */
function safeHref(href: string | undefined): string | undefined {
  if (!href) return undefined;
  if (/^[/#?]/.test(href)) return href;
  try {
    const url = new URL(href);
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol) ? href : undefined;
  } catch {
    return undefined;
  }
}

/**
 * §NAV-07 — ControlLink: the shared link-shaped control. It exposes active and disabled states, accepts
 * only safe destinations, stays keyboard operable, and emits onActivate on activation.
 */
export const ControlLink = forwardRef<HTMLAnchorElement, ControlLinkProps>(function ControlLink(
  { href, label, active = false, disabled = false, onActivate, className, onClick, ...rest },
  ref,
) {
  const safe = disabled ? undefined : safeHref(href);
  const states = [active ? 'active' : null, disabled ? 'disabled' : null].filter(Boolean).join(' ');

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (disabled) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
    onActivate?.();
  };

  return (
    <a
      {...rest}
      href={safe}
      role="link"
      aria-current={active ? 'page' : undefined}
      aria-disabled={disabled ? true : undefined}
      aria-label={rest['aria-label'] ?? label}
      tabIndex={disabled ? -1 : safe ? undefined : 0}
      onClick={handleClick}
      ref={ref}
      data-ui="control-link"
      data-part="root"
      data-state={states || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <span data-part="label" className="min-w-0 truncate">
        {label}
      </span>
      <span
        data-part="indicator"
        aria-hidden="true"
        hidden={!active}
        className="absolute inset-x-2 bottom-0 h-[length:var(--border-width-thin)] bg-surface-brand"
      />
    </a>
  );
});
