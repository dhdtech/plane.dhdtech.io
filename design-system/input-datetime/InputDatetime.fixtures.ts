/**
 * Story data for InputDatetime; the generated stories read these exports and nothing else.
 */
import { fn } from 'storybook/test';

export const changed = fn();

/** The one instant every country row renders: the same value under six locales is rule 6's own proof. */
export const AT = '2026-12-31T14:30';

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { label: 'Sprint review starts', helper: 'The local time the sprint review starts.', value: AT, onChange: changed },
  // `open`, `closed` and `sheet` are gesture and viewport: the play drives them.
  open: {},
  closed: {},
  disabled: { disabled: true },
  invalid: { value: '2026-01-05T09:00', min: '2026-06-01', max: '2026-12-31' },
  error: { error: 'That time slot is already booked.' },
  sheet: {},
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {
  BR: { country: 'BR', value: AT, label: 'Sprint review starts — BR' },
  US: { country: 'US', value: AT, label: 'Sprint review starts — US' },
  CA: { country: 'CA', value: AT, label: 'Sprint review starts — CA' },
  FR: { country: 'FR', value: AT, label: 'Sprint review starts — FR' },
  ES: { country: 'ES', value: AT, label: 'Sprint review starts — ES' },
  AU: { country: 'AU', value: AT, label: 'Sprint review starts — AU' },
};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { label: 'The local time this review opens for the whole accounting period', helper: 'Long helper copy that wraps between words at a phone width without scrolling sideways.' },
  emoji: { label: '✅ Review opens', error: '⚠️ That slot is already taken.' },
  diacritics: { label: 'Reunião começa — ação', helper: 'O horário local em que a revisão abre.' },
  rtl: { label: 'وقت بدء المراجعة', helper: 'التوقيت المحلي لبدء المراجعة.' },
};
