/** Story data for EditorToolbar. */
const base = {
  variant: 'document' as const,
  active: ['bold'],
  disabled: false,
  sticky: false,
  ariaLabel: 'Formatting toolbar',
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  active: { ...base, active: ['bold', 'italic'] },
  disabled: { ...base, disabled: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  page: { ...base, variant: 'page', sticky: true },
};
