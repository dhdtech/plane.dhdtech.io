/** Story data for ParentPicker. */
export const TICKET_TYPES = [
  { id: 'story', label: 'Story', canHaveChildren: true, allowedChildTypes: ['task', 'bug'], defaultChildType: 'task' },
  { id: 'task', label: 'Task', canHaveChildren: true, allowedChildTypes: ['task', 'bug'], defaultChildType: 'task' },
  { id: 'bug', label: 'Bug', canHaveChildren: true, allowedChildTypes: ['task'], defaultChildType: 'task' },
  { id: 'epic', label: 'Epic', canHaveChildren: false, allowedChildTypes: [] },
];

export const PARENT = {
  id: 'p1', identifier: 'PLANE-1', title: 'Parent item', ticketType: 'story',
  allowedChildTypes: ['task', 'bug'], descendantIds: [],
};
export const SIBLINGS = [
  { id: 's1', identifier: 'PLANE-2', title: 'Sibling one', ticketType: 'task' },
  { id: 's2', identifier: 'PLANE-3', title: 'Sibling two', ticketType: 'bug' },
];
export const CANDIDATES = [
  { id: 'c1', identifier: 'PLANE-4', title: 'Candidate parent', ticketType: 'story', allowedChildTypes: ['task', 'bug'], descendantIds: [] },
  { id: 'c2', identifier: 'PLANE-5', title: 'Descendant item', ticketType: 'task', allowedChildTypes: ['task'], descendantIds: ['PLANE-100'] },
  { id: 'c3', identifier: 'PLANE-6', title: 'Epic parent', ticketType: 'epic', allowedChildTypes: [], descendantIds: [] },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    workItemId: 'PLANE-100', ticketTypes: TICKET_TYPES, currentType: 'bug', parent: PARENT,
    siblings: SIBLINGS, candidates: CANDIDATES,
  },
  open: { open: true, currentType: 'task' },
  loading: { loading: true },
  error: { error: 'Could not load parent options.' },
  invalid: { validationError: 'Parent hierarchy would create a cycle.' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
