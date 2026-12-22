/** Story data for InputCheckbox read by the generated stories. */
export const LABEL = 'Add to current cycle';
export const HELPER = 'You can move it later.';
export const ERROR = 'Choose a cycle before continuing.';
export const SUCCESS = 'Saved!';

/** Long copy: the pt-BR/es +30 % width case the whole-label rule is measured against. */
export const LONG = 'Accept the terms of service and the privacy policy for every workspace you belong to';

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { label: LABEL, helper: HELPER },
  checked: { value: true },
  mixed: { value: true, indeterminate: true },
  disabled: { disabled: true },
  // Required is not invalid on first paint; the play blurs before the message.
  invalid: { required: true },
  error: { error: ERROR },
  // Extra frames the contract omits (success, disabled/error crosses).
  success: { success: SUCCESS },
  checkedDisabled: { value: true, disabled: true },
  checkedError: { value: true, error: ERROR },
  mixedDisabled: { value: true, indeterminate: true, disabled: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { label: LONG, helper: LONG },
  emoji: { label: '✅ ' + LABEL, helper: '🎉 ' + HELPER },
  diacritics: { label: 'Aceitar os termos — ação', helper: 'Você pode alterar depois.' },
  rtl: { label: 'قبول الشروط', helper: 'يمكنك التغيير لاحقًا.' },
};
