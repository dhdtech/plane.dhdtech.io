/** Story data for HeatmapChart; the generated stories read these exports and nothing else. */
import type { HeatCell } from '../types';

export const xLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
export const yLabels = ['W1', 'W2', 'W3', 'W4'];

/** Every cell the chart emitted, in order: the plays read it, the fixtures reset it. */
export const picked: Array<HeatCell> = [];
/**
 * Clears the recorded picks so each play starts empty.
 * @returns Nothing.
 */
export const reset = () => {
  picked.length = 0;
};

const PLANTED: Array<Array<number>> = [
  [12, 18, 9, 22, 14],
  [26, 31, 17, 28, 20],
  [8, 11, 6, 13, 10],
  [35, 42, 21, 38, 29],
];

/** One `HeatCell` per x/y pair, with the bucket the ramp places it in. */
export const data: Array<HeatCell> = yLabels.flatMap((y, yi) =>
  xLabels.map((x, xi) => {
    const value = PLANTED[yi][xi];
    return { x, y, value, formatted: `${value}h`, bucket: value < 15 ? 0 : value < 30 ? 1 : 2 };
  }),
);

/** Diverging data: values straddle a midpoint (0) so the ramp draws BOTH ends -- below the midpoint on
 *  the low mark, above it on the high mark. The sequential fixture never reaches the high ramp end. */
export const divergingData: Array<HeatCell> = yLabels.flatMap((y, yi) =>
  xLabels.map((x, xi) => {
    const value = PLANTED[yi][xi] - 21;
    return { x, y, value, formatted: String(value), bucket: value < 0 ? 0 : value < 12 ? 1 : 2 };
  }),
);

/** The `scale: 'diverging'` frame's args: the contract's two-way ramp is drawn and its ends are read. */
export const divergingArgs: Record<string, unknown> = {
  data: divergingData,
  xLabels,
  yLabels,
  scale: 'diverging',
  summary: 'Change per weekday, four weeks.',
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    data,
    xLabels,
    yLabels,
    scale: 'sequential',
    summary: 'Hours logged per weekday, four weeks.',
    onSelect: (cell: HeatCell) => picked.push(cell),
  },
  loading: { loading: true },
  // An empty matrix renders the empty state, never a grid of blank cells.
  empty: { data: [] },
  error: { error: 'Could not load the matrix.' },
  // `selected` is the focus and the activation, which no prop names; the play tells it.
  selected: {},
};

/** The `force_locale` frame's args: values are left unformatted so the prop alone decides their digits,
 *  and they are large enough that pt-BR grouping ("6.000") differs from en-US ("6,000"). */
export const localeArgs: Record<string, unknown> = {
  ...stateArgs.default,
  data: data.map((cell) => ({ ...cell, value: cell.value * 1000, formatted: null })),
  force_locale: 'pt-BR',
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  one: { ...stateArgs.default, data: [data[0]], xLabels: [xLabels[0]], yLabels: [yLabels[0]] },
  many: {
    ...stateArgs.default,
    xLabels: Array.from({ length: 24 }, (_, i) => `${i}:00`),
    yLabels: Array.from({ length: 7 }, (_, i) => `Day ${i + 1}`),
    data: Array.from({ length: 7 }, (_, yi) =>
      Array.from({ length: 24 }, (_, xi) => ({ x: `${xi}:00`, y: `Day ${yi + 1}`, value: (yi * 7 + xi) % 40, bucket: 1 })),
    ).flat(),
  },
  'huge-number': { ...stateArgs.default, data: data.map((cell) => ({ ...cell, value: cell.value * 1_000_000, formatted: undefined })) },
  'long-text': { ...stateArgs.default, summary: `${stateArgs.default.summary as string} — and a considerably longer tail so the summary has to wrap rather than truncate.` },
  emoji: { ...stateArgs.default, summary: '🔥 Hours logged per weekday' },
  diacritics: { ...stateArgs.default, summary: 'Horas registradas por dia da semana — ação' },
  rtl: { ...stateArgs.default, summary: 'الساعات المسجلة لكل يوم من الأسبوع' },
};
