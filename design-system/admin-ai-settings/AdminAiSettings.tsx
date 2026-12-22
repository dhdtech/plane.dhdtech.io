/** AI service settings form: provider, model, masked API key, address, validation and save feedback. */
import { forwardRef, useId, useState, type FormHTMLAttributes } from 'react';
import { AdminSecretField } from '../admin-secret-field/AdminSecretField';
import type { Option } from '../types';
import { translatorFor } from '../messages';

/** AI service configuration emitted on save. */
export interface AdminAiConfig {
  provider: string;
  model: string;
  apiKey: string;
  address: string;
}

export interface AdminAiSettingsProps extends Omit<FormHTMLAttributes<HTMLFormElement>, 'onSubmit' | 'title' | 'children'> {
  initialValues?: AdminAiConfig | null;
  providers?: Array<Option> | null;
  saving?: boolean;
  onSubmit?: (config: AdminAiConfig) => void;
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
const SUBMIT =
  `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-center rounded-md ` +
  `border-[length:var(--border-width-hairline)] border-transparent bg-surface-brand px-4 text-body font-medium text-text-on-brand ${FOCUS} ` +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';

export const AdminAiSettings = forwardRef<HTMLFormElement, AdminAiSettingsProps>(function AdminAiSettings(
  { initialValues = null, providers = null, saving = false, onSubmit, className, ...rest },
  ref,
) {
  const t = translatorFor('admin-ai-settings');
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const options: Array<Option> = providers ?? [
    { value: 'openai', label: t('providerOpenAi') },
    { value: 'anthropic', label: t('providerAnthropic') },
  ];
  const [provider, setProvider] = useState(initialValues?.provider ?? options[0]?.value ?? '');
  const [model, setModel] = useState(initialValues?.model ?? '');
  const [apiKey, setApiKey] = useState(initialValues?.apiKey ?? '');
  const [address, setAddress] = useState(initialValues?.address ?? '');
  const [errors, setErrors] = useState<Partial<Record<'provider' | 'model' | 'apiKey' | 'address', string>>>({});
  const [saved, setSaved] = useState(false);

  const submit = () => {
    if (saving) return;
    const next: Partial<Record<'provider' | 'model' | 'apiKey' | 'address', string>> = {};
    if (!provider.trim()) next.provider = t('requiredField');
    if (!model.trim()) next.model = t('requiredField');
    if (!apiKey.trim()) next.apiKey = t('requiredField');
    if (!address.trim()) next.address = t('requiredField');
    setErrors(next);
    setSaved(false);
    if (Object.keys(next).length > 0) return;
    onSubmit?.({ provider, model, apiKey, address });
    setSaved(true);
  };

  const statusText = saving ? t('saving') : saved ? t('saved') : '';

  return (
    <form
      {...rest}
      ref={ref}
      role="form"
      aria-labelledby={`${baseId}-title`}
      data-ui="admin-ai-settings"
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
        <label data-part="label" htmlFor={`${baseId}-provider`} className={LABEL}>
          <span className="min-w-0 break-words">{t('provider')}</span>
        </label>
        <select
          id={`${baseId}-provider`}
          data-part="select"
          value={provider}
          disabled={saving}
          aria-invalid={errors.provider ? 'true' : undefined}
          aria-describedby={errors.provider ? `${baseId}-provider-error` : undefined}
          onChange={(event) => setProvider(event.target.value)}
          className={CONTROL}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>
        {errors.provider ? (
          <p data-part="error" id={`${baseId}-provider-error`} role="alert" className={ERROR}>
            {errors.provider}
          </p>
        ) : null}
      </div>

      <div data-part="field" className="flex min-w-0 flex-col gap-1">
        <label data-part="label" htmlFor={`${baseId}-model`} className={LABEL}>
          <span className="min-w-0 break-words">{t('model')}</span>
        </label>
        <input
          id={`${baseId}-model`}
          data-part="control"
          type="text"
          value={model}
          disabled={saving}
          aria-invalid={errors.model ? 'true' : undefined}
          aria-describedby={errors.model ? `${baseId}-model-error` : undefined}
          onChange={(event) => setModel(event.target.value)}
          className={CONTROL}
        />
        {errors.model ? (
          <p data-part="error" id={`${baseId}-model-error`} role="alert" className={ERROR}>
            {errors.model}
          </p>
        ) : null}
      </div>

      <div data-part="field" className="flex min-w-0 flex-col gap-1">
        <AdminSecretField
          label={t('apiKey')}
          description={t('apiKeyHint')}
          value={apiKey}
          onChange={setApiKey}
          error={errors.apiKey ?? null}
          required
          disabled={saving}
        />
      </div>

      <div data-part="field" className="flex min-w-0 flex-col gap-1">
        <label data-part="label" htmlFor={`${baseId}-address`} className={LABEL}>
          <span className="min-w-0 break-words">{t('address')}</span>
        </label>
        <input
          id={`${baseId}-address`}
          data-part="control"
          type="text"
          value={address}
          disabled={saving}
          aria-invalid={errors.address ? 'true' : undefined}
          aria-describedby={errors.address ? `${baseId}-address-error` : undefined}
          onChange={(event) => setAddress(event.target.value)}
          className={CONTROL}
        />
        {errors.address ? (
          <p data-part="error" id={`${baseId}-address-error`} role="alert" className={ERROR}>
            {errors.address}
          </p>
        ) : null}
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
        {statusText}
      </p>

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
