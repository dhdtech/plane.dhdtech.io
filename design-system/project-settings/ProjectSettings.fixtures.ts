/** Story data for ProjectSettings. */
const noop = () => undefined;

const base = {
  projectName: 'Northwind App',
  activeCategory: 'general',
  locale: 'en-US',
  readOnly: false,
  loading: false,
  error: false,
  disabled: false,
  general: { name: 'Northwind App', identifier: 'NWA', description: 'Customer-facing web app.' },
  features: [
    { id: 'f1', label: 'Cycles', flag: 'PROJECT_CYCLES', enabled: true },
    { id: 'f2', label: 'Modules', flag: 'PROJECT_MODULES', enabled: false, locked: true },
  ],
  labels: [{ id: 'l1', name: 'bug', color: 'red' }, { id: 'l2', name: 'feature', color: 'blue' }],
  states: [{ id: 's1', name: 'Backlog', group: 'unstarted' }, { id: 's2', name: 'Done', group: 'completed' }],
  estimates: [{ id: 'e1', name: 'Points', value: '1, 2, 3, 5' }],
  automationRules: [
    { id: 'r1', type: 'auto-archive', title: 'Archive stale issues', enabled: false, stateId: 's1', month: 6, day: 1 },
    { id: 'r2', type: 'auto-close', title: 'Close completed', enabled: true, stateId: 's2', month: 12, day: 31 },
  ],
  onCategoryChange: noop,
  onSaveGeneral: noop,
  onToggleFeature: noop,
  onCreateLabel: noop,
  onDeleteLabel: noop,
  onCreateState: noop,
  onDeleteState: noop,
  onCreateEstimate: noop,
  onDeleteEstimate: noop,
  onToggleAutomation: noop,
  onSaveAutomation: noop,
  onDeleteAutomation: noop,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  'read-only': { readOnly: true },
  loading: { loading: true },
  error: { error: true },
  disabled: { disabled: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
