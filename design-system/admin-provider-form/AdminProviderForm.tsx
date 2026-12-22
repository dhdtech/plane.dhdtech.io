/** Provider credential form with masked secret input and validation. */
import { forwardRef, useId, useState, type FormHTMLAttributes } from 'react';
import { AdminSecretField } from '../admin-secret-field/AdminSecretField';
import { translatorFor } from '../messages';

/** Credentials submitted for an authentication provider. */
export interface ProviderCredentials {
  clientId: string;
  clientSecret: string;
  endpoint: string;
}

export interface AdminProviderFormProps extends Omit<FormHTMLAttributes<HTMLFormElement>, 'onSubmit' | 'title' | 'children'> {
  provider: string;
  initialValues?: ProviderCredentials | null;
  saving?: boolean;
  onSubmit?: (values: ProviderCredentials) => void;
}

const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-[var(--space-3)] text-text-body';
const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const CONTROL =
  'block min-h-[var(--component-field-height)] w-full min-w-0 max-w-full rounded-md border-[length:var(--border-width-hairline)] ' +
  'border-border-control bg-surface-raised px-3 text-body text-text-body ' +
  'aria-[invalid=true]:border-error disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] ' + FOCUS;
const LABEL = 'flex min-w-0 items-baseline gap-1 text-caption font-medium text-text-heading';
const ERROR = 'm-0 block w-full max-w-full break-words text-caption text-error';
const SUBMIT =
  `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-center rounded-md ` +
  `border-[length:var(--border-width-hairline)] border-transparent bg-surface-brand px-4 text-body font-medium text-text-on-brand ${FOCUS} ` +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';

export const AdminProviderForm = forwardRef<HTMLFormElement, AdminProviderFormProps>(function AdminProviderForm(
  { provider, initialValues = null, saving = false, onSubmit, className, ...rest },
  ref,
) {
  const t = translatorFor('admin-provider-form');
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [clientId, setClientId] = useState(initialValues?.clientId ?? '');
  const [clientSecret, setClientSecret] = useState(initialValues?.clientSecret ?? '');
  const [endpoint, setEndpoint] = useState(initialValues?.endpoint ?? '');
  const [errors, setErrors] = useState<{ clientId?: string; clientSecret?: string }>({});

  const submit = () => {
    if (saving) return;
    const next: { clientId?: string; clientSecret?: string } = {};
    if (!clientId.trim()) next.clientId = t('requiredField');
    if (!clientSecret.trim()) next.clientSecret = t('requiredField');
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    onSubmit?.({ clientId, clientSecret, endpoint });
  };

  const describedBy = (id: string) => (id ? id : undefined);

  return (
    <form
      {...rest}
      ref={ref}
      role="form"
      aria-labelledby={`${baseId}-title`}
      data-ui="admin-provider-form"
      data-part="root"
      data-state={saving ? 'saving' : undefined}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <h2 data-part="title" id={`${baseId}-title`} className="m-0 break-words text-heading font-semibold">
        {t('title', { provider })}
      </h2>
      <p data-part="description" className="m-0 break-words text-body text-text-muted">
        {t('description')}
      </p>

      <div data-part="field" className="flex min-w-0 flex-col gap-1">
        <label data-part="label" htmlFor={`${baseId}-client`} className={LABEL}>
          <span className="min-w-0 break-words">{t('clientId')}</span>
        </label>
        <input
          id={`${baseId}-client`}
          data-part="control"
          type="text"
          value={clientId}
          disabled={saving}
          aria-invalid={errors.clientId ? 'true' : undefined}
          aria-describedby={describedBy(errors.clientId ? `${baseId}-client-error` : '')}
          onChange={(event) => setClientId(event.target.value)}
          className={CONTROL}
        />
        {errors.clientId ? (
          <p data-part="error" id={`${baseId}-client-error`} role="alert" className={ERROR}>
            {errors.clientId}
          </p>
        ) : null}
      </div>

      <div data-part="field" className="flex min-w-0 flex-col gap-1">
        <label data-part="label" htmlFor={`${baseId}-endpoint`} className={LABEL}>
          <span className="min-w-0 break-words">{t('endpoint')}</span>
        </label>
        <input
          id={`${baseId}-endpoint`}
          data-part="control"
          type="text"
          value={endpoint}
          disabled={saving}
          onChange={(event) => setEndpoint(event.target.value)}
          className={CONTROL}
        />
      </div>

      <AdminSecretField
        label={t('clientSecret')}
        value={clientSecret}
        onChange={setClientSecret}
        error={errors.clientSecret ?? null}
        required
        disabled={saving}
      />

      <button
        type="submit"
        data-part="submit"
        disabled={saving}
        aria-busy={saving || undefined}
        onClick={(event) => {
          event.preventDefault();
          submit();
        }}
        className={SUBMIT}
      >
        {saving ? t('saving') : t('submit')}
      </button>
    </form>
  );
});
