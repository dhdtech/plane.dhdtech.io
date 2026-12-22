/** Story data for InboxScreen. */
const noop = () => undefined;

const base = {
  items: [
    { id: 'i1', title: 'Add CSV import to orders', status: 'pending', issueType: 'Feature', priority: 'High', createdAt: '2026-03-01T10:00:00Z', description: 'Customers want bulk order import.' },
    { id: 'i2', title: 'Fix invoice rounding', status: 'accepted', issueType: 'Bug', priority: 'Medium', createdAt: '2026-03-02T10:00:00Z' },
  ],
  selectedId: 'i1',
  tab: 'all',
  search: '',
  filter: '',
  order: 'newest',
  role: 'owner',
  properties: [
    { label: 'Type', value: 'Feature' },
    { label: 'Priority', value: 'High' },
  ],
  snoozePresets: [
    { id: 'tomorrow', label: 'Tomorrow', until: '2026-03-03T09:00:00Z' },
    { id: 'week', label: 'Next week', until: '2026-03-09T09:00:00Z' },
  ],
  notification: { title: 'New intake request', body: 'Add CSV import to orders' },
  loading: false,
  error: false,
  disabled: false,
  onSelectItem: noop,
  onTabChange: noop,
  onSearchChange: noop,
  onFilterChange: noop,
  onOrderChange: noop,
  onClearFilters: noop,
  onRequestAccept: noop,
  onRequestDecline: noop,
  onRequestSnooze: noop,
  onRequestCreate: noop,
  onAccept: noop,
  onDecline: noop,
  onSnooze: noop,
  onCreate: noop,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  loading: { loading: true },
  error: { error: true },
  disabled: { disabled: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
