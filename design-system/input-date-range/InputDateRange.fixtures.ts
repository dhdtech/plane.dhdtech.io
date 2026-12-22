/** Story data for InputDateRange used by the generated stories. */
import { fn } from 'storybook/test';

export const changed = fn();

/** The one period every country row renders: the same pair under six locales is rule 6's own proof. */
export const FROM = '2026-12-01';
export const TO = '2026-12-31';

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { label: 'Cycle dates', helper: 'The days this cycle covers.', value: [FROM, TO], onChange: changed },
  // open, closed and sheet are gesture and viewport states; the play drives them.
  open: {},
  closed: {},
  disabled: { disabled: true },
  invalid: { value: ['2026-01-05', null], min: '2026-06-01', max: '2026-12-31' },
  error: { error: 'That cycle is already archived.' },
  sheet: {},
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {
  BR: { country: 'BR', value: [FROM, TO], label: 'Cycle dates — BR' },
  US: { country: 'US', value: [FROM, TO], label: 'Cycle dates — US' },
  CA: { country: 'CA', value: [FROM, TO], label: 'Cycle dates — CA' },
  FR: { country: 'FR', value: [FROM, TO], label: 'Cycle dates — FR' },
  ES: { country: 'ES', value: [FROM, TO], label: 'Cycle dates — ES' },
  AU: { country: 'AU', value: [FROM, TO], label: 'Cycle dates — AU' },
};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { label: 'The billing period this run closes for the whole accounting year', helper: 'Long helper copy that wraps between words at a phone width without scrolling sideways.' },
  emoji: { label: '✅ Billing period', error: '⚠️ That period is already invoiced.' },
  diacritics: { label: 'Período de faturamento — ação', helper: 'Os dias que este período cobre.' },
  rtl: { label: 'فترة الفوترة', helper: 'الأيام التي تغطيها هذه الفترة.' },
};
