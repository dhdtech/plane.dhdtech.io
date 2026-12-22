/** Story data for SegmentedControl read by the generated stories. */
import type { Option } from '../types';

/** Three whole labels: every item is one line, in full, and the row fits the room it is given (§15). */
export const OPTIONS: Array<Option> = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
];

/** The event payload the plays read back: `onChange` carries the selected option's value. */
export const calls: Array<string> = [];
/** Record the selected option value.
 *
 * @param value - Selected option value.
 */
export const onChange = (value: string): void => {
  calls.push(value);
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { options: OPTIONS, value: 'week', onChange },
  selected: { value: 'day' },
  disabled: { disabled: true },
  // `active` is pointer-held and has no prop driver: the story is told by its play.
  active: {},
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

/** `options` is an ARRAY, so a string cannot stand in for it: each kind is a complete value for the prop. */
export const stressArgs: Record<string, Record<string, unknown>> = {
  options: {
    empty: [],
    one: [{ value: 'day', label: 'Day' }],
    many: [
      { value: 'd', label: 'Day' },
      { value: 'w', label: 'Week' },
      { value: 'm', label: 'Month' },
      { value: 'q', label: 'Quarter' },
      { value: 'y', label: 'Year' },
    ],
    'long-text': [
      { value: 'a', label: 'Everything that happened in the last thirty days' },
      { value: 'b', label: 'Everything that happened in the last twelve months' },
    ],
    emoji: [
      { value: 'a', label: '✅ Day' },
      { value: 'b', label: '📅 Week' },
    ],
    diacritics: [
      { value: 'a', label: 'Ação' },
      { value: 'b', label: 'Configuração' },
    ],
    rtl: [
      { value: 'a', label: 'اليوم' },
      { value: 'b', label: 'الشهر' },
    ],
  },
};
