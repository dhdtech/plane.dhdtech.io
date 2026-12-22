/** SpacePeek: public issue peek with read-only content, reactions, votes and comments. */
import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
} from 'react';
import { Button, type ButtonProps } from '../button/Button';
import { useTranslator } from '../messages';

export type SpacePeekMode = 'side' | 'modal' | 'full-screen';

export interface SpaceReaction {
  id: string;
  label: string;
  count: number;
  selected: boolean;
}

export interface SpaceProperty {
  id: string;
  label: string;
  value: string;
}

export interface SpacePeekComment {
  id: string;
  author: string;
  body: string;
  createdAt: string;
}

export interface SpacePeekItem {
  id: string;
  identifier: string;
  title: string;
  description: string;
  properties: Array<SpaceProperty>;
  reactions: Array<SpaceReaction>;
  votes: number;
  voted: boolean;
  shareLink: string;
  comments: Array<SpacePeekComment>;
}

export interface SpaceReactionChange {
  itemId: string;
  reactionId: string;
  selected: boolean;
}

export interface SpaceVoteChange {
  itemId: string;
  voted: boolean;
  votes: number;
}

export interface SpaceCommentSubmission {
  body: string;
  cached: boolean;
}

export interface SpacePeekProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  open?: boolean;
  mode?: SpacePeekMode;
  item: SpacePeekItem;
  signedIn?: boolean;
  embedded?: boolean;
  linkState?: string | null;
  draft?: string | null;
  loading?: boolean;
  error?: string | null;
  saving?: boolean;
  label?: string | null;
  onClose?: () => void;
  onCopyLink?: (url: string) => void;
  onReaction?: (payload: SpaceReactionChange) => void;
  onVote?: (payload: SpaceVoteChange) => void;
  onSignIn?: () => void;
  onCommentSubmit?: (payload: SpaceCommentSubmission) => void;
  onRetry?: () => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const ROOT = 'relative flex w-full min-w-0 max-w-full flex-col gap-3 bg-surface-default text-text-body';
const PANEL_BASE =
  'flex w-full min-w-0 flex-col gap-4 rounded-md border-[length:var(--border-width-hairline)] border-border-card ' +
  'bg-surface-raised p-4';
const HEADER = 'flex w-full min-w-0 flex-wrap items-start justify-between gap-3';
const HEADING = 'flex min-w-0 flex-1 flex-col gap-1';
const TITLE = 'min-w-0 break-words text-heading font-semibold text-text-heading';
const IDENTIFIER = 'text-caption font-mono font-semibold text-text-muted';
const ACTIONS = 'flex min-w-0 flex-wrap items-center gap-2';
const DETAILS = 'flex min-w-0 flex-col gap-4';
const DESCRIPTION = 'min-w-0 whitespace-pre-wrap break-words text-body text-text-body';
const PROPERTIES = 'flex min-w-0 flex-col gap-2';
const FIELD = 'flex min-w-0 flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-2';
const FIELD_LABEL = 'min-w-0 text-caption font-medium text-text-muted';
const FIELD_VALUE = 'min-w-0 break-words text-body text-text-body';
const REACTIONS = 'flex min-w-0 flex-wrap items-center gap-2';
const CHIP_BUTTON =
  'inline-flex min-h-[44px] min-w-[44px] items-center gap-1 rounded-sm border-[length:var(--border-width-hairline)] ' +
  'border-border-default bg-surface-raised px-2 text-caption text-text-body ' +
  'aria-pressed:border-border-selected aria-pressed:bg-surface-selected ' + FOCUS;
const ACTIVITY = 'flex min-w-0 flex-col gap-3 border-t-[length:var(--border-width-hairline)] border-border-default pt-3';
const COMMENT = 'flex min-w-0 flex-col gap-1';
const COMMENT_META = 'flex min-w-0 flex-wrap items-center gap-2 text-caption text-text-muted';
const AUTHOR = 'font-medium text-text-body';
const TIMESTAMP = 'text-text-muted';
const BODY_TEXT = 'min-w-0 whitespace-pre-wrap break-words text-body text-text-body';
const PANEL = 'flex w-full min-w-0 flex-col gap-3 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-alert p-3';
const STATUS = 'text-caption text-text-muted';
const CONTROL =
  'w-full min-h-[44px] min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-default ' +
  'bg-surface-raised p-3 text-body text-text-body placeholder:text-text-muted ' + FOCUS;
const PROMPT = 'flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-alert p-3';
const COMPOSER = 'flex w-full min-w-0 flex-col gap-2';

const PART = (part: string) => ({ 'data-part': part }) as ButtonProps;

/** Only web and in-product links are accepted. */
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

/** Parse peek link state; unknown mode or peek values are ignored. */
function parsePeekLink(
  raw: string | null | undefined,
  itemId: string,
  fallback: SpacePeekMode,
): { mode: SpacePeekMode; peekMatches: boolean | null } {
  const result: { mode: SpacePeekMode; peekMatches: boolean | null } = { mode: fallback, peekMatches: null };
  if (!raw || typeof raw !== 'string') return result;
  let params: URLSearchParams;
  try {
    if (/^https?:\/\//i.test(raw)) params = new URL(raw).searchParams;
    else params = new URLSearchParams(raw.startsWith('?') ? raw.slice(1) : raw);
  } catch {
    return result;
  }
  const mode = params.get('mode');
  if (mode === 'side' || mode === 'modal' || mode === 'full-screen') result.mode = mode;
  const peek = params.get('peek');
  if (peek) result.peekMatches = peek.trim() === itemId;
  return result;
}

/** Locale-aware timestamp for an ISO string; invalid input stays as supplied text. */
function formatTimestamp(raw: string): string {
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

export const SpacePeek = forwardRef<HTMLDivElement, SpacePeekProps>(function SpacePeek(
  {
    open = true,
    mode = 'side',
    item,
    signedIn = false,
    embedded = false,
    linkState = null,
    draft = null,
    loading = false,
    error = null,
    saving = false,
    label = null,
    onClose,
    onCopyLink,
    onReaction,
    onVote,
    onSignIn,
    onCommentSubmit,
    onRetry,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('space-peek');
  const titleId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const closeHandler = useRef(onClose);
  closeHandler.current = onClose;
  const [copied, setCopied] = useState(false);
  const [draftText, setDraftText] = useState(draft ?? '');
  const [comments, setComments] = useState<Array<SpacePeekComment>>(item.comments);

  useEffect(() => {
    setDraftText(draft ?? '');
  }, [draft]);

  useEffect(() => {
    setComments(item.comments);
  }, [item.comments]);

  const parsed = parsePeekLink(linkState, item.id, mode);
  const activeMode = parsed.mode;
  const isOpen = open && (parsed.peekMatches === null || parsed.peekMatches);
  const hasError = Boolean(error);
  const errorText = typeof error === 'string' && error.trim() ? error : error ? t('errorFallback') : '';
  const safeShare = safeUrl(item.shareLink);
  const states = [
    isOpen ? 'open' : 'closed',
    loading ? 'loading' : '',
    hasError ? 'error' : '',
    saving ? 'saving' : '',
  ].filter(Boolean);
  const split = activeMode === 'full-screen';
  const panelClass = [
    PANEL_BASE,
    activeMode === 'side' ? 'md:max-w-[min(100%,var(--size-message-max))] md:self-end' : '',
    activeMode === 'modal' ? 'md:max-w-[var(--size-message-max)] md:self-center' : '',
    activeMode === 'full-screen' ? 'min-h-[100dvh]' : '',
    split ? 'md:grid md:grid-cols-2 md:items-start' : '',
  ]
    .filter(Boolean)
    .join(' ');

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeHandler.current?.();
        return;
      }
      if (event.key !== 'Tab') return;
      const root = rootRef.current;
      if (!root) return;
      const focusable = Array.from(
        root.querySelectorAll<HTMLElement>(
          'button:not([disabled]), textarea:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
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
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [isOpen]);

  const setRef = (node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
  };

  const copyLink = () => {
    const target = safeShare ?? '';
    if (target && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(target).catch(() => undefined);
    }
    setCopied(true);
    onCopyLink?.(target);
  };

  const submitComment = () => {
    const body = draftText;
    onCommentSubmit?.({ body, cached: false });
    if (body.trim()) {
      setComments((current) => [
        ...current,
        {
          id: `local-${current.length + 1}`,
          author: t('you'),
          body,
          createdAt: new Date().toISOString(),
        },
      ]);
    }
  };

  return (
    <div
      {...rest}
      ref={setRef}
      role="dialog"
      aria-modal="true"
      aria-label={label ?? undefined}
      aria-labelledby={label ? undefined : titleId}
      aria-busy={loading || undefined}
      hidden={!isOpen}
      data-ui="space-peek"
      data-part="root"
      data-state={states.join(' ')}
      data-mode={activeMode}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <div data-part="panel" className={panelClass}>
        <div data-part="header" className={HEADER}>
          <div className={HEADING}>
            <span data-part="identifier" className={IDENTIFIER}>
              {item.identifier}
            </span>
            <h2 id={titleId} data-part="title" className={TITLE}>
              {item.title}
            </h2>
          </div>
          <div className={ACTIONS}>
            <Button {...PART('copy')} variant="outline" onActivate={copyLink}>
              {t('copyLink')}
            </Button>
            <Button
              {...PART('close')}
              variant="ghost"
              aria-label={t('close')}
              ref={closeRef}
              onActivate={() => onClose?.()}
            >
              {t('close')}
            </Button>
          </div>
          <span data-part="copy-status" role="status" aria-live="polite" className={STATUS}>
            {copied ? t('linkCopied') : ''}
          </span>
        </div>

        <div data-part="details" className={DETAILS}>
          <p data-part="description" className={DESCRIPTION}>
            {item.description}
          </p>

          <dl data-part="properties" className={PROPERTIES}>
            {item.properties.map((property) => (
              <div key={property.id} data-part="field" className={FIELD}>
                <dt data-part="field-label" className={FIELD_LABEL}>
                  {property.label}
                </dt>
                <dd data-part="field-value" className={FIELD_VALUE}>
                  {property.value}
                </dd>
              </div>
            ))}
          </dl>

          <div data-part="reactions" className={REACTIONS}>
            {item.reactions.map((reaction) => (
              <button
                key={reaction.id}
                type="button"
                data-part="reaction"
                aria-pressed={reaction.selected}
                aria-label={t('reactionLabel', { label: reaction.label, count: reaction.count })}
                disabled={embedded}
                className={CHIP_BUTTON}
                onClick={() =>
                  onReaction?.({
                    itemId: item.id,
                    reactionId: reaction.id,
                    selected: !reaction.selected,
                  })
                }
              >
                <span aria-hidden="true">{reaction.label}</span>
                <span aria-hidden="true">{reaction.count}</span>
              </button>
            ))}
            <button
              type="button"
              data-part="vote"
              aria-pressed={item.voted}
              aria-label={t('voteLabel', { count: item.votes })}
              disabled={embedded}
              className={CHIP_BUTTON}
              onClick={() =>
                onVote?.({
                  itemId: item.id,
                  voted: !item.voted,
                  votes: item.voted ? Math.max(0, item.votes - 1) : item.votes + 1,
                })
              }
            >
              <span aria-hidden="true">{t('votes', { count: item.votes })}</span>
            </button>
          </div>

          <div data-part="loading" hidden={!loading} className={PANEL}>
            {t('loading')}
          </div>

          <div data-part="error" role={hasError ? 'alert' : undefined} hidden={!hasError} className={PANEL}>
            <p className="text-body text-error">{errorText}</p>
            <Button {...PART('retry')} variant="secondary" onActivate={() => onRetry?.()}>
              {t('retry')}
            </Button>
          </div>
        </div>

        <div data-part="activity" className={ACTIVITY}>
          <div className="text-body font-semibold text-text-heading">{t('activity')}</div>
          {comments.map((comment) => (
            <article key={comment.id} data-part="comment" className={COMMENT}>
              <div className={COMMENT_META}>
                <span data-part="author" className={AUTHOR}>
                  {comment.author}
                </span>
                <time data-part="timestamp" dateTime={comment.createdAt} className={TIMESTAMP}>
                  {formatTimestamp(comment.createdAt)}
                </time>
              </div>
              <p data-part="body-text" className={BODY_TEXT}>
                {comment.body}
              </p>
            </article>
          ))}
        </div>

        <div data-part="sign-in-prompt" hidden={signedIn} className={PROMPT}>
          <p className="text-body text-text-body">{t('signInPrompt')}</p>
          <Button
            {...PART('sign-in')}
            variant="primary"
            disabled={embedded}
            onActivate={() => onSignIn?.()}
          >
            {t('signIn')}
          </Button>
        </div>

        <div data-part="composer" hidden={!signedIn} className={COMPOSER}>
          <textarea
            data-part="control"
            value={draftText}
            aria-label={t('commentLabel')}
            placeholder={t('commentPlaceholder')}
            rows={3}
            className={CONTROL}
            onChange={(event) => setDraftText(event.target.value)}
          />
          <Button
            {...PART('submit')}
            variant="primary"
            loading={saving}
            disabled={embedded || saving || draftText.trim() === ''}
            onActivate={submitComment}
          >
            {saving ? t('saving') : t('submitComment')}
          </Button>
        </div>
      </div>
    </div>
  );
});
