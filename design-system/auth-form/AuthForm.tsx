/** Auth form with sign-in/sign-up/forgot-password/unique-code modes, resend timer and accessible errors. */
import { forwardRef, useEffect, useId, useState, type FormEventHandler, type HTMLAttributes, type ReactNode } from 'react';
import { Label } from '../label/Label';
import { useTranslator } from '../messages';

export type AuthFormMode = 'sign-in' | 'sign-up' | 'forgot-password' | 'unique-code';

export interface AuthFormValues {
  mode: AuthFormMode;
  email: string;
  password: string;
  code: string;
}

export interface AuthFormProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSubmit' | 'onChange' | 'title'> {
  mode?: AuthFormMode;
  email?: string | null;
  password?: string | null;
  confirmPassword?: string | null;
  code?: string | null;
  /** Seconds remaining before resend is enabled; 0 enables immediately. */
  resendSeconds?: number;
  title?: string | null;
  description?: string | null;
  helper?: string | null;
  error?: string | null;
  success?: string | null;
  disabled?: boolean;
  loading?: boolean;
  /** Optional social sign-in surface rendered inside the shared layout. */
  social?: ReactNode;
  onSubmit?: (values: AuthFormValues) => void;
  onModeChange?: (mode: AuthFormMode) => void;
  onResend?: () => void;
  onForgotPassword?: () => void;
  onEmailChange?: (value: string) => void;
  onPasswordChange?: (value: string) => void;
  onConfirmPasswordChange?: (value: string) => void;
  onCodeChange?: (value: string) => void;
}

const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-4 text-text-body';
const TITLE = 'm-0 text-heading text-text-heading';
const DESC = 'm-0 text-caption text-text-muted';
const FIELD = 'flex w-full min-w-0 flex-col gap-1';
const LAST = 'w-full max-w-full text-caption font-medium text-text-body';
const CONTROL =
  'block w-full min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken px-3 py-2 min-h-[var(--component-field-height)] text-body text-text-body outline-none placeholder:text-text-muted ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default disabled:cursor-not-allowed disabled:bg-surface-disabled disabled:text-text-muted';
const BUTTON =
  'inline-flex min-h-[var(--component-field-height)] w-full cursor-pointer items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-transparent bg-surface-brand px-4 text-body font-medium text-text-on-brand ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const LINK_BUTTON =
  'inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer items-center justify-center rounded-md px-2 text-caption text-text-link underline ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const HELPER = 'm-0 block w-full break-words text-caption text-text-muted';
const SOCIAL = 'flex w-full min-w-0 flex-col gap-2';
const TIMER = 'text-caption text-text-muted';

export const AuthForm = forwardRef<HTMLDivElement, AuthFormProps>(function AuthForm(
  {
    mode: modeProp,
    email: emailProp = null,
    password: passwordProp = null,
    confirmPassword: confirmProp = null,
    code: codeProp = null,
    resendSeconds = 0,
    title = null,
    description = null,
    helper = null,
    error = null,
    success = null,
    disabled = false,
    loading = false,
    social = null,
    onSubmit,
    onModeChange,
    onResend,
    onForgotPassword,
    onEmailChange,
    onPasswordChange,
    onConfirmPasswordChange,
    onCodeChange,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('auth-form');
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [innerMode, setInnerMode] = useState<AuthFormMode>(modeProp ?? 'sign-in');
  const [email, setEmail] = useState(emailProp ?? '');
  const [password, setPassword] = useState(passwordProp ?? '');
  const [confirm, setConfirm] = useState(confirmProp ?? '');
  const [code, setCode] = useState(codeProp ?? '');
  const [remaining, setRemaining] = useState(resendSeconds);
  const [localError, setLocalError] = useState<string | null>(null);
  const mode = modeProp ?? innerMode;

  useEffect(() => { setRemaining(resendSeconds); }, [resendSeconds]);
  useEffect(() => {
    if (remaining <= 0) return undefined;
    const timer = window.setTimeout(() => setRemaining((n) => Math.max(0, n - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [remaining]);

  const busy = loading || disabled;
  const bad = Boolean(error || localError);
  const states = [disabled ? 'disabled' : '', loading ? 'loading' : '', bad ? 'error' : ''].filter(Boolean).join(' ');
  const titleId = `${uid}-title`;
  const helperId = `${uid}-helper`;
  const emailId = `${uid}-email`;
  const passwordId = `${uid}-password`;
  const confirmId = `${uid}-confirm`;
  const codeId = `${uid}-code`;
  const showEmail = mode !== 'unique-code';
  const showPassword = mode === 'sign-in' || mode === 'sign-up';
  const showConfirm = mode === 'sign-up';
  const showCode = mode === 'unique-code';
  const line = error ?? localError ?? success ?? helper;

  const changeMode = (next: AuthFormMode) => {
    if (modeProp === undefined) setInnerMode(next);
    setLocalError(null);
    onModeChange?.(next);
  };

  const runSubmit = () => {
    if (busy) return;
    const problem =
      (showEmail && email.trim() === '') || (showCode && code.trim() === '')
        ? t('required')
        : showPassword && password.length < 8
          ? t('passwordShort')
          : showConfirm && confirm !== password
            ? t('mismatch')
            : null;
    if (problem) {
      setLocalError(problem);
      return;
    }
    setLocalError(null);
    onSubmit?.({ mode, email, password, code });
  };
  const submit: FormEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault();
    runSubmit();
  };

  const resend = () => {
    if (busy || remaining > 0) return;
    onResend?.();
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="auth-form"
      data-part="root"
      data-state={states || undefined}
      data-mode={mode}
      role="form"
      aria-labelledby={titleId}
      aria-busy={loading ? 'true' : undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <h2 id={titleId} data-part="title" className={TITLE}>
        {title ?? t('title')}
      </h2>
      <p data-part="description" className={DESC}>
        {description ?? t('description')}
      </p>

      <form className="flex w-full min-w-0 flex-col gap-4" noValidate onSubmit={submit}>
        <div className={FIELD} hidden={!showEmail}>
          <Label htmlFor={emailId} data-part="email-label" className={LAST}>
            {t('emailLabel')}
          </Label>
          <input
            id={emailId}
            data-part="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            className={CONTROL}
            value={email}
            disabled={busy}
            required
            aria-describedby={helperId}
            onChange={(event) => { setEmail(event.target.value); onEmailChange?.(event.target.value); }}
          />
        </div>

        <div className={FIELD} hidden={!showPassword}>
          <Label htmlFor={passwordId} data-part="password-label" className={LAST}>
            {t('passwordLabel')}
          </Label>
          <input
            id={passwordId}
            data-part="password"
            type="password"
            autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
            className={CONTROL}
            value={password}
            disabled={busy}
            required={showPassword}
            aria-describedby={helperId}
            onChange={(event) => { setPassword(event.target.value); onPasswordChange?.(event.target.value); }}
          />
        </div>

        <div className={FIELD} hidden={!showConfirm}>
          <Label htmlFor={confirmId} data-part="confirm-label" className={LAST}>
            {t('confirmLabel')}
          </Label>
          <input
            id={confirmId}
            data-part="confirm-control"
            type="password"
            autoComplete="new-password"
            className={CONTROL}
            value={confirm}
            disabled={busy}
            aria-invalid={showConfirm && confirm !== '' && confirm !== password ? 'true' : undefined}
            onChange={(event) => { setConfirm(event.target.value); onConfirmPasswordChange?.(event.target.value); }}
          />
        </div>

        <div className={FIELD} hidden={!showCode}>
          <Label htmlFor={codeId} data-part="code-label" className={LAST}>
            {t('codeLabel')}
          </Label>
          <input
            id={codeId}
            data-part="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            className={CONTROL}
            value={code}
            disabled={busy}
            aria-describedby={helperId}
            onChange={(event) => { setCode(event.target.value); onCodeChange?.(event.target.value); }}
          />
          <button
            type="button"
            data-part="resend"
            className={LINK_BUTTON}
            disabled={busy || remaining > 0}
            onClick={resend}
          >
            {remaining > 0 ? t('resendIn', { seconds: remaining }) : t('resend')}
          </button>
          <span data-part="timer" aria-live="polite" className={TIMER}>
            {remaining > 0 ? t('resendIn', { seconds: remaining }) : ''}
          </span>
        </div>

        <p id={helperId} data-part="helper" data-tone={bad ? 'error' : success ? 'success' : 'helper'} hidden={!line} className={HELPER}>
          {line ? <span role={bad ? 'alert' : success ? 'status' : undefined}>{line}</span> : null}
        </p>

        <button type="button" data-part="submit" className={BUTTON} disabled={busy} aria-busy={loading ? 'true' : undefined} onClick={runSubmit}>
          {loading ? t('submitting') : mode === 'sign-in' ? t('signIn') : mode === 'sign-up' ? t('signUp') : mode === 'forgot-password' ? t('sendReset') : t('verify')}
        </button>

        <button type="button" data-part="mode-switch" className={LINK_BUTTON} disabled={busy} onClick={() => changeMode(mode === 'sign-up' ? 'sign-in' : 'sign-up')}>
          {mode === 'sign-up' ? t('toSignIn') : t('toSignUp')}
        </button>

        <button type="button" data-part="forgot" className={LINK_BUTTON} disabled={busy} onClick={() => { changeMode('forgot-password'); onForgotPassword?.(); }}>
          {t('forgot')}
        </button>
      </form>

      <div data-part="social" className={SOCIAL}>{social}</div>
    </div>
  );
});
