/** Form-bound select field with label, description, error and required contract. */
import { forwardRef, useEffect, useId, useRef, useState, type HTMLAttributes } from 'react';
import type { Option } from '../types';

export interface AdminSelectFieldProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'children'> {
  value?: string | null;
  options?: Array<Option> | null;
  label?: string | null;
  description?: string | null;
  error?: string | null;
  required?: boolean;
  disabled?: boolean;
  onChange?: (value: string) => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const CONTROL =
  'block min-h-[var(--component-field-height)] w-full min-w-0 max-w-full rounded-md border-[length:var(--border-width-hairline)] ' +
  'border-border-control bg-surface-raised px-3 text-body text-text-body ' +
  'aria-[invalid=true]:border-error disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] ' + FOCUS;
const LABEL = 'flex min-w-0 items-baseline gap-1 text-caption font-medium text-text-heading';
const HELP = 'm-0 block w-full max-w-full break-words text-caption text-text-muted';
const ERROR = 'm-0 block w-full max-w-full break-words text-caption text-error';

export const AdminSelectField = forwardRef<HTMLDivElement, AdminSelectFieldProps>(function AdminSelectField(
  { value = null, options = null, label = null, description = null, error = null, required = false, disabled = false, onChange, className, ...rest },
  ref,
) {
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const controlId = `${baseId}-control`;
  const labelId = `${baseId}-label`;
  const descId = `${baseId}-description`;
  const errorId = `${baseId}-error`;
  const list = options ?? [];
  const controlled = value !== null && value !== undefined;
  const [inner, setInner] = useState(list[0]?.value ?? '');
  const current = controlled ? String(value) : inner;
  const last = useRef<string | null>(null);
  const emit = (next: string) => {
    if (next === last.current) return;
    last.current = next;
    onChange?.(next);
  };
  const emitRef = useRef(emit);
  emitRef.current = emit;
  const controlRef = useRef<HTMLSelectElement | null>(null);

  useEffect(() => {
    const el = controlRef.current;
    if (!el) return;
    const handler = () => emitRef.current(el.value);
    el.addEventListener('change', handler);
    return () => el.removeEventListener('change', handler);
  }, []);

  const states = [disabled ? 'disabled' : '', error ? 'error' : ''].filter(Boolean).join(' ');
  const describedBy = [description ? descId : '', error ? errorId : ''].filter(Boolean).join(' ') || undefined;

  return (
    <div
      {...rest}
      ref={ref}
      role="group"
      aria-labelledby={labelId}
      data-ui="admin-select-field"
      data-part="root"
      data-state={states || undefined}
      className={['flex w-full min-w-0 max-w-full flex-col gap-1 text-text-body', className].filter(Boolean).join(' ')}
    >
      <label data-part="label" id={labelId} htmlFor={controlId} className={label ? LABEL : 'hidden'}>
        <span className="min-w-0 break-words">{label}</span>
        {required ? (
          <span aria-hidden="true" className="shrink-0 text-error">
            *
          </span>
        ) : null}
      </label>
      <select
        ref={controlRef}
        id={controlId}
        data-part="control"
        value={current}
        disabled={disabled}
        required={required}
        aria-required={required || undefined}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        onChange={(event) => {
          const next = event.target.value;
          if (!controlled) setInner(next);
          emit(next);
        }}
        className={CONTROL}
      >
        {list.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
      <p data-part="description" id={descId} hidden={!description} className={HELP}>
        {description}
      </p>
      <p data-part="error" id={errorId} role={error ? 'alert' : undefined} hidden={!error} className={ERROR}>
        {error}
      </p>
    </div>
  );
});
