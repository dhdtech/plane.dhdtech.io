/** Story data for AdminShell -- consumed by the generated stories. */
import type { AdminNavItem } from './AdminShell';

export const navigations: string[] = [];
export const openChanges: boolean[] = [];
export const collapseChanges: boolean[] = [];

const NAV: Array<AdminNavItem> = [
  { id: 'overview', label: 'Overview', current: true },
  { id: 'workspaces', label: 'Workspaces' },
  { id: 'authentication', label: 'Authentication' },
  { id: 'settings', label: 'Instance settings' },
];

const base = {
  navItems: NAV,
  navLabel: 'Admin navigation',
  title: 'Instance settings',
  breadcrumbs: [
    { label: 'Admin', href: '/admin', icon: null },
    { label: 'Settings', href: '/admin/settings', icon: null },
    { label: 'Instance', href: null, icon: null },
  ],
  children: 'Instance configuration content',
  onNavigate: (id: string) => {
    navigations.push(id);
  },
  onOpenChange: (open: boolean) => {
    openChanges.push(open);
  },
  onCollapsedChange: (collapsed: boolean) => {
    collapseChanges.push(collapsed);
  },
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  loading: { ...base, loading: true },
  denied: { ...base, denied: true, denyTitle: 'Access denied', denyDescription: 'You do not have access to instance settings.' },
  collapsed: { ...base, collapsed: true },
  open: { ...base, open: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  denied: { with: { ...base, denied: true }, without: { ...base, denied: false } },
  skeleton: { with: { ...base, loading: true }, without: { ...base, loading: false } },
};
