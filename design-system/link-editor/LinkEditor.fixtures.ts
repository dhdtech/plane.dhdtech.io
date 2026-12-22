/** Story data for LinkEditor. */
const base = {
  url: 'https://example.com/product/docs',
  label: 'Product docs',
  editing: false,
  readOnly: false,
  invalid: false,
  ariaLabel: 'Link preview',
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  editing: { ...base, editing: true },
  invalid: { ...base, editing: true, invalid: true },
  'read-only': { ...base, readOnly: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
