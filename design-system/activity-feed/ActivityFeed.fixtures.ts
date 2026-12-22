/** Story data for ActivityFeed. */
export const EVENTS = [
  { id: 'e1', kind: 'state', actor: 'Dana Alves', createdAt: '2026-03-01T10:00:00.000Z', workItemLabel: 'PLANE-1', from: 'Todo', to: 'In progress' },
  { id: 'e2', kind: 'assignee', actor: 'Rui Pinto', createdAt: '2026-03-01T11:00:00.000Z', workItemLabel: 'PLANE-1', to: 'Dana Alves' },
  { id: 'e3', kind: 'comment', actor: 'Mira Costa', createdAt: '2026-03-02T09:00:00.000Z', body: 'Looks good to me.' },
  { id: 'e4', kind: 'attachments', actor: 'Dana Alves', createdAt: '2026-03-02T10:00:00.000Z', workItemLabel: 'PLANE-1', assetIds: ['asset-1'] },
];

export const TYPES = ['state', 'assignee', 'comment', 'attachments', 'priority', 'labels'];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { id: 'feed-1', events: EVENTS, availableTypes: TYPES, filterTypes: TYPES, sort: 'desc', variant: 'work-item' },
  loading: { loading: true },
  error: { error: 'Could not load activity.' },
  partial: { partial: 'Some activity could not be loaded.' },
  empty: { events: [] },
  cleared: { events: [], cleared: true },
  'no-results': { filterTypes: ['labels'] },
  'sorted-asc': { id: 'feed-asc', sort: 'asc' },
  'sorted-desc': { id: 'feed-desc', sort: 'desc' },
  inbox: { variant: 'inbox' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
