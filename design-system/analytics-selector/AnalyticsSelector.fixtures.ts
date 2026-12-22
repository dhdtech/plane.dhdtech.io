/** Story data for AnalyticsSelector; the story generator reads these exports. */

const metricOptions = [
  { value: 'created', label: 'Created' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'backlog', label: 'Backlog' },
];
const groupOptions = [
  { value: 'priority', label: 'Priority' },
  { value: 'state', label: 'State' },
  { value: 'assignee', label: 'Assignee' },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    label: 'Analytics parameters',
    params: { metric: 'created', groupBy: 'priority' },
    parameters: [
      { key: 'metric', label: 'Metric', value: 'created', options: metricOptions },
      { key: 'groupBy', label: 'Group by', value: 'priority', options: groupOptions },
    ],
    disabled: false,
    loading: false,
  },
  disabled: { disabled: true },
  loading: { loading: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  many: {
    ...stateArgs.default,
    parameters: Array.from({ length: 8 }, (_, i) => ({
      key: `param-${i}`,
      label: `Parameter ${i + 1}`,
      value: 'created',
      options: metricOptions,
    })),
  },
  'long-text': { ...stateArgs.default, label: 'Analytics parameters with a considerably longer group name that wraps' },
  emoji: { ...stateArgs.default, label: '📊 Analytics parameters' },
  diacritics: { ...stateArgs.default, label: 'Parâmetros de análise — ação' },
  rtl: { ...stateArgs.default, label: 'معلمات التحليلات' },
};
