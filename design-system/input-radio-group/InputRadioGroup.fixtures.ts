/** Story data for InputRadioGroup, consumed by the generated stories. */
import type { Option } from '../types';

export const LABEL = 'Billing cycle';
export const HELPER = 'You can change this on the next invoice.';
export const ERROR = 'Pick a billing cycle before continuing.';
export const SUCCESS = 'Saved!';

/** Real fixture data: an array-driven component with no options renders an empty frame. */
export const OPTIONS: Array<Option> = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'yearly', label: 'Yearly' },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { name: 'billing-cycle', options: OPTIONS, label: LABEL, helper: HELPER },
  selected: { value: 'quarterly' },
  disabled: { disabled: true },
  // A required group with nothing selected IS invalid -- args alone set its state.
  invalid: { required: true },
  error: { error: ERROR },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

const LONG = 'Quarterly, billed on the first business day of every third month';

export const stressArgs: Record<string, Record<string, unknown>> = {
  empty: { options: [] },
  one: { options: [{ value: 'only', label: 'Monthly' }] },
  many: {
    options: Array.from({ length: 24 }, (_unused, i) => ({ value: `plan-${i}`, label: `Plan ${i + 1}` })),
  },
  'long-text': { options: [{ value: 'quarterly', label: LONG }, ...OPTIONS.slice(0, 1)] },
  emoji: { options: [{ value: 'monthly', label: '🗓 Monthly' }, { value: 'yearly', label: '🎉 Yearly' }] },
  diacritics: { options: [{ value: 'mensal', label: 'Mensal — ação' }, { value: 'anual', label: 'Anual' }] },
  rtl: { options: [{ value: 'monthly', label: 'شهري' }, { value: 'yearly', label: 'سنوي' }] },
};
