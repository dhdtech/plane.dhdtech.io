/** Story data for AutomationSettings. */
const noop = () => undefined;

const base = {
  rules: [
    { id: 'r1', type: 'auto-archive', title: 'Archive stale issues', enabled: false, stateId: 's1', month: 6, day: 1, description: 'Archive backlog items after six months.' },
    { id: 'r2', type: 'auto-close', title: 'Close completed issues', enabled: true, stateId: 's2', month: 12, day: 31 },
    { id: 'r3', type: 'workflow', title: 'Triage routing', enabled: true, stateId: 's3', workflow: 'wf1' },
  ],
  states: [
    { id: 's1', label: 'Backlog' },
    { id: 's2', label: 'Done' },
    { id: 's3', label: 'Triage' },
  ],
  workflows: [{ id: 'wf1', label: 'Triage routing' }],
  locale: 'en-US',
  saving: false,
  ruleError: null,
  loading: false,
  error: false,
  disabled: false,
  onToggleRule: noop,
  onSaveRule: noop,
  onStateChange: noop,
  onWorkflowChange: noop,
  onCreateRule: noop,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  loading: { loading: true },
  error: { error: true },
  disabled: { disabled: true },
  saving: { saving: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
