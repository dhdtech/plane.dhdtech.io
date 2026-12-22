/**
 * CollaborationSession: library-owned live session contract and state surface.
 * Renders host-supplied session access, connection, health, persistence, instance handoff
 * and administrative force-close states. Never authenticates, authorizes or stores data.
 */
import { forwardRef, useMemo, type HTMLAttributes, type ReactNode } from 'react';
import { Button, type ButtonProps } from '../button/Button';
import { translatorFor } from '../messages';
import type { Actor } from '../types';

export type SessionConnection = 'connecting' | 'connected' | 'reconnecting' | 'offline' | 'closed';
export type SessionHealth = 'ready' | 'degraded' | 'not-ready';
export type SessionAccess = 'authenticated' | 'unauthenticated' | 'unauthorized';
export type SessionPermission = 'edit' | 'read-only';

/** One live instance participating in a document session. */
export interface SessionInstance {
  id: string;
  label: string;
  active: boolean;
  lastSeenAt?: string | null;
}

/** Host-supplied persisted session snapshot; restored only for the matching document id. */
export interface PersistedSession {
  documentId: string;
  connection: SessionConnection;
  health: SessionHealth;
  instanceId: string;
  updatedAt: string;
}

export interface CollaborationSessionProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  documentId: string;
  title?: string | null;
  actor?: Actor | null;
  authorized?: boolean;
  access?: SessionAccess;
  permission?: SessionPermission;
  connection?: SessionConnection | null;
  health?: SessionHealth | null;
  restarting?: boolean;
  instances?: Array<SessionInstance>;
  persistedState?: PersistedSession | null;
  forceCloseReason?: string | null;
  canForceClose?: boolean;
  onRetry?: () => void;
  onReload?: () => void;
  onSignIn?: () => void;
  onHandoff?: (instanceId: string) => void;
  onForceClose?: () => void;
  children?: ReactNode;
}

const ROOT =
  'flex w-full min-w-0 flex-col gap-3 rounded-md border-[length:var(--border-width-hairline)] border-border-default ' +
  'bg-surface-card p-4 text-body text-text-body';
const HEADER = 'flex flex-wrap items-start gap-2';
const TITLE = 'min-w-0 flex-1 text-heading font-semibold text-text-heading [overflow-wrap:anywhere]';
const BADGE =
  'inline-flex min-h-6 items-center rounded-full border-[length:var(--border-width-hairline)] px-2 py-0.5 text-caption whitespace-nowrap';
const NOTICE =
  'w-full rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken p-3 text-body break-words';
const BODY = 'min-w-0 w-full text-body [overflow-wrap:anywhere]';
const LIST = 'flex w-full min-w-0 flex-col gap-2';
const INSTANCE = 'flex w-full min-w-0 flex-wrap items-center justify-between gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2';
const CONTROL = 'min-h-11 min-w-11 px-4';

const PART = {
  retry: { 'data-part': 'retry' } as ButtonProps,
  reload: { 'data-part': 'reload' } as ButtonProps,
  signIn: { 'data-part': 'sign-in' } as ButtonProps,
  handoff: { 'data-part': 'handoff' } as ButtonProps,
  forceClose: { 'data-part': 'force-close' } as ButtonProps,
};

const CONNECTION_KEY: Record<SessionConnection, string> = {
  connecting: 'stateConnecting',
  connected: 'stateConnected',
  reconnecting: 'stateReconnecting',
  offline: 'stateOffline',
  closed: 'stateClosed',
};

const HEALTH_KEY: Record<SessionHealth, string> = {
  ready: 'healthReady',
  degraded: 'healthDegraded',
  'not-ready': 'healthNotReady',
};

const HEALTH_TONE: Record<SessionHealth, string> = {
  ready: 'border-success text-success',
  degraded: 'border-warning text-warning',
  'not-ready': 'border-error text-error',
};

const CONNECTION_TONE: Record<SessionConnection, string> = {
  connecting: 'border-border-default text-text-muted',
  connected: 'border-success text-success',
  reconnecting: 'border-warning text-warning',
  offline: 'border-warning text-warning',
  closed: 'border-error text-error',
};

export const CollaborationSession = forwardRef<HTMLDivElement, CollaborationSessionProps>(
  function CollaborationSession(
    {
      documentId,
      title = null,
      actor = null,
      authorized = true,
      access = 'authenticated',
      permission = 'edit',
      connection = null,
      health = null,
      restarting = false,
      instances = [],
      persistedState = null,
      forceCloseReason = null,
      canForceClose = false,
      onRetry,
      onReload,
      onSignIn,
      onHandoff,
      onForceClose,
      children = null,
      className,
      'aria-label': ariaLabel,
      ...rest
    },
    ref,
  ) {
    const t = translatorFor('collaboration-session');
    const restored = persistedState && persistedState.documentId === documentId ? persistedState : null;
    const effectiveConnection: SessionConnection = restarting
      ? 'reconnecting'
      : (connection ?? restored?.connection ?? 'connected');
    const effectiveHealth: SessionHealth = health ?? restored?.health ?? 'ready';
    const denied = access !== 'authenticated' || actor == null || authorized === false;
    const unauthenticated = access === 'unauthenticated' || actor == null;
    const isClosed = effectiveConnection === 'closed';
    const isOffline = effectiveConnection === 'offline';

    // Dedupe instances by id and keep at most one active session (restart / fan-out without duplicates).
    const uniqueInstances = useMemo(() => {
      const seen = new Set<string>();
      const out: Array<SessionInstance> = [];
      let activeFound = false;
      for (const instance of instances ?? []) {
        if (!instance || seen.has(instance.id)) continue;
        seen.add(instance.id);
        const active = instance.active === true && !activeFound;
        if (active) activeFound = true;
        out.push({ ...instance, active });
      }
      if (restored && !seen.has(restored.instanceId)) {
        out.push({
          id: restored.instanceId,
          label: restored.instanceId,
          active: !activeFound,
          lastSeenAt: restored.updatedAt,
        });
      }
      return out;
    }, [instances, restored]);

    const state = denied ? 'denied' : effectiveConnection;
    const notice = denied
      ? null
      : restarting
        ? t('restarting')
        : restored
          ? t('restored', { documentId })
          : permission === 'read-only'
            ? t('readOnly')
            : null;
    const statusText = t(CONNECTION_KEY[effectiveConnection]);
    const healthText = t(HEALTH_KEY[effectiveHealth]);
    const regionLabel = ariaLabel ?? (title || documentId);

    return (
      <div
        {...rest}
        ref={ref}
        role="region"
        aria-label={regionLabel}
        data-ui="collaboration-session"
        data-part="root"
        data-state={state}
        data-document-id={documentId}
        className={[ROOT, className].filter(Boolean).join(' ')}
      >
        <div data-part="header" className={HEADER}>
          <h2 data-part="title" hidden={denied} className={TITLE}>
            {title || documentId}
          </h2>
          <span
            data-part="status"
            role="status"
            aria-live="polite"
            aria-atomic="true"
            hidden={denied}
            className={`${BADGE} ${CONNECTION_TONE[effectiveConnection]}`}
          >
            {statusText}
          </span>
          <span
            data-part="health"
            aria-label={t('healthLabel', { status: healthText })}
            hidden={denied}
            className={`${BADGE} ${HEALTH_TONE[effectiveHealth]}`}
          >
            {healthText}
          </span>
          <Button
            {...PART.forceClose}
            variant="danger"
            hidden={!(canForceClose && !isClosed && !denied)}
            className={CONTROL}
            onActivate={() => onForceClose?.()}
          >
            {t('forceClose')}
          </Button>
        </div>

        <div
          data-part="notice"
          role="status"
          aria-live="polite"
          hidden={!notice}
          className={NOTICE}
        >
          {notice}
        </div>

        <div
          data-part="denied"
          role="alert"
          hidden={!denied}
          className={NOTICE}
        >
          <p className="m-0">{unauthenticated ? t('deniedUnauthenticated') : t('deniedUnauthorized')}</p>
          <Button
            {...PART.signIn}
            variant="primary"
            hidden={!(denied && unauthenticated)}
            className={`${CONTROL} mt-2`}
            onActivate={() => onSignIn?.()}
          >
            {t('signIn')}
          </Button>
        </div>

        <div
          data-part="offline"
          role="status"
          aria-live="polite"
          hidden={!(isOffline && !denied)}
          className={NOTICE}
        >
          <p className="m-0">{t('offlineMessage')}</p>
          <Button
            {...PART.retry}
            variant="outline"
            hidden={!(isOffline && !denied)}
            className={`${CONTROL} mt-2`}
            onActivate={() => onRetry?.()}
          >
            {t('retry')}
          </Button>
        </div>

        <div
          data-part="closed"
          role="alert"
          hidden={!(isClosed && !denied)}
          className={NOTICE}
        >
          <p className="m-0">{t('closedMessage')}</p>
          {forceCloseReason ? <p className="m-0 mt-1 break-words">{forceCloseReason}</p> : null}
          <Button
            {...PART.reload}
            variant="primary"
            hidden={!(isClosed && !denied)}
            className={`${CONTROL} mt-2`}
            onActivate={() => onReload?.()}
          >
            {t('reload')}
          </Button>
        </div>

        <div
          data-part="content"
          hidden={denied}
          aria-disabled={isClosed || undefined}
          className={`${BODY} ${isClosed ? 'pointer-events-none opacity-[var(--opacity-disabled)]' : ''}`}
        >
          {denied ? null : children}
        </div>

        <div className={LIST}>
          {uniqueInstances.map((instance) => (
            <div key={instance.id} data-part="instance" className={INSTANCE}>
              <span className="min-w-0 break-words text-body">{instance.label}</span>
              <span className="text-caption text-text-muted">
                {instance.active ? t('activeInstance') : t('inactiveInstance')}
              </span>
              <Button
                {...PART.handoff}
                variant="outline"
                hidden={instance.active || denied || isClosed}
                className={CONTROL}
                aria-label={t('handoffLabel', { label: instance.label })}
                onActivate={() => onHandoff?.(instance.id)}
              >
                {t('handoff')}
              </Button>
            </div>
          ))}
        </div>
      </div>
    );
  },
);
