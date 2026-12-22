/** Story data for SpaceAuth; the generated stories read these exports only. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    step: 'landing',
    title: 'Sign in to Website Redesign',
    banner: 'Sign in to view this public board.',
    email: '',
    codeMethod: 'unique-code',
    resendSeconds: 0,
    externalOptions: 'Continue with SSO',
    termsText: 'By continuing you agree to the Terms of Service.',
    termsHref: 'https://example.com/terms',
    returnTo: '/website/board',
    defaultReturnTo: '/',
    modal: false,
  },
  loading: { loading: true },
  error: { error: 'We could not send your sign-in code.' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
