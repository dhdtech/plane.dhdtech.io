/** SpaceAuth: public auth screens with email, code, password, external options and return-path safety. */
import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { Button, type ButtonProps } from '../button/Button';
import { useTranslator } from '../messages';

export type SpaceAuthStep = 'landing' | 'email' | 'code' | 'password' | 'signed-in';
export type SpaceAuthCodeMethod = 'unique-code' | 'magic-code';

export interface SpaceAuthPayload {
  step: SpaceAuthStep;
  email: string;
  code: string;
  password: string;
  confirm: string;
  returnTo: string;
}

export interface SpaceAuthProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children' | 'onSubmit'> {
  step?: SpaceAuthStep;
  title?: string;
  banner?: string | null;
  email?: string | null;
  codeMethod?: SpaceAuthCodeMethod;
  resendSeconds?: number;
  externalOptions?: ReactNode;
  termsText?: string | null;
  termsHref?: string | null;
  returnTo?: string | null;
  defaultReturnTo?: string;
  modal?: boolean;
  loading?: boolean;
  error?: string | null;
  onSubmit?: (payload: SpaceAuthPayload) => void;
  onResend?: () => void;
  onMethodSwitch?: () => void;
  onRetry?: () => void;
  onDismiss?: () => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';

const ROOT = 'relative flex w-full min-w-0 max-w-full flex-col gap-4 bg-surface-default p-4 text-text-body sm:p-6';
const PANEL =
  'flex w-full max-w-[var(--size-message-max)] min-w-0 flex-col gap-3 self-center rounded-md ' +
  'border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4';
const HEADER = 'flex w-full max-w-[var(--size-message-max)] min-w-0 flex-col gap-2 self-center';
const TITLE = 'min-w-0 break-words text-heading font-semibold text-text-heading';
const BANNER =
  'w-full max-w-[var(--size-message-max)] min-w-0 self-center rounded-md border-[length:var(--border-width-hairline)] ' +
  'border-border-card bg-surface-alert p-3 text-body text-text-body';
const SECTION = 'flex w-full min-w-0 flex-col gap-3';
const FIELD = 'flex w-full min-w-0 flex-col gap-1';
const FIELD_LABEL = 'text-caption font-medium text-text-body';
const CONTROL =
  'w-full min-h-[44px] min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-default ' +
  'bg-surface-raised px-3 text-body text-text-body placeholder:text-text-muted ' +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] ' + FOCUS;
const ACTIONS = 'flex w-full min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center';
const ERROR =
  'w-full max-w-[var(--size-message-max)] min-w-0 self-center rounded-md border-[length:var(--border-width-hairline)] ' +
  'border-error bg-surface-alert p-3 text-body text-error';
const STRENGTH = 'text-caption text-text-muted';
const STATUS = 'text-caption text-text-muted';
const TERMS = 'w-full max-w-[var(--size-message-max)] min-w-0 self-center text-caption text-text-muted [overflow-wrap:anywhere]';
const EXTERNAL = 'flex w-full min-w-0 flex-col gap-2';
const LINK = 'inline-flex min-h-[44px] min-w-[44px] items-center rounded-sm text-text-link underline-offset-2 hover:underline ' + FOCUS;
const PANEL_TEXT = 'text-body text-text-muted [overflow-wrap:anywhere]';
const TARGET = 'min-h-[44px] min-w-[44px]';

const PART = (part: string) => ({ 'data-part': part }) as ButtonProps;

/** Only in-product relative destinations are allowed as a return path. */
function sanitizeReturnPath(raw: string | null | undefined, fallback: string | null | undefined): string {
  const base = fallback && fallback.startsWith('/') && !fallback.startsWith('//') && !/[\\\u0000-\u001f]/.test(fallback) ? fallback : '/';
  if (!raw) return base;
  const value = raw.trim();
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\') || /[\\\u0000-\u001f]/.test(value)) return base;
  return value;
}

/** Only web, mail and telephone links are rendered as anchors. */
function safeUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const value = raw.trim();
  if (!value || value.startsWith('//') || value.startsWith('\\')) return null;
  if (value.startsWith('/') || value.startsWith('#')) return value;
  try {
    const parsed = new URL(value);
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(parsed.protocol) ? value : null;
  } catch {
    return null;
  }
}

/** Basic strength: at least 8 characters with a letter and a number. */
function passwordMeetsCriteria(value: string): boolean {
  return value.length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value);
}

/** A human-readable strength label for the password field. */
function strengthWord(value: string, t: ReturnType<typeof useTranslator>): string {
  if (!value) return t('strengthEmpty');
  let score = 0;
  if (value.length >= 8) score += 1;
  if (value.length >= 12) score += 1;
  if (/[A-Za-z]/.test(value) && /\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;
  if (score >= 3) return t('strengthStrong');
  if (score >= 2) return t('strengthFair');
  return t('strengthWeak');
}

export const SpaceAuth = forwardRef<HTMLDivElement, SpaceAuthProps>(function SpaceAuth(
  {
    step = 'landing',
    title = null,
    banner = null,
    email = null,
    codeMethod = 'unique-code',
    resendSeconds = 30,
    externalOptions = null,
    termsText = null,
    termsHref = null,
    returnTo = null,
    defaultReturnTo = '/',
    modal = false,
    loading = false,
    error = null,
    onSubmit,
    onResend,
    onMethodSwitch,
    onRetry,
    onDismiss,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('space-auth');
  const baseId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const [currentStep, setCurrentStep] = useState<SpaceAuthStep>(step);
  const [emailValue, setEmailValue] = useState(email ?? '');
  const [codeValue, setCodeValue] = useState('');
  const [passwordValue, setPasswordValue] = useState('');
  const [confirmValue, setConfirmValue] = useState('');
  const [internalError, setInternalError] = useState<string | null>(null);
  const [remaining, setRemaining] = useState(() => Math.max(0, Math.floor(resendSeconds)));

  useEffect(() => {
    setCurrentStep(step);
  }, [step]);

  useEffect(() => {
    setEmailValue(email ?? '');
  }, [email]);

  useEffect(() => {
    setRemaining(Math.max(0, Math.floor(resendSeconds)));
  }, [resendSeconds]);

  useEffect(() => {
    if (currentStep !== 'code' || remaining <= 0) return;
    const timer = window.setInterval(() => {
      setRemaining((value) => (value <= 1 ? 0 : value - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [currentStep, remaining]);

  useEffect(() => {
    if (!modal || typeof document === 'undefined') return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    restoreRef.current = previous;
    const root = rootRef.current;
    if (root) {
      const focusable = root.querySelector<HTMLElement>(
        'button:not([disabled]):not([hidden]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      );
      focusable?.focus();
    }
    return () => {
      restoreRef.current?.focus?.();
    };
  }, [modal]);

  const setRef = (node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
  };

  const hasError = Boolean(error) || Boolean(internalError);
  const errorText =
    internalError ??
    (typeof error === 'string' && error.trim() ? error : error ? t('errorFallback') : '');
  const safeTermsHref = safeUrl(termsHref);
  const states = [loading ? 'loading' : '', hasError ? 'error' : ''].filter(Boolean);
  const errorId = `${baseId}-error`;
  const strength = strengthWord(passwordValue, t);

  const submit = () => {
    if (loading) return;
    const returnPath = sanitizeReturnPath(returnTo, defaultReturnTo);
    onSubmit?.({
      step: currentStep,
      email: emailValue,
      code: codeValue,
      password: passwordValue,
      confirm: confirmValue,
      returnTo: returnPath,
    });
    if (currentStep === 'landing') {
      setInternalError(null);
      setCurrentStep('email');
      return;
    }
    if (currentStep === 'email') {
      if (!emailValue.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue.trim())) {
        setInternalError(t('emailInvalid'));
        return;
      }
      setInternalError(null);
      setCurrentStep('code');
      setRemaining(Math.max(0, Math.floor(resendSeconds)));
      return;
    }
    if (currentStep === 'code') {
      if (codeValue.trim().length < 4) {
        setInternalError(t('codeInvalid'));
        return;
      }
      setInternalError(null);
      setCurrentStep('signed-in');
      return;
    }
    if (currentStep === 'password') {
      if (!passwordMeetsCriteria(passwordValue)) {
        setInternalError(t('passwordWeak'));
        return;
      }
      if (passwordValue !== confirmValue) {
        setInternalError(t('passwordMismatch'));
        return;
      }
      setInternalError(null);
      setCurrentStep('signed-in');
    }
  };

  const resend = () => {
    if (remaining > 0) return;
    onResend?.();
    setRemaining(Math.max(0, Math.floor(resendSeconds)));
  };

  const switchToCode = () => {
    onMethodSwitch?.();
    setInternalError(null);
    setCurrentStep('code');
  };

  const retry = () => {
    setInternalError(null);
    onRetry?.();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && modal) {
      event.preventDefault();
      onDismiss?.();
      return;
    }
    if (event.key !== 'Tab' || !modal) return;
    const root = rootRef.current;
    if (!root) return;
    const focusable = Array.from(
      root.querySelectorAll<HTMLElement>(
        'button:not([disabled]):not([hidden]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((el) => !el.hidden && el.offsetParent !== null);
    if (focusable.length === 0) return;
    const first = focusable[0]!;
    const last = focusable[focusable.length - 1]!;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const submitLabel =
    currentStep === 'landing'
      ? t('signInWithEmail')
      : currentStep === 'email'
        ? t('continue')
        : currentStep === 'code'
          ? t('verifyCode')
          : t('createAccount');

  const field = (
    id: string,
    label: string,
    type: 'email' | 'text' | 'password',
    value: string,
    onChange: (value: string) => void,
    autoComplete: string,
  ) => (
    <div data-part="field" className={FIELD}>
      <label data-part="field-label" htmlFor={id} className={FIELD_LABEL}>
        {label}
      </label>
      <input
        data-part="control"
        id={id}
        name={id}
        type={type}
        value={value}
        autoComplete={autoComplete}
        aria-describedby={hasError ? errorId : undefined}
        onChange={(event) => onChange(event.target.value)}
        className={CONTROL}
      />
    </div>
  );

  return (
    <div
      {...rest}
      ref={setRef}
      role={modal ? 'dialog' : 'region'}
      aria-modal={modal || undefined}
      aria-labelledby={`${baseId}-title`}
      aria-busy={loading || undefined}
      data-ui="space-auth"
      data-part="root"
      data-state={states.join(' ') || undefined}
      data-step={currentStep}
      onKeyDown={onKeyDown}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <div data-part="header" className={HEADER}>
        <h1 id={`${baseId}-title`} data-part="title" className={TITLE}>
          {title ?? t('title')}
        </h1>
      </div>

      <div data-part="banner" hidden={!banner} className={BANNER}>
        {banner ?? ''}
      </div>

      <div data-part="landing" hidden={currentStep !== 'landing'} className={PANEL}>
        <div data-part="description" className={SECTION}>
          <p className={PANEL_TEXT}>{t('landingDescription')}</p>
        </div>
        <div data-part="external" className={EXTERNAL} role="group" aria-label={t('externalLabel')}>
          {externalOptions}
        </div>
      </div>

      <div data-part="email-step" hidden={currentStep !== 'email'} className={PANEL}>
        <div className={SECTION}>
          {field(`${baseId}-email`, t('emailLabel'), 'email', emailValue, setEmailValue, 'email')}
        </div>
      </div>

      <div data-part="code-step" hidden={currentStep !== 'code'} className={PANEL}>
        <div className={SECTION}>
          <span data-part="email-display" className={PANEL_TEXT}>
            {emailValue || t('emailFallback')}
          </span>
          {field(
            `${baseId}-code`,
            codeMethod === 'magic-code' ? t('magicCodeLabel') : t('uniqueCodeLabel'),
            'text',
            codeValue,
            setCodeValue,
            'one-time-code',
          )}
          <Button
            {...PART('resend')}
            variant="outline"
            disabled={remaining > 0}
            hidden={currentStep !== 'code'}
            onActivate={resend}
          >
            {remaining > 0 ? t('resendIn', { seconds: remaining }) : t('resend')}
          </Button>
        </div>
      </div>

      <div data-part="password-step" hidden={currentStep !== 'password'} className={PANEL}>
        <div className={SECTION}>
          {field(
            `${baseId}-password`,
            t('passwordLabel'),
            'password',
            passwordValue,
            setPasswordValue,
            'new-password',
          )}
          <div data-part="strength" hidden={currentStep !== 'password'} aria-live="polite" className={STRENGTH}>
            {currentStep === 'password' ? t('strengthLabel', { strength }) : ''}
          </div>
          {field(
            `${baseId}-confirm`,
            t('confirmLabel'),
            'password',
            confirmValue,
            setConfirmValue,
            'new-password',
          )}
          <Button
            {...PART('method-switch')}
            variant="ghost"
            hidden={currentStep !== 'password'}
            onActivate={switchToCode}
          >
            {t('signInWithUniqueCode')}
          </Button>
        </div>
      </div>

      <div data-part="signed-in" hidden={currentStep !== 'signed-in'} className={PANEL}>
        <p className={PANEL_TEXT}>{t('signedInGuidance')}</p>
      </div>

      <p
        id={errorId}
        data-part="error"
        role={hasError ? 'alert' : undefined}
        hidden={!hasError}
        className={ERROR}
      >
        {errorText}
      </p>

      <p data-part="status" role="status" aria-live="polite" className={STATUS}>
        {loading ? t('loading') : ''}
      </p>

      <div className={ACTIONS}>
        <Button
          {...PART('submit')}
          variant="primary"
          loading={loading}
          disabled={loading}
          hidden={currentStep === 'signed-in'}
          onActivate={submit}
        >
          {submitLabel}
        </Button>
        <Button {...PART('retry')} variant="secondary" hidden={!hasError} onActivate={retry}>
          {t('retry')}
        </Button>
        <Button {...PART('close')} variant="ghost" aria-label={t('close')} hidden={!modal} onActivate={() => onDismiss?.()}>
          {t('close')}
        </Button>
      </div>

      <p data-part="terms" className={TERMS}>
        {termsText ?? t('terms')}{' '}
        {safeTermsHref ? (
          <a
            href={safeTermsHref}
            className={[LINK, TARGET].join(' ')}
            aria-label={t('termsLinkLabel')}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t('termsLink')}
          </a>
        ) : null}
      </p>
    </div>
  );
});
