/** Story data for InputDatetimeRange; the generated stories read these exports only. */
import { fn } from 'storybook/test';

export const changed = fn();

/** The one window every country row renders: the same pair under six locales is rule 6's own proof. */
export const FROM = '2026-12-01T09:00';
export const TO = '2026-12-31T17:00';

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { label: 'Cycle window', helper: 'The local start and end of the cycle.', value: [FROM, TO], onChange: changed },
  // open, closed and sheet are gesture and viewport states: the play drives them.
  open: {},
  closed: {},
  disabled: { disabled: true },
  invalid: { value: ['2026-01-05T09:00', null], min: '2026-06-01', max: '2026-12-31' },
  error: { error: 'That window overlaps another cycle.' },
  sheet: {},
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {
  BR: { country: 'BR', value: [FROM, TO], label: 'Cycle window — BR' },
  US: { country: 'US', value: [FROM, TO], label: 'Cycle window — US' },
  CA: { country: 'CA', value: [FROM, TO], label: 'Cycle window — CA' },
  FR: { country: 'FR', value: [FROM, TO], label: 'Cycle window — FR' },
  ES: { country: 'ES', value: [FROM, TO], label: 'Cycle window — ES' },
  AU: { country: 'AU', value: [FROM, TO], label: 'Cycle window — AU' },
};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { label: 'The local maintenance window booked for the whole accounting period', helper: 'Long helper copy that wraps between words at a phone width without scrolling sideways.' },
  emoji: { label: '✅ Maintenance window', error: '⚠️ That window overlaps one already booked.' },
  diacritics: { label: 'Janela de manutenção — ação', helper: 'O início e o fim locais da janela.' },
  rtl: { label: 'نافذة الصيانة', helper: 'البداية والنهاية المحلية للنافذة.' },
};
