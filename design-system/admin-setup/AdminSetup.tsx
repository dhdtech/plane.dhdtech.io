/** First-run admin setup: required fields, password strength and confirmation, input preservation. */
import { forwardRef, useId, useState, type FormHTMLAttributes } from 'react';
import { InputEmail } from '../input-email/InputEmail';
import { InputText } from '../input-text/InputText';
import { AdminPasswordField } from '../admin-password-field/AdminPasswordField';
import { translatorFor } from '../messages';

/** Values emitted when the first-run administrator account is valid. */
export interface AdminSetupValues {
  firstName: string;
  lastName: string;
  company: string;
  email: string;
  password: string;
}

interface SetupFormState extends AdminSetupValues {
  confirmPassword: string;
}

type SetupField = keyof SetupFormState;

export interface AdminSetupProps extends Omit<FormHTMLAttributes<HTMLFormElement>, 'onSubmit' | 'title' | 'children'> {
  initialValues?: AdminSetupValues | null;
  title?: string | null;
  description?: string | null;
  loading?: boolean;
  onSubmit?: (values: AdminSetupValues) => void;
}

const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-[var(--space-3)] text-text-body';
const EMPTY: SetupFormState = {
  firstName: '',
  lastName: '',
  company: '',
  email: '',
  password: '',
  confirmPassword: '',
};
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const SUBMIT =
  `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-center rounded-md ` +
  `border-[length:var(--border-width-hairline)] border-transparent bg-surface-brand px-4 text-body font-medium text-text-on-brand ${FOCUS} ` +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';

export const AdminSetup = forwardRef<HTMLFormElement, AdminSetupProps>(function AdminSetup(
  { initialValues = null, title = null, description = null, loading = false, onSubmit, className, ...rest },
  ref,
) {
  const t = translatorFor('admin-setup');
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [values, setValues] = useState<SetupFormState>(() => ({
    ...EMPTY,
    ...(initialValues ?? {}),
  }));
  const [errors, setErrors] = useState<Partial<Record<SetupField, string>>>({});

  const setField = (field: SetupField, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
  };

  const validate = (): Partial<Record<SetupField, string>> => {
    const next: Partial<Record<SetupField, string>> = {};
    if (!values.firstName.trim()) next.firstName = t('requiredField');
    if (!values.lastName.trim()) next.lastName = t('requiredField');
    if (!values.company.trim()) next.company = t('requiredField');
    if (!values.email.trim()) next.email = t('requiredField');
    else if (!EMAIL.test(values.email.trim())) next.email = t('invalidEmail');
    if (!values.password) next.password = t('requiredField');
    else if (values.password.length < 8) next.password = t('passwordTooShort');
    if (!values.confirmPassword) next.confirmPassword = t('requiredField');
    else if (values.confirmPassword !== values.password) next.confirmPassword = t('passwordMismatch');
    return next;
  };

  const submit = () => {
    if (loading) return;
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    onSubmit?.({
      firstName: values.firstName,
      lastName: values.lastName,
      company: values.company,
      email: values.email,
      password: values.password,
    });
  };

  const states = loading ? 'loading' : undefined;
  const describedBy = description ? `${baseId}-description` : undefined;

  return (
    <form
      {...rest}
      ref={ref}
      role="form"
      aria-labelledby={`${baseId}-title`}
      aria-describedby={describedBy}
      data-ui="admin-setup"
      data-part="root"
      data-state={states}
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

      <InputText
        id={`${baseId}-first`}
        label={t('firstName')}
        value={values.firstName}
        onChange={(value) => setField('firstName', value)}
        error={errors.firstName ?? null}
        required
        disabled={loading}
      />
      <InputText
        id={`${baseId}-last`}
        label={t('lastName')}
        value={values.lastName}
        onChange={(value) => setField('lastName', value)}
        error={errors.lastName ?? null}
        required
        disabled={loading}
      />
      <InputText
        id={`${baseId}-company`}
        label={t('company')}
        value={values.company}
        onChange={(value) => setField('company', value)}
        error={errors.company ?? null}
        required
        disabled={loading}
      />
      <InputEmail
        id={`${baseId}-email`}
        label={t('email')}
        value={values.email}
        onChange={(value) => setField('email', value)}
        error={errors.email ?? null}
        required
        disabled={loading}
      />
      <AdminPasswordField
        label={t('password')}
        value={values.password}
        onChange={(value) => setField('password', value)}
        error={errors.password ?? null}
        required
        disabled={loading}
        showStrength
      />
      <AdminPasswordField
        label={t('confirmPassword')}
        value={values.confirmPassword}
        onChange={(value) => setField('confirmPassword', value)}
        error={errors.confirmPassword ?? null}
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
