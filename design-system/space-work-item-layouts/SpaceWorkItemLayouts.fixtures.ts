/** Story data for SpaceWorkItemLayouts; the generated stories read these exports only. */
const reaction = (id: string, label: string, count: number, selected = false) => ({ id, label, count, selected });

const item = (id: string, identifier: string, title: string, state: string, extra: Record<string, unknown> = {}) => ({
  id,
  identifier,
  title,
  state,
  labels: ['Bug'],
  priority: 'High',
  dueDate: '2026-03-15',
  reactions: [reaction('thumbs-up', 'Thumbs up', 2), reaction('heart', 'Heart', 1, true)],
  votes: 4,
  voted: false,
  ...extra,
});

export const defaultGroups = [
  {
    id: 'todo',
    label: 'Todo',
    items: [
      item('wi-1', 'WEB-24', 'Fix login redirect', 'Todo'),
      item('wi-2', 'WEB-25', 'Polish mobile board', 'Todo', { labels: ['Design', 'Mobile'], priority: 'Normal' }),
    ],
  },
  {
    id: 'doing',
    label: 'In progress',
    items: [item('wi-3', 'WEB-42', 'Ship public peek', 'In progress', { votes: 7, voted: true })],
  },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    layout: 'board',
    variant: 'auto',
    groups: defaultGroups,
    properties: ['identifier', 'state', 'labels', 'priority', 'dueDate'],
    hasMore: true,
    label: 'Public board',
  },
  loading: { loading: true },
  error: { error: 'Could not load the public board.' },
  empty: { empty: true, groups: [] },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
