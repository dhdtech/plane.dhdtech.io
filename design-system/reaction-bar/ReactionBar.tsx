/** ReactionBar: emoji reaction chips and picker, vote control, subscription toggle and optimistic/error states. */
import { forwardRef, useState, type HTMLAttributes } from 'react';
import { ArrowUp, Bell, BellRing, MessageSquarePlus, RefreshCw } from 'lucide-react';
import { translatorFor } from '../messages';
import { FOCUS, TOUCH, cx, joinStates } from '../core/work-item/ui';
import type { ReactionEntry } from '../core/work-item/types';

export type SubscriptionState = 'idle' | 'loading' | 'active';

export interface ReactionBarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  reactions?: ReactionEntry[];
  votes?: number;
  voted?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  publicSpace?: boolean;
  subscription?: SubscriptionState;
  error?: string | null;
  emojis?: string[];
  onToggleReaction?: (emoji: string) => void;
  onVote?: () => void;
  onToggleSubscription?: () => void;
  onOpenPicker?: () => void;
  onRetry?: () => void;
}

export const ReactionBar = forwardRef<HTMLDivElement, ReactionBarProps>(function ReactionBar(
  {
    reactions = [], votes = 0, voted = false, disabled = false, readOnly = false, publicSpace = false,
    subscription = 'idle', error = null, emojis = ['👍', '❤️', '🚀'], onToggleReaction, onVote,
    onToggleSubscription, onOpenPicker, onRetry, className, ...rest
  },
  ref,
) {
  const t = translatorFor('reaction-bar');
  const [pickerOpen, setPickerOpen] = useState(false);
  const gated = disabled || readOnly;
  const anySelected = reactions.some((r) => r.selected);
  const state = joinStates(
    disabled && 'disabled',
    readOnly && 'read-only',
    anySelected && 'selected',
    reactions.some((r) => r.optimistic) && 'optimistic',
    subscription === 'active' && 'active',
    subscription === 'loading' && 'loading',
    Boolean(error) && 'error',
    publicSpace && 'public',
  );

  const openPicker = () => {
    if (gated) return;
    setPickerOpen((v) => !v);
    onOpenPicker?.();
  };

  const pick = (emoji: string) => {
    if (gated) return;
    onToggleReaction?.(emoji);
    setPickerOpen(false);
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="reaction-bar"
      data-part="root"
      data-state={state}
      role="group"
      aria-label={t('rootLabel')}
      className={cx('relative inline-flex flex-wrap items-center gap-2 text-caption text-text-body', className)}
    >
      <div data-part="reactions" className="inline-flex flex-wrap items-center gap-1">
        {reactions.map((reaction) => {
          const itemState = joinStates(
            reaction.selected && 'selected',
            reaction.disabled && 'disabled',
            reaction.optimistic && 'optimistic',
          );
          return (
            <button
              key={reaction.emoji}
              type="button"
              data-part="reaction"
              data-state={itemState}
              data-emoji={reaction.emoji}
              aria-pressed={Boolean(reaction.selected)}
              aria-label={t('reactionLabel', { emoji: reaction.emoji, count: reaction.count })}
              disabled={gated || reaction.disabled}
              onClick={() => { if (!gated && !reaction.disabled) onToggleReaction?.(reaction.emoji); }}
              className={`${TOUCH} gap-1 border-[length:var(--border-width-hairline)] border-border-default px-2 ${reaction.selected ? 'border-border-selected bg-surface-selected' : 'bg-surface-raised'} disabled:opacity-[var(--opacity-disabled)]`}
            >
              <span aria-hidden="true">{reaction.emoji}</span>
              <span data-part="count" className="whitespace-nowrap">{reaction.count}</span>
              {reaction.optimistic && <span className="sr-only">{t('optimistic')}</span>}
            </button>
          );
        })}
        <button
          type="button"
          data-part="picker"
          aria-haspopup="listbox"
          aria-expanded={pickerOpen}
          aria-label={t('addReaction')}
          disabled={gated}
          onClick={openPicker}
          className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-text-body disabled:opacity-[var(--opacity-disabled)]`}
        >
          <MessageSquarePlus aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
        </button>
      </div>

      {pickerOpen && (
        <div data-part="panel" role="listbox" aria-label={t('pickerTitle')} className="absolute left-0 top-full z-10 mt-1 flex gap-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-1 shadow-md">
          {emojis.map((emoji) => (
            <button
              key={emoji}
              type="button"
              role="option"
              aria-selected={false}
              data-part="emoji"
              aria-label={t('pickEmoji', { emoji })}
              disabled={gated}
              onClick={() => pick(emoji)}
              className={`${TOUCH} px-2 text-body disabled:opacity-[var(--opacity-disabled)]`}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      <button
        type="button"
        data-part="vote"
        aria-pressed={voted}
        aria-label={t('vote')}
        disabled={gated}
        onClick={() => { if (!gated) onVote?.(); }}
        className={`${TOUCH} gap-1 border-[length:var(--border-width-hairline)] border-border-default px-2 ${voted ? 'border-border-selected bg-surface-selected' : 'bg-surface-raised'} disabled:opacity-[var(--opacity-disabled)]`}
      >
        <ArrowUp aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
        <span>{t('vote')}</span>
        <span data-part="count" className="whitespace-nowrap">{t('voteCount', { count: votes })}</span>
      </button>

      <button
        type="button"
        data-part="subscription"
        aria-pressed={subscription === 'active'}
        aria-label={subscription === 'active' ? t('unsubscribe') : t('subscribe')}
        disabled={gated || subscription === 'loading'}
        onClick={() => { if (!gated && subscription !== 'loading') onToggleSubscription?.(); }}
        className={`${TOUCH} gap-1 border-[length:var(--border-width-hairline)] border-border-default px-2 ${subscription === 'active' ? 'border-border-selected bg-surface-selected' : 'bg-surface-raised'} disabled:opacity-[var(--opacity-disabled)]`}
      >
        {subscription === 'loading' ? (
          <RefreshCw aria-hidden="true" className="motion-safe:animate-spin h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
        ) : subscription === 'active' ? (
          <BellRing aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
        ) : (
          <Bell aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
        )}
        <span>{subscription === 'loading' ? t('loading') : subscription === 'active' ? t('subscribed') : t('subscribe')}</span>
      </button>

      <button
        type="button"
        data-part="retry"
        hidden={!error}
        onClick={() => onRetry?.()}
        className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-text-body`}
      >
        {t('retry')}
      </button>
      {error && (
        <span data-part="error" role="alert" className="min-w-0 break-words text-caption text-error">{error}</span>
      )}
      {publicSpace && (
        <span className="inline-flex items-center gap-1 text-caption text-text-muted">{t('publicLabel')}</span>
      )}
    </div>
  );
});

