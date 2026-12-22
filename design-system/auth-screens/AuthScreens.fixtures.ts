/** Story data for AuthScreens. */
const noop = () => undefined;

const base = {
  screen: 'sign-in',
  appName: 'Plane',
  banner: null,
  legalLinks: [
    { label: 'Terms', href: 'https://plane.example.com/terms' },
    { label: 'Privacy', href: 'https://plane.example.com/privacy' },
  ],
  oauthProviders: [
    { id: 'google', label: 'Google', enabled: true },
    { id: 'github', label: 'GitHub', enabled: false },
  ],
  restricted: false,
  email: 'ada@example.com',
  password: 'correct-horse-battery',
  name: 'Ada Lovelace',
  code: '123456',
  acceptedTerms: false,
  invitation: { workspaceName: 'Acme Workspace', inviter: 'Grace' },
  loading: false,
  error: false,
  disabled: false,
  onOAuth: noop,
  onEmailChange: noop,
  onPasswordChange: noop,
  onNameChange: noop,
  onCodeChange: noop,
  onAcceptTermsChange: noop,
  onAcceptInvitation: noop,
  onDeclineInvitation: noop,
  onResendCode: noop,
  onTogglePassword: noop,
  onSubmit: noop,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  loading: { loading: true },
  error: { error: true },
  disabled: { disabled: true },
  restricted: { restricted: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
