/** Story data for ToggleSwitch; generated stories read these exports only. */
const LABEL = 'Work item activity emails';
const HELPER = 'A digest of changes arrives every Monday.';

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { label: LABEL, helper: HELPER },
  checked: { value: true },
  disabled: { disabled: true },
  loading: { loading: true },
  invalid: { required: true },
  error: { error: 'Turn activity emails on before continuing.' },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { label: 'Send a weekly digest of everything that changed in every workspace', helper: 'Turn this on to receive the digest.' },
  emoji: { label: '🔔 Activity emails', helper: '🎉 Monday digest' },
  diacritics: { label: 'Notificações por e-mail', helper: 'Você pode alterar depois.' },
  rtl: { label: 'إشعارات البريد', helper: 'يمكنك التغيير لاحقًا.' },
};
