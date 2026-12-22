/** WorkItemPeek: side, modal, fullscreen and embed work-item overview with header actions and widgets. */
import { forwardRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import {
  Bell, BellRing, Copy, Expand, Lock, MessageSquare, RefreshCw, ShieldAlert, X,
} from 'lucide-react';
import { translatorFor } from '../messages';
import { FOCUS, TOUCH, cx, joinStates, safeHref } from '../core/work-item/ui';
import type { WorkItemPropertyValue } from '../core/work-item/types';

export type PeekMode = 'side' | 'modal' | 'fullscreen' | 'embed';

export interface WorkItemPeekProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  mode?: PeekMode;
  open?: boolean;
  loading?: boolean;
  error?: string | null;
  archived?: boolean;
  readOnly?: boolean;
  subscribed?: boolean;
  identifier?: string;
  title?: string;
  link?: string;
  properties?: WorkItemPropertyValue[];
  contentSlot?: ReactNode;
  activitySlot?: ReactNode;
  widgetsSlot?: ReactNode;
  mobileRedirect?: string | null;
  outsideClickExclusions?: string[];
  onClose?: () => void;
  onCopyLink?: (link: string) => void;
  onToggleFullscreen?: () => void;
  onSubscribe?: (subscribed: boolean) => void;
  onQuickAction?: () => void;
  onOpenChange?: (open: boolean) => void;
  onRetry?: () => void;
}

export const WorkItemPeek = forwardRef<HTMLDivElement, WorkItemPeekProps>(function WorkItemPeek(
  {
    mode = 'side', open = true, loading = false, error = null, archived = false, readOnly = false,
    subscribed = false, identifier = 'PROJECT-123', title = '', link = '', properties = [], contentSlot,
    activitySlot, widgetsSlot, mobileRedirect = null, outsideClickExclusions = [], onClose, onCopyLink,
    onToggleFullscreen, onSubscribe, onQuickAction, onOpenChange, onRetry, className, ...rest
  },
  ref,
) {
  const t = translatorFor('work-item-peek');
  const [subscribedState, setSubscribedState] = useState(subscribed);
  const [copied, setCopied] = useState(false);
  const gated = archived || readOnly;
  const state = joinStates(
    open && 'open',
    loading && 'loading',
    Boolean(error) && 'error',
    readOnly && 'read-only',
    archived && 'archived',
    subscribedState && 'active',
  );
  const redirectHref = safeHref(mobileRedirect);

  const outsideClick = (event: React.MouseEvent<HTMLElement>) => {
    const target = event.target as HTMLElement | null;
    if (target && outsideClickExclusions.some((sel) => {
      try { return target.closest(sel) !== null; } catch { return false; }
    })) return;
    onOpenChange?.(false);
  };

  const copy = () => {
    setCopied(true);
    onCopyLink?.(link);
  };

  const toggleSub = () => {
    if (gated) return;
    const next = !subscribedState;
    setSubscribedState(next);
    onSubscribe?.(next);
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="work-item-peek"
      data-part="root"
      data-state={state}
      data-mode={mode}
      role="dialog"
      aria-label={t('rootLabel', { identifier })}
      className={cx('relative flex w-full min-w-0 flex-col overflow-hidden rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised text-body text-text-body shadow-md', className)}
    >
      <div
        data-part="scrim"
        aria-hidden="true"
        onClick={outsideClick}
        className="absolute inset-0 bg-surface-scrim"
      />
      <div className="relative z-10 flex min-w-0 flex-col bg-surface-raised">
        <header data-part="header" className="flex min-w-0 flex-wrap items-center gap-2 border-b-[length:var(--border-width-hairline)] border-border-default px-4 py-2">
          <span className="whitespace-nowrap text-caption font-medium text-text-muted">{identifier}</span>
          <h2 data-part="title" data-text="single" className="min-w-0 flex-1 truncate whitespace-nowrap text-subtitle font-medium text-text-heading">
            {title}
          </h2>
          <button
            type="button"
            data-part="copy-link"
            aria-label={t('copyLink')}
            disabled={gated}
            onClick={copy}
            className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body disabled:opacity-[var(--opacity-disabled)]`}
          >
            <Copy aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
            {copied ? t('copied') : t('copyLink')}
          </button>
          <button
            type="button"
            data-part="fullscreen"
            aria-label={t('fullscreen')}
            onClick={() => onToggleFullscreen?.()}
            className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body`}
          >
            <Expand aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          </button>
          <button
            type="button"
            data-part="subscribe"
            aria-label={subscribedState ? t('unsubscribe') : t('subscribe')}
            aria-pressed={subscribedState}
            disabled={gated}
            onClick={toggleSub}
            className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body disabled:opacity-[var(--opacity-disabled)]`}
          >
            {subscribedState ? (
              <BellRing aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
            ) : (
              <Bell aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
            )}
            {subscribedState ? t('subscribed') : t('subscribe')}
          </button>
          <button
            type="button"
            data-part="quick-actions"
            aria-label={t('quickActions')}
            disabled={gated}
            onClick={() => onQuickAction?.()}
            className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body disabled:opacity-[var(--opacity-disabled)]`}
          >
            <MessageSquare aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          </button>
          <button
            type="button"
            data-part="close"
            aria-label={t('close')}
            onClick={() => onClose?.()}
            className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-text-body`}
          >
            <X aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          </button>
        </header>

        {(archived || readOnly) && (
          <div data-part="banner" role="status" className="flex items-center gap-2 border-b-[length:var(--border-width-hairline)] border-border-default bg-surface-alert px-4 py-2 text-caption text-text-body">
            {archived ? <ShieldAlert aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" /> : <Lock aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />}
            {archived ? t('archivedBanner') : t('readOnlyBanner')}
          </div>
        )}
        {redirectHref && (
          <a
            data-part="redirect"
            href={redirectHref}
            className={`${FOCUS} inline-flex min-h-[var(--component-field-height)] items-center px-4 text-caption text-text-link`}
          >
            {t('redirectLabel')}
          </a>
        )}
        {loading && (
          <div role="status" aria-live="polite" className="flex items-center gap-2 px-4 py-2 text-caption text-text-muted">
            <RefreshCw aria-hidden="true" className="motion-safe:animate-spin h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
            {t('loading')}
          </div>
        )}
        {error && (
          <div data-part="error" role="alert" className="flex flex-wrap items-center gap-2 px-4 py-2 text-caption text-error">
            <span>{error}</span>
            <button type="button" onClick={() => onRetry?.()} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption`}>
              {t('retry')}
            </button>
          </div>
        )}

        <div className="flex min-w-0 flex-1 gap-4 px-4 py-3">
          <aside data-part="properties" aria-label={t('properties')} className="flex w-48 shrink-0 flex-col gap-2">
            {properties.map((p) => (
              <span
                key={p.kind}
                data-part="property"
                data-state={p.overdue ? 'overdue' : undefined}
                className={`flex min-w-0 items-center justify-between gap-2 text-caption ${p.overdue ? 'text-state-overdue' : 'text-text-body'}`}
              >
                <span className="text-text-muted">{p.label}</span>
                <span className="min-w-0 truncate">{p.value}</span>
              </span>
            ))}
          </aside>
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div data-part="content" data-text="wrap" className="min-w-0 break-words text-body text-text-body">
              {contentSlot ?? t('contentFallback')}
            </div>
            <section data-part="activity" className="min-w-0 rounded-sm border-[length:var(--border-width-hairline)] border-border-default p-2">
              {activitySlot ?? <span className="text-caption text-text-muted">{t('activityFallback')}</span>}
            </section>
            <section data-part="widgets" className="min-w-0 rounded-sm border-[length:var(--border-width-hairline)] border-border-default p-2">
              {widgetsSlot ?? <span className="text-caption text-text-muted">{t('widgetsFallback')}</span>}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
});

