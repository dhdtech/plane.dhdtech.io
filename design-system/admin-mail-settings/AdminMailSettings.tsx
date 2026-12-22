/** Outgoing mail settings: host, port, from, user, masked password, exclusive TLS/SSL, test-email slot. */
import { forwardRef, useId, useState, type FormHTMLAttributes, type ReactNode } from 'react';
import { AdminSecretField } from '../admin-secret-field/AdminSecretField';
import { translatorFor } from '../messages';

/** Outgoing mail configuration emitted on save. */
export interface AdminMailConfig {
  host: string;
  port: number;
  from: string;
  user: string;
  password: string;
  tls: boolean;
  ssl: boolean;
}

export interface AdminMailSettingsProps extends Omit<FormHTMLAttributes<HTMLFormElement>, 'onSubmit' | 'title' | 'children'> {
  initialValues?: AdminMailConfig | null;
  saving?: boolean;
  testEmailDialog?: ReactNode;
  onSubmit?: (config: AdminMailConfig) => void;
  onTlsChange?: (tls: boolean) => void;
  onSslChange?: (ssl: boolean) => void;
  onTestEmail?: () => void;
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
const HELP = 'm-0 block w-full max-w-full break-words text-caption text-text-muted';
const ERROR = 'm-0 block w-full max-w-full break-words text-caption text-error';
const ACTION =
  `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-center gap-1 rounded-md ` +
  `border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 text-body text-text-body hover:bg-surface-hover ${FOCUS} ` +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const SUBMIT =
  `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-center rounded-md ` +
  `border-[length:var(--border-width-hairline)] border-transparent bg-surface-brand px-4 text-body font-medium text-text-on-brand ${FOCUS} ` +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const TOGGLE =
  `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-center gap-2 rounded-md ` +
  `border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 text-body text-text-body ${FOCUS} ` +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';

export const AdminMailSettings = forwardRef<HTMLFormElement, AdminMailSettingsProps>(function AdminMailSettings(
  {
    initialValues = null,
    saving = false,
    testEmailDialog = null,
    onSubmit,
    onTlsChange,
    onSslChange,
    onTestEmail,
    className,
    ...rest
  },
  ref,
) {
  const t = translatorFor('admin-mail-settings');
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [host, setHost] = useState(initialValues?.host ?? '');
  const [port, setPort] = useState(initialValues?.port != null ? String(initialValues.port) : '');
  const [from, setFrom] = useState(initialValues?.from ?? '');
  const [user, setUser] = useState(initialValues?.user ?? '');
  const [password, setPassword] = useState(initialValues?.password ?? '');
  const [tls, setTls] = useState(Boolean(initialValues?.tls));
  const [ssl, setSsl] = useState(Boolean(initialValues?.ssl));
  const [errors, setErrors] = useState<Partial<Record<'host' | 'port' | 'from' | 'user' | 'password', string>>>({});
  const [saved, setSaved] = useState(false);

  // Selecting one security option always clears the other; both are never true together.
  const toggleTls = () => {
    const next = !tls;
    setTls(next);
    if (next && ssl) {
      setSsl(false);
      onSslChange?.(false);
    }
    onTlsChange?.(next);
  };
  const toggleSsl = () => {
    const next = !ssl;
    setSsl(next);
    if (next && tls) {
      setTls(false);
      onTlsChange?.(false);
    }
    onSslChange?.(next);
  };

  const submit = () => {
    if (saving) return;
    const next: Partial<Record<'host' | 'port' | 'from' | 'user' | 'password', string>> = {};
    if (!host.trim()) next.host = t('requiredField');
    const portNumber = Number(port);
    if (!port.trim()) next.port = t('requiredField');
    else if (!Number.isInteger(portNumber) || portNumber < 1 || portNumber > 65535) next.port = t('invalidPort');
    if (!from.trim()) next.from = t('requiredField');
    if (!user.trim()) next.user = t('requiredField');
    if (!password) next.password = t('requiredField');
    setErrors(next);
    setSaved(false);
    if (Object.keys(next).length > 0) return;
    onSubmit?.({ host, port: portNumber, from, user, password, tls, ssl });
    setSaved(true);
  };

  const errorNode = (field: 'host' | 'port' | 'from' | 'user') =>
    errors[field] ? (
      <p data-part="error" id={`${baseId}-${field}-error`} role="alert" className={ERROR}>
        {errors[field]}
      </p>
    ) : null;

  return (
    <form
      {...rest}
      ref={ref}
      role="form"
      aria-labelledby={`${baseId}-title`}
      data-ui="admin-mail-settings"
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
        {t('title')}
      </h2>
      <p data-part="description" className="m-0 break-words text-body text-text-muted">
        {t('description')}
      </p>

      <div data-part="field" className="flex min-w-0 flex-col gap-1">
        <label data-part="label" htmlFor={`${baseId}-host`} className={LABEL}>
          <span className="min-w-0 break-words">{t('host')}</span>
        </label>
        <input
          id={`${baseId}-host`}
          data-part="control"
          type="text"
          value={host}
          disabled={saving}
          aria-invalid={errors.host ? 'true' : undefined}
          aria-describedby={errors.host ? `${baseId}-host-error` : undefined}
          onChange={(event) => setHost(event.target.value)}
          className={CONTROL}
        />
        {errorNode('host')}
      </div>

      <div data-part="field" className="flex min-w-0 flex-col gap-1">
        <label data-part="label" htmlFor={`${baseId}-port`} className={LABEL}>
          <span className="min-w-0 break-words">{t('port')}</span>
        </label>
        <input
          id={`${baseId}-port`}
          data-part="control"
          type="text"
          inputMode="numeric"
          value={port}
          disabled={saving}
          aria-invalid={errors.port ? 'true' : undefined}
          aria-describedby={errors.port ? `${baseId}-port-error` : undefined}
          onChange={(event) => setPort(event.target.value)}
          className={CONTROL}
        />
        {errorNode('port')}
      </div>

      <div data-part="field" className="flex min-w-0 flex-col gap-1">
        <label data-part="label" htmlFor={`${baseId}-from`} className={LABEL}>
          <span className="min-w-0 break-words">{t('from')}</span>
        </label>
        <input
          id={`${baseId}-from`}
          data-part="control"
          type="text"
          value={from}
          disabled={saving}
          aria-invalid={errors.from ? 'true' : undefined}
          aria-describedby={errors.from ? `${baseId}-from-error` : undefined}
          onChange={(event) => setFrom(event.target.value)}
          className={CONTROL}
        />
        {errorNode('from')}
      </div>

      <div data-part="field" className="flex min-w-0 flex-col gap-1">
        <label data-part="label" htmlFor={`${baseId}-user`} className={LABEL}>
          <span className="min-w-0 break-words">{t('user')}</span>
        </label>
        <input
          id={`${baseId}-user`}
          data-part="control"
          type="text"
          value={user}
          disabled={saving}
          aria-invalid={errors.user ? 'true' : undefined}
          aria-describedby={errors.user ? `${baseId}-user-error` : undefined}
          onChange={(event) => setUser(event.target.value)}
          className={CONTROL}
        />
        {errorNode('user')}
      </div>

      <div data-part="field" className="flex min-w-0 flex-col gap-1">
        <AdminSecretField
          label={t('password')}
          value={password}
          onChange={setPassword}
          error={errors.password ?? null}
          required
          disabled={saving}
        />
      </div>

      <div className="flex min-w-0 flex-wrap items-center gap-[var(--space-2)]">
        <button
          type="button"
          data-part="tls"
          role="checkbox"
          aria-checked={tls}
          disabled={saving}
          onClick={toggleTls}
          className={TOGGLE}
        >
          <span className="whitespace-nowrap">{t('tls')}</span>
        </button>
        <button
          type="button"
          data-part="ssl"
          role="checkbox"
          aria-checked={ssl}
          disabled={saving}
          onClick={toggleSsl}
          className={TOGGLE}
        >
          <span className="whitespace-nowrap">{t('ssl')}</span>
        </button>
      </div>

      <div
        data-part="progress"
        role={saving ? 'progressbar' : undefined}
        aria-label={saving ? t('saving') : undefined}
        hidden={!saving}
        className="h-[var(--space-1)] w-full overflow-hidden rounded-full bg-surface-sunken"
      >
        <span aria-hidden="true" className="block h-full w-1/2 rounded-full bg-surface-brand motion-safe:animate-pulse" />
      </div>

      <p data-part="status" role="status" aria-live="polite" className={HELP}>
        {saving ? t('saving') : saved ? t('saved') : ''}
      </p>

      <div className="flex min-w-0 flex-wrap items-center gap-[var(--space-2)]">
        <button
          type="button"
          data-part="trigger"
          disabled={saving}
          onClick={() => onTestEmail?.()}
          className={ACTION}
        >
          <span className="whitespace-nowrap">{t('testEmail')}</span>
        </button>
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
      </div>

      {testEmailDialog ? (
        <div data-part="dialog" className="min-w-0">
          {testEmailDialog}
        </div>
      ) : null}
    </form>
  );
});
