/** Story data for Legend consumed by the generated stories. */
// Story data for Legend -- the model fills it; generated stories read these exports.
import type { LegendItem } from '../types';

/** A real key: three series, each riding the token its stroke rides, each with a countable value. */
export const ITEMS: Array<LegendItem> = [
  { label: 'Started', color: 'color.chart.series.1', value: 42 },
  { label: 'Completed', color: 'color.chart.series.2', value: 28 },
  { label: 'Backlog', color: 'color.chart.series.3', value: 30 },
];

export const VALUE_SUFFIX = '%';

/** The page's `hidden` set; each entry names the series toggled off. */
export const HIDDEN: Array<number> = [];

/** `{ index, hidden }` -- the payload the entry declares, recorded so a play can read it back. */
export const toggles: Array<{ index: number; hidden: boolean }> = [];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    items: ITEMS,
    valueSuffix: VALUE_SUFFIX,
    hidden: HIDDEN,
    'aria-label': 'Work items by state',
    onToggle: (payload: { index: number; hidden: boolean }) => {
      toggles.push(payload);
    },
  },
  // `pressed` is carried by the items themselves; the frame's args carry nothing.
  'pressed': {},
  // The static frame: no onToggle, so every row is a plain li with no button.
  static: {
    items: ITEMS,
    valueSuffix: VALUE_SUFFIX,
    'aria-label': 'Work items by state',
  },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  valueSuffix: { with: { valueSuffix: VALUE_SUFFIX }, without: {} },
  hidden: { with: { hidden: [1] }, without: {} },
};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  // Keyed by PROP name then stress kind; each value is the prop's value, not a bag.
  items: {
    empty: [],
    one: [ITEMS[0]],
    many: Array.from({ length: 8 }, (_, i) => ({ label: `Series ${i + 1}`, color: `color.chart.series.${(i % 6) + 1}`, value: (i + 1) * 7 })),
    'long-text': [
      { label: 'Direct — including every campaign whose source could not be attributed to another channel', color: 'color.chart.series.1', value: 42 },
      { label: 'Referral', color: 'color.chart.series.2', value: 28 },
    ],
    emoji: [{ label: '🔗 Direct', color: 'color.chart.series.1', value: 42 }],
    diacritics: [{ label: 'Indicação', color: 'color.chart.series.2', value: 28 }],
    rtl: [{ label: 'مباشر', color: 'color.chart.series.1', value: 42 }],
  },
  // A toggled-off series at the sweep: `hidden: [1]` drops its pressed state and glyph.
  hidden: { one: [1] },
};
