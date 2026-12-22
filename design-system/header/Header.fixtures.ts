/**
 * Story data for Header; the generated stories read these exports only.
 */
import type { MenuItem } from '../types';

/** The brand's name and the landmark's own name: the header has no content channel of its own. */
export const BRAND = 'Plane HQ';

/**
 * Build one menu item with every contract field set.
 *
 * @param id - Item id.
 * @param label - Visible label.
 * @param href - Destination href.
 * @param icon - Icon key.
 * @returns The complete menu item.
 */
const link = (id: string, label: string, href: string, icon: string): MenuItem => ({
  id,
  label,
  href,
  icon,
  disabled: false,
  separator: false,
  submenu: [],
});

/** The nav links the composed §41 bar renders: the side the generated frames leave empty. */
export const NAV_ITEMS: MenuItem[] = [
  link('home', 'Home', '/', 'home'),
  link('analytics', 'Analytics', '/analytics', 'chart'),
  link('inbox', 'Inbox', '/inbox', 'inbox'),
];

/** The unread count the notifications trigger carries, and the count it announces. */
export const unreadArgs: Record<string, { unreadCount: number }> = {
  unread: { unreadCount: 3 },
};

/** The bar's items and the caller's own `data-part="item"` links, in one frame. */
export const navArgs: Record<string, { items: MenuItem[] }> = {
  nav: { items: NAV_ITEMS },
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  // Default renders the real nav: §41 bar shows caller items, never hidden behind.
  default: { brandLabel: BRAND, 'aria-label': `${BRAND} header`, items: NAV_ITEMS },
  // `active` has no prop: the play holds a control down for the gesture.
  'active': {},
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  'menu-toggle': { with: { menuToggle: true }, without: { menuToggle: false } },
};
export const countriesArgs: Record<string, Record<string, unknown>> = {
};
export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { brandLabel: 'A rather long application name that must stay whole in the brand slot' },
  emoji: { brandLabel: 'App ✅' },
  diacritics: { brandLabel: 'Aplicação Ação' },
  rtl: { brandLabel: 'تطبيق' },
};
