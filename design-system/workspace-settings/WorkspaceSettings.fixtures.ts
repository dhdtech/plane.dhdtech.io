/** Story data for WorkspaceSettings. */
const noop = () => undefined;

const base = {
  workspaceName: 'Acme Workspace',
  activeSection: 'general',
  readOnly: false,
  loading: false,
  error: false,
  disabled: false,
  deleteConfirmValue: 'Acme Workspace',
  general: { name: 'Acme Workspace', slug: 'acme', description: 'Northwind operations workspace.', timezone: 'UTC' },
  members: [
    { id: 'u1', name: 'Ada Lovelace', email: 'ada@example.com', role: 'owner' },
    { id: 'u2', name: 'Grace Hopper', email: 'grace@example.com', role: 'admin' },
  ],
  invitations: [{ id: 'i1', email: 'new@example.com', role: 'member', status: 'pending' }],
  ticketTypes: [{ id: 'tt1', name: 'Task', level: 1 }, { id: 'tt2', name: 'Bug', level: 2 }],
  webhooks: [{ id: 'w1', url: 'https://hooks.example.com/acme', enabled: true, events: ['issue.created'] }],
  integrations: [{ id: 'g1', name: 'GitHub', connected: true, description: 'Link pull requests' }],
  exports: [{ id: 'e1', name: 'Q1 issues', format: 'CSV', createdAt: '2026-03-01T10:00:00Z' }],
  onSectionChange: noop,
  onSaveGeneral: noop,
  onMemberRoleChange: noop,
  onRemoveMember: noop,
  onInvite: noop,
  onRevokeInvitation: noop,
  onCreateTicketType: noop,
  onDeleteTicketType: noop,
  onToggleWebhook: noop,
  onDeleteWebhook: noop,
  onToggleIntegration: noop,
  onExport: noop,
  onDeleteWorkspace: noop,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  'read-only': { readOnly: true },
  loading: { loading: true },
  error: { error: true },
  disabled: { disabled: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
