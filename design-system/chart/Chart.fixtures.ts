/** Story data for Chart; the story generator reads these exports. */

/** One row per month, three numeric series: the legend's item count is the series count, never the drawn count. */
export const data: Array<Record<string, unknown>> = [
  { month: 'Jan', created: 4200, started: 3900, completed: 120 },
  { month: 'Feb', created: 5100, started: 4400, completed: 138 },
  { month: 'Mar', created: 4800, started: 4700, completed: 131 },
  { month: 'Apr', created: 6300, started: 5200, completed: 162 },
  { month: 'May', created: 5900, started: 5600, completed: 151 },
  { month: 'Jun', created: 7100, started: 6400, completed: 178 },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    type: 'line',
    data,
    summary: 'Work items created, started and completed per month, January to June.',
    narrow: { maxSeries: 2, legend: 'toggle', ticks: 3, touch: true },
    axes: { x: 'Month', y: 'Work items' },
    renderTooltip: (payload: { label: string; series: string; value: number | null }) => `${payload.label} · ${payload.series}: ${payload.value ?? ''}`,
  },
  loading: { loading: true },
  // Two series, one point, nothing to plot: the empty frame is the dataset's own shape.
  empty: { data: [] },
  error: { error: 'Could not load the chart.' },
  // pinned has no prop driver; its play drives the tap state.
  pinned: {},
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

/** §24 / D30: one dataset per value of `chart.type`, each shaped for its own geometry so the drawing is
 *  derivable from the data — a stream through ordered stages (`flow`), one measure across categories
 *  (`pie`), a single value on a circular scale (`radial`), and the monthly table (`data`). */
export const flowData: Array<Record<string, unknown>> = [
  { stage: 'Created', items: 12400 },
  { stage: 'Triaged', items: 11870 },
  { stage: 'Started', items: 10420 },
  { stage: 'In Review', items: 9860 },
  { stage: 'Completed', items: 8410 },
];

export const pieData: Array<Record<string, unknown>> = [
  { module: 'Payments', items: 420 },
  { module: 'Onboarding', items: 380 },
  { module: 'Notifications', items: 260 },
  { module: 'Reporting', items: 190 },
];

export const radialData: Array<Record<string, unknown>> = [{ metric: 'Cycle progress', utilisation: 78 }];

/** CHART-01 extended types: each carries its own shape so the drawing is derivable from the data. */
export const areaArgs: { data: Array<Record<string, unknown>>; summary: string } = {
  data,
  summary: 'Work items created, started and completed per month, drawn as an area chart.',
};

export const radarArgs: { data: Array<Record<string, unknown>>; summary: string } = {
  data: [
    { focus: 'Delivery', planned: 8, actual: 7 },
    { focus: 'Quality', planned: 6, actual: 8 },
    { focus: 'Velocity', planned: 9, actual: 6 },
    { focus: 'Reliability', planned: 7, actual: 7 },
  ],
  summary: 'Project insights radar: delivery, quality, velocity and reliability against plan.',
};

export const scatterArgs: { data: Array<Record<string, unknown>>; summary: string } = {
  data: [
    { sprint: 'S1', velocity: 12, scope: 14 },
    { sprint: 'S2', velocity: 15, scope: 16 },
    { sprint: 'S3', velocity: 11, scope: 13 },
    { sprint: 'S4', velocity: 18, scope: 17 },
  ],
  summary: 'Sprint velocity against scope for four sprints, drawn as a scatter plot.',
};

export const treemapArgs: { data: Array<Record<string, unknown>>; summary: string } = {
  data: [
    { module: 'Payments', items: 420 },
    { module: 'Onboarding', items: 380 },
    { module: 'Notifications', items: 260 },
    { module: 'Reporting', items: 190 },
  ],
  summary: 'Work items by module, drawn as a treemap.',
};

export const axesArgs: Record<string, unknown> = {
  ...stateArgs.default,
  axes: { x: 'Month', y: 'Work items', grid: false },
};

export const marginArgs: Record<string, unknown> = {
  ...stateArgs.default,
  margin: { top: 8, right: 12, bottom: 16, left: 20 },
};

export const seriesKeysArgs: Record<string, unknown> = {
  ...stateArgs.default,
  data: [
    { month: 'Jan', alpha: 4, beta: 6, gamma: 2 },
    { month: 'Feb', alpha: 5, beta: 7, gamma: 3 },
  ],
  seriesKeys: ['beta', 'alpha'],
};

export const stackedArgs: Record<string, unknown> = {
  ...stateArgs.default,
  type: 'bar',
  stacked: true,
};

export const propertiesArgs: Record<string, unknown> = {
  ...stateArgs.default,
  properties: { areaOpacity: 0.4, barRadius: 6, lineWidth: 4, pointRadius: 5, radarOpacity: 0.3 },
};

export const accessibleTableArgs: Record<string, unknown> = {
  ...stateArgs.default,
  accessibleTable: true,
};

export const typeArgs: Record<'bar' | 'flow' | 'pie' | 'radial' | 'data', { data: Array<Record<string, unknown>>; summary: string }> = {
  bar: { data, summary: 'Work items created, started and completed per month, drawn as bars.' },
  flow: { data: flowData, summary: 'Work items created, triaged, started, reviewed and completed, in order.' },
  pie: { data: pieData, summary: 'Work items by module: Payments, Onboarding, Notifications and Reporting.' },
  radial: { data: radialData, summary: 'Cycle progress is 78 of 100 against the target.' },
  data: { data, summary: 'Work items created, started and completed per month, drawn as a table.' },
};

/** The cap every story's `narrow.maxSeries` declares, and the rule it rides on (`Chart.tsx` `useNarrow`,
 *  the `--breakpoint-sm` token): the drawn series is the dataset's, capped where the frame is narrow.
 *  Read here rather than assumed from a default width -- the suite's canvas and the sweep's 1440 are
 *  different frames, and a count typed for one of them fails the other. */
export const NARROW_MAX_SERIES = 2;
/**
 * Return the number of series drawn at the document's current width.
 *
 * @param doc - The document whose viewport is measured.
 * @param seriesCount - The dataset's declared series count.
 * @returns The drawn series count, capped at `NARROW_MAX_SERIES` on narrow frames.
 */
export const drawnSeries = (doc: Document, seriesCount: number): number => {
  const win = doc.defaultView!;
  const declared = win.getComputedStyle(doc.documentElement).getPropertyValue('--breakpoint-sm').trim();
  return win.matchMedia(`(max-width: ${declared || '640px'})`).matches ? Math.min(seriesCount, NARROW_MAX_SERIES) : seriesCount;
};

export const stressArgs: Record<string, Record<string, unknown>> = {
  one: { ...stateArgs.default, data: [data[0]] },
  many: { ...stateArgs.default, data: Array.from({ length: 60 }, (_, i) => ({ month: `M${i + 1}`, created: 1000 + i * 37, started: 900 + i * 29, completed: 80 + i })) },
  'huge-number': { ...stateArgs.default, data: data.map((row) => ({ ...row, created: (row.created as number) * 1_000_000 })) },
  'long-text': { ...stateArgs.default, summary: `${stateArgs.default.summary as string} — and a considerably longer tail so the summary has to wrap rather than truncate.` },
  emoji: { ...stateArgs.default, summary: '📈 Billed, collected and hours' },
  diacritics: { ...stateArgs.default, summary: 'Faturamento, recebido e horas por mês — ação' },
  rtl: { ...stateArgs.default, summary: 'الفواتير والمحصل والساعات لكل شهر' },
};

/** contract chart.force_locale: the axis ticks, the tooltip and the readout follow the requested locale. */
export const localeArgs: Record<string, unknown> = { ...stateArgs.default, force_locale: 'pt-BR' };

/** §11 small viewport: a dataset wider than a phone's card. The table is a drawing of EVERY column, so it
 *  has to scroll inside its own box rather than clip -- nine columns cannot fit 320 px. */
export const wideData: Array<Record<string, unknown>> = [
  { month: 'Jan', created: 4200, triaged: 3900, started: 120, completed: 88, cancelled: 12, open: 31, escalated: 4, reopened: 2 },
  { month: 'Feb', created: 5100, triaged: 4400, started: 138, completed: 92, cancelled: 9, open: 24, escalated: 3, reopened: 1 },
  { month: 'Mar', created: 4800, triaged: 4700, started: 131, completed: 95, cancelled: 6, open: 19, escalated: 2, reopened: 0 },
  { month: 'Apr', created: 6300, triaged: 5200, started: 162, completed: 101, cancelled: 8, open: 27, escalated: 5, reopened: 3 },
  { month: 'May', created: 5900, triaged: 5600, started: 151, completed: 99, cancelled: 7, open: 22, escalated: 1, reopened: 1 },
  { month: 'Jun', created: 7100, triaged: 6400, started: 178, completed: 110, cancelled: 5, open: 18, escalated: 0, reopened: 0 },
];

export const wideArgs: Record<string, unknown> = {
  type: 'data',
  data: wideData,
  summary: 'Monthly work item and workflow counts, January to June.',
};
