/** Story data for WorkItemCharts; the story generator reads these exports. */

export const data = [
  { date: '2026-01-04', created: 12, resolved: 9, priority: 'high', state: 'backlog' },
  { date: '2026-01-18', created: 18, resolved: 14, priority: 'low', state: 'started' },
  { date: '2026-02-06', created: 15, resolved: 17, priority: 'high', state: 'done' },
  { date: '2026-02-20', created: 21, resolved: 16, priority: 'medium', state: 'started' },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    data,
    title: 'Work items',
    xAxis: 'date',
    yAxis: 'created',
    groupBy: 'priority',
    dateGrouping: 'month',
    model: 'basic',
    view: 'created-resolved',
    seriesKeys: null,
    summary: 'Created and resolved work items per month.',
    loading: false,
    error: null,
    partial: false,
  },
  loading: { loading: true },
  error: { error: 'Could not load work item analytics.' },
  partial: { partial: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const customizedArgs: Record<string, unknown> = { ...stateArgs.default, view: 'customized', yAxis: 'resolved' };

export const stackedArgs: Record<string, unknown> = { ...customizedArgs, model: 'stacked' };

export const stressArgs: Record<string, Record<string, unknown>> = {
  many: {
    ...stateArgs.default,
    data: Array.from({ length: 40 }, (_, i) => ({
      date: `2026-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`,
      created: 10 + i,
      resolved: 8 + i,
      priority: i % 2 === 0 ? 'high' : 'low',
      state: 'backlog',
    })),
  },
  'long-text': { ...stateArgs.default, title: 'Work item analytics with a considerably longer title that wraps at the narrow viewport' },
  emoji: { ...stateArgs.default, title: '📊 Work items' },
  diacritics: { ...stateArgs.default, title: 'Itens de trabalho — ação' },
  rtl: { ...stateArgs.default, title: 'عناصر العمل' },
};
