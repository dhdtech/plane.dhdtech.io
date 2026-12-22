/** Story data for WorkItemIdentifier. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { identifier: 'PROJECT-123', ticketType: 'bug', layoutIcon: 'list', saveStatus: 'idle', maxWidth: 240 },
  loading: { saveStatus: 'loading' },
  saved: { saveStatus: 'saved' },
  error: { saveStatus: 'error' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
