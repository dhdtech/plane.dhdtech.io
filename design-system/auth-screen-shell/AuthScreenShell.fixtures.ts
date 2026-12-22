/** Story data for AuthScreenShell; generated stories read these exports only. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    title: 'Sign in to your workspace',
    description: 'Use the email address your administrator invited.',
    brand: 'Plane',
    footer: 'Privacy · Terms',
    children: 'Auth form content',
  },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { title: 'Sign in to the workspace your administrator invited you to', description: 'A long description that wraps between words at a narrow viewport.' },
  emoji: { title: '🔐 Sign in', brand: 'Plane' },
  diacritics: { title: 'Entre na sua conta', description: 'Use o endereço de e-mail convidado.' },
  rtl: { title: 'تسجيل الدخول', brand: 'Plane' },
};
