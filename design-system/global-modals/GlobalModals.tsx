/** Global modals: modal host, change-email flow, image upload, assistant popover, changelog modal, version badge and timezone. */
import { forwardRef, useState, type HTMLAttributes } from 'react';
import { Badge } from '../badge/Badge';
import { Button } from '../button/Button';
import { Dialog } from '../dialog/Dialog';
import { InlineAlert } from '../inline-alert/InlineAlert';
import { InputEmail } from '../input-email/InputEmail';
import { InputText } from '../input-text/InputText';
import { translatorFor } from '../messages';

export type GlobalModalKind = 'none' | 'change-email' | 'user-image' | 'workspace-image' | 'assistant' | 'changelog';

export interface AppChangelog {
  version: string;
  title?: string;
  body?: string;
  publishedAt?: string;
  entries?: Array<string>;
  footer?: string;
}

export interface GlobalAssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

export interface GlobalUploadFile {
  name: string;
  type: string;
  size: number;
}

export interface GlobalModalsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  modal?: GlobalModalKind;
  onModalChange?: (kind: GlobalModalKind) => void;
  version?: string;
  timezone?: string;
  now?: string;
  currentEmail?: string;
  emailError?: string | null;
  onEmailSubmit?: (email: string) => void;
  imageSrc?: string | null;
  uploadError?: string | null;
  allowedTypes?: Array<string>;
  maxSizeBytes?: number;
  onUpload?: (file: GlobalUploadFile) => void;
  assistantMessages?: Array<GlobalAssistantMessage>;
  onAssistantSend?: (text: string) => void;
  onAssistantClose?: () => void;
  changelog?: AppChangelog | null;
  loading?: boolean;
  error?: boolean;
  disabled?: boolean;
}

const EN: Record<string, string> = {
  host: 'Global modals',
  version: 'Version {version}',
  timezone: 'Timezone: {timezone}',
  timezoneNow: '{timezone} · {time}',
  assistantTrigger: 'Assistant',
  changeEmailTitle: 'Change email address',
  currentEmail: 'Current email: {email}',
  email: 'New email address',
  invalidEmail: 'Enter a valid email address.',
  emailError: 'Could not update the email address.',
  cancel: 'Cancel',
  saveEmail: 'Update email',
  userImageTitle: 'Upload profile image',
  workspaceImageTitle: 'Upload workspace logo',
  currentImage: 'Current image',
  chooseImage: 'Choose image',
  uploadHint: 'Accepted types: {types}. Maximum size: {size} KB.',
  unsupportedType: 'That file type is not supported. Choose one of the accepted image types.',
  tooLarge: 'That file is too large. Choose a smaller image.',
  uploadError: 'Could not upload the image.',
  uploadSuccess: 'Image uploaded.',
  assistantTitle: 'Assistant',
  assistantClose: 'Close assistant',
  assistantSend: 'Send',
  assistantInput: 'Ask the assistant',
  assistantEmpty: 'No messages yet.',
  assistantError: 'The assistant could not respond.',
  changelogTitle: 'What is new',
  changelogFallback: 'Release notes are not available right now.',
  changelogEmpty: 'No changes recorded for this version.',
  close: 'Close',
  loading: 'Loading global UI',
  error: 'Could not load global state.',
  imageUnavailable: 'Image unavailable',
  user: 'You',
  assistant: 'Assistant',
};

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-3 text-text-body';
const HEADER = 'flex w-full min-w-0 flex-wrap items-center gap-2';
const TIMEZONE = 'text-caption text-text-muted';
const ASSISTANT =
  'fixed bottom-4 end-4 z-[var(--layer-popover)] flex w-[min(24rem,calc(100vw-var(--space-4)))] flex-col gap-3 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-[var(--color-surface-overlay)] p-4 text-text-body shadow-lg';
const ASSISTANT_HEADER = 'flex w-full min-w-0 items-center justify-between gap-2';
const MESSAGES = 'm-0 flex max-h-64 w-full list-none flex-col gap-2 overflow-y-auto p-0';
const MESSAGE = 'flex w-full min-w-0 flex-col gap-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default p-2 text-body text-text-body break-words';
const SEND_ROW = 'flex w-full min-w-0 flex-wrap items-end gap-2';
const MODAL_COL = 'flex w-full min-w-0 flex-col gap-3';
const MUTED = 'text-caption text-text-muted';
const PREVIEW = 'flex w-full min-w-0 items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default p-4';
const IMG = 'h-24 w-24 rounded-md object-cover';
const UPLOAD_LABEL = 'text-caption font-medium text-text-heading';
const UPLOAD_INPUT = `text-body text-text-body ${FOCUS}`;
const CHANGELOG_HEADER = 'flex w-full min-w-0 flex-wrap items-center gap-2';
const CHANGELOG_BODY = 'flex w-full min-w-0 flex-col gap-2 text-body text-text-body';
const CHANGELOG_FOOTER = 'text-caption text-text-muted';
const ENTRY_LIST = 'm-0 flex w-full list-disc flex-col gap-1 ps-4';

/**
 * Check a link target against the safe protocols for image sources.
 * @param src - Candidate image source.
 * @returns The source when safe, otherwise null.
 */
function safeImage(src: string | null | undefined): string | null {
  if (!src) return null;
  if (/^https?:\/\//i.test(src)) return src;
  if (src.startsWith('/') && !src.startsWith('//')) return src;
  return null;
}

/**
 * Global modal host and manager with account, image upload, assistant and changelog surfaces.
 */
export const GlobalModals = forwardRef<HTMLDivElement, GlobalModalsProps>(function GlobalModals(
  {
    modal = 'none',
    onModalChange,
    version = '',
    timezone = 'UTC',
    now,
    currentEmail = '',
    emailError = null,
    onEmailSubmit,
    imageSrc = null,
    uploadError = null,
    allowedTypes = ['image/png', 'image/jpeg', 'image/webp'],
    maxSizeBytes = 2 * 1024 * 1024,
    onUpload,
    assistantMessages = [],
    onAssistantSend,
    onAssistantClose,
    changelog = null,
    loading = false,
    error = false,
    disabled = false,
    className,
    ...rest
  },
  ref,
) {
  const source = translatorFor('global-modals');
  const t = (key: string, params?: Record<string, string | number>) => {
    const v = source(key);
    if (v !== key) return source(key, params);
    let out = EN[key] ?? key;
    if (params) for (const [k, val] of Object.entries(params)) out = out.replaceAll(`{${k}}`, String(val));
    return out;
  };
  const states = [loading && 'loading', error && 'error', disabled && 'disabled'].filter(Boolean).join(' ');
  const [email, setEmail] = useState(currentEmail);
  const [emailInvalid, setEmailInvalid] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [uploaded, setUploaded] = useState(false);

  const timeText = (() => {
    try {
      const date = now ? new Date(now) : new Date();
      const formatted = new Intl.DateTimeFormat(undefined, { timeZone: timezone, dateStyle: 'medium', timeStyle: 'short' }).format(date);
      return t('timezoneNow', { timezone, time: formatted });
    } catch {
      return t('timezone', { timezone });
    }
  })();

  const close = () => onModalChange?.('none');
  const isImageModal = modal === 'user-image' || modal === 'workspace-image';
  const safeSrc = safeImage(imageSrc);
  const changeEmailError = emailInvalid ? t('invalidEmail') : emailError;
  const submitEmail = () => {
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!valid) {
      setEmailInvalid(true);
      return;
    }
    setEmailInvalid(false);
    onEmailSubmit?.(email);
  };

  const pickFile = (file: File | null) => {
    if (!file) return;
    if (!allowedTypes.includes(file.type)) {
      setUploaded(false);
      setUploadMessage(t('unsupportedType'));
      return;
    }
    if (file.size > maxSizeBytes) {
      setUploaded(false);
      setUploadMessage(t('tooLarge'));
      return;
    }
    setUploadMessage(null);
    setUploaded(true);
    onUpload?.({ name: file.name, type: file.type, size: file.size });
  };

  const changelogAvailable = Boolean(changelog && (changelog.body || (changelog.entries && changelog.entries.length > 0)));

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="global-modals"
      data-part="root"
      data-state={states || undefined}
      data-modal={modal}
      role="region"
      aria-label={t('host')}
      aria-busy={loading || undefined}
      aria-disabled={disabled || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <header data-part="header" className={HEADER}>
        <span data-part="version-badge">
          <Badge tone="neutral" label={version ? t('version', { version }) : t('version', { version: '—' })} />
        </span>
        <time data-part="timezone" className={TIMEZONE}>{timeText}</time>
        <Button data-part="assistant-trigger" disabled={disabled} onClick={() => onModalChange?.('assistant')}>
          {t('assistantTrigger')}
        </Button>
      </header>

      {loading ? <span className="sr-only" role="status">{t('loading')}</span> : null}
      {error ? <InlineAlert tone="error" title={t('error')} /> : null}

      <aside data-part="assistant" role="dialog" aria-label={t('assistantTitle')} hidden={modal !== 'assistant'} className={ASSISTANT}>
        <div data-part="assistant-header" className={ASSISTANT_HEADER}>
          <strong className="text-body font-semibold text-text-heading">{t('assistantTitle')}</strong>
          <Button
            variant="ghost"
            data-part="assistant-close"
            aria-label={t('assistantClose')}
            disabled={disabled}
            onClick={() => {
              onAssistantClose?.();
              close();
            }}
          >
            {t('close')}
          </Button>
        </div>
        <ul data-part="assistant-messages" className={MESSAGES}>
          {assistantMessages.length === 0 ? (
            <li className="text-body text-text-muted">{t('assistantEmpty')}</li>
          ) : (
            assistantMessages.map((message) => (
              <li key={message.id} data-part="assistant-message" data-role={message.role} className={MESSAGE}>
                <span className={MUTED}>{message.role === 'user' ? t('user') : t('assistant')}</span>
                <span>{message.text}</span>
              </li>
            ))
          )}
        </ul>
        <div className={SEND_ROW}>
          <InputText label={t('assistantInput')} value={draft} disabled={disabled} onChange={setDraft} />
          <Button
            data-part="assistant-send"
            disabled={disabled}
            onClick={() => {
              onAssistantSend?.(draft);
              setDraft('');
            }}
          >
            {t('assistantSend')}
          </Button>
        </div>
      </aside>

      <Dialog
        open={modal === 'change-email'}
        onOpenChange={(open) => {
          if (!open) close();
        }}
        title={t('changeEmailTitle')}
        content={
          <div className={MODAL_COL}>
            {currentEmail ? <span className={MUTED}>{t('currentEmail', { email: currentEmail })}</span> : null}
            <InputEmail
              label={t('email')}
              value={email}
              disabled={disabled}
              error={changeEmailError}
              onChange={(value) => {
                setEmail(value);
                setEmailInvalid(false);
              }}
            />
          </div>
        }
        footer={
          <div className={SEND_ROW}>
            <Button variant="secondary" onClick={close}>{t('cancel')}</Button>
            <Button disabled={disabled} onClick={submitEmail}>{t('saveEmail')}</Button>
          </div>
        }
      />

      <Dialog
        open={isImageModal}
        onOpenChange={(open) => {
          if (!open) close();
        }}
        title={modal === 'workspace-image' ? t('workspaceImageTitle') : t('userImageTitle')}
        content={
          <div className={MODAL_COL}>
            <div data-part="upload-preview" className={PREVIEW}>
              {safeSrc ? (
                <img src={safeSrc} alt={t('currentImage')} className={IMG} />
              ) : (
                <span className={MUTED}>{t('imageUnavailable')}</span>
              )}
            </div>
            <label className={UPLOAD_LABEL} htmlFor="global-modals-upload">{t('chooseImage')}</label>
            <input
              id="global-modals-upload"
              type="file"
              accept={allowedTypes.join(',')}
              disabled={disabled}
              className={UPLOAD_INPUT}
              onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
            />
            <span className={MUTED}>
              {t('uploadHint', { types: allowedTypes.join(', '), size: Math.round(maxSizeBytes / 1024) })}
            </span>
            {uploadMessage || uploadError ? (
              <p role="alert" className="m-0 text-body text-error">{uploadMessage ?? uploadError ?? t('uploadError')}</p>
            ) : null}
            {uploaded ? <p className="m-0 text-body text-text-muted" role="status">{t('uploadSuccess')}</p> : null}
          </div>
        }
        footer={<Button variant="secondary" onClick={close}>{t('close')}</Button>}
      />

      <Dialog
        open={modal === 'changelog'}
        onOpenChange={(open) => {
          if (!open) close();
        }}
        title={t('changelogTitle')}
        content={
          changelogAvailable && changelog ? (
            <div className={MODAL_COL}>
              <div data-part="changelog-header" className={CHANGELOG_HEADER}>
                <Badge tone="info" label={changelog.version} />
                {changelog.title ? <strong className="text-body font-semibold text-text-heading">{changelog.title}</strong> : null}
                {changelog.publishedAt ? <span className={MUTED}>{changelog.publishedAt}</span> : null}
              </div>
              <div data-part="changelog-body" className={CHANGELOG_BODY}>
                {changelog.body ? <p className="m-0">{changelog.body}</p> : null}
                {changelog.entries && changelog.entries.length > 0 ? (
                  <ul className={ENTRY_LIST}>
                    {changelog.entries.map((entry) => (
                      <li key={entry}>{entry}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
              {changelog.footer ? <div data-part="changelog-footer" className={CHANGELOG_FOOTER}>{changelog.footer}</div> : null}
            </div>
          ) : (
            <div data-part="fallback" role="status" className={MUTED}>{t('changelogFallback')}</div>
          )
        }
        footer={<Button variant="secondary" onClick={close}>{t('close')}</Button>}
      />
    </div>
  );
});
