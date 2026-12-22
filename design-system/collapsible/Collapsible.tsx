/** Collapsible: standalone controlled or uncontrolled disclosure with a labelled region and keyboard toggle. */
import { forwardRef, useId, useState, type HTMLAttributes, type ReactNode } from 'react';

export interface CollapsibleProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'title' | 'onToggle'> {
  /** Controlled open state; when set the host owns it. */
  isOpen?: boolean;
  /** Uncontrolled initial open state. */
  defaultOpen?: boolean;
  disabled?: boolean;
  /** Trigger content; falls back to label copy. */
  trigger?: ReactNode;
  label?: string | null;
  children?: ReactNode;
  onToggle?: (open: boolean) => void;
}

const ROOT = 'flex w-full flex-col gap-1';
const TRIGGER =
  'inline-flex min-h-[var(--component-field-height)] w-full items-center justify-between gap-2 rounded-[var(--radius-md)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 py-2 text-start text-body font-medium text-text-heading ' +
  'hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default ' +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const CONTENT = 'w-full text-body text-text-body';

export const Collapsible = forwardRef<HTMLDivElement, CollapsibleProps>(function Collapsible(
  { isOpen, defaultOpen = false, disabled = false, trigger, label, children, onToggle, className, ...rest },
  ref,
) {
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const controlled = typeof isOpen === 'boolean';
  const hostOpen = controlled ? (isOpen as boolean) : ownOpen;
  const open = disabled ? false : hostOpen;
  const triggerId = useId();
  const contentId = useId();
  const toggle = () => {
    if (disabled) return;
    const next = !open;
    if (!controlled) setOwnOpen(next);
    onToggle?.(next);
  };
  const state = [open ? 'open' : 'closed', disabled ? 'disabled' : ''].filter(Boolean).join(' ');
  return (
    <div
      {...rest}
      ref={ref}
      data-ui="collapsible"
      data-part="root"
      data-state={state}
      data-disabled={disabled ? 'true' : undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <button
        id={triggerId}
        type="button"
        data-part="trigger"
        aria-expanded={open}
        aria-controls={contentId}
        disabled={disabled}
        className={TRIGGER}
        onClick={toggle}
      >
        <span className="min-w-0 flex-1 truncate">{trigger ?? label ?? ''}</span>
        <span aria-hidden="true" className={`inline-flex size-[var(--icon-size-sm)] shrink-0 items-center justify-center motion-safe:transition-transform motion-safe:duration-fast ${open ? 'rotate-180' : ''}`}>
          <svg viewBox="0 0 16 16" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" focusable="false">
            <path d="M3 6l5 5 5-5" />
          </svg>
        </span>
      </button>
      <div
        id={contentId}
        data-part="content"
        role="region"
        aria-labelledby={triggerId}
        hidden={!open}
        inert={!open}
        className={CONTENT}
      >
        {children}
      </div>
    </div>
  );
});
