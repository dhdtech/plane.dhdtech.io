/** Story data for IconFont: declared family, size and fallback frames. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { name: 'dashboard', size: 'md', label: 'Dashboard', fallback: 'DB' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { name: 'settings-applications', size: 'lg', label: 'Settings applications', fallback: 'SA' },
};
