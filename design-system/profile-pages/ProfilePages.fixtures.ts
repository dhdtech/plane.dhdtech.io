/** Story data for ProfilePages. */
const noop = () => undefined;

const base = {
  mode: 'page',
  profile: {
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    avatarUrl: null,
    title: 'Principal Engineer',
    timezone: 'UTC',
    joinedAt: '2025-01-15T09:00:00Z',
  },
  activeSection: 'profile',
  stats: [
    { id: 's1', label: 'Issues assigned', value: 24 },
    { id: 's2', label: 'Completed this cycle', value: 8, trend: '+2' },
    { id: 's3', label: 'Projects', value: 3 },
    { id: 's4', label: 'Pages authored', value: 5 },
  ],
  activity: [
    { id: 'a1', title: 'Closed NWA-104', timestamp: '2026-03-01T10:00:00Z', project: 'Northwind App' },
    { id: 'a2', title: 'Commented on NWA-98', timestamp: '2026-03-02T11:00:00Z', project: 'Northwind App' },
  ],
  empty: false,
  workload: [{ label: 'Assigned', count: 12 }, { label: 'In progress', count: 4 }],
  stateDistribution: [{ label: 'Backlog', count: 6 }, { label: 'Done', count: 12 }],
  priorityDistribution: [{ label: 'High', count: 3 }, { label: 'Medium', count: 9 }],
  notificationPreferences: [
    { id: 'n1', label: 'Email on mention', enabled: true },
    { id: 'n2', label: 'Weekly digest', enabled: false },
  ],
  loading: false,
  error: false,
  disabled: false,
  onSectionChange: noop,
  onDownloadActivity: noop,
  onToggleNotification: noop,
  onClose: noop,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  loading: { loading: true },
  error: { error: true },
  disabled: { disabled: true },
  empty: { empty: true, activity: [] },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
