/** Story data for AdminSelectField -- consumed by the generated stories. */
export const emitted: string[] = [];

const onChange = (value: string) => {
  emitted.push(value);
};

const base = {
  label: 'Theme',
  description: 'Applies to this administrator account.',
  options: [
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
    { value: 'system', label: 'System', disabled: true },
  ],
  required: true,
  onChange,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  disabled: { ...base, disabled: true },
  error: { ...base, error: 'Choose a theme' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
