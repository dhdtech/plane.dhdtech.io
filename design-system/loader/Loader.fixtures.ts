/** Story data for Loader. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { count: 3, size: 'md', label: 'Loading workspace' },
  large: { count: 5, size: 'lg', label: 'Loading items' },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
