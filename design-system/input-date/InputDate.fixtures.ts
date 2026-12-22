/**
 * Story data for InputDate; the generated stories read these exports only.
 */
import { fn } from 'storybook/test';

/** Every emission the stories make lands here; a play reads the last one, so ordering across stories is safe. */
export const changed = fn();

/** The one day every country row renders: the SAME value under six locales is rule 6's own proof. */
export const DAY = '2026-12-31';

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { label: 'Due date', helper: 'The day this work item is due.', value: DAY, onChange: changed },
  // `open`/`closed`/`sheet` are gestures, not props: the play tells the story.
  open: {},
  closed: {},
  disabled: { disabled: true },
  // A valid day outside min: the red state, its message and blocked native validity.
  invalid: { value: '2026-01-05', min: '2026-06-01', max: '2026-12-31' },
  error: { error: 'That due date is in the past.' },
  // `success` is the helper's third state, not in the generated set; see .more.stories.
  success: { value: DAY, success: 'Due date accepted.' },
  sheet: {},
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

/** One row per country on the SAME day: the display follows the locale, the value does not (rule 6). */
export const countriesArgs: Record<string, Record<string, unknown>> = {
  BR: { country: 'BR', value: DAY, label: 'Due date — BR' },
  US: { country: 'US', value: DAY, label: 'Due date — US' },
  CA: { country: 'CA', value: DAY, label: 'Due date — CA' },
  FR: { country: 'FR', value: DAY, label: 'Due date — FR' },
  ES: { country: 'ES', value: DAY, label: 'Due date — ES' },
  AU: { country: 'AU', value: DAY, label: 'Due date — AU' },
};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { label: 'The day this reporting period is closed for accounting — the whole label on one line', helper: 'Long helper copy that wraps between words at a phone width without ever scrolling sideways.' },
  emoji: { label: '✅ Close date', error: '⚠️ That day is already closed.' },
  diacritics: { label: 'Data de encerramento — ação', helper: 'O período fecha neste dia.' },
  rtl: { label: 'تاريخ الإغلاق', helper: 'اليوم الذي تُغلق فيه الفترة.' },
};
