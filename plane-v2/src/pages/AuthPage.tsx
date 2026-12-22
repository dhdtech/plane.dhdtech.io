import { useState } from 'react';
import { AuthScreens } from '@ds/auth-screens/AuthScreens';
import { useApp } from '../app/context';

const SCREENS = [
  { id: 'sign-in', label: 'Sign in' },
  { id: 'sign-up', label: 'Sign up' },
  { id: 'forgot-password', label: 'Reset' },
] as const;

export function AuthPage() {
  const { navigate } = useApp();
  const [screen, setScreen] = useState<'sign-in' | 'sign-up' | 'forgot-password'>('sign-in');
  const [email, setEmail] = useState('ada@acme.studio');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState(false);

  return (
    <div className="auth-layout">
      <section className="auth-art" aria-label="Plane">
        <div>
          <a className="plane-lockup" href="#/sign-in" aria-label="Plane">
            <img className="logo-light" src="/brand/logo-on-light.svg" alt="Plane" />
            <img className="logo-dark" src="/brand/logo-on-dark.svg" alt="Plane" />
          </a>
        </div>
        <div>
          <span className="eyebrow">Plan work in orbit</span>
          <h1>Keep every cycle, module and issue in one calm place.</h1>
          <p>
            Plane brings projects, sprints and knowledge together in a fast workspace built for product teams.
            Start free, invite your team, and ship the next release with clarity.
          </p>
        </div>
        <div className="auth-quote">
          <div className="row" style={{ gap: 6 }}>
            <span className="avatar-sm" aria-hidden="true">AL</span>
            <span className="avatar-sm" aria-hidden="true" style={{ marginLeft: -10, border: '2px solid var(--color-surface-raised)' }}>RP</span>
            <span className="avatar-sm" aria-hidden="true" style={{ marginLeft: -10, border: '2px solid var(--color-surface-raised)' }}>IC</span>
          </div>
          <span>Trusted by 12,000+ product teams · SOC 2 Type II</span>
        </div>
      </section>

      <section className="auth-pane">
        <div className="auth-card">
          <div>
            <h2>{screen === 'sign-in' ? 'Welcome back' : screen === 'sign-up' ? 'Create your account' : 'Reset your password'}</h2>
            <p className="auth-lead">
              {screen === 'sign-in'
                ? 'Sign in to continue to your workspace.'
                : screen === 'sign-up'
                  ? 'Set up your workspace in under a minute.'
                  : 'Enter your email and we will send a reset link.'}
            </p>
          </div>

          <div className="auth-tabs" role="tablist" aria-label="Authentication screens">
            {SCREENS.map((s) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                className="auth-tab"
                aria-selected={screen === s.id}
                data-active={screen === s.id ? 'true' : undefined}
                onClick={() => { setScreen(s.id); setError(false); }}
              >
                {s.label}
              </button>
            ))}
          </div>

          <AuthScreens
            screen={screen}
            appName="Plane"
            email={email}
            password={password}
            name={name}
            error={error}
            oauthProviders={[
              { id: 'google', label: 'Google', enabled: true },
              { id: 'github', label: 'GitHub', enabled: true },
            ]}
            legalLinks={[
              { label: 'Terms', href: '#/terms' },
              { label: 'Privacy', href: '#/privacy' },
            ]}
            onEmailChange={setEmail}
            onPasswordChange={setPassword}
            onNameChange={setName}
            onOAuth={() => navigate('/app/home')}
            onSubmit={(values) => {
              if (!values.email || (screen !== 'forgot-password' && !values.password)) {
                setError(true);
                return;
              }
              setError(false);
              navigate(screen === 'sign-up' ? '/onboarding' : '/app/home');
            }}
          />

          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="muted">Just exploring?</span>
            <button type="button" className="link-btn" onClick={() => navigate('/app/home')}>
              Open the workspace demo
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
