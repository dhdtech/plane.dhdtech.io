/** Story data for AdminPasswordField -- consumed by the generated stories. */
export const emitted: string[] = [];

const onChange = (value: string) => {
  emitted.push(value);
};

const base = {
  label: 'Password',
  description: 'Use at least 8 characters, with a number and a symbol.',
  required: true,
  showStrength: true,
  revealable: true,
  onChange,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  disabled: { ...base, disabled: true },
  error: { ...base, error: 'Passwords do not match' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
