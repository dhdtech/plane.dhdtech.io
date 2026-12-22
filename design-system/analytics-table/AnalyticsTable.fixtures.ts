/** Story data for AnalyticsTable; the story generator reads these exports. */

export const columns = [
  { key: 'name', label: 'Work item' },
  { key: 'state', label: 'State' },
  { key: 'priority', label: 'Priority', exportLabel: 'Priority level' },
  { key: 'estimate', label: 'Estimate', numeric: true },
];

export const rows = [
  { id: 'w-1', name: 'Analytics overview', state: 'In progress', priority: 'High', estimate: 3 },
  { id: 'w-2', name: 'Insight table search', state: 'Done', priority: 'Medium', estimate: 2 },
  { id: 'w-3', name: 'CSV export selection', state: 'Backlog', priority: 'Low', estimate: 5 },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    columns,
    rows,
    headerText: 'Work items insight',
    caption: 'Work items grouped by state and priority',
    search: '',
    selectedColumns: null,
    selectable: true,
    loading: false,
    error: null,
    expanded: false,
  },
  loading: { loading: true },
  error: { error: 'Could not load the insight table.' },
  expanded: { expanded: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const zeroRowsArgs: Record<string, unknown> = { ...stateArgs.default, rows: [] };

export const selectionArgs: Record<string, unknown> = { ...stateArgs.default, selectedColumns: ['name', 'priority'] };

export const stressArgs: Record<string, Record<string, unknown>> = {
  many: {
    ...stateArgs.default,
    rows: Array.from({ length: 40 }, (_, i) => ({
      id: `w-${i}`,
      name: `Work item ${i + 1}`,
      state: i % 3 === 0 ? 'Done' : 'Backlog',
      priority: i % 2 === 0 ? 'High' : 'Low',
      estimate: (i % 8) + 1,
    })),
  },
  'long-text': { ...stateArgs.default, headerText: 'Work items insight with a considerably longer header that has to wrap at the narrow viewport' },
  emoji: { ...stateArgs.default, headerText: '📊 Work items insight' },
  diacritics: { ...stateArgs.default, headerText: 'Insight de itens — ação' },
  rtl: { ...stateArgs.default, headerText: 'تحليل عناصر العمل' },
};
