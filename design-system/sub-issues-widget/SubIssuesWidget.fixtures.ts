/** Story data for SubIssuesWidget. */
export const ITEMS = [
  {
    id: 'si-1', identifier: 'PLANE-10', title: 'Parent sub-issue', state: 'In progress', priority: 'High',
    children: [
      {
        id: 'si-2', identifier: 'PLANE-11', title: 'Nested sub-issue', state: 'Todo', priority: 'Low',
        children: [{ id: 'si-3', identifier: 'PLANE-12', title: 'Deep sub-issue', state: 'Done', priority: 'Medium' }],
      },
    ],
  },
  { id: 'si-4', identifier: 'PLANE-13', title: 'Sibling sub-issue', state: 'Todo', priority: 'Low' },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { items: ITEMS, maxDepth: 3, groupBy: 'none' },
  loading: { loading: true },
  error: { error: 'Could not load sub-issues.' },
  empty: { items: [] },
  collapsed: { collapsedIds: ['si-1'] },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
