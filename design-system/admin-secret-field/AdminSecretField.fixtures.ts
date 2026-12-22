/** Story data for AdminSecretField -- consumed by the generated stories. */
export const emitted: string[] = [];

const base = {
  label: 'API key',
  description: 'Stored encrypted and never repeated in error messages.',
  required: true,
  value: 'sk-live-secret-123456',
  onChange: (value: string) => {
    emitted.push(value);
  },
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  disabled: { ...base, disabled: true },
  error: { ...base, error: 'API key is required' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
