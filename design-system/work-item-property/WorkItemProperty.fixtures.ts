/** Story data for WorkItemProperty. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { kind: 'date', value: '2026-03-20', mode: 'text', meta: 'Due' },
  disabled: { disabled: true },
  overdue: { overdue: true },
  selected: { selected: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
