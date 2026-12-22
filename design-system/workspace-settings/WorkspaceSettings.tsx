/** Workspace settings shell: category navigation, detail forms, member/invite tables, integrations and danger zone. */
import { forwardRef, useState, type HTMLAttributes } from 'react';
import { Badge } from '../badge/Badge';
import { Button } from '../button/Button';
import { InlineAlert } from '../inline-alert/InlineAlert';
import { InputEmail } from '../input-email/InputEmail';
import { InputSelect } from '../input-select/InputSelect';
import { InputText } from '../input-text/InputText';
import { InputTextarea } from '../input-textarea/InputTextarea';
import { translatorFor } from '../messages';
import type { Option } from '../types';

export type WorkspaceRole = 'owner' | 'admin' | 'member' | 'guest';

export interface WorkspaceSettingsCategory {
  id: string;
  label: string;
  badge?: number | null;
}

export interface WorkspaceGeneral {
  name: string;
  slug: string;
  description?: string;
  timezone?: string;
}

export interface WorkspaceMember {
  id: string;
  name: string;
  email: string;
  role: WorkspaceRole;
}

export interface WorkspaceInvitation {
  id: string;
  email: string;
  role: WorkspaceRole;
  status?: 'pending' | 'accepted' | 'expired';
}

export interface WorkspaceTicketType {
  id: string;
  name: string;
  level?: number;
  description?: string;
}

export interface WorkspaceWebhook {
  id: string;
  url: string;
  enabled: boolean;
  events?: Array<string>;
}

export interface WorkspaceIntegration {
  id: string;
  name: string;
  connected: boolean;
  description?: string;
}

export interface WorkspaceExportRecord {
  id: string;
  name: string;
  format: string;
  createdAt?: string;
}

export interface WorkspaceSettingsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onSelect'> {
  workspaceName?: string;
  activeSection?: string;
  categories?: Array<WorkspaceSettingsCategory>;
  onSectionChange?: (id: string) => void;
  general?: WorkspaceGeneral;
  onSaveGeneral?: (general: WorkspaceGeneral) => void;
  members?: Array<WorkspaceMember>;
  onMemberRoleChange?: (id: string, role: WorkspaceRole) => void;
  onRemoveMember?: (id: string) => void;
  invitations?: Array<WorkspaceInvitation>;
  onInvite?: (email: string, role: WorkspaceRole) => void;
  onRevokeInvitation?: (id: string) => void;
  ticketTypes?: Array<WorkspaceTicketType>;
  onCreateTicketType?: (name: string) => void;
  onDeleteTicketType?: (id: string) => void;
  webhooks?: Array<WorkspaceWebhook>;
  onToggleWebhook?: (id: string, enabled: boolean) => void;
  onDeleteWebhook?: (id: string) => void;
  integrations?: Array<WorkspaceIntegration>;
  onToggleIntegration?: (id: string, connected: boolean) => void;
  exports?: Array<WorkspaceExportRecord>;
  onExport?: () => void;
  deleteConfirmValue?: string;
  onDeleteWorkspace?: () => void;
  readOnly?: boolean;
  loading?: boolean;
  error?: boolean;
  disabled?: boolean;
}

const EN: Record<string, string> = {
  title: 'Workspace settings',
  general: 'General',
  members: 'Members',
  invitations: 'Invitations',
  ticketTypes: 'Ticket types',
  webhooks: 'Webhooks',
  integrations: 'Integrations',
  exports: 'Exports',
  name: 'Workspace name',
  slug: 'Workspace URL',
  description: 'Description',
  timezone: 'Timezone',
  save: 'Save changes',
  saved: 'Workspace settings saved.',
  loading: 'Loading workspace settings',
  error: 'Could not load workspace settings.',
  readOnly: 'Your role gives you read-only access to these settings.',
  member: 'Member',
  role: 'Role',
  remove: 'Remove',
  inviteEmail: 'Invite by email',
  invite: 'Send invitation',
  revoke: 'Revoke',
  owner: 'Owner',
  admin: 'Admin',
  memberRole: 'Member',
  guest: 'Guest',
  pending: 'Pending',
  accepted: 'Accepted',
  expired: 'Expired',
  ticketTypeName: 'Ticket type name',
  addTicketType: 'Add ticket type',
  delete: 'Delete',
  webhookUrl: 'Webhook URL',
  enableWebhook: 'Enable webhook',
  disableWebhook: 'Disable webhook',
  connect: 'Connect',
  disconnect: 'Disconnect',
  exportStart: 'Create export',
  deleteTitle: 'Delete workspace',
  deleteHint: 'Type the workspace name to confirm deletion.',
  deleteInput: 'Workspace name confirmation',
  deleteConfirm: 'Delete workspace',
  deleteMismatch: 'The name does not match the workspace name.',
  noMembers: 'No members yet',
  noInvitations: 'No pending invitations',
  noTicketTypes: 'No ticket types yet',
  noWebhooks: 'No webhooks configured',
  noIntegrations: 'No integrations available',
  noExports: 'No exports yet',
  categoriesLabel: 'Settings categories',
};

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-4 text-text-body';
const HEADER = 'flex w-full min-w-0 flex-col gap-1';
const TITLE = 'm-0 text-heading font-semibold text-text-heading';
const LAYOUT = 'flex w-full min-w-0 flex-col gap-4 md:flex-row';
const NAV = 'flex w-full min-w-0 flex-wrap gap-1 md:w-56 md:flex-col';
const CATEGORY = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-between gap-2 rounded-md px-3 text-start text-body text-text-body hover:bg-surface-hover aria-[current=true]:bg-surface-selected ${FOCUS}`;
const CONTENT = 'flex min-w-0 flex-1 flex-col gap-4';
const SECTION = 'flex w-full min-w-0 flex-col gap-3 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4';
const LIST = 'm-0 flex w-full list-none flex-col gap-2 p-0';
const ROW = 'flex w-full min-w-0 flex-wrap items-center justify-between gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default p-2';
const TEXT = 'min-w-0 flex-1 text-body text-text-body break-words';
const MUTED = 'text-caption text-text-muted';
const FIELD_ROW = 'flex w-full min-w-0 flex-wrap items-end gap-2';
const DANGER = 'flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-card p-3';

const ROLES: Array<WorkspaceRole> = ['owner', 'admin', 'member', 'guest'];

/**
 * Workspace settings shell with category navigation and section panels.
 */
export const WorkspaceSettings = forwardRef<HTMLDivElement, WorkspaceSettingsProps>(function WorkspaceSettings(
  {
    workspaceName = '',
    activeSection = 'general',
    categories,
    onSectionChange,
    general,
    onSaveGeneral,
    members = [],
    onMemberRoleChange,
    onRemoveMember,
    invitations = [],
    onInvite,
    onRevokeInvitation,
    ticketTypes = [],
    onCreateTicketType,
    onDeleteTicketType,
    webhooks = [],
    onToggleWebhook,
    onDeleteWebhook,
    integrations = [],
    onToggleIntegration,
    exports = [],
    onExport,
    deleteConfirmValue,
    onDeleteWorkspace,
    readOnly = false,
    loading = false,
    error = false,
    disabled = false,
    className,
    ...rest
  },
  ref,
) {
  const source = translatorFor('workspace-settings');
  const t = (key: string, params?: Record<string, string | number>) => {
    const v = source(key);
    if (v !== key) return source(key, params);
    let out = EN[key] ?? key;
    if (params) for (const [k, val] of Object.entries(params)) out = out.replaceAll(`{${k}}`, String(val));
    return out;
  };
  const blocked = readOnly || disabled;
  const states = [readOnly && 'read-only', loading && 'loading', error && 'error', disabled && 'disabled'].filter(Boolean).join(' ');
  const labels: Record<WorkspaceRole, string> = { owner: t('owner'), admin: t('admin'), member: t('memberRole'), guest: t('guest') };
  const roleOptions: Array<Option> = ROLES.map((r) => ({ value: r, label: labels[r] }));
  const defaultCategories: Array<WorkspaceSettingsCategory> = [
    { id: 'general', label: t('general') },
    { id: 'members', label: t('members'), badge: members.length || null },
    { id: 'invitations', label: t('invitations'), badge: invitations.length || null },
    { id: 'ticket-types', label: t('ticketTypes') },
    { id: 'webhooks', label: t('webhooks') },
    { id: 'integrations', label: t('integrations') },
    { id: 'exports', label: t('exports') },
  ];
  const navItems = categories ?? defaultCategories;
  const [section, setSection] = useState(activeSection);
  const [confirmName, setConfirmName] = useState(deleteConfirmValue ?? '');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<WorkspaceRole>('member');
  const [ticketTypeName, setTicketTypeName] = useState('');
  const [draft, setDraft] = useState<WorkspaceGeneral>(general ?? { name: workspaceName, slug: '', description: '', timezone: '' });
  const matches = workspaceName !== '' && confirmName === workspaceName;

  const choose = (id: string) => {
    setSection(id);
    onSectionChange?.(id);
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="workspace-settings"
      data-part="root"
      data-state={states || undefined}
      role="region"
      aria-label={t('title')}
      aria-busy={loading || undefined}
      aria-disabled={disabled || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <header data-part="header" className={HEADER}>
        <h2 data-part="title" className={TITLE}>{t('title')}</h2>
        {workspaceName ? <span className={MUTED}>{workspaceName}</span> : null}
      </header>

      {loading ? <span className="sr-only" role="status">{t('loading')}</span> : null}
      {error ? <InlineAlert tone="error" title={t('error')} /> : null}
      {readOnly ? <InlineAlert tone="info" title={t('readOnly')} /> : null}

      <div data-part="content" className={LAYOUT}>
        <nav data-part="nav" aria-label={t('categoriesLabel')} className={NAV}>
          {navItems.map((cat) => (
            <button
              key={cat.id}
              type="button"
              data-part="category"
              data-current={cat.id === section}
              aria-current={cat.id === section ? 'true' : undefined}
              className={CATEGORY}
              onClick={() => choose(cat.id)}
            >
              <span className="min-w-0 truncate">{cat.label}</span>
              {cat.badge ? <Badge tone="neutral" count={cat.badge} label={cat.label} /> : null}
            </button>
          ))}
        </nav>

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <section data-part="section" data-section="general" hidden={section !== 'general'} className={SECTION} aria-label={t('general')}>
            <div data-part="form" className="flex w-full min-w-0 flex-col gap-3">
              <InputText label={t('name')} value={draft.name} disabled={blocked} onChange={(v) => setDraft({ ...draft, name: v })} />
              <InputText label={t('slug')} value={draft.slug} disabled={blocked} onChange={(v) => setDraft({ ...draft, slug: v })} />
              <InputTextarea label={t('description')} value={draft.description ?? ''} disabled={blocked} onChange={(v) => setDraft({ ...draft, description: v })} />
              <InputText label={t('timezone')} value={draft.timezone ?? ''} disabled={blocked} onChange={(v) => setDraft({ ...draft, timezone: v })} />
              <div className={FIELD_ROW}>
                <Button data-part="save" disabled={blocked} onClick={() => onSaveGeneral?.(draft)}>
                  {t('save')}
                </Button>
              </div>
            </div>
            <div data-part="delete-confirm" className={DANGER}>
              <strong className="text-body font-semibold text-text-heading">{t('deleteTitle')}</strong>
              <p className="m-0 text-body text-text-muted">{t('deleteHint')}</p>
              <InputText
                label={t('deleteInput')}
                value={confirmName}
                disabled={blocked}
                error={confirmName && !matches ? t('deleteMismatch') : null}
                onChange={(v) => setConfirmName(v)}
              />
              <div className={FIELD_ROW}>
                <Button
                  variant="danger"
                  data-part="confirm-delete"
                  disabled={blocked || !matches}
                  onClick={() => {
                    if (matches) onDeleteWorkspace?.();
                  }}
                >
                  {t('deleteConfirm')}
                </Button>
              </div>
            </div>
          </section>

          <section data-part="section" data-section="members" hidden={section !== 'members'} className={SECTION} aria-label={t('members')}>
            <ul data-part="member-list" className={LIST}>
              {members.map((m) => (
                <li key={m.id} data-part="member" className={ROW}>
                  <span className={TEXT}>
                    <strong>{m.name}</strong> <span className={MUTED}>{m.email}</span>
                  </span>
                  <InputSelect
                    label={t('role')}
                    options={roleOptions}
                    value={m.role}
                    disabled={blocked}
                    onChange={(v) => onMemberRoleChange?.(m.id, String(v) as WorkspaceRole)}
                  />
                  <Button variant="ghost" data-part="member-remove" disabled={blocked} onClick={() => onRemoveMember?.(m.id)}>
                    {t('remove')}
                  </Button>
                </li>
              ))}
            </ul>
            {members.length === 0 ? <p className={MUTED}>{t('noMembers')}</p> : null}
          </section>

          <section data-part="section" data-section="invitations" hidden={section !== 'invitations'} className={SECTION} aria-label={t('invitations')}>
            <div className={FIELD_ROW}>
              <InputEmail label={t('inviteEmail')} value={inviteEmail} disabled={blocked} onChange={setInviteEmail} />
              <InputSelect label={t('role')} options={roleOptions} value={inviteRole} disabled={blocked} onChange={(v) => setInviteRole(String(v) as WorkspaceRole)} />
              <Button data-part="invite" disabled={blocked} onClick={() => onInvite?.(inviteEmail, inviteRole)}>
                {t('invite')}
              </Button>
            </div>
            <ul data-part="invitation-list" className={LIST}>
              {invitations.map((inv) => (
                <li key={inv.id} data-part="invitation" className={ROW}>
                  <span className={TEXT}>{inv.email} <span className={MUTED}>{labels[inv.role]}</span></span>
                  <Badge tone={inv.status === 'accepted' ? 'success' : inv.status === 'expired' ? 'warning' : 'neutral'} label={t(inv.status ?? 'pending')} />
                  <Button variant="ghost" data-part="revoke" disabled={blocked} onClick={() => onRevokeInvitation?.(inv.id)}>
                    {t('revoke')}
                  </Button>
                </li>
              ))}
            </ul>
            {invitations.length === 0 ? <p className={MUTED}>{t('noInvitations')}</p> : null}
          </section>

          <section data-part="section" data-section="ticket-types" hidden={section !== 'ticket-types'} className={SECTION} aria-label={t('ticketTypes')}>
            <div className={FIELD_ROW}>
              <InputText label={t('ticketTypeName')} value={ticketTypeName} disabled={blocked} onChange={setTicketTypeName} />
              <Button data-part="add-ticket-type" disabled={blocked} onClick={() => onCreateTicketType?.(ticketTypeName)}>
                {t('addTicketType')}
              </Button>
            </div>
            <ul data-part="ticket-type-list" className={LIST}>
              {ticketTypes.map((tt) => (
                <li key={tt.id} data-part="ticket-type" className={ROW}>
                  <span className={TEXT}>{tt.name}{tt.level ? ` · ${tt.level}` : ''}</span>
                  <Button variant="ghost" data-part="ticket-type-delete" disabled={blocked} onClick={() => onDeleteTicketType?.(tt.id)}>
                    {t('delete')}
                  </Button>
                </li>
              ))}
            </ul>
            {ticketTypes.length === 0 ? <p className={MUTED}>{t('noTicketTypes')}</p> : null}
          </section>

          <section data-part="section" data-section="webhooks" hidden={section !== 'webhooks'} className={SECTION} aria-label={t('webhooks')}>
            <ul data-part="webhook-list" className={LIST}>
              {webhooks.map((hook) => (
                <li key={hook.id} data-part="webhook" className={ROW}>
                  <span className={TEXT}>{t('webhookUrl')}: {hook.url}</span>
                  <Button
                    data-part="webhook-toggle"
                    aria-pressed={hook.enabled}
                    disabled={blocked}
                    onClick={() => onToggleWebhook?.(hook.id, !hook.enabled)}
                  >
                    {hook.enabled ? t('disableWebhook') : t('enableWebhook')}
                  </Button>
                  <Button variant="danger" data-part="webhook-delete" disabled={blocked} onClick={() => onDeleteWebhook?.(hook.id)}>
                    {t('delete')}
                  </Button>
                </li>
              ))}
            </ul>
            {webhooks.length === 0 ? <p className={MUTED}>{t('noWebhooks')}</p> : null}
          </section>

          <section data-part="section" data-section="integrations" hidden={section !== 'integrations'} className={SECTION} aria-label={t('integrations')}>
            <ul data-part="integration-list" className={LIST}>
              {integrations.map((integration) => (
                <li key={integration.id} data-part="integration" className={ROW}>
                  <span className={TEXT}>{integration.name}{integration.description ? ` · ${integration.description}` : ''}</span>
                  <Button
                    data-part="integration-toggle"
                    aria-pressed={integration.connected}
                    disabled={blocked}
                    onClick={() => onToggleIntegration?.(integration.id, !integration.connected)}
                  >
                    {integration.connected ? t('disconnect') : t('connect')}
                  </Button>
                </li>
              ))}
            </ul>
            {integrations.length === 0 ? <p className={MUTED}>{t('noIntegrations')}</p> : null}
          </section>

          <section data-part="section" data-section="exports" hidden={section !== 'exports'} className={SECTION} aria-label={t('exports')}>
            <div className={FIELD_ROW}>
              <Button data-part="export-start" disabled={blocked} onClick={() => onExport?.()}>
                {t('exportStart')}
              </Button>
            </div>
            <ul data-part="export-list" className={LIST}>
              {exports.map((exp) => (
                <li key={exp.id} data-part="export" className={ROW}>
                  <span className={TEXT}>{exp.name} <span className={MUTED}>{exp.format}</span></span>
                </li>
              ))}
            </ul>
            {exports.length === 0 ? <p className={MUTED}>{t('noExports')}</p> : null}
          </section>
        </div>
      </div>
    </div>
  );
});
