/** Story data for MiniCharts; the story generator reads these exports. */

export const burndownData = [
  { day: 'D1', remaining: 40, ideal: 40 },
  { day: 'D2', remaining: 34, ideal: 32 },
  { day: 'D3', remaining: 28, ideal: 24 },
  { day: 'D4', remaining: 19, ideal: 16 },
  { day: 'D5', remaining: 8, ideal: 8 },
];

export const distributionData = [
  { group: 'High', items: 12 },
  { group: 'Medium', items: 18 },
  { group: 'Low', items: 9 },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    context: 'cycle',
    variant: 'burndown',
    source: 'overview',
    display: 'inline',
    data: burndownData,
    value: 68,
    title: 'Cycle burn-down',
    summary: 'Cycle burn-down: remaining and ideal work items per day.',
    loading: false,
    error: null,
  },
  loading: { loading: true },
  error: { error: 'Could not load the mini chart.' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const progressArgs: Record<string, unknown> = {
  ...stateArgs.default,
  context: 'cycle',
  variant: 'progress',
  value: 68,
  title: 'Cycle progress',
  summary: 'Cycle progress is 68 percent complete.',
};

export const priorityArgs: Record<string, unknown> = {
  ...stateArgs.default,
  context: 'profile',
  variant: 'priority',
  source: 'priority',
  data: distributionData,
  title: 'Priority distribution',
  summary: 'Work item priority distribution: High, Medium and Low.',
};

export const peekArgs: Record<string, unknown> = { ...stateArgs.default, context: 'project', display: 'peek' };
export const fullscreenArgs: Record<string, unknown> = { ...stateArgs.default, context: 'module', display: 'fullscreen' };

export const stressArgs: Record<string, Record<string, unknown>> = {
  many: {
    ...stateArgs.default,
    data: Array.from({ length: 30 }, (_, i) => ({ day: `D${i + 1}`, remaining: 40 - i, ideal: 40 - i })),
  },
  'long-text': { ...stateArgs.default, title: 'Cycle burn-down with a considerably longer title that wraps on a phone' },
  emoji: { ...stateArgs.default, title: '📉 Cycle burn-down' },
  diacritics: { ...stateArgs.default, title: 'Queima do ciclo — ação' },
  rtl: { ...stateArgs.default, title: 'حرق الدورة' },
};
