/** Password field with show/hide, text strength level and live announcement. */
import { forwardRef, useEffect, useId, useRef, useState, type HTMLAttributes } from 'react';
import { Eye } from 'lucide-react';
import { translatorFor } from '../messages';

export interface AdminPasswordFieldProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'children'> {
  value?: string | null;
  label?: string | null;
  description?: string | null;
  error?: string | null;
  required?: boolean;
  disabled?: boolean;
  showStrength?: boolean;
  revealable?: boolean;
  onChange?: (value: string) => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const CONTROL =
  'block min-h-[var(--component-field-height)] w-full min-w-0 max-w-full rounded-md border-[length:var(--border-width-hairline)] ' +
  'border-border-control bg-surface-raised px-3 text-body text-text-body placeholder:text-text-muted ' +
  'aria-[invalid=true]:border-error disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] ' + FOCUS;
const LABEL = 'flex min-w-0 items-baseline gap-1 text-caption font-medium text-text-heading';
const HELP = 'm-0 block w-full max-w-full break-words text-caption text-text-muted';
const ERROR = 'm-0 block w-full max-w-full break-words text-caption text-error';
const REVEAL =
  `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 items-center justify-center ` +
  `rounded-md border-[length:var(--border-width-hairline)] border-border-control bg-surface-raised px-2 text-text-body hover:bg-surface-hover ${FOCUS} ` +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';

/**
 * A documented default strength score: length, mixed case, digit and symbol each contribute.
 * @param value - The current password text.
 * @returns Zero when empty; one weak, two fair, three strong.
 */
function passwordLevel(value: string): 0 | 1 | 2 | 3 {
  if (!value) return 0;
  let score = 0;
  if (value.length >= 8) score += 1;
  if (value.length >= 12) score += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;
  if (score <= 2) return 1;
  if (score <= 4) return 2;
  return 3;
}

export const AdminPasswordField = forwardRef<HTMLDivElement, AdminPasswordFieldProps>(function AdminPasswordField(
  {
    value = null,
    label = null,
    description = null,
    error = null,
    required = false,
    disabled = false,
    showStrength = true,
    revealable = true,
    onChange,
    className,
    ...rest
  },
  ref,
) {
  const t = translatorFor('admin-password-field');
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const controlId = `${baseId}-control`;
  const labelId = `${baseId}-label`;
  const descId = `${baseId}-description`;
  const errorId = `${baseId}-error`;
  const controlled = value !== null && value !== undefined;
  const [inner, setInner] = useState('');
  const [show, setShow] = useState(false);
  const text = controlled ? String(value) : inner;
  const lastEmitted = useRef<string | null>(null);
  const emit = (next: string) => {
    if (next === lastEmitted.current) return;
    lastEmitted.current = next;
    onChange?.(next);
  };
  const emitRef = useRef(emit);
  emitRef.current = emit;
  const controlRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const el = controlRef.current;
    if (!el) return;
    const handler = () => emitRef.current(el.value);
    el.addEventListener('change', handler);
    return () => el.removeEventListener('change', handler);
  }, []);

  const level = passwordLevel(text);
  const levelText =
    level === 0 ? t('strengthEmpty') : level === 1 ? t('strengthWeak') : level === 2 ? t('strengthFair') : t('strengthStrong');
  const states = [disabled ? 'disabled' : '', error ? 'error' : ''].filter(Boolean).join(' ');
  const describedBy = [description ? descId : '', error ? errorId : ''].filter(Boolean).join(' ') || undefined;

  return (
    <div
      {...rest}
      ref={ref}
      role="group"
      aria-labelledby={labelId}
      data-ui="admin-password-field"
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
      <div className="flex w-full min-w-0 items-center gap-1">
        <input
          ref={controlRef}
          id={controlId}
          data-part="control"
          type={show ? 'text' : 'password'}
          value={text}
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
        />
        <button
          type="button"
          data-part="reveal"
          aria-label={show ? t('hidePassword') : t('showPassword')}
          aria-pressed={show}
          disabled={!revealable || disabled}
          onClick={() => setShow((current) => !current)}
          className={REVEAL}
        >
          <Eye aria-hidden="true" focusable="false" className="size-[var(--icon-size-md)]" />
        </button>
      </div>
      <p data-part="description" id={descId} hidden={!description} className={HELP}>
        {description}
      </p>
      <p data-part="error" id={errorId} role={error ? 'alert' : undefined} hidden={!error} className={ERROR}>
        {error}
      </p>
      <p data-part="strength" role="status" aria-live="polite" hidden={!showStrength} className={HELP}>
        {showStrength ? `${t('strengthLabel')}: ${levelText}` : ''}
      </p>
    </div>
  );
});
