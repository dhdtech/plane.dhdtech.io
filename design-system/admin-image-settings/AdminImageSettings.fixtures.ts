/** Story data for AdminImageSettings -- consumed by the generated stories. */
import type { AdminImageConfig } from './AdminImageSettings';

export const submissions: Array<AdminImageConfig> = [];

const base = {
  initialValues: {
    provider: 'unsplash',
    apiKey: 'img-secret-key-987',
  },
  providers: [
    { value: 'unsplash', label: 'Unsplash' },
    { value: 'custom', label: 'Custom' },
  ],
  onSubmit: (config: AdminImageConfig) => {
    submissions.push(config);
  },
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  saving: { ...base, saving: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
