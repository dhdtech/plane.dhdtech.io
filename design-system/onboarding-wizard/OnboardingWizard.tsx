/** Onboarding wizard flows and blocking product tour overlay. */
import { forwardRef, useState, type HTMLAttributes } from 'react';
import { Button } from '../button/Button';
import { Dialog } from '../dialog/Dialog';
import { InputEmail } from '../input-email/InputEmail';
import { InputText } from '../input-text/InputText';
import { translatorFor } from '../messages';

export type OnboardingStep =
  | 'profile'
  | 'role'
  | 'use-cases'
  | 'team'
  | 'workspace'
  | 'invitation'
  | 'complete';

export interface OnboardingStepItem {
  id: string;
  label: string;
  status?: 'pending' | 'current' | 'complete';
}

export interface OnboardingInvitation {
  workspaceName: string;
  inviter?: string | null;
}

export interface OnboardingTourStep {
  title: string;
  body: string;
  index: number;
  total: number;
}

export interface OnboardingAccount {
  id: string;
  name: string;
  email: string;
}

export interface OnboardingWizardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onChange'> {
  step?: OnboardingStep;
  steps?: Array<OnboardingStepItem>;
  name?: string;
  onNameChange?: (value: string) => void;
  roles?: Array<string>;
  selectedRole?: string | null;
  onSelectRole?: (role: string) => void;
  useCases?: Array<string>;
  selectedUseCases?: Array<string>;
  onToggleUseCase?: (useCase: string) => void;
  invites?: Array<string>;
  inviteEmail?: string;
  onInviteEmailChange?: (email: string) => void;
  onAddInvite?: (email: string) => void;
  onRemoveInvite?: (email: string) => void;
  workspaceMode?: 'create' | 'join';
  onWorkspaceModeChange?: (mode: 'create' | 'join') => void;
  workspaceName?: string;
  onWorkspaceNameChange?: (value: string) => void;
  workspaceCode?: string;
  onWorkspaceCodeChange?: (value: string) => void;
  invitation?: OnboardingInvitation | null;
  onAcceptInvitation?: () => void;
  onDeclineInvitation?: () => void;
  onNext?: () => void;
  onBack?: () => void;
  onSkip?: () => void;
  canContinue?: boolean;
  tourActive?: boolean;
  tourStep?: OnboardingTourStep | null;
  onTourContinue?: () => void;
  onTourBack?: () => void;
  onTourSkip?: () => void;
  switchAccountOpen?: boolean;
  onOpenSwitchAccount?: () => void;
  onCloseSwitchAccount?: () => void;
  accounts?: Array<OnboardingAccount>;
  onSelectAccount?: (id: string) => void;
  loading?: boolean;
  error?: boolean;
  disabled?: boolean;
}

const EN: Record<string, string> = {
  title: 'Set up your workspace',
  profile: 'Your profile',
  role: 'Your role',
  useCases: 'Use cases',
  team: 'Team',
  workspace: 'Workspace',
  invitation: 'Invitation',
  complete: 'Complete',
  name: 'Full name',
  chooseRole: 'Choose your role',
  chooseUseCases: 'What will you use Plane for?',
  inviteEmail: 'Invite teammates',
  addInvite: 'Add invite',
  remove: 'Remove',
  createWorkspace: 'Create a workspace',
  joinWorkspace: 'Join a workspace',
  workspaceName: 'Workspace name',
  workspaceCode: 'Invite code',
  invitationMessage: '{inviter} invited you to join {workspace}.',
  acceptInvitation: 'Accept invitation',
  declineInvitation: 'Decline invitation',
  back: 'Back',
  skip: 'Skip',
  next: 'Continue',
  finish: 'Finish',
  loading: 'Saving onboarding',
  error: 'Could not save this onboarding step.',
  switchAccount: 'Switch account',
  switchAccountTitle: 'Switch account',
  close: 'Close',
  tourLabel: 'Product tour',
  tourSkip: 'Skip tour',
  tourBack: 'Back',
  tourContinue: 'Continue',
  tourProgress: 'Step {index} of {total}',
  completeTitle: 'You are all set',
  completeBody: 'Your workspace is ready to use.',
};

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const ROOT = 'relative flex w-full min-w-0 max-w-full flex-col gap-4 text-text-body';
const HEADER = 'flex w-full min-w-0 flex-wrap items-center justify-between gap-2';
const TITLE = 'm-0 text-heading font-semibold text-text-heading';
const STEP_LIST = 'm-0 flex w-full list-none flex-wrap gap-2 p-0';
const STEP = 'inline-flex min-h-[var(--component-field-height)] items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body aria-[current=true]:bg-surface-selected';
const CONTENT = 'flex w-full min-w-0 flex-col gap-3 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4';
const PANEL = 'flex w-full min-w-0 flex-col gap-3';
const CHOICE_ROW = 'flex w-full min-w-0 flex-wrap gap-2';
const CHOICE = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default px-3 text-body text-text-body aria-pressed:bg-surface-selected ${FOCUS}`;
const LIST = 'm-0 flex w-full list-none flex-col gap-2 p-0';
const ROW = 'flex min-h-[var(--component-field-height)] w-full min-w-0 items-center justify-between gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2';
const FIELD_ROW = 'flex w-full min-w-0 flex-wrap items-end gap-2';
const ACTIONS = 'flex w-full min-w-0 flex-wrap items-center justify-between gap-2';
const TOUR = 'fixed inset-0 z-[var(--layer-dialog)] flex items-center justify-center bg-scrim p-4';
const TOUR_CARD = 'flex w-full max-w-md flex-col gap-3 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-[var(--color-surface-overlay)] p-4 text-text-body shadow-lg';
const TOUR_ACTIONS = 'flex w-full flex-wrap items-center justify-between gap-2';

/**
 * Onboarding wizard with step gating, workspace create/join, invitations and tour overlay.
 */
export const OnboardingWizard = forwardRef<HTMLDivElement, OnboardingWizardProps>(function OnboardingWizard(
  {
    step = 'profile',
    steps,
    name: initialName = '',
    onNameChange,
    roles = [],
    selectedRole = null,
    onSelectRole,
    useCases = [],
    selectedUseCases = [],
    onToggleUseCase,
    invites = [],
    inviteEmail: initialInviteEmail = '',
    onInviteEmailChange,
    onAddInvite,
    onRemoveInvite,
    workspaceMode: initialMode = 'create',
    onWorkspaceModeChange,
    workspaceName: initialWorkspaceName = '',
    onWorkspaceNameChange,
    workspaceCode: initialWorkspaceCode = '',
    onWorkspaceCodeChange,
    invitation = null,
    onAcceptInvitation,
    onDeclineInvitation,
    onNext,
    onBack,
    onSkip,
    canContinue = true,
    tourActive = false,
    tourStep = null,
    onTourContinue,
    onTourBack,
    onTourSkip,
    switchAccountOpen = false,
    onOpenSwitchAccount,
    onCloseSwitchAccount,
    accounts = [],
    onSelectAccount,
    loading = false,
    error = false,
    disabled = false,
    className,
    ...rest
  },
  ref,
) {
  const source = translatorFor('onboarding-wizard');
  const t = (key: string, params?: Record<string, string | number>) => {
    const v = source(key);
    if (v !== key) return source(key, params);
    let out = EN[key] ?? key;
    if (params) for (const [k, val] of Object.entries(params)) out = out.replaceAll(`{${k}}`, String(val));
    return out;
  };
  const states = [loading && 'loading', error && 'error', disabled && 'disabled', tourActive && 'tour-active'].filter(Boolean).join(' ');
  const [name, setName] = useState(initialName);
  const [inviteEmail, setInviteEmail] = useState(initialInviteEmail);
  const [mode, setMode] = useState<'create' | 'join'>(initialMode);
  const [workspaceName, setWorkspaceName] = useState(initialWorkspaceName);
  const [workspaceCode, setWorkspaceCode] = useState(initialWorkspaceCode);
  const defaultSteps: Array<OnboardingStepItem> = [
    { id: 'profile', label: t('profile'), status: step === 'profile' ? 'current' : 'pending' },
    { id: 'role', label: t('role'), status: step === 'role' ? 'current' : 'pending' },
    { id: 'use-cases', label: t('useCases'), status: step === 'use-cases' ? 'current' : 'pending' },
    { id: 'team', label: t('team'), status: step === 'team' ? 'current' : 'pending' },
    { id: 'workspace', label: t('workspace'), status: step === 'workspace' ? 'current' : 'pending' },
    { id: 'invitation', label: t('invitation'), status: step === 'invitation' ? 'current' : 'pending' },
  ];
  const stepList = steps ?? defaultSteps;
  const blocked = disabled || loading;

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="onboarding-wizard"
      data-part="root"
      data-state={states || undefined}
      role="region"
      aria-label={t('title')}
      aria-busy={loading || undefined}
      aria-disabled={disabled || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <div
        className={tourActive ? 'pointer-events-none flex w-full min-w-0 flex-col gap-4 select-none' : 'flex w-full min-w-0 flex-col gap-4'}
        aria-hidden={tourActive || undefined}
      >
        <header data-part="header" className={HEADER}>
          <h2 data-part="title" className={TITLE}>{t('title')}</h2>
          <Button variant="ghost" data-part="switch-account" disabled={blocked} onClick={() => onOpenSwitchAccount?.()}>
            {t('switchAccount')}
          </Button>
        </header>

        <ol data-part="step-list" className={STEP_LIST}>
          {stepList.map((item) => (
            <li
              key={item.id}
              data-part="step"
              data-state={item.status ?? 'pending'}
              aria-current={item.id === step ? 'true' : undefined}
              className={STEP}
            >
              <span data-part="step-marker" aria-hidden="true">{item.status === 'complete' ? '✓' : '•'}</span>
              <span data-part="step-label">{item.label}</span>
            </li>
          ))}
        </ol>

        {error ? <p role="alert" className="m-0 text-body text-error">{t('error')}</p> : null}
        {loading ? <span className="sr-only" role="status">{t('loading')}</span> : null}

        <div data-part="content" className={CONTENT}>
          <section data-part="panel" data-step="profile" hidden={step !== 'profile'} className={PANEL}>
            <InputText
              label={t('name')}
              value={name}
              disabled={blocked}
              onChange={(v) => {
                setName(v);
                onNameChange?.(v);
              }}
            />
          </section>

          <section data-part="panel" data-step="role" hidden={step !== 'role'} className={PANEL}>
            <div data-part="choice-row" className={CHOICE_ROW} role="group" aria-label={t('chooseRole')}>
              {roles.map((role) => (
                <button
                  key={role}
                  type="button"
                  data-part="role-option"
                  aria-pressed={selectedRole === role}
                  disabled={blocked}
                  className={CHOICE}
                  onClick={() => onSelectRole?.(role)}
                >
                  {role}
                </button>
              ))}
            </div>
          </section>

          <section data-part="panel" data-step="use-cases" hidden={step !== 'use-cases'} className={PANEL}>
            <div data-part="choice-row" className={CHOICE_ROW} role="group" aria-label={t('chooseUseCases')}>
              {useCases.map((useCase) => {
                const selected = selectedUseCases.includes(useCase);
                return (
                  <button
                    key={useCase}
                    type="button"
                    data-part="use-case"
                    aria-pressed={selected}
                    disabled={blocked}
                    className={CHOICE}
                    onClick={() => onToggleUseCase?.(useCase)}
                  >
                    {useCase}
                  </button>
                );
              })}
            </div>
          </section>

          <section data-part="panel" data-step="team" hidden={step !== 'team'} className={PANEL}>
            <div className={FIELD_ROW}>
              <InputEmail
                label={t('inviteEmail')}
                value={inviteEmail}
                disabled={blocked}
                onChange={(v) => {
                  setInviteEmail(v);
                  onInviteEmailChange?.(v);
                }}
              />
              <Button data-part="invite-add" disabled={blocked} onClick={() => onAddInvite?.(inviteEmail)}>
                {t('addInvite')}
              </Button>
            </div>
            <ul data-part="invite-list" className={LIST}>
              {invites.map((invite) => (
                <li key={invite} data-part="invite" className={ROW}>
                  <span className="min-w-0 truncate text-body text-text-body">{invite}</span>
                  <Button variant="ghost" data-part="invite-remove" disabled={blocked} onClick={() => onRemoveInvite?.(invite)}>
                    {t('remove')}
                  </Button>
                </li>
              ))}
            </ul>
          </section>

          <section data-part="panel" data-step="workspace" hidden={step !== 'workspace'} className={PANEL}>
            <div className={CHOICE_ROW} role="group">
              {(['create', 'join'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  data-part="workspace-mode"
                  aria-pressed={mode === option}
                  disabled={blocked}
                  className={CHOICE}
                  onClick={() => {
                    setMode(option);
                    onWorkspaceModeChange?.(option);
                  }}
                >
                  {option === 'create' ? t('createWorkspace') : t('joinWorkspace')}
                </button>
              ))}
            </div>
            {mode === 'create' ? (
              <InputText
                label={t('workspaceName')}
                value={workspaceName}
                disabled={blocked}
                onChange={(v) => {
                  setWorkspaceName(v);
                  onWorkspaceNameChange?.(v);
                }}
              />
            ) : (
              <InputText
                label={t('workspaceCode')}
                value={workspaceCode}
                disabled={blocked}
                onChange={(v) => {
                  setWorkspaceCode(v);
                  onWorkspaceCodeChange?.(v);
                }}
              />
            )}
          </section>

          <section data-part="panel" data-step="invitation" hidden={step !== 'invitation'} className={PANEL}>
            <p className="m-0 text-body text-text-body">
              {invitation ? t('invitationMessage', { inviter: invitation.inviter ?? '', workspace: invitation.workspaceName }) : ''}
            </p>
            <div className={FIELD_ROW}>
              <Button variant="secondary" data-part="decline" disabled={blocked} onClick={() => onDeclineInvitation?.()}>
                {t('declineInvitation')}
              </Button>
              <Button data-part="accept" disabled={blocked} onClick={() => onAcceptInvitation?.()}>
                {t('acceptInvitation')}
              </Button>
            </div>
          </section>

          <section data-part="panel" data-step="complete" hidden={step !== 'complete'} className={PANEL}>
            <strong className="text-body text-text-heading">{t('completeTitle')}</strong>
            <p className="m-0 text-body text-text-muted">{t('completeBody')}</p>
          </section>

          <div data-part="actions" className={ACTIONS}>
            <div className={FIELD_ROW}>
              <Button variant="ghost" data-part="skip" disabled={blocked} onClick={() => onSkip?.()}>
                {t('skip')}
              </Button>
              <Button variant="secondary" data-part="back" disabled={blocked} onClick={() => onBack?.()}>
                {t('back')}
              </Button>
            </div>
            <Button data-part="next" loading={loading} disabled={blocked || !canContinue} onClick={() => onNext?.()}>
              {step === 'complete' ? t('finish') : t('next')}
            </Button>
          </div>
        </div>
      </div>

      <div data-part="tour" hidden={!tourActive} role="dialog" aria-modal="true" aria-label={t('tourLabel')} className={TOUR}>
        <div className={TOUR_CARD}>
          <strong data-part="tour-title" className="text-heading font-semibold text-text-heading">{tourStep?.title ?? ''}</strong>
          <p data-part="tour-body" className="m-0 text-body text-text-body">{tourStep?.body ?? ''}</p>
          {tourStep ? <span className="text-caption text-text-muted">{t('tourProgress', { index: tourStep.index, total: tourStep.total })}</span> : null}
          <div className={TOUR_ACTIONS}>
            <Button variant="ghost" data-part="tour-skip" onClick={() => onTourSkip?.()}>
              {t('tourSkip')}
            </Button>
            <div className={FIELD_ROW}>
              <Button variant="secondary" data-part="tour-back" onClick={() => onTourBack?.()}>
                {t('tourBack')}
              </Button>
              <Button data-part="tour-continue" onClick={() => onTourContinue?.()}>
                {t('tourContinue')}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <Dialog
        open={switchAccountOpen}
        onOpenChange={(open) => {
          if (!open) onCloseSwitchAccount?.();
        }}
        title={t('switchAccountTitle')}
        content={
          <ul className={LIST}>
            {accounts.map((account) => (
              <li key={account.id} className={ROW}>
                <span className="min-w-0 flex-1 truncate text-body text-text-body">{account.name} <span className="text-caption text-text-muted">{account.email}</span></span>
                <Button data-part="account" variant="secondary" onClick={() => onSelectAccount?.(account.id)}>
                  {account.name}
                </Button>
              </li>
            ))}
          </ul>
        }
        footer={
          <Button variant="secondary" onClick={() => onCloseSwitchAccount?.()}>
            {t('close')}
          </Button>
        }
      />
    </div>
  );
});
