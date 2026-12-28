import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Badge } from '@ds/badge/Badge';
import { Button } from '@ds/button/Button';
import { Dialog } from '@ds/dialog/Dialog';
import { InlineAlert } from '@ds/inline-alert/InlineAlert';
import { InputText } from '@ds/input-text/InputText';
import { InputTextarea } from '@ds/input-textarea/InputTextarea';
import { PaginatedTable, type PaginatedTableHandle } from '@ds/paginated-table/PaginatedTable';
import { PasswordField } from '@ds/password-field/PasswordField';
import { ToggleSwitch } from '@ds/toggle-switch/ToggleSwitch';
import type { Column, PageResult, RowAction } from '@ds/types';
import {
  changePassword,
  createApiToken,
  deleteApiToken,
  getApiTokens,
  getNotificationPreferences,
  updateApiToken,
  updateNotificationPreferences,
} from '../api/data';
import type { PlaneApiToken, PlaneNotificationPreference } from '../api/types';
import { ErrorBlock, LoadingBlock } from './ui';

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return value;
  try {
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(ms);
  } catch {
    return value;
  }
}

function passwordErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : '';
  const code = raw.toUpperCase();
  if (code.includes('PASSWORD_TOO_WEAK') || code.includes('INVALID_PASSWORD')) {
    return 'Choose a stronger password. Use at least 8 characters with a mix of letters, numbers and symbols.';
  }
  if (code.includes('INCORRECT_OLD_PASSWORD') || raw.toLowerCase().includes('old password')) {
    return 'Your current password is incorrect.';
  }
  if (code.includes('MISSING_PASSWORD')) {
    return 'Enter your current and new password.';
  }
  return raw || 'Could not change your password. Please try again.';
}

const NOTIFICATION_OPTIONS: Array<{
  key: keyof Pick<PlaneNotificationPreference, 'property_change' | 'state_change' | 'comment' | 'mention' | 'issue_completed'>;
  label: string;
  helper: string;
}> = [
  { key: 'property_change', label: 'Property changes', helper: 'Changes to priority, assignees, labels and other properties.' },
  { key: 'state_change', label: 'State changes', helper: 'Work item status changes on your projects.' },
  { key: 'issue_completed', label: 'Issue completed', helper: 'When an assigned work item is completed.' },
  { key: 'comment', label: 'Comments', helper: 'New comments on work items you follow.' },
  { key: 'mention', label: 'Mentions', helper: 'When someone mentions you in a comment or description.' },
];

export function NotificationPreferencesPanel() {
  const [preferences, setPreferences] = useState<PlaneNotificationPreference | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const next = await getNotificationPreferences();
      setPreferences(next);
    } catch (err) {
      setError(errorMessage(err, 'Could not load notification preferences.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const toggle = async (key: (typeof NOTIFICATION_OPTIONS)[number]['key'], enabled: boolean) => {
    const previous = preferences;
    if (!previous) return;
    setError(null);
    setSaving(true);
    setPreferences({ ...previous, [key]: enabled });
    try {
      const updated = await updateNotificationPreferences({ [key]: enabled });
      setPreferences((current) => (current ? { ...current, ...updated } : updated));
    } catch (err) {
      setPreferences(previous);
      setError(errorMessage(err, 'Could not update notification preferences.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingBlock label="Loading notification preferences…" rows={4} />;
  if (error && !preferences) {
    return (
      <div className="stack" style={{ gap: 12 }}>
        <InlineAlert tone="error" title={error} />
        <div>
          <Button variant="secondary" onClick={() => { void load(); }}>Retry</Button>
        </div>
      </div>
    );
  }
  if (!preferences) return <span className="muted">No notification preferences available.</span>;

  return (
    <div className="flex w-full min-w-0 flex-col gap-2">
      {error ? <InlineAlert tone="error" title={error} /> : null}
      {NOTIFICATION_OPTIONS.map((option) => (
        <ToggleSwitch
          key={option.key}
          value={Boolean(preferences[option.key])}
          onChange={(next) => { void toggle(option.key, next); }}
          label={option.label}
          helper={option.helper}
          disabled={saving}
        />
      ))}
    </div>
  );
}

export function ChangePasswordPanel({
  isPasswordAutoset,
  onChanged,
}: {
  isPasswordAutoset?: boolean;
  onChanged?: () => void;
}) {
  const oldRequired = !isPasswordAutoset;
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    if (oldRequired && !oldPassword.trim()) {
      setError('Enter your current password.');
      return;
    }
    if (!newPassword) {
      setError('Enter a new password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    setBusy(true);
    try {
      await changePassword({
        ...(oldRequired ? { old_password: oldPassword } : {}),
        new_password: newPassword,
      });
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Password updated successfully.');
      onChanged?.();
    } catch (err) {
      setError(passwordErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="flex w-full min-w-0 flex-col gap-3">
      {oldRequired ? (
        <PasswordField
          label="Current password"
          value={oldPassword}
          onChange={setOldPassword}
          confirm={false}
          autoComplete="current-password"
          disabled={busy}
        />
      ) : (
        <p className="muted" style={{ margin: 0, fontSize: 12 }}>
          Your account does not have a password yet. Set one below; your current password is not required.
        </p>
      )}
      <PasswordField
        label="New password"
        confirmLabel="Confirm new password"
        value={newPassword}
        confirmValue={confirmPassword}
        onChange={setNewPassword}
        onConfirmChange={setConfirmPassword}
        disabled={busy}
      />
      {error ? <InlineAlert tone="error" title={error} /> : null}
      {success ? <InlineAlert tone="success" title={success} /> : null}
      <div>
        <Button type="submit" disabled={busy} loading={busy}>
          {busy ? 'Updating…' : 'Change password'}
        </Button>
      </div>
    </form>
  );
}

const TOKEN_COLUMNS: Array<Column> = [
  { key: 'label', header: 'Label', text: 'wrap', narrow: 'title' },
  { key: 'description', header: 'Description', text: 'wrap', narrow: 'value' },
  { key: 'status', header: 'Status', narrow: 'inline' },
  { key: 'expires', header: 'Expires', narrow: 'inline' },
  { key: 'lastUsed', header: 'Last used', narrow: 'inline' },
  { key: 'created', header: 'Created', narrow: 'inline' },
];
const TOKEN_ACTIONS: Array<RowAction> = [
  { id: 'edit', label: 'Edit' },
  { id: 'delete', label: 'Delete' },
];

function useLocalTableRows(rows: Array<Record<string, unknown>>) {
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  const tableRef = useRef<PaginatedTableHandle | null>(null);
  const dataSource = useCallback(async (): Promise<PageResult> => ({
    count: rowsRef.current.length,
    next: null,
    previous: null,
    results: rowsRef.current,
  }), []);
  const signature = JSON.stringify(rows);
  const lastSignature = useRef(signature);
  useEffect(() => {
    if (lastSignature.current === signature) return;
    lastSignature.current = signature;
    tableRef.current?.reload();
  }, [signature]);
  return { tableRef, dataSource };
}

export function ApiTokensPanel() {
  const [tokens, setTokens] = useState<PlaneApiToken[]>([]);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [createLabel, setCreateLabel] = useState('');
  const [createDescription, setCreateDescription] = useState('');
  const [createExpiry, setCreateExpiry] = useState('');
  const [createBusy, setCreateBusy] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [issuedToken, setIssuedToken] = useState<PlaneApiToken | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  const [editToken, setEditToken] = useState<PlaneApiToken | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editBusy, setEditBusy] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [deleteToken, setDeleteToken] = useState<PlaneApiToken | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setFailure(null);
    try {
      setTokens(await getApiTokens());
    } catch (err) {
      setFailure(errorMessage(err, 'Could not load API tokens.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const tokenRows = tokens.map((token) => ({
    id: token.id,
    label: token.label,
    description: token.description ?? '',
    status: token.is_active === false ? 'Expired' : 'Active',
    expires: token.expired_at ? formatDateTime(token.expired_at) : 'Never expires',
    lastUsed: token.last_used ? formatDateTime(token.last_used) : 'Never',
    created: token.created_at ? formatDateTime(token.created_at) : '—',
  }));
  const tokenTable = useLocalTableRows(tokenRows);

  const openCreate = () => {
    setCreateLabel('');
    setCreateDescription('');
    setCreateExpiry('');
    setCreateError(null);
    setCreateOpen(true);
  };

  const submitCreate = async () => {
    const label = createLabel.trim();
    if (!label) {
      setCreateError('Enter a token label.');
      return;
    }
    setCreateBusy(true);
    setCreateError(null);
    try {
      const expiredAt = createExpiry ? new Date(`${createExpiry}T23:59:59`).toISOString() : null;
      const created = await createApiToken({
        label,
        description: createDescription.trim(),
        ...(expiredAt ? { expired_at: expiredAt } : {}),
      });
      setCreateOpen(false);
      setCreateLabel('');
      setCreateDescription('');
      setCreateExpiry('');
      const { token, ...row } = created;
      setIssuedToken({ ...row, token });
      setCopied(false);
      setCopyError(false);
      setTokens((previous) => [row, ...previous]);
    } catch (err) {
      setCreateError(errorMessage(err, 'Could not create API token.'));
    } finally {
      setCreateBusy(false);
    }
  };

  const openEdit = (token: PlaneApiToken) => {
    setEditToken(token);
    setEditLabel(token.label);
    setEditDescription(token.description ?? '');
    setEditError(null);
  };

  const submitEdit = async () => {
    if (!editToken) return;
    const label = editLabel.trim();
    if (!label) {
      setEditError('Enter a token label.');
      return;
    }
    setEditBusy(true);
    setEditError(null);
    try {
      const updated = await updateApiToken(editToken.id, {
        label,
        description: editDescription.trim(),
      });
      setTokens((previous) =>
        previous.map((entry) =>
          entry.id === editToken.id
            ? { ...entry, label: updated.label ?? label, description: updated.description ?? editDescription.trim() }
            : entry,
        ),
      );
      setEditToken(null);
    } catch (err) {
      setEditError(errorMessage(err, 'Could not update API token.'));
    } finally {
      setEditBusy(false);
    }
  };

  const submitDelete = async () => {
    if (!deleteToken) return;
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      await deleteApiToken(deleteToken.id);
      setTokens((previous) => previous.filter((entry) => entry.id !== deleteToken.id));
      setDeleteToken(null);
    } catch (err) {
      setDeleteError(errorMessage(err, 'Could not delete API token.'));
    } finally {
      setDeleteBusy(false);
    }
  };

  const copyIssuedToken = async () => {
    if (!issuedToken?.token) return;
    try {
      await navigator.clipboard.writeText(issuedToken.token);
      setCopied(true);
      setCopyError(false);
    } catch {
      setCopied(false);
      setCopyError(true);
    }
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
        <span className="muted" style={{ fontSize: 12 }}>
          API tokens authenticate requests. The secret is shown only once, right after creation.
        </span>
        <Button data-part="create-token" onClick={openCreate}>Create API token</Button>
      </div>

      {loading ? (
        <LoadingBlock label="Loading API tokens…" rows={3} />
      ) : failure ? (
        <ErrorBlock message={failure} onRetry={() => { void load(); }} />
      ) : (
        <PaginatedTable
          ref={tokenTable.tableRef}
          id="profile-api-tokens"
          columns={TOKEN_COLUMNS}
          dataSource={tokenTable.dataSource}
          tableAction="local"
          rowKey="id"
          pageSizeOptions={[5, 10]}
          toolbar={false}
          columnsMenu={false}
          rowActions={TOKEN_ACTIONS}
          onRowAction={(event) => {
            if (event.action === 'edit') {
              const token = tokens.find((entry) => entry.id === event.rowId);
              if (token) openEdit(token);
            } else if (event.action === 'delete') {
              const token = tokens.find((entry) => entry.id === event.rowId);
              if (token) {
                setDeleteToken(token);
                setDeleteError(null);
              }
            }
          }}
          emptyTitle="No API tokens yet"
          emptyDescription="Create an API token to authenticate programmatic requests."
          renderCell={(column, row) => {
            if (column.key !== 'status') return null;
            const active = row.status === 'Active';
            return <Badge tone={active ? 'success' : 'neutral'} label={String(row.status ?? '')} />;
          }}
        />
      )}

      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          if (!open) setCreateOpen(false);
        }}
        title="Create API token"
        content={
          <div className="flex w-full min-w-0 flex-col gap-3">
            {createError ? <InlineAlert tone="error" title={createError} /> : null}
            <InputText label="Label" value={createLabel} disabled={createBusy} onChange={setCreateLabel} />
            <InputTextarea label="Description" value={createDescription} disabled={createBusy} onChange={setCreateDescription} />
            <label className="flex w-full min-w-0 flex-col gap-1">
              <span className="text-caption font-medium text-text-heading">Expiry date (optional)</span>
              <input
                type="date"
                aria-label="Expiry date"
                value={createExpiry}
                disabled={createBusy}
                onChange={(event) => setCreateExpiry(event.target.value)}
                className="min-h-[var(--component-field-height)] w-full rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken px-3 text-body text-text-body"
              />
            </label>
          </div>
        }
        footer={
          <div className="row" style={{ gap: 8 }}>
            <Button variant="secondary" disabled={createBusy} onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button disabled={createBusy} loading={createBusy} onClick={() => { void submitCreate(); }}>Create token</Button>
          </div>
        }
      />

      <Dialog
        open={issuedToken !== null}
        onOpenChange={(open) => {
          if (!open) setIssuedToken(null);
        }}
        title="API token created"
        content={
          <div className="flex w-full min-w-0 flex-col gap-3">
            <p style={{ margin: 0, fontSize: 13 }}>
              Copy this token now. You will not be able to see it again after closing this dialog.
            </p>
            <code
              data-part="issued-token"
              className="block w-full break-all rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken p-2 font-mono text-caption text-text-body"
            >
              {issuedToken?.token ?? ''}
            </code>
            {copied ? <InlineAlert tone="success" title="Token copied to clipboard." /> : null}
            {copyError ? <InlineAlert tone="error" title="Could not copy automatically. Select the token and copy it manually." /> : null}
            <div>
              <Button variant="secondary" onClick={() => { void copyIssuedToken(); }}>Copy token</Button>
            </div>
          </div>
        }
        footer={
          <div>
            <Button onClick={() => setIssuedToken(null)}>Close</Button>
          </div>
        }
      />

      <Dialog
        open={editToken !== null}
        onOpenChange={(open) => {
          if (!open) setEditToken(null);
        }}
        title="Edit API token"
        content={
          <div className="flex w-full min-w-0 flex-col gap-3">
            {editError ? <InlineAlert tone="error" title={editError} /> : null}
            <InputText label="Label" value={editLabel} disabled={editBusy} onChange={setEditLabel} />
            <InputTextarea label="Description" value={editDescription} disabled={editBusy} onChange={setEditDescription} />
          </div>
        }
        footer={
          <div className="row" style={{ gap: 8 }}>
            <Button variant="secondary" disabled={editBusy} onClick={() => setEditToken(null)}>Cancel</Button>
            <Button disabled={editBusy} loading={editBusy} onClick={() => { void submitEdit(); }}>Save changes</Button>
          </div>
        }
      />

      <Dialog
        open={deleteToken !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteToken(null);
        }}
        variant="confirm"
        tone="danger"
        title="Delete API token"
        content={
          <div className="flex w-full min-w-0 flex-col gap-3">
            {deleteError ? <InlineAlert tone="error" title={deleteError} /> : null}
            <p style={{ margin: 0, fontSize: 13 }}>
              Delete the API token “{deleteToken?.label ?? ''}”? Requests using this token will stop working immediately.
            </p>
          </div>
        }
        footer={
          <div className="row" style={{ gap: 8 }}>
            <Button variant="secondary" disabled={deleteBusy} onClick={() => setDeleteToken(null)}>Cancel</Button>
            <Button disabled={deleteBusy} loading={deleteBusy} onClick={() => { void submitDelete(); }}>Delete token</Button>
          </div>
        }
      />
    </div>
  );
}
