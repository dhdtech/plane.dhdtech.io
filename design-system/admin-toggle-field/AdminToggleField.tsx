/** Form-bound toggle field with label, description, error and required contract. */
import { forwardRef, useId, useState, type HTMLAttributes } from 'react';
import { translatorFor } from '../messages';

export interface AdminToggleFieldProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'children'> {
  value?: boolean | null;
  label?: string | null;
  description?: string | null;
  error?: string | null;
  required?: boolean;
  disabled?: boolean;
  onChange?: (value: boolean) => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const CONTROL =
  `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 items-center gap-[var(--space-2)] ` +
  `rounded-full border border-transparent px-1 text-body text-text-body ${FOCUS} disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]`;
const HELP = 'm-0 block w-full max-w-full break-words text-caption text-text-muted';
const ERROR = 'm-0 block w-full max-w-full break-words text-caption text-error';

export const AdminToggleField = forwardRef<HTMLDivElement, AdminToggleFieldProps>(function AdminToggleField(
  { value = null, label = null, description = null, error = null, required = false, disabled = false, onChange, className, ...rest },
  ref,
) {
  const t = translatorFor('admin-toggle-field');
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const controlId = `${baseId}-control`;
  const labelId = `${baseId}-label`;
  const descId = `${baseId}-description`;
  const errorId = `${baseId}-error`;
  const controlled = value !== null && value !== undefined;
  const [inner, setInner] = useState(false);
  const checked = controlled ? Boolean(value) : inner;
  const states = [disabled ? 'disabled' : '', error ? 'error' : ''].filter(Boolean).join(' ');
  const describedBy = [description ? descId : '', error ? errorId : ''].filter(Boolean).join(' ') || undefined;

  const toggle = () => {
    const next = !checked;
    if (!controlled) setInner(next);
    onChange?.(next);
  };

  return (
    <div
      {...rest}
      ref={ref}
      role="group"
      aria-labelledby={labelId}
      data-ui="admin-toggle-field"
      data-part="root"
      data-state={states || undefined}
      className={['flex w-full min-w-0 max-w-full flex-col gap-1 text-text-body', className].filter(Boolean).join(' ')}
    >
      <div className="flex min-w-0 items-center justify-between gap-[var(--space-2)]">
        <span data-part="label" id={labelId} className="min-w-0 break-words text-caption font-medium text-text-heading">
          {label}
          {required ? (
            <span aria-hidden="true" className="ms-1 text-error">
              *
            </span>
          ) : null}
        </span>
        <button
          type="button"
          id={controlId}
          data-part="control"
          role="switch"
          aria-checked={checked}
          aria-labelledby={labelId}
          aria-required={required || undefined}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          disabled={disabled}
          onClick={toggle}
          className={CONTROL}
        >
          <span aria-hidden="true" className="text-caption text-text-muted">
            {checked ? t('on') : t('off')}
          </span>
          <span
            aria-hidden="true"
            className={[
              'relative inline-flex h-[var(--size-6)] w-[var(--size-10)] items-center rounded-full border-[length:var(--border-width-hairline)]',
              checked ? 'border-transparent bg-surface-brand' : 'border-border-control bg-surface-sunken',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <span
              className={[
                'absolute top-1/2 size-[var(--icon-size-sm)] -translate-y-1/2 rounded-full bg-surface-raised shadow-sm',
                checked ? 'end-[var(--border-width-thin)]' : 'start-[var(--border-width-thin)]',
              ].join(' ')}
            />
          </span>
        </button>
      </div>
      <p data-part="description" id={descId} hidden={!description} className={HELP}>
        {description}
      </p>
      <p data-part="error" id={errorId} role={error ? 'alert' : undefined} hidden={!error} className={ERROR}>
        {error}
      </p>
    </div>
  );
});
