/** DragHandle: reusable grip affordance for pointer and keyboard reordering. */
import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { translatorFor } from '../messages';

export interface DragHandleProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** Accessible name for the grip; defaults to the messages catalogue. */
  label?: string | null;
  disabled?: boolean;
}

const ROOT =
  'inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 cursor-grab items-center justify-center rounded-[var(--radius-sm)] border-0 bg-transparent p-2 text-text-muted ' +
  'hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default ' +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] aria-disabled:cursor-not-allowed aria-disabled:opacity-[var(--opacity-disabled)]';

export const DragHandle = forwardRef<HTMLButtonElement, DragHandleProps>(function DragHandle(
  { label, disabled = false, className, ...rest },
  ref,
) {
  const t = translatorFor('drag-handle');
  const declared = rest as { 'data-part'?: string; 'data-ui'?: string };
  return (
    <button
      {...rest}
      ref={ref}
      type={rest.type ?? 'button'}
      disabled={disabled}
      role="button"
      aria-label={rest['aria-label'] ?? (label ?? t('dragHandle'))}
      aria-disabled={disabled || undefined}
      data-ui={declared['data-ui'] ?? 'drag-handle'}
      data-part={declared['data-part'] ?? 'root'}
      data-state={disabled ? 'disabled' : undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <span data-part="icon" aria-hidden="true" className="inline-flex size-[var(--icon-size-sm)] shrink-0 items-center justify-center">
        <svg viewBox="0 0 16 16" width="100%" height="100%" fill="currentColor" aria-hidden="true" focusable="false">
          <circle cx="5" cy="3" r="1.4" />
          <circle cx="11" cy="3" r="1.4" />
          <circle cx="5" cy="8" r="1.4" />
          <circle cx="11" cy="8" r="1.4" />
          <circle cx="5" cy="13" r="1.4" />
          <circle cx="11" cy="13" r="1.4" />
        </svg>
      </span>
    </button>
  );
});
