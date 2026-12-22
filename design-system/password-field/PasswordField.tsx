/** Password field with show/hide, confirm-password match and live strength criteria. */
import { forwardRef, useEffect, useId, useRef, useState, type HTMLAttributes } from 'react';
import { Label } from '../label/Label';
import { useTranslator } from '../messages';

export interface PasswordStrengthCriterion {
  key: string;
  label: string;
  met: boolean;
}

export interface PasswordFieldProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  value?: string | null;
  /** Confirmation value; when `confirm` is true a mismatch is reported and linked. */
  confirmValue?: string | null;
  label?: string | null;
  confirmLabel?: string | null;
  helper?: string | null;
  error?: string | null;
  success?: string | null;
  required?: boolean;
  disabled?: boolean;
  /** Render the confirmation field pair; default true. */
  confirm?: boolean;
  /** Minimum length for the length criterion; default 8. */
  minLength?: number;
  /** Password manager compatible: never blocks paste. */
  autoComplete?: string;
  onChange?: (value: string) => void;
  onConfirmChange?: (value: string) => void;
  onVisibilityChange?: (visible: boolean) => void;
  /** Criteria supplied by the host; when omitted the built-in length/upper/lower/number/symbol set is used. */
  criteria?: Array<PasswordStrengthCriterion> | null;
}

const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-2 text-text-body';
const FIELD = 'flex w-full min-w-0 flex-col gap-1';
const LABEL = 'w-full max-w-full text-caption font-medium text-text-body';
const ROW = 'relative flex w-full min-w-0 items-center gap-1';
const CONTROL =
  'block w-full min-w-0 flex-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken px-3 min-h-[var(--component-field-height)] text-body text-text-body outline-none ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default disabled:cursor-not-allowed disabled:bg-surface-disabled disabled:text-text-muted';
const TOGGLE =
  'inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 cursor-pointer items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-caption text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const HELPER = 'm-0 block w-full break-words text-caption text-text-muted';
const STRENGTH = 'flex w-full flex-wrap gap-x-3 gap-y-1 text-caption text-text-muted';
const CRITERION_MET = 'text-success';
const CRITERION_UNMET = 'text-text-muted';

export const PasswordField = forwardRef<HTMLDivElement, PasswordFieldProps>(function PasswordField(
  {
    value = '',
    confirmValue = null,
    label = 'Password',
    confirmLabel = 'Confirm password',
    helper = null,
    error = null,
    success = null,
    required = false,
    disabled = false,
    confirm = true,
    minLength = 8,
    autoComplete = 'new-password',
    onChange,
    onConfirmChange,
    onVisibilityChange,
    criteria = null,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('password-field');
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const passwordRef = useRef<HTMLInputElement | null>(null);
  const confirmRef = useRef<HTMLInputElement | null>(null);
  const [visible, setVisible] = useState(false);

  // Native change commits the field value as well as React's input event.
  useEffect(() => {
    const el = passwordRef.current;
    if (!el) return undefined;
    const handle = () => onChange?.(el.value);
    el.addEventListener('change', handle);
    return () => el.removeEventListener('change', handle);
  }, [onChange]);
  useEffect(() => {
    const el = confirmRef.current;
    if (!el) return undefined;
    const handle = () => onConfirmChange?.(el.value);
    el.addEventListener('change', handle);
    return () => el.removeEventListener('change', handle);
  }, [onConfirmChange]);
  const passwordId = `${uid}-password`;
  const confirmId = `${uid}-confirm`;
  const helperId = `${uid}-helper`;
  const strengthId = `${uid}-strength`;
  const confirmHelperId = `${uid}-confirm-helper`;
  const text = value ?? '';
  const confirmation = confirmValue ?? '';
  const list: Array<PasswordStrengthCriterion> =
    criteria ??
    [
      { key: 'length', label: t('criterionLength', { min: minLength }), met: text.length >= minLength },
      { key: 'upper', label: t('criterionUpper'), met: /[A-Z]/.test(text) },
      { key: 'lower', label: t('criterionLower'), met: /[a-z]/.test(text) },
      { key: 'number', label: t('criterionNumber'), met: /\d/.test(text) },
      { key: 'symbol', label: t('criterionSymbol'), met: /[^A-Za-z0-9]/.test(text) },
    ];
  const mismatch = confirm && confirmValue !== null && confirmation !== text;
  const bad = Boolean(error || mismatch);
  const states = [disabled ? 'disabled' : '', bad ? 'error' : ''].filter(Boolean).join(' ');
  const line = error ?? success ?? helper;

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="password-field"
      data-part="root"
      data-state={states || undefined}
      role="group"
      aria-label={label ?? t('label')}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <div className={FIELD}>
        <Label htmlFor={passwordId} data-part="label" marker="symbol" required={required} className={LABEL}>
          {label ?? ''}
        </Label>
        <div className={ROW}>
          <input
            ref={(node) => { passwordRef.current = node; }}
            id={passwordId}
            data-part="control"
            type={visible ? 'text' : 'password'}
            autoComplete={autoComplete}
            className={[CONTROL, error ? 'border-error' : ''].join(' ')}
            value={text}
            disabled={disabled}
            required={required}
            aria-invalid={bad ? 'true' : undefined}
            aria-describedby={[helperId, strengthId].filter(Boolean).join(' ')}
            onChange={(event) => onChange?.(event.target.value)}
            onBlur={(event) => rest.onBlur?.(event)}
          />
          <button
            type="button"
            data-part="toggle"
            className={TOGGLE}
            aria-pressed={visible}
            aria-label={visible ? t('hidePassword') : t('showPassword')}
            disabled={disabled}
            onClick={() => { const next = !visible; setVisible(next); onVisibilityChange?.(next); }}
          >
            {visible ? t('hide') : t('show')}
          </button>
        </div>
        <p id={helperId} data-part="helper" data-tone={error ? 'error' : success ? 'success' : 'helper'} hidden={!line} className={HELPER}>
          {line}
        </p>
      </div>

      <div id={strengthId} data-part="strength" aria-live="polite" className={STRENGTH}>
        {list.map((c) => (
          <span key={c.key} data-met={c.met ? 'true' : 'false'} className={c.met ? CRITERION_MET : CRITERION_UNMET}>
            {c.met ? '✓ ' : '○ '}
            {c.label}
          </span>
        ))}
      </div>

      {confirm ? (
        <div className={FIELD}>
          <Label htmlFor={confirmId} data-part="confirm-label" marker="symbol" required={required} className={LABEL}>
            {confirmLabel ?? ''}
          </Label>
          <input
            ref={confirmRef}
            id={confirmId}
            data-part="confirm-control"
            type={visible ? 'text' : 'password'}
            autoComplete="new-password"
            className={[CONTROL, mismatch ? 'border-error' : ''].join(' ')}
            value={confirmation}
            disabled={disabled}
            required={required}
            aria-invalid={mismatch ? 'true' : undefined}
            aria-describedby={mismatch ? confirmHelperId : undefined}
            onChange={(event) => onConfirmChange?.(event.target.value)}
          />
          <p id={confirmHelperId} data-part="confirm-helper" data-tone={mismatch ? 'error' : undefined} hidden={!mismatch} className={HELPER}>
            {mismatch ? <span role="alert">{t('mismatch')}</span> : null}
          </p>
        </div>
      ) : null}
    </div>
  );
});
