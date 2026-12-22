/**
 * Story data for GanttChart -- the model fills it.
 * The generated stories read these exports and nothing else.
 */
const WINDOW = { start: '2026-02-01T00:00:00.000Z', end: '2026-03-01T00:00:00.000Z' };
/** A fixed clock: the overdue tail and the today marker are the same in every frame, run after run. */
const NOW = Date.parse('2026-02-15T12:00:00.000Z');

const LANES = [
  { id: 'dana', name: 'Dana Alves' },
  { id: 'rui', name: 'Rui Pinto' },
];

type Row = { id: string; label: string; start: string; end: string; laneId: string; dependsOn?: string[] };

const ROWS: Row[] = [
  { id: 'r1', label: 'Website Redesign — discovery', start: '2026-02-03T00:00:00.000Z', end: '2026-02-20T00:00:00.000Z', laneId: 'dana' },
  { id: 'r2', label: 'Mobile App — beta launch', start: '2026-02-12T00:00:00.000Z', end: '2026-02-26T00:00:00.000Z', laneId: 'dana', dependsOn: ['r1'] },
  { id: 'r3', label: 'Q4 Roadmap — planning', start: '2026-02-14T00:00:00.000Z', end: '2026-02-25T00:00:00.000Z', laneId: 'rui' },
];

/** One record whose planned end is behind the clock: the overdue frame in isolation. */
const ROWS_OVERDUE: Row[] = [
  { id: 'r1', label: 'Website Redesign — discovery', start: '2026-02-03T00:00:00.000Z', end: '2026-02-24T00:00:00.000Z', laneId: 'dana' },
  { id: 'r2', label: 'Mobile App — beta launch', start: '2026-02-04T00:00:00.000Z', end: '2026-02-09T00:00:00.000Z', laneId: 'dana', dependsOn: ['r1'] },
];

const base = {
  id: 'gantt-default', rows: ROWS, lanes: LANES, window: WINDOW, now: NOW, zoom: 'day' as const,
  quarterScale: false, fullscreen: false, selectable: false, selection: [], resizeHandles: false,
  reorderable: false, addRow: false, addDate: null, hasMore: false, loadingMore: false,
  lazyRows: 0, scrollSync: false, rowHeight: null,
  // The legend the page supplies: one row per lane with its scheduled count.
  legend: [
    { label: 'Dana Alves', color: 'color.chart.series.1', value: 2 },
    { label: 'Rui Pinto', color: 'color.chart.series.2', value: 1 },
  ],
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  // The story is the gesture, told by its play: `selected` opens the inspector.
  'selected': { id: 'gantt-selected' },
  'expanded': { id: 'gantt-expanded' },
  // A collapsed lane is persisted, so the frame is told entirely by its play.
  'collapsed': { id: 'gantt-collapsed' },
  'collapsed-lane': { id: 'gantt-collapsed-lane' },
  'overdue': { id: 'gantt-overdue', rows: ROWS_OVERDUE },
  'loading': { id: 'gantt-loading', status: ['loading'] },
  'empty': { id: 'gantt-empty', rows: [] },
  'fullscreen': { id: 'gantt-fullscreen', fullscreen: true },
  'loading-more': { id: 'gantt-loading-more', loadingMore: true, hasMore: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { ...base, id: 'gantt-long', rows: [{ id: 'long', label: 'Reconcile every open supplier account against the purchase ledger and the goods receipt note before the quarter closes', start: '2026-02-03T00:00:00.000Z', end: '2026-02-20T00:00:00.000Z', laneId: 'dana' }] },
  emoji: { ...base, id: 'gantt-emoji', rows: [{ id: 'emoji', label: '🚀 Ship the migration', start: '2026-02-03T00:00:00.000Z', end: '2026-02-10T00:00:00.000Z', laneId: 'dana' }] },
  diacritics: { ...base, id: 'gantt-dia', rows: [{ id: 'dia', label: 'Verificar a configuração — ação', start: '2026-02-03T00:00:00.000Z', end: '2026-02-10T00:00:00.000Z', laneId: 'dana' }] },
  rtl: { ...base, id: 'gantt-rtl', rows: [{ id: 'rtl', label: 'تحقق من الإعداد', start: '2026-02-03T00:00:00.000Z', end: '2026-02-10T00:00:00.000Z', laneId: 'dana' }] },
};
