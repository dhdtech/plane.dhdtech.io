/** Member and invitation table with role/access selectors, permission-aware actions and confirmations. */
import {
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
} from 'react';
import { Button } from '../button/Button';
import { InputSelect } from '../input-select/InputSelect';
import { translatorFor } from '../messages';
import type { Option } from '../types';

export interface MemberRow {
  id: string;
  name: string;
  email: string;
  avatar?: string | null;
  role: string;
  status: 'active' | 'pending' | 'suspended' | 'inactive';
  disabled?: boolean;
  readOnly?: boolean;
}

export interface InvitationRow {
  id: string;
  email: string;
  role: string;
  status: 'pending' | 'accepted' | 'expired' | 'revoked';
  invitedBy?: string | null;
  sentAt?: string | null;
}

export interface MemberPermissions {
  canManageRoles?: boolean;
  canRemove?: boolean;
  canLeave?: boolean;
  canResend?: boolean;
  canRevoke?: boolean;
}

export interface MemberTableProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'scope'> {
  scope?: 'workspace' | 'project';
  members: Array<MemberRow>;
  invitations?: Array<InvitationRow>;
  roleOptions: Array<Option>;
  accessOptions?: Array<Option> | null;
  permissions?: MemberPermissions | null;
  restrictedAction?: 'disable' | 'hide';
  currentMemberId?: string | null;
  readOnly?: boolean;
  disabled?: boolean;
  loading?: boolean;
  error?: string | null;
  label?: string | null;
  onRoleChange?: (event: { id: string; role: string; kind: string }) => void;
  onRemove?: (id: string) => void;
  onLeave?: (id: string) => void;
  onResend?: (id: string) => void;
  onRevoke?: (id: string) => void;
  onRetry?: () => void;
}

const RING =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-raised';
const ROOT = 'relative flex w-full min-w-0 max-w-full flex-col gap-3 text-text-body';
const TABLE = 'w-full caption-top border-separate border-spacing-0 text-caption';
const CAPTION = 'pb-2 text-start text-caption font-semibold text-text-heading';
const TH =
  'h-[var(--component-table-row-height)] bg-[var(--component-table-header-bg)] px-3 align-middle text-badge font-semibold uppercase tracking-[0.07em] text-text-muted [box-shadow:inset_0_-1px_0_0_var(--color-border-default)]';
const TD =
  'h-[var(--component-table-row-height)] px-3 align-middle text-caption text-text-body [box-shadow:inset_0_-1px_0_0_var(--color-border-default)]';
const TRIGGER =
  'min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer rounded-md px-2 text-caption text-text-body';
const MENU =
  'absolute end-0 z-[var(--layer-popover)] mt-1 flex min-w-[var(--component-select-width)] flex-col rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-1 shadow-lg';
const MENUITEM =
  'flex min-h-[var(--component-field-height)] w-full cursor-pointer items-center rounded-sm px-3 text-start text-caption text-text-body hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50';
const SCRIM = 'fixed inset-0 z-[var(--layer-dialog)] flex items-center justify-center bg-scrim p-4';
const PANEL =
  'flex w-full max-w-[var(--component-dialog-width-sm)] flex-col gap-3 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4 text-text-body shadow-lg';
const ROW_SELECT = '[&_[data-part="label"]]:sr-only';
const BARE_BTN = 'min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer rounded-md px-3 text-caption focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const BARE_OUTLINE = `${BARE_BTN} border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised text-text-body hover:bg-surface-hover`;
const BARE_DANGER = `${BARE_BTN} bg-error text-text-inverse`;
const BARE_RETRY = `${BARE_BTN} bg-surface-brand text-text-on-brand`;

const ALL_ALLOWED: Required<MemberPermissions> = {
  canManageRoles: true,
  canRemove: true,
  canLeave: true,
  canResend: true,
  canRevoke: true,
};

type ConfirmState = { kind: 'remove' | 'leave'; id: string; name: string } | null;
type RowKind = 'member' | 'invitation';

/**
 * Reads the chosen role value from InputSelect's emitted value.
 *
 * @param value - Value emitted by InputSelect.
 * @returns The selected role/access value, or an empty string.
 */
function roleOf(value: unknown): string {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return roleOf(value[0]);
  if (value && typeof value === 'object' && 'value' in value) return String((value as { value?: unknown }).value ?? '');
  return '';
}

/**
 * Validates an avatar URL, allowing only http(s), relative paths and inline image data.
 *
 * @param url - Candidate image source.
 * @returns A safe source, or null.
 */
function safeImage(url: string | null | undefined): string | null {
  if (!url) return null;
  const value = url.trim();
  if (!value) return null;
  if (/^(https?:\/\/|\/|\.\/|\.\.\/|data:image\/)/i.test(value)) return value;
  return null;
}

/**
 * Derives one or two uppercase initials from a display name.
 *
 * @param name - Display name.
 * @returns Uppercase initials.
 */
function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  const first = words[0]![0] ?? '';
  const last = words.length > 1 ? (words[words.length - 1]![0] ?? '') : '';
  return `${first}${last}`.toUpperCase();
}

export const MemberTable = forwardRef<HTMLDivElement, MemberTableProps>(function MemberTable(
  {
    scope = 'workspace',
    members = [],
    invitations = [],
    roleOptions = [],
    accessOptions = null,
    permissions = null,
    restrictedAction = 'disable',
    currentMemberId = null,
    readOnly = false,
    disabled = false,
    loading = false,
    error = null,
    label = null,
    onRoleChange,
    onRemove,
    onLeave,
    onResend,
    onRevoke,
    onRetry,
    className,
    ...rest
  },
  ref,
) {
  const t = useMemo(() => translatorFor('member-table'), []);
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const confirmTitleId = `${baseId}-confirm-title`;
  const confirmDescId = `${baseId}-confirm-desc`;
  const perms = { ...ALL_ALLOWED, ...(permissions ?? {}) };
  const selectors = scope === 'project' && accessOptions && accessOptions.length ? accessOptions : roleOptions;

  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [announcement, setAnnouncement] = useState('');
  const triggerRefs = useRef(new Map<string, HTMLButtonElement | null>());
  const menuRef = useRef<HTMLDivElement | null>(null);
  const confirmRef = useRef<HTMLDivElement | null>(null);
  const menuOpener = useRef<HTMLElement | null>(null);

  const isEmpty = !loading && !error && members.length === 0 && invitations.length === 0;
  const hasPending = invitations.some((invitation) => invitation.status === 'pending');
  const stateList = [
    loading ? 'loading' : null,
    error ? 'error' : null,
    isEmpty ? 'empty' : null,
    hasPending ? 'pending' : null,
    readOnly ? 'read-only' : null,
    disabled ? 'disabled' : null,
  ].filter(Boolean) as Array<string>;

  // Close the row action menu on Escape or an outside press.
  useEffect(() => {
    if (!menuFor) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      setMenuFor(null);
      menuOpener.current?.focus();
    };
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target)) return;
      if (menuOpener.current?.contains(target)) return;
      setMenuFor(null);
    };
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', onDown, true);
    menuRef.current?.querySelector<HTMLElement>('button:not([disabled])')?.focus();
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onDown, true);
    };
  }, [menuFor]);

  // Confirmation dialog: trap focus, close on Escape, and return focus to the row trigger.
  useEffect(() => {
    if (!confirm) return;
    const opener = triggerRefs.current.get(confirm.id) ?? null;
    const panel = confirmRef.current;
    const doc = panel?.ownerDocument ?? document;
    const focusables = () =>
      Array.from(
        panel?.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])') ?? [],
      );
    focusables()[0]?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setConfirm(null);
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusables();
      if (!items.length) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      const inside = panel?.contains(doc.activeElement) ?? false;
      if (event.shiftKey && (!inside || doc.activeElement === first)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (!inside || doc.activeElement === last)) {
        event.preventDefault();
        first.focus();
      }
    };
    doc.addEventListener('keydown', onKey, true);
    return () => {
      doc.removeEventListener('keydown', onKey, true);
      opener?.focus();
    };
  }, [confirm]);

  const openConfirm = (kind: 'remove' | 'leave', id: string, name: string) => {
    setMenuFor(null);
    setConfirm({ kind, id, name });
  };

  const finishConfirm = () => {
    if (!confirm) return;
    if (confirm.kind === 'leave') onLeave?.(confirm.id);
    else onRemove?.(confirm.id);
    setAnnouncement(confirm.kind === 'leave' ? t('left', { name: confirm.name }) : t('removed', { name: confirm.name }));
    setConfirm(null);
  };

  const actionsFor = (kind: RowKind, id: string, status: string, actionAllowed: (key: 'remove' | 'leave' | 'resend' | 'revoke') => boolean) => {
    const entries: Array<{ key: 'remove' | 'leave' | 'resend' | 'revoke'; label: string }> = [];
    if (kind === 'member') {
      const key = currentMemberId && id === currentMemberId ? 'leave' : 'remove';
      entries.push({ key, label: t(key) });
    } else if (status === 'pending') {
      entries.push({ key: 'resend', label: t('resend') }, { key: 'revoke', label: t('revoke') });
    }
    return entries.filter((entry) => actionAllowed(entry.key) || restrictedAction === 'disable');
  };

  const rowActions = (
    kind: RowKind,
    id: string,
    name: string,
    status: string,
    allowed: (key: 'remove' | 'leave' | 'resend' | 'revoke') => boolean,
  ) => {
    const entries = actionsFor(kind, id, status, allowed);
    if (!entries.length) return null;
    const open = menuFor === id;
    return (
      <span className="relative inline-flex justify-end">
        <Button
          bare
          ref={(node) => {
            triggerRefs.current.set(id, node);
          }}
          data-part="trigger"
          className={TRIGGER}
          aria-label={`${t('rowActions')} ${name}`}
          aria-haspopup="menu"
          aria-expanded={open}
          disabled={disabled || readOnly}
          onActivate={() => {
            menuOpener.current = triggerRefs.current.get(id) ?? null;
            setMenuFor(open ? null : id);
          }}
        >
          <span aria-hidden="true">⋯</span>
        </Button>
        {open ? (
          <div ref={menuRef} data-part="panel" role="menu" aria-label={`${t('rowActions')} ${name}`} className={MENU}>
            {entries.map((entry) => {
              const permitted = allowed(entry.key) && !disabled && !readOnly;
              const hidden = !permitted && restrictedAction === 'hide';
              if (hidden) return null;
              return (
                <button
                  key={entry.key}
                  type="button"
                  role="menuitem"
                  data-part="action"
                  data-action={entry.key}
                  disabled={!permitted}
                  aria-disabled={permitted ? undefined : 'true'}
                  className={MENUITEM}
                  onClick={() => {
                    if (!permitted) return;
                    setMenuFor(null);
                    if (entry.key === 'resend') {
                      onResend?.(id);
                      setAnnouncement(t('resent', { name }));
                    } else if (entry.key === 'revoke') {
                      onRevoke?.(id);
                      setAnnouncement(t('revoked', { name }));
                    } else {
                      openConfirm(entry.key, id, name);
                    }
                  }}
                >
                  {entry.label}
                </button>
              );
            })}
          </div>
        ) : null}
      </span>
    );
  };

  const roleCell = (
    kind: RowKind,
    id: string,
    name: string,
    role: string,
    rowDisabled: boolean,
  ) => {
    const locked = disabled || readOnly || rowDisabled || !perms.canManageRoles;
    if (locked && restrictedAction === 'hide') {
      return <span className="text-caption text-text-body">{selectors.find((entry) => entry.value === role)?.label ?? role}</span>;
    }
    return (
      <InputSelect
        data-part="role-select"
        className={ROW_SELECT}
        options={selectors}
        value={role}
        label={`${t('roleFor', { name })}`}
        disabled={locked}
        onChange={(value) => {
          const next = roleOf(value);
          if (next) onRoleChange?.({ id, role: next, kind });
        }}
      />
    );
  };

  const statusLabel = (kind: RowKind, status: string) => {
    const memberKeys: Record<string, string> = {
      active: 'memberActive',
      pending: 'memberPending',
      suspended: 'memberSuspended',
      inactive: 'memberInactive',
    };
    const inviteKeys: Record<string, string> = {
      pending: 'invitePending',
      accepted: 'inviteAccepted',
      expired: 'inviteExpired',
      revoked: 'inviteRevoked',
    };
    const key = (kind === 'member' ? memberKeys : inviteKeys)[status];
    return key ? t(key) : status;
  };

  const captionText = label ?? t(scope === 'project' ? 'captionProject' : 'captionWorkspace');
  const errorText = error ?? t('errorFallback');

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="member-table"
      data-part="root"
      data-scope={scope}
      data-state={stateList.length ? stateList.join(' ') : undefined}
      role="region"
      aria-label={captionText}
      aria-busy={loading || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <div data-part="toolbar" className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-body font-semibold text-text-heading">{captionText}</span>
      </div>

      <div className="w-full min-w-0 max-w-full overflow-x-auto">
        <table data-part="table" role="table" className={TABLE}>
          <caption data-part="caption" className={CAPTION}>
            {captionText}
          </caption>
          <thead data-part="header" className="bg-[var(--component-table-header-bg)]">
            <tr data-part="row">
              <th scope="col" data-part="column-header" className={`${TH} text-start`}>
                {t('member')}
              </th>
              <th scope="col" data-part="column-header" className={`${TH} text-start`}>
                {t(scope === 'project' ? 'access' : 'role')}
              </th>
              <th scope="col" data-part="column-header" className={`${TH} text-start`}>
                {t('status')}
              </th>
              <th scope="col" data-part="column-header" className={`${TH} text-end`}>
                <span className="sr-only">{t('actions')}</span>
              </th>
            </tr>
          </thead>
          <tbody data-part="body">
            {loading
              ? [0, 1, 2].map((index) => (
                  <tr key={`skeleton-${index}`} data-part="row">
                    <td colSpan={4} data-part="cell" className={TD}>
                      <div data-part="skeleton" className="h-4 w-full rounded-sm bg-surface-mask" />
                    </td>
                  </tr>
                ))
              : null}
            {!loading && !error
              ? members.map((member) => {
                  const locked = Boolean(member.disabled || member.readOnly);
                  const allowed = (key: 'remove' | 'leave' | 'resend' | 'revoke') => {
                    if (locked || disabled || readOnly) return false;
                    if (key === 'leave') return Boolean(perms.canLeave);
                    if (key === 'remove') return Boolean(perms.canRemove);
                    return false;
                  };
                  return (
                    <tr key={`member-${member.id}`} data-part="row" data-kind="member" data-state={locked ? 'read-only' : undefined}>
                      <td data-part="cell" className={TD}>
                        <span className="flex min-w-0 items-center gap-2">
                          <span data-part="avatar" aria-hidden="true" className="inline-flex size-[var(--icon-size-lg)] shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-inverse text-caption font-medium text-text-inverse">
                            {safeImage(member.avatar) ? (
                              <img src={safeImage(member.avatar) ?? undefined} alt="" className="size-full object-cover" />
                            ) : (
                              initialsOf(member.name)
                            )}
                          </span>
                          <span className="flex min-w-0 flex-col">
                            <span className="truncate text-caption font-medium text-text-heading" title={member.name}>
                              {member.name}
                            </span>
                            <span className="truncate text-caption text-text-muted" title={member.email}>
                              {member.email}
                            </span>
                          </span>
                        </span>
                      </td>
                      <td data-part="cell" className={TD}>
                        {roleCell('member', member.id, member.name, member.role, locked)}
                      </td>
                      <td data-part="cell" className={TD}>
                        <span data-part="status" data-status={member.status} className="inline-flex items-center rounded-[var(--component-badge-radius)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken px-2 py-0.5 text-caption text-text-body">
                          {statusLabel('member', member.status)}
                        </span>
                      </td>
                      <td data-part="cell" className={`${TD} text-end`}>
                        {rowActions('member', member.id, member.name, member.status, allowed)}
                      </td>
                    </tr>
                  );
                })
              : null}
            {!loading && !error
              ? invitations.map((invitation) => {
                  const pending = invitation.status === 'pending';
                  const allowed = (key: 'remove' | 'leave' | 'resend' | 'revoke') => {
                    if (disabled || readOnly) return false;
                    if (!pending) return false;
                    if (key === 'resend') return Boolean(perms.canResend);
                    if (key === 'revoke') return Boolean(perms.canRevoke);
                    return false;
                  };
                  return (
                    <tr key={`invitation-${invitation.id}`} data-part="row" data-kind="invitation">
                      <td data-part="cell" className={TD}>
                        <span className="flex min-w-0 flex-col">
                          <span className="truncate text-caption font-medium text-text-heading" title={invitation.email}>
                            {invitation.email}
                          </span>
                          <span className="text-caption text-text-muted">{t('invited')}</span>
                        </span>
                      </td>
                      <td data-part="cell" className={TD}>
                        {roleCell('invitation', invitation.id, invitation.email, invitation.role, false)}
                      </td>
                      <td data-part="cell" className={TD}>
                        <span data-part="status" data-status={invitation.status} className="inline-flex items-center rounded-[var(--component-badge-radius)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken px-2 py-0.5 text-caption text-text-body">
                          {statusLabel('invitation', invitation.status)}
                        </span>
                      </td>
                      <td data-part="cell" className={`${TD} text-end`}>
                        {rowActions('invitation', invitation.id, invitation.email, invitation.status, allowed)}
                      </td>
                    </tr>
                  );
                })
              : null}
          </tbody>
        </table>
      </div>

      <div data-part="empty" hidden={!isEmpty} className="w-full p-4">
        {isEmpty ? (
          <div className="mx-auto flex w-full max-w-[min(100%,var(--size-message-max))] flex-col items-center gap-2 text-center">
            <p className="text-body font-semibold text-text-heading">{t('emptyTitle')}</p>
            <p className="text-caption text-text-muted">{t('emptyDescription')}</p>
          </div>
        ) : null}
      </div>

      <div data-part="error" hidden={!error} className="w-full p-4">
        {error ? (
          <div role="alert" className="mx-auto flex w-full max-w-[min(100%,var(--size-message-max))] flex-col items-center gap-2 text-center">
            <p className="text-caption text-text-body">{errorText}</p>
            {onRetry ? (
              <Button bare data-part="retry" className={BARE_RETRY} onActivate={() => onRetry()}>
                {t('retry')}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      {confirm ? (
        <div data-part="scrim" className={SCRIM} role="presentation" onClick={() => setConfirm(null)}>
          <div
            ref={confirmRef}
            data-part="panel"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={confirmTitleId}
            aria-describedby={confirmDescId}
            className={PANEL}
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id={confirmTitleId} className="text-body font-semibold text-text-heading">
              {confirm.kind === 'leave' ? t('confirmLeaveTitle') : t('confirmRemoveTitle')}
            </h2>
            <p id={confirmDescId} className="text-caption text-text-body">
              {confirm.kind === 'leave'
                ? t('confirmLeaveDescription', { name: confirm.name })
                : t('confirmRemoveDescription', { name: confirm.name })}
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <Button bare data-part="cancel" className={BARE_OUTLINE} onActivate={() => setConfirm(null)}>
                {t('cancel')}
              </Button>
              <Button bare data-part="confirm" className={BARE_DANGER} onActivate={finishConfirm}>
                {confirm.kind === 'leave' ? t('leave') : t('remove')}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <span data-part="state" role="status" aria-live="polite" className="sr-only">
        {loading ? t('loading') : error ? error : isEmpty ? t('emptyTitle') : announcement}
      </span>
    </div>
  );
});
