/** Story data for OnboardingWizard. */
const noop = () => undefined;

const base = {
  step: 'profile',
  name: 'Ada Lovelace',
  roles: ['Product manager', 'Engineer', 'Designer'],
  selectedRole: 'Engineer',
  useCases: ['Planning', 'Tracking', 'Docs'],
  selectedUseCases: ['Planning'],
  invites: ['grace@example.com'],
  inviteEmail: '',
  workspaceMode: 'create',
  workspaceName: 'Acme Workspace',
  workspaceCode: '',
  invitation: { workspaceName: 'Acme Workspace', inviter: 'Grace' },
  canContinue: true,
  tourActive: false,
  tourStep: { title: 'Welcome to Plane', body: 'Use the sidebar to move between workspaces and projects.', index: 1, total: 3 },
  switchAccountOpen: false,
  accounts: [{ id: 'a1', name: 'Ada Lovelace', email: 'ada@example.com' }],
  loading: false,
  error: false,
  disabled: false,
  onNameChange: noop,
  onSelectRole: noop,
  onToggleUseCase: noop,
  onInviteEmailChange: noop,
  onAddInvite: noop,
  onRemoveInvite: noop,
  onWorkspaceModeChange: noop,
  onWorkspaceNameChange: noop,
  onWorkspaceCodeChange: noop,
  onAcceptInvitation: noop,
  onDeclineInvitation: noop,
  onNext: noop,
  onBack: noop,
  onSkip: noop,
  onTourContinue: noop,
  onTourBack: noop,
  onTourSkip: noop,
  onOpenSwitchAccount: noop,
  onCloseSwitchAccount: noop,
  onSelectAccount: noop,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  loading: { loading: true },
  error: { error: true },
  disabled: { disabled: true },
  'tour-active': { tourActive: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
