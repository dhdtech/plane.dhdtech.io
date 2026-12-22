/** Story data for WorkItemModal. */
export const PROPERTIES = [
  { kind: 'state', label: 'State', value: 'Todo' },
  { kind: 'priority', label: 'Priority', value: 'High' },
  { kind: 'assignee', label: 'Assignee', value: 'Dana Alves' },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    mode: 'create', project: 'Web App', projectOptions: ['Web App', 'Mobile App'], title: 'Ship work-item modal',
    description: 'Describe the change and its acceptance.', properties: PROPERTIES, ticketType: 'task',
    parentTag: 'PLANE-1', templates: ['Bug report', 'Feature request'], allowedChildTypes: ['task', 'bug'],
    defaultChildType: 'task', createMore: false,
  },
  open: { open: true, mode: 'edit' },
  loading: { loading: true },
  error: { error: 'Could not save the work item.' },
  saving: { saving: true },
  draft: { draft: true },
  offline: { draft: true, offline: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
export const variantFrames: Array<Record<string, unknown>> = [{ mode: 'edit' }];
