/** Story data for AppRail; the generated stories read these exports. */
import type { AppRailItem } from './AppRail';

/**
 * Build one rail item with every contract field set.
 *
 * @param id - Item id.
 * @param label - Visible label.
 * @param icon - Icon name.
 * @param active - Whether it is the active destination.
 * @param extra - Optional overrides.
 * @returns The complete rail item.
 */
const item = (id: string, label: string, icon: string, active = false, extra: Partial<AppRailItem> = {}): AppRailItem => ({
  id,
  label,
  icon,
  href: `#/${id}`,
  active,
  labelVisible: true,
  access: true,
  pinned: false,
  disabled: false,
  ...extra,
});

export const RAIL_ITEMS: Array<AppRailItem> = [
  item('inbox', 'Inbox', 'inbox', true),
  item('projects', 'Projects', 'folder'),
  item('members', 'Members', 'users'),
  item('settings', 'Settings', 'settings'),
];

const ACTIVE_SECOND: Array<AppRailItem> = RAIL_ITEMS.map((entry, index) => ({ ...entry, active: index === 1 }));

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    id: 'rail',
    items: RAIL_ITEMS,
    mode: 'icons',
    docked: true,
    pinned: false,
    disabled: false,
    accessMode: 'hidden',
  },
  active: { id: 'rail-active', items: ACTIVE_SECOND },
  pinned: { id: 'rail-pinned', pinned: true },
  disabled: { id: 'rail-disabled', disabled: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
