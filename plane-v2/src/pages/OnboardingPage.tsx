import { useState } from 'react';
import { OnboardingWizard } from '@ds/onboarding-wizard/OnboardingWizard';
import { useApp } from '../app/context';

const STEP_ORDER = ['profile', 'role', 'use-cases', 'team', 'workspace', 'complete'] as const;
type Step = (typeof STEP_ORDER)[number];

export function OnboardingPage() {
  const { navigate } = useApp();
  const [step, setStep] = useState<Step>('profile');
  const [name, setName] = useState('Ada Lovelace');
  const [role, setRole] = useState<string | null>('Engineer');
  const [useCases, setUseCases] = useState<string[]>(['Planning']);
  const [invites, setInvites] = useState<string[]>(['grace@example.com']);
  const [inviteEmail, setInviteEmail] = useState('');
  const [workspaceName, setWorkspaceName] = useState('Acme Studio');

  const idx = STEP_ORDER.indexOf(step);
  const next = () => {
    if (idx >= STEP_ORDER.length - 1) {
      navigate('/app/home');
      return;
    }
    setStep(STEP_ORDER[idx + 1]);
  };
  const back = () => {
    if (idx <= 0) {
      navigate('/sign-up');
      return;
    }
    setStep(STEP_ORDER[idx - 1]);
  };

  return (
    <div className="onboarding-layout">
      <header className="onboarding-top">
        <a className="plane-lockup" href="#/sign-up" aria-label="Plane">
          <img className="logo-light" src="/brand/logo-on-light.svg" alt="Plane" />
          <img className="logo-dark" src="/brand/logo-on-dark.svg" alt="Plane" />
        </a>
        <button type="button" className="link-btn" onClick={() => navigate('/app/home')}>
          Skip setup
        </button>
      </header>
      <main className="onboarding-main">
        <div className="onboarding-intro">
          <span className="eyebrow">Account setup · Step {idx + 1} of {STEP_ORDER.length}</span>
          <h1>Welcome to Plane</h1>
          <p>Tell us a little about you and your team so the workspace feels at home from day one.</p>
        </div>
        <OnboardingWizard
          step={step}
          steps={STEP_ORDER.map((id, i) => ({ id, label: ['Profile', 'Role', 'Use cases', 'Team', 'Workspace', 'Complete'][i], status: i < idx ? 'complete' : i === idx ? 'current' : 'pending' }))}
          name={name}
          roles={['Product manager', 'Engineer', 'Designer', 'Founder', 'Operations']}
          selectedRole={role}
          useCases={['Planning', 'Tracking', 'Docs', 'Roadmaps', 'Reporting']}
          selectedUseCases={useCases}
          invites={invites}
          inviteEmail={inviteEmail}
          workspaceMode="create"
          workspaceName={workspaceName}
          canContinue={step !== 'profile' || name.trim().length > 0}
          onNameChange={setName}
          onSelectRole={setRole}
          onToggleUseCase={(uc) => setUseCases((prev) => (prev.includes(uc) ? prev.filter((x) => x !== uc) : [...prev, uc]))}
          onInviteEmailChange={setInviteEmail}
          onAddInvite={(email) => { if (email.trim()) { setInvites((prev) => [...prev, email.trim()]); setInviteEmail(''); } }}
          onRemoveInvite={(email) => setInvites((prev) => prev.filter((x) => x !== email))}
          onWorkspaceNameChange={setWorkspaceName}
          onNext={next}
          onBack={back}
          onSkip={() => navigate('/app/home')}
        />
      </main>
    </div>
  );
}
