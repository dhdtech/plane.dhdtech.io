/** Story data for Pill. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { tone: 'primary', radius: 'circle', size: 'base', label: 'In progress' },
  square: { tone: 'success', radius: 'square', size: 'lg', label: 'Done' },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};

export const toneArgs = {
  default: { tone: 'default', label: 'Draft' },
  primary: { tone: 'primary', label: 'Active' },
  success: { tone: 'success', label: 'Done' },
  warning: { tone: 'warning', label: 'At risk' },
  error: { tone: 'error', label: 'Blocked' },
  info: { tone: 'info', label: 'Info' },
};
