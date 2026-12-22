/**
 * CommentThread: threaded comments with composer, mention picker, edit/reply/delete and unread states.
 */
import { Copy, Lock, MessageSquarePlus, Pencil, Reply, Trash2 } from 'lucide-react';
import {
  forwardRef, useCallback, useEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type ReactNode,
} from 'react';
import { bodyPortal } from '../core/_shared/anchored/portal';
import { Button } from '../button/Button';
import { useAnchorBox } from '../core/_shared/anchored/useAnchorBox';
import { Divider } from '../divider/Divider';
import { InputTextarea } from '../input-textarea/InputTextarea';
import {
  core as threadCore, buildTree, choices, commentAttrs, isMentioned, isUnread, mentionSpans, relativeTime,
  type Actor, type CTAction, type CommentEntry, type CTProps, type CTState,
} from '../core/comment-thread/core';
import { toReactAttrs as dom } from '../core/_kit/attrs';
import { useCore } from '../core/_kit/use-store';
import { translatorFor } from '../messages';
import type { CommentAttachment, CommentReaction } from '../core/work-item/types';

export interface CommentThreadProps extends Omit<HTMLAttributes<HTMLElement>, 'id'> {
  id: string;
  comments: ReadonlyArray<CommentEntry>;
  currentActor: Actor;
  order?: 'asc' | 'desc';
  lastReadAt?: string | null;
  mentionable?: ReadonlyArray<Actor> | null;
  readOnly?: boolean;
  saving?: boolean;
  error?: string | null;
  now?: number;
  access?: 'public' | 'private';
  variant?: 'thread' | 'public-card';
  reactions?: Record<string, CommentReaction[]>;
  composerSlot?: ReactNode;
  composerAttachments?: ReadonlyArray<CommentAttachment>;
  onAdd?: (entry: CommentEntry) => void;
  onReply?: (payload: { parentId: string; body: string }) => void;
  onEdit?: (payload: { id: string; body: string }) => void;
  onDelete?: (payload: { id: string }) => void;
  onReaction?: (payload: { commentId: string; emoji: string }) => void;
  onCopyLink?: (payload: { commentId: string }) => void;
}

const REACTION_EMOJIS = ['👍', '❤️', '😄', '🎉', '👀'];

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const TOUCH = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 items-center justify-center gap-2 rounded-sm ${FOCUS}`;
/** The reply spine's gutter; it is reclaimed on a phone, where the indent is not affordable. */
const GUTTER = 'ms-[var(--component-thread-gutter)] max-sm:ms-0';
/** The readable measure. A frame wider than this wraps the prose rather than widening the line; at 320
 *  the frame is under it and the measure is inert. */
const MEASURE = 'max-w-[var(--component-thread-measure)]';
/** The deepest reply that steps the spine. A thread past this is a conversation, not a nesting, so those
 *  replies render at the ceiling's indent instead of marching off the readable measure. */
const MAX_DEPTH = 3;
/** The absolute stamp, in the reader's locale and time zone -- never a UTC slice with a fixed shape. */
const DATE_TIME = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const MENTION_ANCHOR = {
  gapToken: '--space-2',
  edgeToken: '--space-2',
  widthToken: '--component-popover-width-max',
  matchTriggerWidth: false,
};

export const CommentThread = forwardRef<HTMLElement, CommentThreadProps>(function CommentThread(
  {
    id, comments, currentActor, order = 'asc', lastReadAt = null, mentionable = null, readOnly = false,
    saving = false, error = null, now, access = 'public', variant = 'thread', reactions = {},
    composerSlot, composerAttachments = [], onAdd, onReply, onEdit, onDelete, onReaction, onCopyLink,
    className, ...rest
  },
  ref,
) {
  const t = translatorFor('comment-thread');
  const [reactionPickerFor, setReactionPickerFor] = useState<string | null>(null);
  const clock = useRef(Date.now());
  const fieldRef = useRef<HTMLTextAreaElement | null>(null);
  const composerRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  /** The control that last opened the composer: where Escape gives the focus back (the contract's focus.return). */
  const restoreRef = useRef<HTMLElement | null>(null);
  /** Focus.entry: a reply or an edit asks for the field, and the ask is honoured after the render that
   *  puts this entry's body in it — the composed field takes its text when it mounts, not from the prop. */
  const wantFocus = useRef(false);
  const props: CTProps = {
    id, comments, order, currentActor, lastReadAt, mentionable, readOnly, saving, error, now: now ?? clock.current,
  };
  const env = { baseId: id, t };

  const store = useCore<CTProps, CTState, CTAction>(threadCore, props, env, (e) => {
    if (e.name === 'onAdd') onAdd?.(e.payload as CommentEntry);
    else if (e.name === 'onReply') onReply?.(e.payload as { parentId: string; body: string });
    else if (e.name === 'onEdit') onEdit?.(e.payload as { id: string; body: string });
    else onDelete?.(e.payload as { id: string });
  });
  const state = store.get();
  const attrs = store.attrs();
  const states = store.states();
  const picker = choices(state, props);
  const composerAtTop = (order ?? 'asc') === 'desc';
  const mentionBox = useAnchorBox(state.picker !== null, composerRef, panelRef, MENTION_ANCHOR);
  const ago = (iso: string): string => {
    const r = relativeTime(iso, props.now);
    return new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' }).format(r.value, r.unit);
  };

  useEffect(() => {
    if (!wantFocus.current) return;
    wantFocus.current = false;
    fieldRef.current?.focus();
  });

  // A pick remounts the field; focus returns so typing resumes at the mention.
  useEffect(() => {
    if (state.draftVersion > 0) fieldRef.current?.focus();
  }, [state.draftVersion]);

  const onKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    const key = e.key === ' ' ? 'Space' : e.key === 'Enter' && (e.metaKey || e.ctrlKey) ? 'Mod+Enter' : e.key;
    const before = store.get();
    if (!store.key(key)) return;
    e.preventDefault();
    // Escape returns focus to the field or the control that opened the composer.
    if (key === 'Escape') {
      if (before.picker) fieldRef.current?.focus();
      else restoreRef.current?.focus();
    }
  };

  const composer = (): ReactNode => {
    // read-only: the composer is absent from the DOM, never just disabled.
    if (readOnly) return null;
    const a = attrs;
    return (
      <div
        ref={composerRef}
        // Wrapper carries the combobox role: a textarea cannot.
        role="combobox"
        // The combobox carries the same name as the field.
        aria-label={t(state.editing !== null ? 'edit' : 'comment')}
        aria-haspopup="listbox"
        aria-expanded={state.picker !== null}
        aria-controls={state.picker !== null ? `${id}-mentions` : undefined}
        className={`relative m-3 flex ${MEASURE} flex-col gap-2 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2`}
      >
        {state.replyTo !== null && (
          <span data-part="reply-to" {...a['reply-to']} title={a['reply-to']?.['aria-label'] as string} className="min-w-0 truncate text-caption text-text-muted">
            {a['reply-to']?.['aria-label'] as string}
          </span>
        )}
        {bodyPortal(
          <div
            ref={panelRef}
            data-part="panel"
            {...(a.panel ?? {})}
            hidden={a.panel === undefined}
            style={{
              left: mentionBox?.left ?? 0,
              top: mentionBox?.top ?? 0,
              maxHeight: mentionBox?.maxHeight,
            }}
            className="pointer-events-auto fixed z-[var(--layer-popover)] flex w-[min(var(--component-popover-width-max),calc(100vw-2*var(--space-2)))] flex-col overflow-y-auto rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-1 shadow-md ds-menu-drop"
          >
            {picker.map((who, i) => (
              <Button
                key={who.id}
                variant="ghost"
                size="sm"
                role="option"
                // Active option id backs aria-activedescendant (WCAG 2.2 4.1.2).
                id={`${id}-mentions-${i}`}
                aria-selected={state.picker?.index === i}
                onActivate={() => store.dispatch({ type: 'pick', name: who.name })}
                className={`${TOUCH} w-full justify-start! px-2 text-caption text-text-body hover:bg-surface-hover aria-selected:bg-surface-selected aria-selected:border-border-strong`}
              >
                <span className="truncate">{who.name}</span>
              </Button>
            ))}
          </div>,
        )}
        {composerSlot !== undefined ? (
          <div data-part="composer-slot" className="w-full min-w-0">
            {composerSlot}
          </div>
        ) : (
          <InputTextarea
            ref={fieldRef}
            // Keying on edit/draftVersion remounts the field, resetting its text.
            key={`${state.editing ?? 'new'}-${state.draftVersion}`}
            data-part="field"
            // The core uses the DOM's enterkeyhint spelling; React needs its own.
            {...dom(a.field)}
            value={state.draft}
            onChange={(value) => store.dispatch({ type: 'type', text: value })}
            onFocus={() => store.dispatch({ type: 'composerFocus', at: 'field' })}
            // Tailwind orders w-fit after w-full, so w-full must win with !.
            className="w-full!"
          />
        )}
        {composerAttachments.length > 0 && (
          <ul className="flex min-w-0 flex-wrap items-center gap-1">
            {composerAttachments.map((attachment) => (
              <li
                key={attachment.id}
                data-part="attachment"
                data-text="single"
                className="min-w-0 max-w-full truncate whitespace-nowrap rounded-sm border-[length:var(--border-width-hairline)] border-border-default px-1 text-caption text-text-body"
              >
                {attachment.name}
              </li>
            ))}
          </ul>
        )}
        {/* Action row: hint takes the slack, send takes only its word. */}
        <div className="flex flex-wrap items-end justify-between gap-2">
          <span data-part="helper" {...a.helper} data-text="wrap" className="min-w-0 flex-1 break-words text-caption text-text-muted">
            {t('sendHint')}
          </span>
          <Button
            variant="primary"
            {...a.control}
            data-part="control"
            onFocus={() => store.dispatch({ type: 'composerFocus', at: 'submit' })}
            onActivate={() => store.dispatch({ type: 'submit' })}
            className={`${TOUCH} shrink-0 disabled:opacity-[var(--opacity-disabled)]`}
          >
            <span className="whitespace-nowrap">{t(state.editing !== null ? 'edit' : 'comment')}</span>
          </Button>
        </div>
      </div>
    );
  };

  const entry = (c: CommentEntry & { children: ReadonlyArray<CommentEntry & { children: unknown[] }> }, depth: number, index: number): ReactNode => {
    const a = commentAttrs(state, props, env, c);
    const unread = isUnread(state, props, c);
    const mentioned = unread && isMentioned(props, c);
    const parent = c.parentId === null ? null : comments.find((x) => x.id === c.parentId) ?? null;
    const mine = !readOnly && c.authorId === currentActor.id;
    return (
      <li key={c.id}>
        <article
          data-part="comment"
          {...a.comment}
          style={{ '--i': Math.min(index + depth, 8) } as CSSProperties}
          className={`group ds-row-enter flex flex-col gap-1 py-2 ${depth > 0 && depth <= MAX_DEPTH ? GUTTER : ''} ${variant === 'public-card' ? 'rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-card p-2' : ''}`}
        >
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {a.indicator && (
            <span data-part="indicator" {...a.indicator} role="img" className="ds-unread-beacon inline-flex shrink-0 text-indicator-unread">
              <span aria-hidden="true" className="size-2 rounded-full bg-current" />
            </span>
          )}
          <span data-part="author" {...a.author} className="min-w-0 max-w-[40%] truncate text-caption font-medium text-text-heading">{c.author}</span>
          <time
            data-part="timestamp"
            {...a.timestamp}
            // Relative time reveals on hover, tap and focus for keyboard readers.
            data-part-label=""
            role="button"
            tabIndex={0}
            title={ago(c.createdAt)}
            onClick={() => store.dispatch({ type: 'reveal', id: c.id })}
            onFocus={() => store.dispatch({ type: 'reveal', id: c.id })}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); store.dispatch({ type: 'reveal', id: c.id }); }
            }}
            className={`shrink-0 cursor-pointer whitespace-nowrap rounded-sm text-caption text-text-muted ${FOCUS}`}
          >
            {DATE_TIME.format(new Date(c.createdAt))}
          </time>
          {c.editedAt != null && (
            <>
              <span data-part="badge" {...a.badge} className="ds-flag-pop whitespace-nowrap rounded-sm bg-[color:color-mix(in_srgb,var(--color-surface-sunken)_calc(var(--opacity-surface-faint)*100%),transparent)] px-1 text-caption text-text-body">{t('edited')}</span>
              <time data-part="edited-at" {...a['edited-at']} className="whitespace-nowrap text-caption text-text-muted">
                {DATE_TIME.format(new Date(c.editedAt))}
              </time>
            </>
          )}
        </div>
        {a['relative-time'] !== undefined && (
          <span data-part="relative-time" {...a['relative-time']} className="whitespace-nowrap text-caption text-text-muted">{ago(c.createdAt)}</span>
        )}
        <div data-part="body-text" data-text="wrap" className={`break-words text-body text-text-body ${MEASURE}`}>
          {mentionSpans(c.body, (mentionable ?? []).map((who) => who.name)).map((seg, i) =>
            seg.mention ? (
              <mark key={i} data-part="mention" data-text="wrap" className="rounded-sm bg-surface-selected px-0.5 text-text-body">{seg.text}</mark>
            ) : (
              seg.text
            ),
          )}
        </div>
        {parent !== null && a['reply-to'] && (
          <span data-part="reply-to" {...a['reply-to']} className="min-w-0 truncate text-caption text-text-muted">
            {t('replyTo', { author: parent.author })}
          </span>
        )}
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <button
            type="button"
            data-part="copy-link"
            aria-label={t('copyLink')}
            onClick={() => onCopyLink?.({ commentId: c.id })}
            className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body`}
          >
            <Copy data-icon aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />
            <span className="whitespace-nowrap">{t('copyLink')}</span>
          </button>
          {((reactions[c.id] ?? []).length > 0 || !readOnly) && (
            <div data-part="reaction-group" className="flex min-w-0 flex-wrap items-center gap-1">
              {(reactions[c.id] ?? []).map((reaction) => (
                <button
                  key={reaction.emoji}
                  type="button"
                  data-part="reaction"
                  aria-pressed={Boolean(reaction.selected)}
                  aria-label={t('reactionLabel', { emoji: reaction.emoji, count: reaction.count })}
                  disabled={readOnly || Boolean(reaction.disabled) || Boolean(reaction.optimistic)}
                  data-optimistic={reaction.optimistic ? 'true' : undefined}
                  onClick={() => { if (!readOnly && !reaction.disabled) onReaction?.({ commentId: c.id, emoji: reaction.emoji }); }}
                  className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${reaction.selected ? 'border-border-selected bg-surface-selected' : 'bg-surface-raised'} disabled:opacity-[var(--opacity-disabled)]`}
                >
                  <span aria-hidden="true">{reaction.emoji}</span>
                  <span>{reaction.count}</span>
                  {reaction.optimistic && <span className="sr-only">{t('reactionPending')}</span>}
                </button>
              ))}
              {!readOnly && (
                <button
                  type="button"
                  data-part="reaction-picker"
                  aria-haspopup="listbox"
                  aria-expanded={reactionPickerFor === c.id}
                  aria-label={t('addReaction')}
                  onClick={() => setReactionPickerFor((prev) => (prev === c.id ? null : c.id))}
                  className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-caption text-text-body`}
                >
                  <MessageSquarePlus data-icon aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />
                </button>
              )}
              {reactionPickerFor === c.id && (
                <div role="listbox" aria-label={t('pickerTitle')} className="flex flex-wrap items-center gap-1">
                  {REACTION_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      role="option"
                      aria-selected={false}
                      data-part="reaction-emoji"
                      aria-label={t('pickReaction', { emoji })}
                      onClick={() => { setReactionPickerFor(null); onReaction?.({ commentId: c.id, emoji }); }}
                      className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-body`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        {/* Reply answers any entry; edit and delete are mine only. */}
        {!readOnly && (
          <span className="flex items-center gap-2">
            {mine && (
              <>
                <Button
                  variant="danger"
                  size="sm"
                  {...a.control}
                  data-part="control"
                  aria-label={t('delete')}
                  onActivate={() => store.dispatch({ type: 'delete', id: c.id })}
                  className={`${TOUCH} border-[length:var(--border-width-hairline)] px-2 text-caption`}
                >
                  <Trash2 data-icon aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />
                  <span className="whitespace-nowrap">{t('delete')}</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  {...a.control}
                  data-part="control"
                  aria-label={t('edit')}
                  // Escape returns focus here; the field takes it on activation.
                  onClick={(e) => { restoreRef.current = e.currentTarget; }}
                  onActivate={() => { wantFocus.current = true; store.dispatch({ type: 'edit', id: c.id }); }}
                  className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default! px-2 text-caption text-text-body`}
                >
                  <Pencil data-icon aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />
                  <span className="whitespace-nowrap">{t('edit')}</span>
                </Button>
              </>
            )}
            <Button
              variant="ghost"
              size="sm"
              data-part="control"
              // Name is replyTo with the author spliced in, never an arg.
              data-part-label=""
              aria-label={t('replyTo', { author: c.author })}
              onClick={(e) => { restoreRef.current = e.currentTarget; }}
              onActivate={() => { wantFocus.current = true; store.dispatch({ type: 'reply', parentId: c.id }); }}
              className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default! px-2 text-caption text-text-body`}
            >
              <Reply data-icon aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />
            </Button>
          </span>
        )}
        {/* Replies follow their entry so controls stay with their body. */}
        {c.children.length > 0 && (
          <ol className="flex min-w-0 flex-col">
            {c.children.map((child, ci) => entry(child as typeof c, depth + 1, ci))}
          </ol>
        )}
        </article>
      </li>
    );
  };

  const tree = buildTree(comments, order ?? 'asc');
  const empty = states.includes('empty');
  // Skeleton takes the new entry's slot: last in asc, first in desc.
  const skeleton = saving ? (
    <li aria-hidden="true" className="my-2 block">
      <div data-part="skeleton" {...attrs.skeleton} className="ds-skeleton-shimmer block h-[var(--component-job-row-height)] rounded-sm bg-[color:color-mix(in_srgb,var(--color-surface-sunken)_calc(var(--opacity-surface-faint)*100%),transparent)] [background-image:linear-gradient(90deg,transparent,var(--color-surface-raised),transparent)]" />
    </li>
  ) : null;

  const errorNode = (
    <div data-part="error" {...attrs.error} hidden={error === null} data-text="wrap" className="break-words p-3 text-body text-error">
      {error ?? t('error')}
    </div>
  );

  // Error belongs to the composer; separator divides it from the record.
  const writing = (): ReactNode => {
    const sep = readOnly ? null : <Divider data-part="separator" />;
    return composerAtTop ? <>{errorNode}{composer()}{sep}</> : <>{sep}{errorNode}{composer()}</>;
  };

  return (
    <section
      {...rest}
      ref={ref}
      id={id}
      data-ui="comment-thread"
      data-part="root"
      data-access={access}
      data-variant={variant}
      {...attrs.root}
      onKeyDown={onKeyDown}
      className={`motion-safe:active:animate-[ds-save-pop_var(--duration-slow)_var(--easing-standard)] flex w-full min-w-0 flex-col rounded-md border-[length:var(--border-width-hairline)] border-border-default ${variant === 'public-card' ? 'bg-surface-card' : 'bg-surface-default'} text-text-body shadow-sm ${className ?? ''}`}
    >
      <div data-part="toolbar" {...attrs.toolbar} role="status" className="flex min-h-[var(--component-field-height)] items-center gap-2 border-b-[length:var(--border-width-hairline)] border-border-default px-3">
        {/* Rule spans the frame; state text stops at the measure. */}
        <span className={`flex w-full min-w-0 ${MEASURE} items-center gap-2`}>
          <span className="whitespace-nowrap text-caption font-medium text-text-heading">{t('comment')}</span>
          <span data-part="access" data-text="single" className="inline-flex items-center gap-1 whitespace-nowrap text-caption text-text-muted">
            {access === 'private' && <Lock aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />}
            {access === 'private' ? t('accessPrivate') : t('accessPublic')}
          </span>
          <span className="min-w-0 flex-1" />
          {attrs.toolbar?.['aria-label'] !== undefined && (
            <span className="whitespace-nowrap text-caption text-text-muted">{attrs.toolbar['aria-label'] as string}</span>
          )}
        </span>
      </div>

      {composerAtTop && writing()}

      <ol className="flex min-w-0 flex-col px-3">
        {composerAtTop && skeleton}
        {tree.map((node, i) => entry(node as CommentEntry & { children: ReadonlyArray<CommentEntry & { children: unknown[] }> }, 0, i))}
        {!composerAtTop && skeleton}
      </ol>

      <div data-part="empty" {...attrs.empty} hidden={!empty} data-text="wrap" className="break-words p-3 text-body text-text-muted">
        {t('empty')}
      </div>

      {!composerAtTop && writing()}
    </section>
  );
});
