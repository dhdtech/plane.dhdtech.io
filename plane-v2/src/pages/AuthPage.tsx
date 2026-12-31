import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, Globe } from 'lucide-react';
import { AnimatedBackgroundOrbit } from '@ds/animated-background/AnimatedBackgroundOrbit';
import { useApp } from '../app/context';
import { prettyHrefForPendingKey, readPendingShortPath } from '../app/router';
import { usePlane } from '../app/workspace';
import {
  completeMagicSignIn,
  completePasswordReset,
  requestMagicCode,
  requestPasswordReset,
} from '../api/client';
import { getInstanceConfig } from '../api/data';
import type { PlaneInstanceConfig } from '../api/types';

type Mode = 'signin' | 'magic' | 'forgot' | 'reset';

const ERROR_MESSAGES: Record<string, string> = {
  USER_DOES_NOT_EXIST: 'No Gyro account was found for that email address.',
  INVALID_EMAIL_SIGN_IN: 'Enter a valid email address.',
  INVALID_EMAIL_SIGN_UP: 'Enter a valid email address.',
  REQUIRED_EMAIL_PASSWORD_SIGN_IN: 'Enter your email and password.',
  AUTHENTICATION_FAILED_SIGN_IN: 'Incorrect email or password.',
  GOOGLE_OAUTH_PROVIDER_ERROR: 'Google sign-in could not be completed. Please try again.',
  GITHUB_OAUTH_PROVIDER_ERROR: 'GitHub sign-in could not be completed. Please try again.',
  INSTANCE_NOT_CONFIGURED: 'This Gyro instance is not configured yet.',
  USER_ALREADY_EXIST: 'An account already exists for that email. Sign in instead.',
  INVALID_MAGIC_CODE_SIGN_IN: 'That unique code is invalid or has expired.',
  EXPIRED_MAGIC_CODE_SIGN_IN: 'That unique code has expired. Request a new code.',
  INVALID_PASSWORD_TOKEN: 'This reset link is invalid. Request a new password reset link.',
  EXPIRED_PASSWORD_TOKEN: 'This reset link has expired. Request a new password reset link.',
  PASSWORD_TOO_WEAK: 'Choose a stronger password with at least 8 characters, mixing letters and numbers.',
  SMTP_NOT_CONFIGURED: 'Email delivery is not configured for this instance.',
  RATE_LIMIT_EXCEEDED: 'Too many attempts. Wait a moment and try again.',
};

function initialMode(): Mode {
  const pathname = window.location.pathname.replace(/\/+$/, '');
  if (pathname === '/accounts/forgot-password') return 'forgot';
  if (pathname === '/accounts/reset-password' || pathname === '/accounts/set-password') return 'reset';
  return 'signin';
}

function pendingReturnTarget(): string | null {
  const pending = readPendingShortPath();
  return pending ? prettyHrefForPendingKey(pending) : null;
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

export function AuthPage() {
  const { navigate } = useApp();
  const { signIn } = usePlane();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [config, setConfig] = useState<PlaneInstanceConfig | null>(null);
  const [email, setEmail] = useState(() => new URLSearchParams(window.location.search).get('email') ?? '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState('');
  const [magicCodeSent, setMagicCodeSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const params = new URLSearchParams(window.location.search);
  const nextPath = params.get('next_path') ?? undefined;
  const uidb64 = params.get('uidb64') ?? '';
  const resetToken = params.get('token') ?? '';

  useEffect(() => {
    const search = new URLSearchParams(window.location.search);
    const errorCode = search.get('error_code');
    if (errorCode) setError(ERROR_MESSAGES[errorCode] ?? 'Sign-in could not be completed. Please try again.');
    if (search.get('success')) setNotice('Your password has been updated. Sign in with your new password.');
    let active = true;
    getInstanceConfig()
      .then((value) => { if (active) setConfig(value); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  const clearMessages = () => {
    setError(null);
    setNotice(null);
  };

  const switchMode = (next: Mode) => {
    clearMessages();
    setMagicCodeSent(false);
    setCode('');
    setPassword('');
    setConfirmPassword('');
    setMode(next);
  };

  const startSocial = (provider: string) => {
    clearMessages();
    const returnPath = nextPath ?? pendingReturnTarget() ?? undefined;
    const query = returnPath ? `?next_path=${encodeURIComponent(returnPath)}` : '';
    window.location.assign(`/auth/${provider}/${query}`);
  };

  const emailEnabled = config?.is_email_password_enabled !== false;
  const magicEnabled = config?.is_magic_login_enabled !== false;
  const googleEnabled = config?.is_google_enabled !== false;
  const socialProviders = [
    ...(googleEnabled ? [{ id: 'google', label: 'Sign in with Google', icon: <GoogleIcon /> }] : []),
    ...(config?.is_github_enabled ? [{ id: 'github', label: 'Sign in with GitHub', icon: <Globe size={17} aria-hidden="true" /> }] : []),
    ...(config?.is_gitlab_enabled ? [{ id: 'gitlab', label: 'Sign in with GitLab', icon: <Globe size={17} aria-hidden="true" /> }] : []),
    ...(config?.is_gitea_enabled ? [{ id: 'gitea', label: 'Sign in with Gitea', icon: <Globe size={17} aria-hidden="true" /> }] : []),
  ];

  const submitPassword = async (event: FormEvent) => {
    event.preventDefault();
    clearMessages();
    if (!email.trim() || !password) {
      setError('Enter your email and password to continue.');
      return;
    }
    setLoading(true);
    try {
      await signIn(email.trim(), password);
      const returnTarget = pendingReturnTarget() ?? nextPath ?? null;
      if (returnTarget) {
        window.location.assign(returnTarget.startsWith('/') ? returnTarget : `/${returnTarget}`);
        return;
      }
      navigate('/app/home');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Incorrect email or password.');
    } finally {
      setLoading(false);
    }
  };

  const submitMagicRequest = async (event: FormEvent) => {
    event.preventDefault();
    clearMessages();
    if (!email.trim()) {
      setError('Enter your email address to receive a unique code.');
      return;
    }
    setLoading(true);
    try {
      await requestMagicCode(email.trim().toLowerCase());
      setMagicCodeSent(true);
      setNotice(`We sent a unique sign-in code to ${email.trim()}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send a sign-in code.');
    } finally {
      setLoading(false);
    }
  };

  const submitMagicSignIn = async (event: FormEvent) => {
    event.preventDefault();
    clearMessages();
    if (!code.trim()) {
      setError('Enter the unique code from your email.');
      return;
    }
    setLoading(true);
    try {
      await completeMagicSignIn(email.trim().toLowerCase(), code.trim(), nextPath);
      const returnTarget = pendingReturnTarget() ?? nextPath ?? '/#/app/home';
      window.location.assign(returnTarget.startsWith('/') ? returnTarget : `/${returnTarget}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The code is invalid or has expired.');
      setLoading(false);
    }
  };

  const submitForgot = async (event: FormEvent) => {
    event.preventDefault();
    clearMessages();
    if (!email.trim()) {
      setError('Enter your email address.');
      return;
    }
    setLoading(true);
    try {
      await requestPasswordReset(email.trim().toLowerCase());
      setNotice('If an account exists for that email, a password reset link is on its way.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send a reset link.');
    } finally {
      setLoading(false);
    }
  };

  const submitReset = async (event: FormEvent) => {
    event.preventDefault();
    clearMessages();
    if (!uidb64 || !resetToken) {
      setError('This reset link is incomplete. Request a new password reset link.');
      return;
    }
    if (password.length < 8) {
      setError('Choose a password with at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await completePasswordReset(uidb64, resetToken, password);
      setMode('signin');
      setPassword('');
      setConfirmPassword('');
      setNotice('Your password has been updated. Sign in with your new password.');
      navigate('/sign-in');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset your password.');
    } finally {
      setLoading(false);
    }
  };

  const passwordField = (
    <div className="login-field">
      <label htmlFor="login-password">Password</label>
      <div className="login-password-wrap">
        <input
          id="login-password"
          className="login-input"
          type={showPassword ? 'text' : 'password'}
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => { setPassword(event.target.value); clearMessages(); }}
          placeholder="Enter your password"
          disabled={loading}
        />
        <button
          type="button"
          className="login-eye"
          onClick={() => setShowPassword((value) => !value)}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
          tabIndex={-1}
        >
          {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
        </button>
      </div>
    </div>
  );

  return (
    <div className="login-shell">
      <AnimatedBackgroundOrbit className="login-bg" opacity={0.9}>
        <div className="login-content">
          <div className="login-stack">
            <a className="login-brand" href="/" aria-label="Gyro home">
              <img className="login-wordmark-light" src="/brand/wordmark-on-light.svg" alt="Gyro" />
              <img className="login-wordmark-dark" src="/brand/wordmark-on-dark.svg" alt="Gyro" />
            </a>

            <section className="login-card" aria-label="Sign in to Gyro">
              {error ? (
                <div className="login-alert error" role="alert">{error}</div>
              ) : null}
              {notice ? (
                <div className="login-alert ok" role="status">{notice}</div>
              ) : null}

              {mode === 'signin' ? (
                <>
                  {socialProviders.length > 0 ? (
                    <div className="login-social-list">
                      {socialProviders.map((provider) => (
                        <button
                          key={provider.id}
                          type="button"
                          className="login-social-btn"
                          onClick={() => startSocial(provider.id)}
                          disabled={loading}
                        >
                          {provider.icon}
                          <span>{provider.label}</span>
                        </button>
                      ))}
                    </div>
                  ) : null}

                  {socialProviders.length > 0 && emailEnabled ? (
                    <div className="login-divider" role="separator" aria-label="or">
                      <span>or</span>
                    </div>
                  ) : null}

                  {emailEnabled ? (
                    <form className="login-form" onSubmit={submitPassword} noValidate>
                      <div className="login-field">
                        <label htmlFor="login-email">Email</label>
                        <input
                          id="login-email"
                          className="login-input"
                          type="email"
                          name="email"
                          autoComplete="email"
                          autoFocus
                          value={email}
                          onChange={(event) => { setEmail(event.target.value); clearMessages(); }}
                          placeholder="you@company.com"
                          disabled={loading}
                        />
                      </div>
                      {passwordField}
                      <div className="login-form-links">
                        {magicEnabled ? (
                          <button type="button" className="login-link" onClick={() => switchMode('magic')}>
                            Sign in with a code
                          </button>
                        ) : <span />}
                        <button type="button" className="login-link" onClick={() => switchMode('forgot')}>
                          Forgot password?
                        </button>
                      </div>
                      <button type="submit" className="login-submit" disabled={loading}>
                        {loading ? 'Signing in…' : 'Sign in'}
                      </button>
                    </form>
                  ) : null}

                  {!emailEnabled && socialProviders.length === 0 ? (
                    <p className="login-empty">No sign-in method is enabled for this Gyro instance.</p>
                  ) : null}
                </>
              ) : null}

              {mode === 'magic' ? (
                <>
                  {!magicCodeSent ? (
                    <form className="login-form" onSubmit={submitMagicRequest} noValidate>
                      <div className="login-field">
                        <label htmlFor="magic-email">Email</label>
                        <input
                          id="magic-email"
                          className="login-input"
                          type="email"
                          name="email"
                          autoComplete="email"
                          autoFocus
                          value={email}
                          onChange={(event) => { setEmail(event.target.value); clearMessages(); }}
                          placeholder="you@company.com"
                          disabled={loading}
                        />
                      </div>
                      <button type="submit" className="login-submit" disabled={loading}>
                        {loading ? 'Sending code…' : 'Send sign-in code'}
                      </button>
                    </form>
                  ) : (
                    <form className="login-form" onSubmit={submitMagicSignIn} noValidate>
                      <div className="login-field">
                        <label htmlFor="magic-code">Unique code</label>
                        <input
                          id="magic-code"
                          className="login-input login-code-input"
                          type="text"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          autoFocus
                          value={code}
                          onChange={(event) => { setCode(event.target.value); clearMessages(); }}
                          placeholder="Enter the code from your email"
                          disabled={loading}
                        />
                      </div>
                      <button type="submit" className="login-submit" disabled={loading}>
                        {loading ? 'Verifying…' : 'Sign in with code'}
                      </button>
                    </form>
                  )}
                  <button type="button" className="login-back" onClick={() => switchMode('signin')}>
                    <ArrowLeft size={14} aria-hidden="true" /> Back to sign in
                  </button>
                </>
              ) : null}

              {mode === 'forgot' ? (
                <>
                  <form className="login-form" onSubmit={submitForgot} noValidate>
                    <div className="login-field">
                      <label htmlFor="forgot-email">Email</label>
                      <input
                        id="forgot-email"
                        className="login-input"
                        type="email"
                        name="email"
                        autoComplete="email"
                        autoFocus
                        value={email}
                        onChange={(event) => { setEmail(event.target.value); clearMessages(); }}
                        placeholder="you@company.com"
                        disabled={loading}
                      />
                    </div>
                    <button type="submit" className="login-submit" disabled={loading}>
                      {loading ? 'Sending link…' : 'Send reset link'}
                    </button>
                  </form>
                  <button type="button" className="login-back" onClick={() => switchMode('signin')}>
                    <ArrowLeft size={14} aria-hidden="true" /> Back to sign in
                  </button>
                </>
              ) : null}

              {mode === 'reset' ? (
                <form className="login-form" onSubmit={submitReset} noValidate>
                  <div className="login-field">
                    <label htmlFor="reset-password">New password</label>
                    <div className="login-password-wrap">
                      <input
                        id="reset-password"
                        className="login-input"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        autoFocus
                        value={password}
                        onChange={(event) => { setPassword(event.target.value); clearMessages(); }}
                        placeholder="At least 8 characters"
                        disabled={loading}
                      />
                      <button
                        type="button"
                        className="login-eye"
                        onClick={() => setShowPassword((value) => !value)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        tabIndex={-1}
                      >
                        {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                      </button>
                    </div>
                  </div>
                  <div className="login-field">
                    <label htmlFor="reset-confirm">Confirm password</label>
                    <input
                      id="reset-confirm"
                      className="login-input"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(event) => { setConfirmPassword(event.target.value); clearMessages(); }}
                      placeholder="Re-enter your new password"
                      disabled={loading}
                    />
                  </div>
                  <button type="submit" className="login-submit" disabled={loading}>
                    {loading ? 'Saving…' : 'Update password'}
                  </button>
                  <button type="button" className="login-back" onClick={() => switchMode('signin')}>
                    <ArrowLeft size={14} aria-hidden="true" /> Back to sign in
                  </button>
                </form>
              ) : null}
            </section>
          </div>
        </div>
      </AnimatedBackgroundOrbit>
    </div>
  );
}
