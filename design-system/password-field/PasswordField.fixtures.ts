/** Story data for PasswordField; the generated stories read these exports only. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    label: 'Password',
    confirmLabel: 'Confirm password',
    value: 'Plane#2026',
    confirmValue: 'Plane#2026',
    helper: 'Use at least 8 characters with a number and a symbol.',
    required: true,
  },
  disabled: { disabled: true },
  error: { error: 'Could not update the password.' },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { label: 'Password for the workspace administrator account', confirmLabel: 'Repeat the administrator password' },
  emoji: { label: '🔐 Password', helper: '✅ Strong' },
  diacritics: { label: 'Senha de acesso', confirmLabel: 'Confirme a senha' },
  rtl: { label: 'كلمة المرور', confirmLabel: 'تأكيد كلمة المرور' },
};
