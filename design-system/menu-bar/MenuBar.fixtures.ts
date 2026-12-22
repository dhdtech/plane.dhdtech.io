/** Story data for MenuBar consumed by the generated stories. */
import type { MenuItem } from '../types';

/** The live route, read where the stories run: `current` and `contains-current` follow the page. */
const HERE = typeof window === 'undefined' ? '/' : window.location.pathname;

/**
 * Build a navigable leaf menu item.
 *
 * @param id - Stable item identifier.
 * @param label - Visible item label.
 * @param href - Destination path.
 * @param icon - Optional icon name.
 * @returns A leaf item with no submenu.
 */
const leaf = (id: string, label: string, href: string, icon?: string): MenuItem => ({
  id,
  label,
  href,
  icon: icon ?? null,
  disabled: false,
  separator: false,
  submenu: [],
});

/**
 * Build a parent menu item that opens a submenu instead of navigating.
 *
 * @param id - Stable item identifier.
 * @param label - Visible item label.
 * @param icon - Icon name.
 * @param submenu - Child menu items.
 * @returns A parent item with a null href.
 */
const parent = (id: string, label: string, icon: string, submenu: MenuItem[]): MenuItem => ({
  id,
  label,
  icon,
  href: null,
  disabled: false,
  separator: false,
  submenu,
});

const WORK = parent('work', 'Projects', 'briefcase', [
  leaf('work-queue', 'Website Redesign', '/work/queue'),
  parent('work-archive', 'Archive', 'archive', [leaf('work-archive-2025', 'Q4 Roadmap', '/work/archive/2025')]),
]);

export const ITEMS: MenuItem[] = [
  leaf('home', 'Home', '/', 'home'),
  WORK,
  parent('reports', 'Cycles', 'chart', [leaf('reports-monthly', 'Cycle 12 — Sprint 4', '/reports/monthly')]),
  leaf('inbox', 'Inbox', '/inbox', 'inbox'),
];

/**
 * The route signals: one leaf at the live route, its ancestor at `contains-current`. Every other
 * destination is a fixture path of its own, so exactly one row is the route the frame is standing on.
 */
export const ROUTE_ITEMS: MenuItem[] = [
  leaf('home', 'Home', '/nav-fixture/home', 'home'),
  parent('work', 'Projects', 'briefcase', [leaf('work-queue', 'Website Redesign', HERE), leaf('work-backlog', 'Backlog', '/nav-fixture/backlog')]),
  leaf('inbox', 'Inbox', '/nav-fixture/inbox', 'inbox'),
];

/** More items than the row holds, so the overflow trigger carries the ones that did not fit. */
export const MANY_ITEMS: MenuItem[] = [
  ...ITEMS,
  ...Array.from({ length: 14 }, (_, i) => leaf(`section-${i + 1}`, `Project ${i + 1}`, `/fixture/section-${i + 1}`, 'grid')),
];

export const DISABLED_ITEMS: MenuItem[] = [
  leaf('home', 'Home', '/', 'home'),
  { ...leaf('legacy', 'Archived project', '/legacy'), disabled: true },
  parent('reports', 'Cycles', 'chart', [leaf('reports-monthly', 'Cycle 12 — Sprint 4', '/reports/monthly')]),
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  // Canonical frame overflows a wide row, exercising the declared overflow part.
  default: { items: MANY_ITEMS, 'aria-label': 'Primary' },
  // A panel left open differs from the resting bar in root state, trigger and panel.
  'open': { items: MANY_ITEMS, open: 'work' },
  'closed': { open: null },
  'current': { items: ROUTE_ITEMS, open: 'work' },
  'contains-current': { items: ROUTE_ITEMS, open: 'work' },
  'disabled': { items: DISABLED_ITEMS },
  // active has no prop driver: the play focuses an item, the state the core derives.
  'active': {},
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
};
export const countriesArgs: Record<string, Record<string, unknown>> = {
};
export const stressArgs: Record<string, Record<string, unknown>> = {
  'empty': { items: [] },
  'one': { items: [leaf('home', 'Home', '/', 'home')] },
  'many': { items: [...ITEMS, ...ITEMS.map((item) => ({ ...item, id: `${item.id}-copy`, label: `${item.label} again` }))] },
  'long-text': {
    items: [parent('work', 'Work that will not fit on one 44px row at any width', 'briefcase', [leaf('work-queue', 'Queue', '/work/queue')])],
  },
  emoji: { items: [leaf('home', '✅ Home', '/', 'home')] },
  diacritics: { items: [leaf('home', 'Aplicação Ação', '/', 'home')] },
  rtl: { items: [leaf('home', 'تطبيق', '/', 'home')] },
};
