/** Story data for InputSlider; generated stories read these exports and nothing else. */
export const LABEL = 'Cycle completion';
export const HELPER = 'Between 0 and 100, in steps of 10.';
export const ERROR = 'Pick a completion between 0 and 100.';
export const SUCCESS = 'Saved!';

export const stateArgs: Record<string, Record<string, unknown>> = {
  // No value: pinned demo cannot be dragged or stepped; resting is at min.
  default: { label: LABEL, helper: HELPER, min: 0, max: 100, step: 10, ticks: true, labels: true },
  disabled: { disabled: true },
  // A required slider with no finite value IS invalid; the args alone set that state.
  invalid: { required: true, value: Number.NaN },
  error: { error: ERROR },
  // active has no prop driver; its story is told by its play in InputSlider.plays.
  active: {},
  // Ranged form (value: [number, number]); generated state set omits it.
  range: { label: LABEL, helper: HELPER, min: 0, max: 100, step: 10, ticks: true, labels: true, value: [25, 75] },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

const LONG = 'Budget per seat, in the workspace currency, before tax and before any discount';

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { label: LONG, helper: LONG },
  emoji: { label: '💸 ' + LABEL, helper: '🎉 ' + HELPER },
  diacritics: { label: 'Orçamento por licença — ação', helper: 'Você pode alterar depois.' },
  rtl: { label: 'الميزانية لكل مقعد', helper: 'يمكنك التغيير لاحقًا.' },
};
