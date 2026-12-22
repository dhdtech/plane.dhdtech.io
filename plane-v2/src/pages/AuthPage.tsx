import { useState } from 'react';
import { AuthScreens } from '@ds/auth-screens/AuthScreens';
import { useApp } from '../app/context';
import { usePlane } from '../app/workspace';

export function AuthPage() {
  const { navigate } = useApp();
  const { signIn } = usePlane();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);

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
            Sign in to your Plane workspace to plan projects, track work items and ship the next release with
            clarity. Every view is connected to your live workspace data.
          </p>
        </div>
        <div className="auth-quote">
          <span className="muted">Secure session-based sign-in · Workspace data stays in Plane</span>
        </div>
      </section>

      <section className="auth-pane">
        <div className="auth-card">
          <div>
            <h2>Welcome back</h2>
            <p className="auth-lead">Sign in with your Plane workspace email and password.</p>
          </div>

          {missing ? (
            <div className="notice-bar" role="alert" style={{ borderColor: 'var(--color-error)', background: 'color-mix(in srgb, var(--color-error) 10%, transparent)' }}>
              Enter both your email and password to continue.
            </div>
          ) : null}

          <AuthScreens
            screen="sign-in"
            appName="Plane"
            email={email}
            password={password}
            loading={loading}
            error={error}
            errorMessage={errorMessage ?? undefined}
            oauthProviders={[]}
            legalLinks={[
              { label: 'Terms', href: 'https://example.com/terms' },
              { label: 'Privacy', href: 'https://example.com/privacy' },
            ]}
            onEmailChange={(value) => {
              setEmail(value);
              setError(false);
              setErrorMessage(null);
              setMissing(false);
            }}
            onPasswordChange={(value) => {
              setPassword(value);
              setError(false);
              setErrorMessage(null);
              setMissing(false);
            }}
            onSubmit={async (values) => {
              const nextEmail = (values.email ?? email).trim();
              const nextPassword = values.password ?? password;
              if (!nextEmail || !nextPassword) {
                setMissing(true);
                return;
              }
              setLoading(true);
              setError(false);
              setErrorMessage(null);
              try {
                await signIn(nextEmail, nextPassword);
                navigate('/app/home');
              } catch (err) {
                setError(true);
                setErrorMessage(err instanceof Error ? err.message : 'Could not sign in. Check your email and password.');
              } finally {
                setLoading(false);
              }
            }}
          />

          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="muted">Trouble signing in?</span>
            <button type="button" className="link-btn" onClick={() => navigate('/onboarding')}>
              Workspace setup
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
