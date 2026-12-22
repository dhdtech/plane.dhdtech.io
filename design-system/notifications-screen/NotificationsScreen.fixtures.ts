/** Story data for NotificationsScreen. */
const noop = () => undefined;

const base = {
  notifications: [
    {
      id: 'n1',
      title: 'Ada assigned you NWA-104',
      description: 'Fix login redirect on the staging environment.',
      timestamp: '2026-03-02T10:00:00Z',
      read: false,
      mentioned: true,
      assigned: true,
      created: false,
      subscribed: true,
      snoozedUntil: null,
      archived: false,
    },
    {
      id: 'n2',
      title: 'Grace commented on NWA-98',
      description: 'Looks good, ship it.',
      timestamp: '2026-03-01T09:00:00Z',
      read: true,
      mentioned: false,
      assigned: false,
      created: true,
      subscribed: false,
      snoozedUntil: null,
      archived: false,
    },
  ],
  tab: 'all',
  filter: [],
  selectedId: 'n1',
  split: true,
  snoozePresets: [
    { id: 'tomorrow', label: 'Tomorrow', until: '2026-03-03T09:00:00Z' },
    { id: 'week', label: 'Next week', until: '2026-03-09T09:00:00Z' },
  ],
  loading: false,
  error: false,
  disabled: false,
  onTabChange: noop,
  onFilterChange: noop,
  onClearFilters: noop,
  onSelect: noop,
  onMarkRead: noop,
  onMarkUnread: noop,
  onArchive: noop,
  onRequestSnooze: noop,
  onSnooze: noop,
  onRefresh: noop,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  loading: { loading: true },
  error: { error: true },
  disabled: { disabled: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
