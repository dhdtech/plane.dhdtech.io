/** Story data for AuthForm; generated stories read these exports only. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    mode: 'sign-in',
    email: 'ada@example.com',
    password: 'Plane#2026',
    confirmPassword: 'Plane#2026',
    code: '482913',
    resendSeconds: 0,
  },
  disabled: { disabled: true },
  loading: { loading: true },
  error: { error: 'Those credentials were not accepted.' },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { title: 'Sign in to your workspace with the account your administrator invited', email: 'avery.long.email.address.for.the.workspace@example.com' },
  emoji: { title: '🔐 Sign in', helper: '✅ Ready' },
  diacritics: { title: 'Entre na sua conta', email: 'joão@exemplo.com' },
  rtl: { title: 'تسجيل الدخول', email: 'ada@example.com' },
};
