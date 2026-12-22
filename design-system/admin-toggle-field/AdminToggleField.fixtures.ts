/** Story data for AdminToggleField -- consumed by the generated stories. */
export const emitted: boolean[] = [];

const onChange = (value: boolean) => {
  emitted.push(value);
};

const base = {
  label: 'Enable authentication method',
  description: 'Allow members to sign in with this method.',
  required: false,
  onChange,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  disabled: { ...base, disabled: true },
  error: { ...base, error: 'This method requires a client secret' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
