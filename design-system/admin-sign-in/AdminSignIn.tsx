/** Admin sign-in screen: email and password, generic failure message, no secret echo. */
import { forwardRef, useId, useState, type FormHTMLAttributes } from 'react';
import { InputEmail } from '../input-email/InputEmail';
import { AdminPasswordField } from '../admin-password-field/AdminPasswordField';
import { translatorFor } from '../messages';

/** Credentials emitted on a valid sign-in attempt. */
export interface AdminSignInValues {
  email: string;
  password: string;
}

export interface AdminSignInProps extends Omit<FormHTMLAttributes<HTMLFormElement>, 'onSubmit' | 'title' | 'children'> {
  initialValues?: AdminSignInValues | null;
  title?: string | null;
  description?: string | null;
  error?: string | null;
  loading?: boolean;
  onSubmit?: (values: AdminSignInValues) => void;
}

const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-[var(--space-3)] text-text-body';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const SUBMIT =
  `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-center rounded-md ` +
  `border-[length:var(--border-width-hairline)] border-transparent bg-surface-brand px-4 text-body font-medium text-text-on-brand ${FOCUS} ` +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';

export const AdminSignIn = forwardRef<HTMLFormElement, AdminSignInProps>(function AdminSignIn(
  { initialValues = null, title = null, description = null, error = null, loading = false, onSubmit, className, ...rest },
  ref,
) {
  const t = translatorFor('admin-sign-in');
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [email, setEmail] = useState(initialValues?.email ?? '');
  const [password, setPassword] = useState(initialValues?.password ?? '');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  const submit = () => {
    if (loading) return;
    const next: { email?: string; password?: string } = {};
    if (!email.trim()) next.email = t('requiredField');
    else if (!EMAIL.test(email.trim())) next.email = t('invalidEmail');
    if (!password) next.password = t('requiredField');
    setFieldErrors(next);
    if (Object.keys(next).length > 0) return;
    onSubmit?.({ email, password });
  };

  const states = [loading ? 'loading' : '', error ? 'error' : ''].filter(Boolean).join(' ');
  const errorText = error ?? '';

  return (
    <form
      {...rest}
      ref={ref}
      role="form"
      aria-labelledby={`${baseId}-title`}
      aria-describedby={description ? `${baseId}-description` : undefined}
      data-ui="admin-sign-in"
      data-part="root"
      data-state={states || undefined}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <h1 data-part="title" id={`${baseId}-title`} className="m-0 break-words text-heading font-semibold">
        {title ?? t('title')}
      </h1>
      <p data-part="description" id={`${baseId}-description`} hidden={!description} className="m-0 break-words text-body text-text-muted">
        {description}
      </p>

      <p
        data-part="error"
        role={errorText ? 'alert' : undefined}
        aria-live="assertive"
        hidden={!errorText}
        className="m-0 break-words rounded-md border-[length:var(--border-width-hairline)] border-error bg-surface-default p-[var(--space-2)] text-body text-error"
      >
        {errorText}
      </p>

      <InputEmail
        id={`${baseId}-email`}
        label={t('email')}
        value={email}
        onChange={setEmail}
        error={fieldErrors.email ?? null}
        required
        disabled={loading}
      />
      <AdminPasswordField
        label={t('password')}
        value={password}
        onChange={setPassword}
        error={fieldErrors.password ?? null}
        required
        disabled={loading}
        showStrength={false}
      />

      <button
        type="submit"
        data-part="submit"
        disabled={loading}
        aria-busy={loading || undefined}
        onClick={(event) => {
          event.preventDefault();
          submit();
        }}
        className={SUBMIT}
      >
        {loading ? t('submitting') : t('submit')}
      </button>
    </form>
  );
});
