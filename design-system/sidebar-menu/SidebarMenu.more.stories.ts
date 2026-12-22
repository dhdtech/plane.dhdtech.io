/** Extra SidebarMenu stories: drawer close paths, multi-open, and right side. */
import { createElement, useState, type ReactNode } from 'react';
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, motionSettled } from '../core/_kit/visual';
import { SidebarMenu } from '../index';
import { NODES, NODES_CURRENT, onNodeActivate } from './SidebarMenu.fixtures';
import { plays } from './SidebarMenu.plays';

type Ctx = { canvasElement: HTMLElement };
/**
 * Read the document that owns the story canvas.
 *
 * @param c - Play context.
 * @returns Owner document.
 */
const owner = (c: Ctx) => c.canvasElement.ownerDocument;
/**
 * Query the sidebar menu root element.
 *
 * @param c - Play context.
 * @returns Root element.
 */
const root = (c: Ctx) => owner(c).querySelector('[data-part="root"]') as HTMLElement;
/**
 * Query one named sidebar menu part.
 *
 * @param c - Play context.
 * @param name - Value of the data-part attribute.
 * @returns Matching element or null.
 */
const one = (c: Ctx, name: string) => owner(c).querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * List the data-state tokens of an element.
 *
 * @param el - Element to inspect.
 * @returns State token list.
 */
const statesOf = (el: HTMLElement | null) => (el?.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
/**
 * Query a node's trigger or link control.
 *
 * @param c - Play context.
 * @param node - Node identifier.
 * @returns Control element or null.
 */
const control = (c: Ctx, node: string) =>
  owner(c).querySelector(`[data-node="${node}"] [data-part="trigger"], [data-node="${node}"] [data-part="link"]`) as HTMLElement | null;
/**
 * Check whether the sidebar menu is open.
 *
 * @param c - Play context.
 * @returns True when the open state token is present.
 */
const isOpen = (c: Ctx) => (root(c).getAttribute('data-state') ?? '').split(/\s+/).includes('open');
/**
 * Read the body overflow style of the owner document.
 *
 * @param c - Play context.
 * @returns Body overflow style value.
 */
const scrolls = (c: Ctx) => owner(c).body.style.overflow;
/**
 * Read a persisted storage value by key.
 *
 * @param key - Storage key.
 * @returns Stored value or null when unavailable.
 */
const stored = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

/**
 * A page: a persistent header with the menu toggle, and the rail the page places.
 *
 * @param props - Page options.
 * @returns Page element.
 */
function Page({ side, multi }: { side?: 'left' | 'right'; multi?: boolean }): ReactNode {
  const [open, setOpen] = useState(false);
  return createElement(
    'div',
    { className: 'flex min-h-[70svh] flex-col' },
    createElement(
      'header',
      { className: 'flex min-h-[var(--component-header-height)] items-center gap-2 border-b-[length:var(--border-width-hairline)] border-border-default px-4' },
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
      { className: ['flex min-h-0 flex-1', (side ?? 'left') === 'right' ? 'flex-row-reverse' : ''].filter(Boolean).join(' ') },
      createElement(SidebarMenu, {
        id: 'menu-demo',
        side: side ?? 'left',
        nodes: NODES,
        multi: multi ?? false,
        lockable: true,
        open,
        'aria-label': 'Primary',
        onOpenChange: setOpen,
      }),
      createElement('main', { className: 'flex-1 p-6 text-body text-text-body' }, 'Content beside the rail.'),
    ),
  );
}

const meta = {
  title: 'Navigation/SidebarMenu',
  parameters: { layout: 'padded', ds: { id: 'sidebar-menu' } },
};
export default meta;

/** Opening a drawer locks the page; EVERY close path releases it, and focus comes back. */
export const DrawerClosePaths = {
  args: {},
  render: () => createElement(Page, {}),
  play: async (ctx: Ctx) => {
    const toggle = owner(ctx).querySelector('[data-demo="menu-toggle"]') as HTMLButtonElement;
    const doc = owner(ctx);

    const openIt = async () => {
      await userEvent.click(toggle);
      await waitFor(() => expect(isOpen(ctx), 'the drawer opens').toBe(true));
      await expect(scrolls(ctx), 'an open drawer locks the page').toBe('hidden');
    };
    const assertClosed = async (how: string) => {
      await waitFor(() => expect(isOpen(ctx), `closed by ${how}`).toBe(false));
      await expect(scrolls(ctx), `the frame scrolls again after ${how}`).toBe('');
    };

    await openIt();
    await userEvent.keyboard('{Escape}');
    await assertClosed('Escape');
    await expect(doc.activeElement, 'focus returns to the control that opened it').toBe(toggle);

    await openIt();
    await userEvent.click(one(ctx, 'scrim')!);
    await assertClosed('the scrim');

    await openIt();
    await userEvent.click(one(ctx, 'close')!);
    await assertClosed('the close control');

    await openIt();
    // The router owns the URL; the drawer owes only the lock release.
    const leaf = control(ctx, 'inbox')!;
    const stop = (event: Event) => event.preventDefault();
    leaf.addEventListener('click', stop, { capture: true });
    await userEvent.click(leaf);
    leaf.removeEventListener('click', stop, { capture: true });
    await assertClosed('a navigation');
  },
};

/** `multi` is the ONE carve-out: with it set, more than one node per level stays open. */
export const MultiOpen = {
  args: {},
  render: () => createElement(Page, { multi: true }),
  play: async (ctx: Ctx) => {
    try {
      localStorage.removeItem('ui:sidebar-menu:open:menu-demo');
    } catch {
      /* storage blocked */
    }
    await userEvent.click(control(ctx, 'work')!);
    await userEvent.click(control(ctx, 'people')!);
    await expect(control(ctx, 'work')!.getAttribute('aria-expanded'), 'multi holds two open at one level').toBe('true');
    await expect(control(ctx, 'people')!.getAttribute('aria-expanded')).toBe('true');
  },
};

/** The host's own selection: `currentId` marks a BRANCH, and the route's leaf is not also marked. */
export const CurrentBranch = {
  args: {},
  render: () =>
    createElement(SidebarMenu, {
      id: 'menu-current-branch',
      nodes: NODES_CURRENT,
      currentId: 'work',
      onNodeActivate,
      'aria-label': 'Primary',
    }),
  play: plays.CurrentBranch,
};

/** The host's own activation: a leaf reports instead of navigating, and a branch toggles AND reports. */
export const NodeActivate = {
  args: {},
  render: () =>
    createElement(SidebarMenu, { id: 'menu-node-activate', nodes: NODES, onNodeActivate, 'aria-label': 'Primary' }),
  play: plays.NodeActivate,
};

/** `side=right` docks the layer on the END edge, and the rail follows the document direction. */
export const RightSide = {
  args: {},
  render: () => createElement(Page, { side: 'right' }),
  play: async (ctx: Ctx) => {
    const rail = root(ctx);
    await expect(rail.getAttribute('data-side'), 'the side is declared on the rail').toBe('right');
    await userEvent.click(owner(ctx).querySelector('[data-demo="menu-toggle"]') as HTMLButtonElement);
    await waitFor(() => expect(isOpen(ctx)).toBe(true));
    await expect(getComputedStyle(rail).insetInlineEnd, 'the drawer docks the end edge').toBe('0px');
    anchored(rail.getBoundingClientRect().right, 'viewport', 1, { ...ctx, label: 'the docked drawer against the end edge' });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(isOpen(ctx)).toBe(false));
  },
};

/**
 * Measure a node's icon box.
 *
 * @param c - Play context.
 * @param node - Node identifier.
 * @returns Icon bounding rectangle.
 */
const iconOf = (c: Ctx, node: string) => control(c, node)!.querySelector('[data-part="icon"]')!.getBoundingClientRect();
/**
 * Measure a node's row box.
 *
 * @param c - Play context.
 * @param node - Node identifier.
 * @returns Row bounding rectangle.
 */
const barOf = (c: Ctx, node: string) => owner(c).querySelector(`[data-node="${node}"]`)!.getBoundingClientRect();

/** The wide rail's current row: the bar takes the rail's inset and the icon stays in line with the others. */
export const ExpandedCurrent = {
  args: {},
  render: () =>
    createElement(
      'div',
      { className: 'flex h-96' },
      createElement(SidebarMenu, { id: 'menu-expanded-current', nodes: NODES, currentId: 'people', onNodeActivate, collapsed: false, 'aria-label': 'Primary' }),
    ),
  play: async (ctx: Ctx) => {
    if (root(ctx).getClientRects().length === 0) return;
    await expect(Math.abs(iconOf(ctx, 'people').left - iconOf(ctx, 'work').left), 'the current icon keeps its column').toBeLessThanOrEqual(1);
    await expect(iconOf(ctx, 'people').left - barOf(ctx, 'people').left, 'the bar has room beside the icon').toBeGreaterThan(3);
  },
};

/**
 * Render sidebar areas beside a content region.
 *
 * @returns Layout element.
 */
function Areas(): ReactNode {
  const [open, setOpen] = useState(false);
  const [wide, setWide] = useState(false);
  return createElement(
    'div',
    { className: 'flex h-96' },
    createElement(SidebarMenu, {
      id: 'menu-areas',
      layout: 'frame',
      nodes: NODES,
      currentId: 'inbox',
      onNodeActivate,
      collapsed: !wide,
      onCollapsedChange: (collapsed: boolean) => setWide(!collapsed),
      open,
      onOpenChange: setOpen,
      'aria-label': 'Areas',
    }),
    createElement('main', { className: 'min-w-0 flex-1 p-6 text-body text-text-body' }, 'Content beside the rail.'),
  );
}

/** `layout=frame` on a tablet: the areas open over the content, which does not move, and focus comes back. */
export const FrameTablet = {
  args: {},
  globals: { viewport: { value: 'tablet768', isRotated: false } },
  render: () => createElement(Areas),
  play: async (ctx: Ctx) => {
    if (!window.matchMedia('(width >= 640px) and (width < 1024px)').matches) return;
    const content = owner(ctx).querySelector('main')!;
    const before = content.getBoundingClientRect();
    const icon = iconOf(ctx, 'inbox').left;
    await userEvent.click(one(ctx, 'toggle')!);
    await waitFor(() => expect(isOpen(ctx)).toBe(true));
    await expect(root(ctx).getAttribute('role'), 'it is the layer the phone opens').toBe('dialog');
    await expect(content.getBoundingClientRect().left, 'the content stays where it was').toBe(before.left);
    await expect(content.getBoundingClientRect().width).toBe(before.width);
    await expect(Math.abs(iconOf(ctx, 'inbox').left - icon), 'the icons keep their column').toBeLessThanOrEqual(1);
    await expect(one(ctx, 'toggle')!.hidden, 'one way to close it').toBe(true);
    await userEvent.click(one(ctx, 'close')!);
    await waitFor(() => expect(isOpen(ctx)).toBe(false));
    await waitFor(() => expect(owner(ctx).activeElement, 'focus returns to the control that opened it').toBe(one(ctx, 'toggle')));
  },
};

/** `layout=frame` on a desktop: the rail pushes, and its icons keep the collapsed rail's column. */
export const FrameDesktop = {
  args: {},
  render: () => createElement(Areas),
  play: async (ctx: Ctx) => {
    if (!window.matchMedia('(width >= 1024px)').matches) return;
    const icon = iconOf(ctx, 'inbox').left;
    await userEvent.click(one(ctx, 'toggle')!);
    await waitFor(() => expect(one(ctx, 'toggle')!.getAttribute('aria-expanded')).toBe('true'));
    await expect(isOpen(ctx), 'no layer over the content').toBe(false);
    await expect(Math.abs(iconOf(ctx, 'inbox').left - icon)).toBeLessThanOrEqual(1);
  },
};

/** The collapsed rail's current row: the bar stands in the rail's inset, so the icons keep one column. */
export const CollapsedCurrent = {
  args: {},
  render: () =>
    createElement(
      'div',
      { className: 'flex h-96' },
      createElement(SidebarMenu, {
        id: 'menu-collapsed-current',
        nodes: NODES,
        currentId: 'people',
        onNodeActivate,
        collapsed: true,
        'aria-label': 'Primary',
      }),
    ),
  play: async (ctx: Ctx) => {
    if (root(ctx).getClientRects().length === 0) return;
    const current = control(ctx, 'people')!.getBoundingClientRect();
    const other = control(ctx, 'work')!.getBoundingClientRect();
    await expect(Math.abs(current.left - other.left), 'the current icon keeps its column').toBeLessThanOrEqual(1);
    await expect(Math.abs(current.width - other.width)).toBeLessThanOrEqual(1);
    const bar = owner(ctx).querySelector('[data-node="people"]')!.getBoundingClientRect();
    await expect(current.left - bar.left, 'the bar has room beside the row').toBeGreaterThan(3);
    await expect(one(ctx, 'footer')!.getClientRects().length, 'no footer, no empty strip').toBe(0);
  },
};

/**
 * The page a hover-expanding frame rail sits on: a removable instance (for the persistence remount)
 * and a content area whose box must never move while the overlay is open.
 *
 * @param props - Frame options.
 * @returns Frame page element.
 */
function HoverFrame({ id, lockedClosed }: { id: string; lockedClosed?: boolean }): ReactNode {
  const [open, setOpen] = useState(false);
  const [instance, setInstance] = useState(0);
  return createElement(
    'div',
    { className: 'flex h-96 flex-col' },
    createElement(
      'header',
      {
        className:
          'flex min-h-[var(--component-header-height)] items-center gap-2 border-b-[length:var(--border-width-hairline)] border-border-default px-4',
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
      createElement(
        'button',
        {
          type: 'button',
          'data-demo': 'remount',
          onClick: () => setInstance((v) => v + 1),
          className:
            'min-h-[var(--component-field-height)] rounded-md border-[length:var(--border-width-hairline)] border-border-strong px-3 text-body text-text-body ' +
            'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring',
        },
        'Remount',
      ),
    ),
    createElement(
      'div',
      { className: 'relative flex min-h-0 flex-1' },
      createElement(SidebarMenu, {
        key: instance,
        id,
        layout: 'frame',
        hoverExpand: true,
        lockable: true,
        locked: lockedClosed ? 'closed' : undefined,
        collapsed: true,
        nodes: NODES,
        currentId: 'inbox',
        onNodeActivate,
        open,
        onOpenChange: setOpen,
        'aria-label': 'Primary',
      }),
      createElement('main', { className: 'min-w-0 flex-1 p-6 text-body text-text-body' }, 'Content beside the rail.'),
    ),
  );
}

const HOVER_IDS = ['menu-hover-expand', 'menu-hover-lock', 'menu-hover-mobile', 'menu-hover-locked-closed'];
for (const id of HOVER_IDS) {
  try {
    localStorage.removeItem(`ui:sidebar-menu:locked:${id}`);
    localStorage.removeItem(`ui:sidebar-menu:collapsed:${id}`);
  } catch {
    /* storage blocked */
  }
}
/**
 * Clear a hover frame's persisted lock and collapsed keys.
 *
 * @param id - Sidebar menu identifier.
 */
const clearHoverStorage = (id: string): void => {
  try {
    localStorage.removeItem(`ui:sidebar-menu:locked:${id}`);
    localStorage.removeItem(`ui:sidebar-menu:collapsed:${id}`);
  } catch {
    /* storage blocked */
  }
};

/** Hover/focus expands the collapsed frame rail as an overlay; leave/blur collapses it; no content shift. */
export const HoverExpand = {
  args: {},
  render: () => createElement(HoverFrame, { id: 'menu-hover-expand' }),
  play: async (ctx: Ctx) => {
    if (!window.matchMedia('(width >= 1024px)').matches) return;
    clearHoverStorage('menu-hover-expand');
    const rail = root(ctx);
    const content = owner(ctx).querySelector('main') as HTMLElement;
    await motionSettled(ctx);
    const before = content.getBoundingClientRect();
    await expect(statesOf(rail), 'the resting rail is collapsed').toContain('collapsed');
    anchored(rail.getBoundingClientRect().width, 'component-sidebar-size-collapsed', 1, { ...ctx, label: 'the resting rail width' });
    await expect(one(ctx, 'lock'), 'the lock is absent on the collapsed rail').toBeNull();
    const tokens = rail.className.split(/\s+/);
    await expect(tokens, 'the hover transition is motion-safe').toContain('motion-safe:transition-[transform,width]');
    await expect(tokens, 'never an unconditional width transition').not.toContain('transition-[transform,width]');

    await userEvent.hover(rail);
    await waitFor(() => expect(statesOf(rail), 'pointer hover expands the rail').toContain('expanded'));
    await motionSettled(ctx);
    anchored(rail.getBoundingClientRect().width, 'component-sidebar-size-expanded', 1, { ...ctx, label: 'the hover-expanded rail width' });
    await expect(one(ctx, 'toggle')!.getAttribute('aria-expanded'), 'the rail reports itself expanded').toBe('true');
    await expect(one(ctx, 'lock'), 'the lock is revealed in the hover-expanded header').not.toBeNull();
    await expect(one(ctx, 'lock')!.getAttribute('aria-pressed')).toBe('false');
    const spacer = one(ctx, 'hover-spacer');
    await expect(spacer, 'the inert spacer holds the collapsed column').not.toBeNull();
    anchored(spacer!.getBoundingClientRect().width, 'component-sidebar-size-collapsed', 1, {
      ...ctx,
      label: 'the spacer width',
    });
    await expect(content.getBoundingClientRect().left, 'the content beside the rail never shifts').toBe(before.left);
    await expect(content.getBoundingClientRect().width).toBe(before.width);

    await userEvent.unhover(rail);
    await waitFor(() => expect(statesOf(rail), 'pointer leave collapses it again').toContain('collapsed'));
    await motionSettled(ctx);
    anchored(rail.getBoundingClientRect().width, 'component-sidebar-size-collapsed', 1, { ...ctx, label: 'the collapsed rail width' });
    await expect(one(ctx, 'hover-spacer'), 'the spacer leaves with the overlay').toBeNull();
    await expect(one(ctx, 'lock'), 'the lock returns to absent').toBeNull();
    await expect(content.getBoundingClientRect().left, 'the content stayed put through the whole cycle').toBe(before.left);
    await expect(content.getBoundingClientRect().width).toBe(before.width);

    // Focus within expands before use; blur elsewhere collapses.
    const row = control(ctx, 'inbox')!;
    row.focus();
    await waitFor(() => expect(statesOf(rail), 'focus within expands the rail').toContain('expanded'));
    await expect(one(ctx, 'toggle')!.getAttribute('aria-expanded')).toBe('true');
    await expect(one(ctx, 'lock')).not.toBeNull();
    const remount = owner(ctx).querySelector('[data-demo="remount"]') as HTMLButtonElement;
    remount.focus();
    await waitFor(() => expect(statesOf(rail), 'blur out of the rail collapses it').toContain('collapsed'));
    await expect(one(ctx, 'lock')).toBeNull();
    clearHoverStorage('menu-hover-expand');
  },
};

/** Lock pins the hover-expanded rail open, survives a remount, and releases back to auto-collapse. */
export const HoverExpandLock = {
  args: {},
  render: () => createElement(HoverFrame, { id: 'menu-hover-lock' }),
  play: async (ctx: Ctx) => {
    if (!window.matchMedia('(width >= 1024px)').matches) return;
    clearHoverStorage('menu-hover-lock');
    let rail = root(ctx);
    await userEvent.hover(rail);
    await waitFor(() => expect(statesOf(rail)).toContain('expanded'));
    const lockButton = one(ctx, 'lock')!;
    await expect(lockButton.getAttribute('aria-pressed')).toBe('false');
    await userEvent.click(lockButton);
    await waitFor(() => expect(statesOf(rail), 'the lock pins the rail open').toContain('locked-open'));
    await expect(statesOf(rail)).toContain('expanded');
    await expect(one(ctx, 'lock')!.getAttribute('aria-pressed')).toBe('true');
    await expect(
      JSON.parse(stored('ui:sidebar-menu:locked:menu-hover-lock') ?? 'null'),
      'the pin is persisted under the lock key',
    ).toBe('open');
    await userEvent.unhover(rail);
    await motionSettled(ctx);
    await expect(statesOf(rail), 'it stays expanded without hover once pinned').toContain('expanded');
    anchored(rail.getBoundingClientRect().width, 'component-sidebar-size-expanded', 1, { ...ctx, label: 'the pinned rail width' });

    const remount = owner(ctx).querySelector('[data-demo="remount"]') as HTMLButtonElement;
    await userEvent.click(remount);
    await waitFor(() => expect(statesOf(root(ctx)), 'a remount restores the persisted pin').toContain('locked-open'));
    rail = root(ctx);
    await expect(statesOf(rail)).toContain('expanded');
    await expect(one(ctx, 'lock')!.getAttribute('aria-pressed')).toBe('true');

    await userEvent.click(one(ctx, 'lock')!);
    await waitFor(() => expect(statesOf(rail), 'releasing the lock collapses back to the rail').toContain('collapsed'));
    await expect(statesOf(rail)).not.toContain('locked-open');
    await expect(JSON.parse(stored('ui:sidebar-menu:locked:menu-hover-lock') ?? 'null'), 'the lock is cleared in storage').toBeNull();
    await expect(one(ctx, 'lock'), 'the lock is absent from the collapsed rail again').toBeNull();
    clearHoverStorage('menu-hover-lock');
  },
};

/** A closed pin is unchanged: hover never expands it, and the lock stays visible for release. */
export const HoverExpandLockedClosed = {
  args: {},
  render: () => createElement(HoverFrame, { id: 'menu-hover-locked-closed', lockedClosed: true }),
  play: async (ctx: Ctx) => {
    if (!window.matchMedia('(width >= 1024px)').matches) return;
    clearHoverStorage('menu-hover-locked-closed');
    const rail = root(ctx);
    await expect(statesOf(rail)).toContain('locked-closed');
    await expect(statesOf(rail)).toContain('collapsed');
    await expect(one(ctx, 'lock'), 'the closed pin is always releasable').not.toBeNull();
    await userEvent.hover(rail);
    await motionSettled(ctx);
    await expect(statesOf(rail), 'a closed pin never hover-expands').toContain('collapsed');
    await expect(statesOf(rail)).not.toContain('expanded');
    await userEvent.unhover(rail);
    clearHoverStorage('menu-hover-locked-closed');
  },
};

/** Below lg the rail keeps the frame's mobile behavior: hover changes nothing and the toggle opens the drawer. */
export const HoverExpandMobile = {
  args: {},
  globals: { viewport: { value: 'tablet768', isRotated: false } },
  render: () => createElement(HoverFrame, { id: 'menu-hover-mobile' }),
  play: async (ctx: Ctx) => {
    if (!window.matchMedia('(width >= 640px) and (width < 1024px)').matches) return;
    const rail = root(ctx);
    await userEvent.hover(rail);
    await motionSettled(ctx);
    await expect(statesOf(rail), 'hover never expands the mobile/tablet rail').toContain('collapsed');
    await expect(isOpen(ctx), 'hover never opens the drawer').toBe(false);
    await expect(one(ctx, 'lock'), 'the collapsed frame rail still hides the lock').toBeNull();
    await userEvent.click(one(ctx, 'toggle')!);
    await waitFor(() => expect(isOpen(ctx), 'the toggle still opens the drawer').toBe(true));
    await expect(rail.getAttribute('role'), 'the drawer is the modal layer').toBe('dialog');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(isOpen(ctx)).toBe(false));
  },
};
