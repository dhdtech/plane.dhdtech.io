/** Host-provided auth banner: info, warning and error tones, announcement and dismissal with focus return. */
import { forwardRef, useEffect, useId, useRef, useState, type HTMLAttributes } from 'react';
import { X } from 'lucide-react';
import { translatorFor } from '../messages';

export type AdminAuthBannerTone = 'info' | 'warning' | 'error';

export interface AdminAuthBannerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onDismiss'> {
  tone?: AdminAuthBannerTone;
  title?: string | null;
  message: string;
  dismissible?: boolean;
  onDismiss?: () => void;
  nextFocusId?: string | null;
  dismissLabel?: string | null;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';

const EDGE: Record<AdminAuthBannerTone, string> = {
  info: 'border-s-info',
  warning: 'border-s-warning',
  error: 'border-s-error',
};

/**
 * The next focusable control after a removed node, so dismissal returns focus to the next logical control.
 * @param node - Banner root about to be removed.
 * @returns The next focusable element when one exists.
 */
function nextFocusableAfter(node: HTMLElement | null): HTMLElement | null {
  if (!node) return null;
  const selector = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const all = Array.from(document.querySelectorAll<HTMLElement>(selector));
  const next = all.find((el) => node.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
  if (next) return next;
  return all.find((el) => !node.contains(el)) ?? null;
}

export const AdminAuthBanner = forwardRef<HTMLDivElement, AdminAuthBannerProps>(function AdminAuthBanner(
  { tone = 'info', title = null, message, dismissible = false, onDismiss, nextFocusId = null, dismissLabel = null, className, ...rest },
  ref,
) {
  const t = translatorFor('admin-auth-banner');
  const titleId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const nextRef = useRef<HTMLElement | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const urgent = tone === 'error';

  useEffect(() => {
    if (!dismissed) return;
    nextRef.current?.focus({ preventScroll: true });
  }, [dismissed]);

  if (dismissed) return null;

  const dismiss = () => {
    nextRef.current = nextFocusId ? document.getElementById(nextFocusId) : nextFocusableAfter(rootRef.current);
    setDismissed(true);
    onDismiss?.();
  };

  const mergeRef = (node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };

  return (
    <div
      {...rest}
      ref={mergeRef}
      role={urgent ? 'alert' : 'status'}
      aria-live={urgent ? undefined : 'polite'}
      aria-labelledby={title ? titleId : undefined}
      data-ui="admin-auth-banner"
      data-part="root"
      data-tone={tone}
      className={[
        'flex w-full min-w-0 items-start gap-[var(--space-3)] rounded-md border-[length:var(--border-width-hairline)] border-border-default',
        'border-s-[length:var(--border-width-heavy)] bg-surface-default p-[var(--space-3)] text-text-body',
        EDGE[tone] ?? EDGE.info,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-[var(--space-1)]">
        <p data-part="title" id={titleId} hidden={!title} className="m-0 break-words text-body font-semibold">
          {title}
        </p>
        <p data-part="message" className="m-0 break-words text-body">
          {message}
        </p>
      </div>
      {dismissible ? (
        <button
          type="button"
          data-part="close"
          aria-label={dismissLabel ?? t('dismiss')}
          onClick={dismiss}
          className={
            `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 items-center justify-center rounded-md ` +
            `border border-transparent text-text-body hover:bg-surface-hover ${FOCUS}`
          }
        >
          <X aria-hidden="true" focusable="false" className="size-[var(--icon-size-md)]" />
        </button>
      ) : null}
    </div>
  );
});
