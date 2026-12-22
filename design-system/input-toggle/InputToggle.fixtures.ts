/** Story data for InputToggle; generated stories read these exports only. */
export const LABEL = 'Work item activity emails';
export const HELPER = 'A digest of changes arrives every Monday.';
export const ERROR = 'Turn activity emails on before continuing.';
export const SUCCESS = 'Saved!';

const LONG = 'Send a weekly digest of everything that changed in every workspace you belong to';

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { label: LABEL, helper: HELPER },
  checked: { value: true },
  disabled: { disabled: true },
  loading: { loading: true },
  // A required switch left off IS invalid -- the args set the invalid frame.
  invalid: { required: true },
  error: { error: ERROR },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { label: LONG, helper: LONG },
  emoji: { label: '🔔 ' + LABEL, helper: '🎉 ' + HELPER },
  diacritics: { label: 'Notificações por e-mail', helper: 'Você pode alterar depois.' },
  rtl: { label: 'إشعارات البريد', helper: 'يمكنك التغيير لاحقًا.' },
};
