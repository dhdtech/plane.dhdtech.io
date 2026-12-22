/** Story data for HomeDashboard. */
const noop = () => undefined;

const base = {
  id: 'home-dashboard-story',
  userName: 'Ada Lovelace',
  empty: false,
  loading: false,
  error: false,
  disabled: false,
  widgets: [
    { id: 'activity', title: 'Recent activity', kind: 'activity' },
    { id: 'quick-links', title: 'Quick links', kind: 'quick-links' },
    { id: 'stickies', title: 'Stickies', kind: 'stickies' },
  ],
  widgetOrder: ['activity', 'quick-links', 'stickies'],
  activity: [
    { id: 'a1', kind: 'issue', title: 'Fix login redirect', timestamp: '2026-03-01T10:00:00Z' },
    { id: 'a2', kind: 'page', title: 'Release notes', timestamp: '2026-03-02T10:00:00Z' },
  ],
  activityFilter: 'all',
  quickLinks: [
    { id: 'q1', label: 'Design system', url: 'https://example.com/design' },
    { id: 'q2', label: 'Runbook', url: 'https://example.com/runbook' },
  ],
  stickiesWidget: 'Three stickies',
  manageOpen: false,
  onWidgetOrderChange: noop,
  onToggleWidget: noop,
  onMoveWidget: noop,
  onActivityFilterChange: noop,
  onAddQuickLink: noop,
  onDeleteQuickLink: noop,
  onMoveQuickLink: noop,
  onManageOpenChange: noop,
  onCreateProject: noop,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  empty: { empty: true },
  loading: { loading: true },
  error: { error: true },
  disabled: { disabled: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
