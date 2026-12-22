/** Story data for Banner. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { tone: 'info', variant: 'default', message: 'Scheduled maintenance tonight at 22:00 UTC.', actionLabel: 'Learn more', dismissible: true },
  admin: { tone: 'warning', variant: 'admin', message: 'Workspace storage is almost full.', actionLabel: 'Manage storage', dismissible: true },
  error: { tone: 'error', message: 'Could not sync the workspace.', actionLabel: 'Retry', dismissible: true },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
