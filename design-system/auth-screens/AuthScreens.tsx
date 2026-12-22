/** Auth and account screens: layout, credential steps, password guidance, invitations, terms and access restrictions. */
import { forwardRef, useId, useState, type HTMLAttributes, type ReactNode } from 'react';
import { Button } from '../button/Button';
import { InlineAlert } from '../inline-alert/InlineAlert';
import { InputCheckbox } from '../input-checkbox/InputCheckbox';
import { InputEmail } from '../input-email/InputEmail';
import { InputText } from '../input-text/InputText';
import { translatorFor } from '../messages';

export type AuthScreen =
  | 'sign-in'
  | 'sign-up'
  | 'forgot-password'
  | 'reset-password'
  | 'set-password'
  | 'unique-code'
  | 'email-verification'
  | 'invitation'
  | 'terms'
  | 'access-restricted';

export interface AuthOAuthProvider {
  id: string;
  label: string;
  enabled: boolean;
}

export interface AuthLegalLink {
  label: string;
  href: string;
}

export interface AuthInvitation {
  workspaceName: string;
  inviter?: string | null;
}

export interface AuthValues {
  name?: string;
  email?: string;
  password?: string;
  code?: string;
}

export interface AuthScreensProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onSubmit'> {
  screen?: AuthScreen;
  appName?: string;
  banner?: string | null;
  legalLinks?: Array<AuthLegalLink>;
  legalText?: string;
  oauthProviders?: Array<AuthOAuthProvider>;
  onOAuth?: (providerId: string) => void;
  restricted?: boolean;
  restrictionMessage?: string;
  email?: string;
  password?: string;
  name?: string;
  code?: string;
  onEmailChange?: (value: string) => void;
  onPasswordChange?: (value: string) => void;
  onNameChange?: (value: string) => void;
  onCodeChange?: (value: string) => void;
  acceptedTerms?: boolean;
  onAcceptTermsChange?: (accepted: boolean) => void;
  invitation?: AuthInvitation | null;
  onAcceptInvitation?: () => void;
  onDeclineInvitation?: () => void;
  onResendCode?: () => void;
  onTogglePassword?: () => void;
  onSubmit?: (values: AuthValues) => void;
  termsContent?: ReactNode;
  loading?: boolean;
  error?: boolean;
  errorMessage?: string;
  disabled?: boolean;
}

const EN: Record<string, string> = {
  brand: 'Sign in to continue',
  signIn: 'Sign in',
  signUp: 'Create account',
  sendReset: 'Send reset link',
  resetPassword: 'Reset password',
  setPassword: 'Set password',
  verifyCode: 'Verify code',
  verifyEmail: 'Verify email',
  acceptTerms: 'Accept and continue',
  email: 'Email',
  name: 'Name',
  password: 'Password',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  code: 'Verification code',
  strengthLabel: 'Password strength',
  weak: 'Weak',
  medium: 'Medium',
  strong: 'Strong',
  termsLabel: 'I accept the terms of service and privacy policy',
  oauthLabel: 'Continue with',
  invitationMessage: '{inviter} invited you to join {workspace}.',
  acceptInvitation: 'Accept invitation',
  declineInvitation: 'Decline invitation',
  resend: 'Resend code',
  legal: 'Legal',
  banner: 'Notice',
  restrictedTitle: 'Access restricted',
  restrictedMessage: 'Sign-in is restricted for this account. Contact your administrator.',
  errorMessage: 'We could not complete that request. Check your details and try again.',
  loading: 'Submitting',
  signInTab: 'Sign in',
  termsTitle: 'Terms of service',
  legalDefault: 'By continuing you agree to the terms of service and privacy policy.',
};

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-4 text-text-body';
const HEADER = 'flex w-full min-w-0 flex-col gap-2';
const BRAND = 'inline-flex min-h-[var(--component-field-height)] items-center gap-2 text-heading font-semibold text-text-heading';
const BANNER = 'rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-3 text-body text-text-body';
const CARD = 'flex w-full min-w-0 max-w-md flex-col gap-3 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4';
const FORM = 'flex w-full min-w-0 flex-col gap-3';
const FIELD = 'flex w-full min-w-0 flex-col gap-1';
const FIELD_LABEL = 'text-caption font-medium text-text-heading';
const INPUT = `min-h-[var(--component-field-height)] w-full min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-default px-3 py-2 text-body text-text-body ${FOCUS}`;
const FIELD_ROW = 'flex w-full min-w-0 items-center gap-2';
const PASSWORD_ROW = 'flex w-full min-w-0 items-center gap-2';
const STRENGTH = 'flex w-full min-w-0 flex-col gap-1';
const METER = 'flex w-full gap-1';
const SEGMENT = 'h-[var(--space-1)] flex-1 rounded-full bg-surface-hover';
const ACTIONS = 'flex w-full min-w-0 flex-wrap items-center gap-2';
const LEGAL = 'flex w-full min-w-0 flex-wrap items-center gap-3 text-caption text-text-muted';
const LINK = `inline-flex min-h-[var(--component-field-height)] items-center gap-1 text-caption text-text-link underline ${FOCUS}`;
const FOOTER = 'flex w-full min-w-0 flex-wrap items-center gap-2 text-caption text-text-muted';
const RESEND = 'flex w-full min-w-0';

/**
 * Check a user-supplied link target against the safe protocols.
 * @param href - Candidate link target.
 * @returns The href when safe, otherwise null.
 */
function safeHref(href: string): string | null {
  if (/^(https?:\/\/|mailto:|tel:)/i.test(href)) return href;
  if (href.startsWith('/') && !href.startsWith('//')) return href;
  return null;
}

/**
 * Score a password for strength guidance (never a validation gate).
 * @param value - The typed password.
 * @returns A level from 0 to 2.
 */
function strengthOf(value: string): 0 | 1 | 2 {
  if (value.length === 0) return 0;
  const varied = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((re) => re.test(value)).length;
  if (value.length >= 12 && varied >= 3) return 2;
  if (value.length >= 8 && varied >= 2) return 1;
  return 0;
}

/**
 * Auth and account screen layout composing field primitives and OAuth providers.
 */
export const AuthScreens = forwardRef<HTMLDivElement, AuthScreensProps>(function AuthScreens(
  {
    screen = 'sign-in',
    appName = '',
    banner = null,
    legalLinks = [],
    legalText,
    oauthProviders = [],
    onOAuth,
    restricted = false,
    restrictionMessage,
    email: initialEmail = '',
    password: initialPassword = '',
    name: initialName = '',
    code: initialCode = '',
    onEmailChange,
    onPasswordChange,
    onNameChange,
    onCodeChange,
    acceptedTerms = false,
    onAcceptTermsChange,
    invitation = null,
    onAcceptInvitation,
    onDeclineInvitation,
    onResendCode,
    onTogglePassword,
    onSubmit,
    termsContent,
    loading = false,
    error = false,
    errorMessage,
    disabled = false,
    className,
    ...rest
  },
  ref,
) {
  const source = translatorFor('auth-screens');
  const t = (key: string, params?: Record<string, string | number>) => {
    const v = source(key);
    if (v !== key) return source(key, params);
    let out = EN[key] ?? key;
    if (params) for (const [k, val] of Object.entries(params)) out = out.replaceAll(`{${k}}`, String(val));
    return out;
  };
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState(initialPassword);
  const [name, setName] = useState(initialName);
  const [code, setCode] = useState(initialCode);
  const [showPassword, setShowPassword] = useState(false);
  const [terms, setTerms] = useState(acceptedTerms);

  const isRestricted = restricted || screen === 'access-restricted';
  const hasEmail = screen === 'sign-in' || screen === 'sign-up' || screen === 'forgot-password';
  const hasName = screen === 'sign-up';
  const hasPassword = screen === 'sign-in' || screen === 'sign-up' || screen === 'reset-password' || screen === 'set-password';
  const hasCode = screen === 'unique-code' || screen === 'email-verification';
  const isInvitation = screen === 'invitation';
  const isTerms = screen === 'terms';
  const blocked = disabled || isRestricted;
  const states = [loading && 'loading', error && 'error', disabled && 'disabled', isRestricted && 'restricted'].filter(Boolean).join(' ');
  const enabledProviders = oauthProviders.filter((p) => p.enabled);
  const strength = strengthOf(password);
  const strengthText = strength === 2 ? t('strong') : strength === 1 ? t('medium') : t('weak');
  const submitLabel =
    screen === 'sign-up' ? t('signUp') :
    screen === 'forgot-password' ? t('sendReset') :
    screen === 'reset-password' ? t('resetPassword') :
    screen === 'set-password' ? t('setPassword') :
    screen === 'unique-code' ? t('verifyCode') :
    screen === 'email-verification' ? t('verifyEmail') :
    screen === 'terms' ? t('acceptTerms') :
    screen === 'invitation' ? t('acceptInvitation') :
    t('signIn');

  const submit = () => {
    if (blocked || loading) return;
    onSubmit?.({ name: name || undefined, email: email || undefined, password: password || undefined, code: code || undefined });
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="auth-screens"
      data-part="root"
      data-state={states || undefined}
      data-screen={screen}
      role="region"
      aria-label={appName || t('brand')}
      aria-busy={loading || undefined}
      aria-disabled={disabled || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <header data-part="header" className={HEADER}>
        <span data-part="brand" className={BRAND}>{appName || t('brand')}</span>
        <div data-part="banner" hidden={!banner} className={BANNER} role="status">{banner}</div>
      </header>

      <div data-part="restricted" hidden={!isRestricted}>
        <InlineAlert tone="warning" title={t('restrictedTitle')} description={restrictionMessage ?? t('restrictedMessage')} />
      </div>

      {error ? (
        <InlineAlert tone="error" title={errorMessage ?? t('errorMessage')} />
      ) : null}

      <div data-part="form" className={CARD}>
        <form className={FORM} onSubmit={(e) => { e.preventDefault(); submit(); }}>
          {hasName ? (
            <InputText
              label={t('name')}
              value={name}
              autoComplete="name"
              disabled={blocked}
              onChange={(v) => { setName(v); onNameChange?.(v); }}
            />
          ) : null}

          {hasEmail ? (
            <InputEmail
              label={t('email')}
              value={email}
              autoComplete="email"
              disabled={blocked}
              onChange={(v) => { setEmail(v); onEmailChange?.(v); }}
            />
          ) : null}

          {hasPassword ? (
            <div data-part="field" className={FIELD}>
              <label className={FIELD_LABEL} htmlFor={`${uid}-password`}>{t('password')}</label>
              <div className={PASSWORD_ROW}>
                <input
                  id={`${uid}-password`}
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={screen === 'sign-in' ? 'current-password' : 'new-password'}
                  value={password}
                  disabled={blocked}
                  aria-describedby={`${uid}-strength`}
                  className={INPUT}
                  onChange={(e) => {
                    const next = e.target.value;
                    setPassword(next);
                    onPasswordChange?.(next);
                  }}
                />
                <Button
                  variant="secondary"
                  data-part="password-toggle"
                  aria-label={showPassword ? t('hidePassword') : t('showPassword')}
                  aria-pressed={showPassword}
                  disabled={blocked}
                  onClick={() => {
                    setShowPassword((v) => !v);
                    onTogglePassword?.();
                  }}
                >
                  {showPassword ? t('hidePassword') : t('showPassword')}
                </Button>
              </div>
              <div data-part="strength" id={`${uid}-strength`} role="status" aria-live="polite" className={STRENGTH}>
                <span className="text-caption text-text-muted">{t('strengthLabel')}: {strengthText}</span>
                <span className={METER} aria-hidden="true">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className={`${SEGMENT} ${i <= strength && password.length > 0 ? 'bg-surface-selected' : ''}`} />
                  ))}
                </span>
              </div>
            </div>
          ) : null}

          {hasCode ? (
            <InputText
              label={t('code')}
              value={code}
              inputMode="numeric"
              autoComplete="one-time-code"
              disabled={blocked}
              onChange={(v) => { setCode(v); onCodeChange?.(v); }}
            />
          ) : null}

          {screen === 'sign-up' ? (
            <InputCheckbox
              value={terms}
              label={t('termsLabel')}
              disabled={blocked}
              onChange={(v) => {
                setTerms(v);
                onAcceptTermsChange?.(v);
              }}
            />
          ) : null}

          {isInvitation && invitation ? (
            <p className="m-0 text-body text-text-body">
              {t('invitationMessage', { inviter: invitation.inviter ?? '', workspace: invitation.workspaceName })}
            </p>
          ) : null}

          {isTerms ? (
            <div className="flex w-full min-w-0 flex-col gap-2 text-body text-text-body">
              {termsContent ?? <p className="m-0">{legalText ?? t('legalDefault')}</p>}
            </div>
          ) : null}

          {enabledProviders.length > 0 ? (
            <div data-part="oauth-group" className={FIELD_ROW} aria-label={t('oauthLabel')}>
              {enabledProviders.map((provider) => (
                <Button
                  key={provider.id}
                  variant="secondary"
                  data-part="oauth"
                  disabled={blocked}
                  onClick={() => onOAuth?.(provider.id)}
                >
                  {provider.label}
                </Button>
              ))}
            </div>
          ) : null}

          <div className={ACTIONS}>
            <Button
              data-part="submit"
              type="button"
              loading={loading}
              disabled={blocked || isInvitation}
              onClick={submit}
            >
              {submitLabel}
            </Button>
            <div data-part="invitation-actions" hidden={!isInvitation} className={FIELD_ROW}>
              <Button variant="secondary" data-part="decline" disabled={disabled} onClick={() => onDeclineInvitation?.()}>
                {t('declineInvitation')}
              </Button>
              <Button data-part="accept" disabled={disabled} onClick={() => onAcceptInvitation?.()}>
                {t('acceptInvitation')}
              </Button>
            </div>
          </div>

          <div data-part="resend" hidden={screen !== 'email-verification'} className={RESEND}>
            <Button variant="ghost" data-part="resend-code" disabled={blocked} onClick={() => onResendCode?.()}>
              {t('resend')}
            </Button>
          </div>
        </form>
      </div>

      <footer data-part="footer" className={FOOTER}>
        <nav data-part="legal" aria-label={t('legal')} className={LEGAL}>
          {legalLinks.map((link) => {
            const href = safeHref(link.href);
            return href ? (
              <a key={link.label} data-part="legal-link" href={href} className={LINK} rel="noopener noreferrer">
                {link.label}
              </a>
            ) : (
              <span key={link.label} data-part="legal-link">{link.label}</span>
            );
          })}
        </nav>
      </footer>
    </div>
  );
});
