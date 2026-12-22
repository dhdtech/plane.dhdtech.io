/** Story data for DatePickerField; generated stories read these exports only. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    label: 'Start and due date',
    helper: 'Choose the calendar days for this work item.',
    start: '2026-03-15',
    due: '2026-03-20',
    startOfWeek: 0,
    timezone: 'UTC',
  },
  open: { open: true },
  disabled: { disabled: true },
  invalid: { invalid: true },
  error: { error: 'The due date cannot be before the start date.' },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { label: 'Start and due date for the full accounting reporting period' },
  emoji: { label: '📅 Dates', helper: '✅ Saved' },
  diacritics: { label: 'Data de início e prazo', helper: 'Escolha os dias.' },
  rtl: { label: 'تاريخ البدء والاستحقاق' },
};
