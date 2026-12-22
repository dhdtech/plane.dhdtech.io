/** Story data for ResizableSidebar; the generated stories read these exports. */
import type { SidebarItem } from './ResizableSidebar';

/**
 * Build one sidebar item with every contract field set.
 *
 * @param id - Item id.
 * @param label - Visible label.
 * @param icon - Icon name.
 * @param active - Whether it is the current destination.
 * @returns The complete sidebar item.
 */
const item = (id: string, label: string, icon: string, active = false): SidebarItem => ({
  id,
  label,
  icon,
  href: `#/${id}`,
  active,
  pinned: false,
  hidden: false,
  access: true,
});

export const SIDEBAR_ITEMS: Array<SidebarItem> = [
  item('inbox', 'Inbox', 'inbox', true),
  item('projects', 'Projects', 'folder'),
  item('members', 'Members', 'users'),
  item('settings', 'Settings', 'settings'),
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    id: 'sidebar',
    items: SIDEBAR_ITEMS,
    defaultWidth: 256,
    minWidth: 200,
    maxWidth: 420,
    mode: 'extended',
    collapsed: false,
    open: false,
    disabled: false,
    locked: false,
    autoCollapse: false,
  },
  collapsed: { id: 'sidebar-collapsed', collapsed: true },
  open: { id: 'sidebar-open', open: true },
  disabled: { id: 'sidebar-disabled', disabled: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': {
    id: 'sidebar-long',
    items: [item('inbox', 'Inbox of every workspace notification and assignment', 'inbox', true), ...SIDEBAR_ITEMS.slice(1)],
  },
};
