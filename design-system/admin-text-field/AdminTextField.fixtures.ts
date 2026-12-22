/** Story data for AdminTextField -- consumed by the generated stories. */
export const emitted: string[] = [];

const onChange = (value: string) => {
  emitted.push(value);
};

const base = {
  label: 'Workspace name',
  description: 'Shown in navigation and workspace URLs.',
  required: true,
  placeholder: 'Acme',
  onChange,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  disabled: { ...base, disabled: true },
  error: { ...base, error: 'Enter a workspace name' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
