/** Story data for WorkItemDetail. */
const PROPERTIES = [
  { kind: 'ticket-type', label: 'Type', value: 'Bug' },
  { kind: 'state', label: 'State', value: 'In progress' },
  { kind: 'assignees', label: 'Assignees', value: 'Dana Alves' },
  { kind: 'priority', label: 'Priority', value: 'High' },
  { kind: 'dates', label: 'Dates', value: '2026-03-20' },
  { kind: 'estimate', label: 'Estimate', value: '3 pts' },
  { kind: 'modules', label: 'Modules', value: 'Billing' },
  { kind: 'cycle', label: 'Cycle', value: 'Sprint 12' },
  { kind: 'parent', label: 'Parent', value: 'PLANE-1' },
  { kind: 'labels', label: 'Labels', value: 'regression' },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { identifier: 'PROJECT-123', title: 'Full work-item detail page', properties: PROPERTIES },
  archived: { archived: true },
  'read-only': { readOnly: true },
  loading: { loading: true },
  error: { error: 'Could not load the work item.' },
  collapsed: { sidebarCollapsed: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
