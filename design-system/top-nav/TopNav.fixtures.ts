/** Story data for TopNav; the generated stories read these exports. */
import type { MenuItem } from '../types';
import type { UserProfile } from '../workspace-menu/WorkspaceMenu';

/**
 * Build one menu item with every contract field set.
 *
 * @param id - Item id.
 * @param label - Visible label.
 * @param icon - Icon name.
 * @returns The complete menu item.
 */
const menuItem = (id: string, label: string, icon: string): MenuItem => ({
  id,
  label,
  icon,
  href: `#/${id}`,
  disabled: false,
  separator: false,
  submenu: [],
  checked: false,
});

export const USER: UserProfile = { name: 'Ada Lovelace', email: 'ada@example.com', avatar: null };

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    workspaceName: 'Plane HQ',
    workspaceItems: [menuItem('plane', 'Plane HQ', 'layout-grid'), menuItem('lab', 'Design Lab', 'folder')],
    helpItems: [menuItem('docs', 'Documentation', 'book-open'), menuItem('support', 'Support', 'life-buoy')],
    accountItems: [menuItem('profile', 'Profile', 'user'), menuItem('signout', 'Sign out', 'log-out')],
    user: USER,
    unreadCount: 3,
    githubUrl: 'https://github.com/plane/plane',
    context: 'Projects',
    title: 'Projects',
    variant: 'page',
    compact: false,
    menuToggle: true,
  },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
