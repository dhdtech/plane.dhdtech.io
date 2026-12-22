/** Story data for SidebarMenu; the story generator reads these exports. */
import { createElement, useState, type ReactNode } from 'react';
import type { NavNode } from '../types';
import { SidebarMenu, type SidebarMenuProps } from './SidebarMenu';

/** The route this document is on, so a fixture can BE the current page without moving the frame. */
export const AT = typeof location === 'undefined' ? '' : location.pathname + location.search + location.hash;

/**
 * Build a leaf navigation node.
 *
 * @param id - The node identifier.
 * @param label - The visible node label.
 * @param href - The destination href, defaulting to a hash route.
 * @returns The leaf navigation node.
 */
const leaf = (id: string, label: string, href: string | null = `#/${id}`): NavNode => ({
  id,
  label,
  icon: null,
  href,
  children: [],
});

/**
 * Build a branch navigation node with children.
 *
 * @param id - The node identifier.
 * @param label - The visible node label.
 * @param icon - The icon name, or null when none.
 * @param children - The child navigation nodes.
 * @returns The branch navigation node.
 */
const branch = (id: string, label: string, icon: string | null, children: Array<NavNode>): NavNode => ({
  id,
  label,
  icon,
  href: null,
  children,
});

/** Three levels, a branch per level, leaves that navigate and a level-1 row per icon. */
export const NODES: Array<NavNode> = [
  leaf('inbox', 'Inbox'),
  branch('work', 'Projects', 'folder', [
    leaf('tasks', 'Work items'),
    branch('projects', 'Active projects', null, [leaf('atlas', 'Website Redesign'), leaf('orion', 'Mobile App')]),
  ]),
  branch('people', 'Workspace', 'users', [leaf('directory', 'Members'), leaf('teams', 'Teams')]),
  leaf('settings', 'Settings'),
];

/** The same tree with its deepest leaf ON the current route, so one ancestor carries contains-current. */
export const NODES_CURRENT: Array<NavNode> = [
  leaf('inbox', 'Inbox'),
  branch('work', 'Projects', 'folder', [
    leaf('tasks', 'Work items'),
    branch('projects', 'Active projects', null, [leaf('atlas', 'Website Redesign', AT), leaf('orion', 'Mobile App')]),
  ]),
  leaf('settings', 'Settings'),
];

export const NODES_DISABLED: Array<NavNode> = [
  leaf('inbox', 'Inbox'),
  { ...leaf('reports', 'Analytics'), disabled: true },
  branch('work', 'Projects', 'folder', [{ ...leaf('tasks', 'Work items'), disabled: true }]),
];

/** A branch whose children have not arrived: its group is aria-busy and carries the skeleton. */
export const NODES_ASYNC: Array<NavNode> = [
  leaf('inbox', 'Inbox'),
  { id: 'ledger', label: 'Payments', icon: 'folder', href: null, children: undefined } as unknown as NavNode,
];

export const NODES_EMPTY: Array<NavNode> = [];

/** Every node id the host was told the reader activated. `onNodeActivate` names no `node` prop, so the
 *  id is the whole payload -- this is the host's side of that signal, recorded instead of acted on. */
export const activated: Array<string> = [];
/**
 * Record the id of an activated navigation node.
 *
 * @param id - The activated node identifier.
 */
export const onNodeActivate = (id: string): void => {
  activated.push(id);
};

/**
 * One menu id per story: three keys, one writer each, no story inherits another's state.
 *
 * @param state - The story state name.
 * @returns The per-story menu id.
 */
export const ID = (state: string): string => `menu-${state}`;
/**
 * Build the shared accessibility label and id props for a story menu.
 *
 * @param id - The menu id for the story.
 * @returns The aria-label and id props.
 */
const named = (id: string) => ({ 'aria-label': 'Primary', id });

/**
 * The frame the PAGE owns, and the reason the generated stories bind it: the rail is `max-sm:hidden`, so
 * below `breakpoint.sm` a bare component renders nothing -- an empty canvas at 320/375/390 and plays that
 * measure a display:none box. This wrapper is the page the rail sits in: a persistent header whose toggle
 * opens the drawer, and the `open` state the component only EMITS. It is the same frame
 * `SidebarMenu.more.stories.ts` reuses for its own page-owned stories.
 *
 * @param props - The SidebarMenu props to frame.
 * @returns The page wrapper containing the menu.
 */
const Frame = (props: Record<string, unknown>): ReactNode => {
  const [open, setOpen] = useState(props.open === true);
  const { open: _open, side, ...menu } = props;
  return createElement(
    'div',
    { className: 'flex min-h-[70svh] flex-col' },
    createElement(
      'header',
      {
        className:
          'sticky top-0 z-[var(--layer-sticky)] flex min-h-[var(--component-header-height)] items-center ' +
          'gap-2 border-b-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-4',
      },
      createElement(
        'button',
        {
          type: 'button',
          'data-demo': 'menu-toggle',
          onClick: () => setOpen((v) => !v),
          className:
            'min-h-[var(--component-field-height)] rounded-md border-[length:var(--border-width-hairline)] border-border-strong px-3 text-body text-text-body ' +
            'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring',
        },
        'Menu',
      ),
      createElement('span', { className: 'text-caption text-text-muted' }, 'The page the rail sits beside'),
    ),
    createElement(
      'div',
      { className: ['flex min-h-0 flex-1', side === 'right' ? 'flex-row-reverse' : ''].filter(Boolean).join(' ') },
      createElement(SidebarMenu, {
        ...(menu as unknown as SidebarMenuProps),
        side: side === 'right' ? 'right' : 'left',
        open,
        onOpenChange: setOpen,
      }),
      createElement('main', { className: 'flex-1 p-6 text-body text-text-body' }, 'Content beside the rail.'),
    ),
  );
};

/** The generated stories' binding: `mount(args)` is called as a plain function, so the wrapper's hooks
 *  belong to the Frame it returns.
 *
 * @param args - The story args to pass to the frame.
 * @returns The rendered page wrapper.
 */
export const mount = (args: Record<string, unknown>): ReactNode => createElement(Frame, args);

const base = { nodes: NODES, lockable: true, footer: 'Plane v1.0' };

// Locked-open is seeded before mount: the lock gates restoring the stored path.
if (typeof localStorage !== 'undefined') {
  localStorage.setItem(`ui:sidebar-menu:locked:${ID('locked-open')}`, JSON.stringify('open'));
  localStorage.setItem(`ui:sidebar-menu:open:${ID('locked-open')}`, JSON.stringify({ v: 1, open: ['work', 'projects'] }));
}

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { ...base, ...named(ID('default')) },
  expanded: { ...base, ...named(ID('expanded')), openNodes: ['work'] },
  collapsed: { ...base, ...named(ID('collapsed')), collapsed: true },
  open: { ...base, ...named(ID('open')), open: true },
  closed: { ...base, ...named(ID('closed')), open: false },
  current: { ...base, ...named(ID('current')), nodes: NODES_CURRENT },
  'contains-current': { ...base, ...named(ID('contains-current')), nodes: NODES_CURRENT },
  'locked-closed': { ...base, ...named(ID('locked-closed')), locked: 'closed' },
  'locked-open': { ...base, ...named(ID('locked-open')), locked: 'open', collapsed: true },
  disabled: { ...base, ...named(ID('disabled')), nodes: NODES_DISABLED },
  // active is pointer-held with no prop driver; its play drives the story.
  active: { ...base, ...named(ID('active')) },
  loading: { ...base, ...named(ID('loading')), nodes: NODES_ASYNC },
  empty: { ...base, ...named(ID('empty')), nodes: NODES_EMPTY },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  empty: { id: 'menu-stress-empty', nodes: [], 'aria-label': 'Primary' },
  one: { id: 'menu-stress-one', nodes: [leaf('inbox', 'Inbox')], 'aria-label': 'Primary' },
  many: {
    id: 'menu-stress-many',
    nodes: Array.from({ length: 12 }, (_, i) => branch(`group-${i}`, `Group ${i + 1}`, 'folder', [leaf(`item-${i}`, `Item ${i + 1}.1`)])),
    'aria-label': 'Primary',
  },
  'long-text': {
    id: 'menu-stress-long',
    nodes: [
      branch('work', 'A branch name long enough to run past a phone width twice over, and then some', 'folder', [
        leaf('tasks', 'A leaf whose own name is also far longer than any rail will ever show at once'),
      ]),
    ],
    'aria-label': 'Primary',
  },
  emoji: {
    id: 'menu-stress-emoji',
    nodes: [leaf('inbox', '📥 Inbox'), branch('party', '🎉 Team', 'users', [leaf('a', '🙌 Shout-outs')])],
    'aria-label': 'Primary',
  },
  diacritics: {
    id: 'menu-stress-diacritics',
    nodes: [leaf('caixa', 'Caixa de entrada'), branch('config', 'Configurações', 'settings', [leaf('a', 'Ações')])],
    'aria-label': 'Primary',
  },
  rtl: {
    id: 'menu-stress-rtl',
    nodes: [leaf('inbox', 'صندوق الوارد'), branch('work', 'العمل', 'folder', [leaf('a', 'المهام')])],
    'aria-label': 'Primary',
    dir: 'rtl',
  },
};
