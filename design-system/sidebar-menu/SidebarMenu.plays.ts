/** Play registry for SidebarMenu covering states, locks, activation and geometry. */
import { expect, userEvent } from 'storybook/test';
import { anchorPx, anchored, ownPart, revealed, motionSettled } from '../core/_kit/visual';
import { activated } from './SidebarMenu.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Return the document that owns the play canvas.
 * @param c - Play context containing the canvas element.
 * @returns Owner document.
 */
const owner = (c: Ctx) => c.canvasElement.ownerDocument;
/**
 * Return the window that owns the play canvas.
 * @param c - Play context containing the canvas element.
 * @returns Owner window.
 */
const view = (c: Ctx) => owner(c).defaultView as Window;
/**
 * Find the sidebar root element.
 * @param c - Play context containing the canvas element.
 * @returns Root element.
 */
const root = (c: Ctx) => owner(c).querySelector('[data-part="root"]') as HTMLElement;
/**
 * Find one part by name in the owner document.
 * @param c - Play context containing the canvas element.
 * @param name - Value of the data-part attribute to find.
 * @returns Matching element, or null when absent.
 */
const one = (c: Ctx, name: string) => owner(c).querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Find every part with a given name in the owner document.
 * @param c - Play context containing the canvas element.
 * @param name - Value of the data-part attribute to find.
 * @returns Matching element list.
 */
const all = (c: Ctx, name: string) => Array.from(owner(c).querySelectorAll(`[data-part="${name}"]`)) as Array<HTMLElement>;
/**
 * Find every named part belonging to the given component by nearest data-ui ancestor.
 * @param scope - Element subtree to search.
 * @param name - Value of the data-part attribute to find.
 * @param owner - Expected data-ui component id.
 * @returns Matching owned element list.
 */
const ownAll = (scope: HTMLElement, name: string, owner: string): Array<HTMLElement> =>
  Array.from(scope.querySelectorAll<HTMLElement>(`[data-part="${name}"]`)).filter(
    (el) => el.closest('[data-ui]')?.getAttribute('data-ui') === owner,
  );
/**
 * Find a sidebar item by node id.
 * @param c - Play context containing the canvas element.
 * @param node - Node id of the item.
 * @returns Matching item element, or null when absent.
 */
const item = (c: Ctx, node: string) => owner(c).querySelector(`[data-node="${node}"]`) as HTMLElement | null;
/**
 * Find an item's trigger or link control.
 * @param c - Play context containing the canvas element.
 * @param node - Node id of the item.
 * @returns Control element, or null when absent.
 */
const control = (c: Ctx, node: string) =>
  item(c, node)?.querySelector('[data-part="trigger"], [data-part="link"]') as HTMLElement | null;
/**
 * Split an element's data-state attribute into state tokens.
 * @param el - Element whose state is read, or null.
 * @returns List of state tokens.
 */
const statesOf = (el: HTMLElement | null) => (el?.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
/**
 * Find the group controlled by an item's trigger.
 * @param c - Play context containing the canvas element.
 * @param node - Node id of the item.
 * @returns Group element, or null when absent.
 */
const groupOf = (c: Ctx, node: string) => {
  const id = control(c, node)?.getAttribute('aria-controls');
  return id ? (owner(c).getElementById(id) as HTMLElement | null) : null;
};
/**
 * Read a persisted value from local storage.
 * @param key - Storage key to read.
 * @returns Stored string value, or null when absent or blocked.
 */
const stored = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
/**
 * Click an element while preventing its default navigation.
 * @param el - Element to click.
 * @returns Resolves when the action completes.
 */
const clickWithoutNavigating = async (el: HTMLElement) => {
  const stop = (event: Event) => event.preventDefault();
  el.addEventListener('click', stop, { capture: true });
  try {
    await userEvent.click(el);
  } finally {
    el.removeEventListener('click', stop, { capture: true });
  }
};

/**
 * Assert an element meets the component nav row height.
 * @param el - Element to measure.
 * @param ctx - Play context passed to the anchored helper.
 * @param label - Assertion label describing the row.
 * @returns The anchored assertion result.
 */
const rowFloor = (el: HTMLElement, ctx: Ctx, label: string) =>
  anchored(el.getBoundingClientRect().height, 'component-nav-row-height', 1, { ...ctx, label });

/**
 * Return whether the bare rail is laid out at the current viewport width.
 * @param ctx - Play context containing the canvas element.
 * @returns True when the rail is on screen.
 */
const onScreen = (ctx: Ctx): boolean => {
  const rail = root(ctx);
  return !!rail && rail.getClientRects().length > 0 && rail.getBoundingClientRect().width > 0;
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting rail: named landmark, a closed disclosure, the accordion, and three keys with one writer. */
  Default: async (ctx) => {
    if (!onScreen(ctx)) return;
    const rail = root(ctx);
    await expect(rail.tagName.toLowerCase(), 'the rail is a navigation landmark').toBe('nav');
    await expect(rail.getAttribute('aria-label'), 'an unnamed menu nav is a FAIL').toBe('Primary');
    const parent = control(ctx, 'work')!;
    await expect(parent.tagName.toLowerCase(), 'a parent row is ONE target, and it is a button').toBe('button');
    await expect(parent.getAttribute('aria-expanded'), 'the open set is never seeded').toBe('false');
    await expect(groupOf(ctx, 'work')!.hidden, 'a closed child list is present and hidden').toBe(true);
    await motionSettled(ctx);
    await expect(revealed(parent).revealed, revealed(parent).why).toBe(true);
    rowFloor(parent, ctx, 'the parent row');

    // A parent row toggles and NEVER navigates.
    const url = view(ctx).location.href;
    await userEvent.click(parent);
    await expect(parent.getAttribute('aria-expanded'), 'Enter/click opens the disclosure').toBe('true');
    await expect(groupOf(ctx, 'work')!.hidden).toBe(false);
    await expect(view(ctx).location.href, 'a parent row never changes the URL').toBe(url);

    // The accordion is per level: opening a sibling closes the one that was open.
    await userEvent.click(control(ctx, 'people')!);
    await expect(control(ctx, 'work')!.getAttribute('aria-expanded'), 'one open node per level').toBe('false');
    await expect(JSON.parse(stored('ui:sidebar-menu:open:menu-default') ?? 'null'), 'the open set persists under its OWN key').toEqual({
      v: 1,
      open: ['people'],
    });

    // Escape walks up one level and returns focus to that node's disclosure.
    await userEvent.keyboard('{Escape}');
    await expect(control(ctx, 'people')!.getAttribute('aria-expanded'), 'Escape closes the deepest open node').toBe('false');
    await expect(owner(ctx).activeElement, 'focus returns to the disclosure that owned it').toBe(control(ctx, 'people'));

    // The collapse control: a button at the touch floor, writing its own key.
    const toggle = one(ctx, 'toggle')!;
    rowFloor(toggle, ctx, 'the collapse toggle');
    await userEvent.click(control(ctx, 'people')!);
    await userEvent.click(toggle);
    await expect(statesOf(rail), 'the rail is collapsed').toContain('collapsed');
    await expect(JSON.parse(stored('ui:sidebar-menu:collapsed:menu-default') ?? 'null'), 'fold persists under its own key').toBe(true);
    await expect(owner(ctx).activeElement, 'collapsing with focus in a row never leaves focus on body').not.toBe(owner(ctx).body);

    // Put the story's frame back for the next run.
    await userEvent.click(toggle);
    await expect(statesOf(rail)).toContain('expanded');
    try {
      localStorage.removeItem('ui:sidebar-menu:collapsed:menu-default');
      localStorage.removeItem('ui:sidebar-menu:open:menu-default');
    } catch {
      /* storage blocked */
    }
  },

  /** The controlled open set: exactly the ids given -- one per level, at every depth. */
  Expanded: async (ctx) => {
    if (!onScreen(ctx)) return;
    const rail = root(ctx);
    await expect(statesOf(rail), 'the open set is on the rail').toContain('expanded');
    await expect(control(ctx, 'work')!.getAttribute('aria-expanded'), 'the id in openNodes is expanded').toBe('true');
    await expect(groupOf(ctx, 'work')!.hidden, 'and its group is what renders').toBe(false);
    await expect(control(ctx, 'projects')!.getAttribute('aria-expanded'), 'a branch it did not name stays closed').toBe('false');
    const opened = all(ctx, 'trigger').filter((t) => t.getAttribute('aria-expanded') === 'true');
    await expect(opened.length, 'the controlled set holds ONE id per level, never more').toBe(1);
    // A closed branch stays in the DOM hidden; assert on the list, not absence.
    await expect(groupOf(ctx, 'projects')!.hidden, 'a closed branch keeps its rows out of the frame').toBe(true);
    await expect(control(ctx, 'atlas')!.closest('[hidden]'), 'and out of the accessibility tree').not.toBeNull();
    // Controlled: the press is reported; only the page moves the open set.
    await userEvent.click(control(ctx, 'projects')!);
    await expect(control(ctx, 'projects')!.getAttribute('aria-expanded'), 'a controlled set ignores the press it was told about').toBe('false');
  },

  /** The collapsed rail: icons only, the rail token's width, no sideways scroll, and every name surviving. */
  Collapsed: async (ctx) => {
    if (!onScreen(ctx)) return;
    const rail = root(ctx);
    await expect(statesOf(rail), 'the collapsed state is on the rail').toContain('collapsed');
    await motionSettled(ctx);
    anchored(rail.getBoundingClientRect().width, 'component-sidebar-size-collapsed', 1, { ...ctx, label: 'the collapsed rail width' });
    const sideways = rail.scrollWidth - rail.clientWidth;
    await expect(sideways, 'the rail never scrolls horizontally').toBeLessThanOrEqual(1);
    // Count only the rail's own labels: composed Buttons add labels of their own.
    const labels = ownAll(rail, 'label', 'sidebar-menu');
    await expect(labels.length, 'every row keeps its label element').toBeGreaterThan(2);
    const first = ownPart(rail, 'label', 'sidebar-menu') as HTMLElement;
    await expect(first.textContent, 'the label is hidden, never removed').toBe('Inbox');
    await expect(getComputedStyle(first).position, 'hidden means out of the layout, still in the tree').toBe('absolute');
    // Tooltip is a layer outside the clipping rail, not an in-flow child.
    await expect(all(ctx, 'tooltip').length, 'no tooltip is painted at rest').toBe(0);
    await userEvent.hover(control(ctx, 'inbox')!);
    const tip = one(ctx, 'tooltip');
    await expect(tip, 'hovering a rail row paints its name').not.toBeNull();
    await expect(tip!.textContent, 'a tooltip is whole, never truncated').toBe('Inbox');
    const tipBox = tip!.getBoundingClientRect();
    await expect(revealed(tip!).revealed, 'the tooltip has a visible box').toBe(true);
    // Only a layer outside the clipping rail can paint past it.
    await expect(tip!.closest('[data-part="root"]'), 'the tooltip is a LAYER, never a child of the clipping rail').toBeNull();
    const railEdge = rail.getBoundingClientRect().right + anchorPx(ctx, 'component-nav-panel-offset');
    anchored(tipBox.right, railEdge, tipBox.right - railEdge, { ...ctx, label: 'and it reaches past the rail it is naming' });
    await expect(one(ctx, 'lock'), 'the lock is ABSENT from the DOM in the collapsed rail').toBeNull();
    await expect(one(ctx, 'toggle'), 'the toggle that un-collapses it is still there').not.toBeNull();
  },

  /** The drawer: full height, scroll locked, focus inside, and the parts a page needs to close it. */
  Open: async (ctx) => {
    const rail = root(ctx);
    await expect(statesOf(rail), 'the drawer state is on the root').toContain('open');
    await expect(getComputedStyle(rail).position, 'the drawer is a layer, not a column').toBe('fixed');
    await expect(getComputedStyle(rail).insetInlineStart, 'side=left docks the start edge').toBe('0px');
    await expect(owner(ctx).body.style.overflow, 'the page behind a drawer cannot scroll').toBe('hidden');
    await expect(owner(ctx).activeElement?.closest('[data-part="root"]'), 'focus moves inside').not.toBeNull();
    await expect(one(ctx, 'scrim')!.hidden, 'the outside-click layer is live').toBe(false);
    await expect(one(ctx, 'close')!.hidden, 'the close control is live').toBe(false);
    rowFloor(one(ctx, 'close')!, ctx, 'the close control');
    rowFloor(one(ctx, 'lock')!, ctx, 'the lock control');
    await expect(one(ctx, 'toggle')!.hidden, 'a drawer closes, it does not collapse').toBe(true);
    // Close and lock controls share the row token height; compare elements.
    anchored(one(ctx, 'close')!.getBoundingClientRect().height, 'canvas', 1, {
      ...ctx,
      canvas: one(ctx, 'lock')!.getBoundingClientRect().height,
      label: 'the close control against the lock control',
    });
  },

  /** The closed frame: a rail, a page that scrolls, and no layer over it. */
  Closed: async (ctx) => {
    const rail = root(ctx);
    await expect(statesOf(rail), 'the closed state is on the root').toContain('closed');
    await expect(statesOf(rail), 'a closed menu is not open').not.toContain('open');
    await expect(one(ctx, 'scrim')!.hidden, 'no outside-click layer while the rail is a rail').toBe(true);
    await expect(one(ctx, 'close')!.hidden).toBe(true);
    await expect(owner(ctx).body.style.overflow, 'the page is never left locked').toBe('');
    await expect(getComputedStyle(rail).position, 'the rail is in flow').toBe('relative');
  },

  /** The current route: one link, one ancestor trail, and an open set that is still NOT seeded. */
  Current: async (ctx) => {
    if (!onScreen(ctx)) return;
    const doc = owner(ctx);
    const current = doc.querySelectorAll('[aria-current="page"]');
    await expect(current.length, 'one current leaf, never two').toBe(1);
    await expect(current[0]!.textContent, 'the current leaf is the route the page is on').toContain('Website Redesign');
    await expect(control(ctx, 'work')!.getAttribute('aria-expanded'), 'a deep route opens nothing').toBe('false');
    await expect(groupOf(ctx, 'work')!.hidden, 'the ancestors are marked, never auto-opened').toBe(true);
    await expect(statesOf(item(ctx, 'atlas')), 'the current row states it, not only tints it').toContain('current');
    await motionSettled(ctx);
    const bar = parseFloat(getComputedStyle(item(ctx, 'atlas')!).borderInlineStartWidth);
    anchored(bar, 'component-nav-row-current-bar', 1, { ...ctx, label: 'the current-row bar' });
    await expect(parseFloat(getComputedStyle(control(ctx, 'atlas')!).fontWeight), 'the current row is weighted, not only coloured').toBeGreaterThan(400);
  },

  /** The ancestor of the current leaf: a dot plus a description that names the destination. */
  ContainsCurrent: async (ctx) => {
    if (!onScreen(ctx)) return;
    await expect(statesOf(item(ctx, 'work')), 'the ancestor carries the signal').toContain('contains-current');
    await expect(statesOf(item(ctx, 'atlas')), 'the leaf itself is the current one, not a container').not.toContain('contains-current');
    const trigger = control(ctx, 'work')!;
    const describedBy = trigger.getAttribute('aria-describedby');
    await expect(describedBy, 'the disclosure button is described').not.toBeNull();
    const description = owner(ctx).getElementById(describedBy!)!;
    await expect(description.textContent, 'the description names the destination').toBe('Website Redesign');
    // Use the row's own indicator scoped by data-ui, not the Button's slot.
    const indicator = ownPart(trigger, 'indicator', 'sidebar-menu');
    await expect(indicator, 'the ancestor carries an indicator').not.toBeNull();
    await expect(indicator!.getAttribute('aria-hidden'), 'the dot is decoration, the description is the statement').toBe('true');
  },

  /** The lock at `closed`: the pin overrides the collapse, and only the pin's OWN key records it. */
  LockedClosed: async (ctx) => {
    if (!onScreen(ctx)) return;
    const rail = root(ctx);
    await expect(statesOf(rail), 'the lock states its position on the rail').toContain('locked-closed');
    await expect(statesOf(rail), 'the pin collapses the rail by itself').toContain('collapsed');
    await motionSettled(ctx);
    anchored(rail.getBoundingClientRect().width, 'component-sidebar-size-collapsed', 1, {
      ...ctx,
      label: 'the pinned rail width',
    });
    await expect(one(ctx, 'lock'), 'the header renders so the lock is always releasable').not.toBeNull();
    await expect(one(ctx, 'toggle')!.getAttribute('aria-expanded'), 'the rail reports itself closed').toBe('false');
    await expect(JSON.parse(stored('ui:sidebar-menu:locked:menu-locked-closed') ?? '"missing"'), 'the pin is persisted under its own key').toBe('closed');
    await expect(stored('ui:sidebar-menu:collapsed:menu-locked-closed'), 'the lock NEVER writes the collapsed key').toBeNull();
    await userEvent.click(one(ctx, 'lock')!);
    await expect(stored('ui:sidebar-menu:collapsed:menu-locked-closed'), 'and releasing it still writes no other key').toBeNull();
    await expect(statesOf(rail), 'the controlled pin is the page’s to move, not the press’s').toContain('locked-closed');
  },

  /** The lock at `open`: the stored path is restored, and only because the lock gates it. */
  LockedOpen: async (ctx) => {
    if (!onScreen(ctx)) return;
    const rail = root(ctx);
    await expect(statesOf(rail), 'the lock states its position').toContain('locked-open');
    await expect(statesOf(rail), 'the pin overrides collapsed: true').not.toContain('collapsed');
    await motionSettled(ctx);
    anchored(rail.getBoundingClientRect().width, 'component-sidebar-size-expanded', 1, { ...ctx, label: 'the locked rail width' });
    await expect(control(ctx, 'work')!.getAttribute('aria-expanded'), 'the stored path is restored').toBe('true');
    await expect(control(ctx, 'projects')!.getAttribute('aria-expanded'), 'the whole chain is restored').toBe('true');
    await expect(groupOf(ctx, 'projects')!.hidden, 'and it renders expanded').toBe(false);
    await expect(one(ctx, 'lock'), 'the lock is releasable').not.toBeNull();
  },

  /** A disabled node is present, named, and inert -- and activating it changes nothing. */
  Disabled: async (ctx) => {
    if (!onScreen(ctx)) return;
    await expect(statesOf(item(ctx, 'reports')), 'the disabled state is on the row').toContain('disabled');
    const link = control(ctx, 'reports')!;
    await expect(link.getAttribute('aria-disabled')).toBe('true');
    await expect(link.tabIndex, 'a disabled row is out of the tab order').toBe(-1);
    const url = view(ctx).location.href;
    await clickWithoutNavigating(link);
    await expect(view(ctx).location.href, 'a disabled leaf never navigates').toBe(url);
    const child = control(ctx, 'tasks')!;
    await expect(child.getAttribute('aria-disabled'), 'a disabled row states it, whatever element it is').toBe('true');
    await expect(child.tabIndex, 'and is out of the tab order').toBe(-1);
    rowFloor(control(ctx, 'inbox')!, ctx, 'an enabled sibling');
  },

  /** The pointer-held row: no arg can express it, so the story is the gesture. */
  Active: async (ctx) => {
    if (!onScreen(ctx)) return;
    const target = control(ctx, 'inbox')!;
    await userEvent.pointer([{ target, keys: '[MouseLeft>]' }]);
    await expect(statesOf(item(ctx, 'inbox')), 'a held pointer marks the row').toContain('active');
    await expect(statesOf(item(ctx, 'settings')), 'and only the row that was pressed').not.toContain('active');
    await userEvent.pointer([{ target, keys: '[/MouseLeft]' }]);
  },

  /** A branch whose children have not arrived: the skeleton at the real row geometry, no live region. */
  Loading: async (ctx) => {
    await expect(statesOf(root(ctx)), 'the loading state is on the rail').toContain('loading');
    const skeleton = one(ctx, 'skeleton')!;
    await expect(skeleton.hidden, 'the skeleton is what renders').toBe(false);
    await expect(skeleton.getAttribute('aria-busy'), 'the panel announces that it is busy').toBe('true');
    await expect(root(ctx).querySelector('[aria-live]'), 'no live region: the state is present when it opens').toBeNull();
    await expect(one(ctx, 'empty')!.hidden, 'an unloaded branch is not an empty one').toBe(true);
  },

  /** No items at all: the empty part, and no group pretending to hold rows. */
  Empty: async (ctx) => {
    await expect(statesOf(root(ctx)), 'the empty state is on the rail').toContain('empty');
    const empty = one(ctx, 'empty')!;
    await expect(empty.hidden, 'the empty part renders').toBe(false);
    await expect(empty.textContent, 'the message is a catalogue string').toContain('No items');
    await expect(all(ctx, 'group').length, 'no group is drawn for no rows').toBe(0);
    await expect(one(ctx, 'skeleton')!.hidden).toBe(true);
  },

  /** A BRANCH the host names as current: the mark follows the host, never the route, and the toggle is
   *  unchanged -- the same frame the rail was already on still resolves to a leaf. */
  CurrentBranch: async (ctx) => {
    if (!onScreen(ctx)) return;
    activated.length = 0;
    const doc = owner(ctx);
    // Fixture routes a leaf while host names a branch; without currentId it fails.
    const marked = doc.querySelectorAll('[aria-current="page"]');
    await expect(marked.length, 'exactly one row is current').toBe(1);
    await expect(
      marked[0]!.closest('[data-node]')?.getAttribute('data-node'),
      'and it is the node the host named, not the leaf the route resolves to',
    ).toBe('work');
    await expect(statesOf(item(ctx, 'work')), 'the branch row STATES it, not only tints it').toContain('current');
    // The mark agrees with every other current row in the library: a bar and a weight.
    await motionSettled(ctx);
    anchored(parseFloat(getComputedStyle(item(ctx, 'work')!).borderInlineStartWidth), 'component-nav-row-current-bar', 1, {
      ...ctx,
      label: 'the current branch row bar',
    });
    await expect(
      parseFloat(getComputedStyle(control(ctx, 'work')!).fontWeight),
      'the branch row is weighted, exactly as a current leaf is',
    ).toBeGreaterThan(400);
    await expect(control(ctx, 'atlas')!.getAttribute('aria-current'), 'the route leaf is NOT also current').toBeNull();
    // The toggle is untouched by the new prop.
    await userEvent.click(control(ctx, 'work')!);
    await expect(control(ctx, 'work')!.getAttribute('aria-expanded'), 'a marked branch still toggles its group').toBe('true');
    await expect(activated, 'and activation reports which folder the reader chose').toEqual(['work']);
  },

  /** A host that owns activation: a leaf reports instead of navigating, and a branch does both. */
  NodeActivate: async (ctx) => {
    if (!onScreen(ctx)) return;
    activated.length = 0;
    const leaf = control(ctx, 'inbox')!;
    // The host callback removes navigation and leaves the act with the callback.
    await expect(leaf.tagName, 'a host that owns activation does not get a link to navigate with').toBe('BUTTON');
    await expect(leaf.hasAttribute('href'), 'and the row carries no href at all').toBe(false);
    const url = view(ctx).location.href;
    await userEvent.click(leaf);
    await expect(view(ctx).location.href, 'the page never moves').toBe(url);
    await expect(activated, 'the act reached the callback with the node id').toEqual(['inbox']);
    // A branch toggles and reports; the toggle is unchanged, the report is new.
    await userEvent.click(control(ctx, 'work')!);
    await expect(control(ctx, 'work')!.getAttribute('aria-expanded'), 'the branch still opens its group').toBe('true');
    await expect(activated, 'and reports the folder on the same signal').toEqual(['inbox', 'work']);
  },

  /** Geometry: the rail and its parts agree on one scale, one source. */
  Geometry: async (ctx) => {
    if (!onScreen(ctx)) return;
    const rail = root(ctx);
    await motionSettled(ctx);
    anchored(rail.getBoundingClientRect().width, 'component-sidebar-size-expanded', 1, { ...ctx, label: 'the expanded rail width' });
    const header = one(ctx, 'header')!;
    anchored(header.getBoundingClientRect().width, 'canvas', 1, {
      ...ctx,
      canvas: rail.clientWidth,
      label: 'the header against the rail it spans',
    });
    rowFloor(control(ctx, 'inbox')!, ctx, 'a level-1 row');
    const icon = all(ctx, 'icon')[0] as HTMLElement;
    anchored(icon.getBoundingClientRect().width, 'icon-size-md', 1, { ...ctx, label: 'the row icon slot' });
  },
};
