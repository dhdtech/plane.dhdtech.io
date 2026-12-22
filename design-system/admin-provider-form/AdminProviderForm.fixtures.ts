/** Story data for AdminProviderForm -- consumed by the generated stories. */
import type { ProviderCredentials } from './AdminProviderForm';

export const submissions: Array<ProviderCredentials> = [];

const base = {
  provider: 'Okta',
  initialValues: {
    clientId: 'plane-admin',
    clientSecret: 's3cr3t-value',
    endpoint: 'https://idp.example.com/oauth2',
  },
  onSubmit: (values: ProviderCredentials) => {
    submissions.push(values);
  },
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  saving: { ...base, saving: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
