/** Story data for WorkspaceMenu; the generated stories read these exports. */
import type { MenuItem } from '../types';
import type { UserProfile, WorkspaceOption } from './WorkspaceMenu';

/**
 * Build one menu item with every contract field set.
 *
 * @param id - Item id.
 * @param label - Visible label.
 * @param icon - Icon name.
 * @param extra - Optional overrides.
 * @returns The complete menu item.
 */
const menuItem = (id: string, label: string, icon: string, extra: Partial<MenuItem> = {}): MenuItem => ({
  id,
  label,
  icon,
  href: `#/${id}`,
  disabled: false,
  separator: false,
  submenu: [],
  checked: false,
  ...extra,
});

export const WORKSPACES: Array<WorkspaceOption> = [
  { id: 'plane-hq', name: 'Plane HQ', icon: 'layout-grid', active: true, entitled: true },
  { id: 'design-lab', name: 'Design Lab', icon: 'folder', active: false, entitled: true },
  { id: 'enterprise', name: 'Enterprise', icon: 'lock', active: false, entitled: false },
];

export const USER: UserProfile = { name: 'Ada Lovelace', email: 'ada@example.com', avatar: null };

export const USER_ITEMS: Array<MenuItem> = [
  menuItem('profile', 'Profile', 'user'),
  menuItem('members', 'Members', 'users'),
  menuItem('billing', 'Billing', 'credit-card', { disabled: true }),
];

export const HELP_ITEMS: Array<MenuItem> = [
  menuItem('docs', 'Documentation', 'book-open'),
  menuItem('support', 'Support', 'life-buoy'),
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    workspace: WORKSPACES[0],
    workspaces: WORKSPACES,
    user: USER,
    userItems: USER_ITEMS,
    helpItems: HELP_ITEMS,
    unreadCount: 4,
    activeId: 'inbox',
    disabled: false,
  },
  active: { workspace: WORKSPACES[1], activeId: 'members' },
  disabled: { disabled: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
