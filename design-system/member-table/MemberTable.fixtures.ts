/** Story data for MemberTable; the generated stories read these exports only. */
import type { Option } from '../types';
import type { InvitationRow, MemberPermissions, MemberRow, MemberTableProps } from './MemberTable';

export const roleChanges: Array<{ id: string; role: string; kind: string }> = [];
export const removes: Array<string> = [];
export const leaves: Array<string> = [];
export const resends: Array<string> = [];
export const revokes: Array<string> = [];
export const retries: Array<number> = [];

export const reset = () => {
  roleChanges.length = 0;
  removes.length = 0;
  leaves.length = 0;
  resends.length = 0;
  revokes.length = 0;
  retries.length = 0;
};

export const ROLE_OPTIONS: Array<Option> = [
  { value: 'admin', label: 'Admin' },
  { value: 'member', label: 'Member' },
  { value: 'guest', label: 'Guest' },
];

export const ACCESS_OPTIONS: Array<Option> = [
  { value: 'admin', label: 'Admin' },
  { value: 'editor', label: 'Editor' },
  { value: 'commenter', label: 'Commenter' },
  { value: 'viewer', label: 'Viewer' },
];

export const MEMBERS: Array<MemberRow> = [
  { id: 'm-1', name: 'Ada Lovelace', email: 'ada@example.com', avatar: null, role: 'admin', status: 'active' },
  { id: 'm-2', name: 'Grace Hopper', email: 'grace@example.com', avatar: null, role: 'member', status: 'active' },
  { id: 'm-3', name: 'Alan Turing', email: 'alan@example.com', avatar: null, role: 'guest', status: 'suspended' },
];

export const INVITATIONS: Array<InvitationRow> = [
  { id: 'i-1', email: 'katherine@example.com', role: 'member', status: 'accepted' },
  { id: 'i-2', email: 'margaret@example.com', role: 'guest', status: 'expired' },
];

export const PENDING_INVITATION: InvitationRow = {
  id: 'i-pending',
  email: 'barbara@example.com',
  role: 'member',
  status: 'pending',
  invitedBy: 'Ada Lovelace',
  sentAt: '2026-01-12T09:00:00Z',
};

export const PERMISSIONS: MemberPermissions = { canManageRoles: true, canRemove: true, canLeave: true, canResend: true, canRevoke: true };

export const onRoleChange = (event: { id: string; role: string; kind: string }) => {
  roleChanges.push(event);
};
export const onRemove = (id: string) => {
  removes.push(id);
};
export const onLeave = (id: string) => {
  leaves.push(id);
};
export const onResend = (id: string) => {
  resends.push(id);
};
export const onRevoke = (id: string) => {
  revokes.push(id);
};
export const onRetry = () => {
  retries.push(1);
};

const base: Record<string, unknown> = {
  scope: 'workspace',
  members: MEMBERS,
  invitations: INVITATIONS,
  roleOptions: ROLE_OPTIONS,
  accessOptions: ACCESS_OPTIONS,
  permissions: PERMISSIONS,
  restrictedAction: 'disable',
  currentMemberId: 'm-1',
  onRoleChange,
  onRemove,
  onLeave,
  onResend,
  onRevoke,
  onRetry,
} satisfies Partial<MemberTableProps>;

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  loading: { loading: true },
  empty: { members: [], invitations: [] },
  error: { error: 'Could not load members.' },
  pending: { invitations: [...INVITATIONS, PENDING_INVITATION] },
  'read-only': { readOnly: true },
  disabled: { disabled: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': {
    ...base,
    members: [{ id: 'm-long', name: 'A member with an unusually long display name that should wrap safely', email: 'a.very.long.email.address@example.com', role: 'admin', status: 'active' }],
  },
};
