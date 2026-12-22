/** Menu bar core holding which panel is open plus item states and trigger attributes. */
import { CONTRACT_VERSION, step, type Attrs, type Core, type Emit } from '../_kit/core';
import type { StackAction } from '../_shared/overlay-stack/core';
import { isPhone } from '../_shared/phone-sheet/core';
import { drill, menuPath, type MenuItem } from '../menu/core';

const MESSAGES = {"more": "More", "back": "Back to {parent}"} as const;

/** The bar declares no panel parts: each open panel is a Section 13 menu; this core holds which one is open. */
export interface MenuBarItem extends MenuItem { id: string }
export interface MenuBarProps {
  /** Layer id prefix in the app-wide overlay stack; a panel's layer id is `${id}:${item id}`. */
  id: string;
  items: readonly MenuBarItem[];
  placement?: 'top' | 'bottom' | null;
  /** Controlled when not undefined: it wins over the core's own `open`. */
  open?: string | null;
  currentHref?: string | null;
  viewportWidth: number;
  /** breakpoint.sm in px. */
  breakpointPx: number;
}
/** path = the phone drill-down inside the open panel (indexes into its submenus). */
export interface MenuBarState { open: string | null; focus: number; path: readonly number[] }
export type MenuBarAction =
  | { type: 'focus'; index: number } | { type: 'toggle'; index: number } | { type: 'close' }
  | { type: 'drill'; index: number } | { type: 'back' };

/**
 * Return whether the item's own href matches the current route.
 * @param item - Menu item to test.
 * @param href - Current route href, if any.
 * @returns True when the item is current.
 */
export const isCurrent = (item: MenuItem, href: string | null | undefined) => Boolean(href && item.href === href);
/**
 * Return whether the item or any descendant matches the current route.
 * @param item - Menu item to test.
 * @param href - Current route href, if any.
 * @returns True when a descendant is current.
 */
export const containsCurrent = (item: MenuItem, href: string | null | undefined): boolean =>
  Boolean(href && item.submenu?.some((c) => isCurrent(c, href) || containsCurrent(c, href)));
/**
 * Compute the current-route states of one item.
 * @param item - Menu item whose states are resolved.
 * @param href - Current route href, if any.
 * @returns State tokens for the route itself or its ancestors.
 */
export const itemStates = (item: MenuItem, href: string | null | undefined): string[] =>
  isCurrent(item, href) ? ['current'] : containsCurrent(item, href) ? ['contains-current'] : [];
/**
 * Resolve where the panels open: a block-end bar opens upward.
 * @param placement - Declared bar placement.
 * @returns Panel placement token.
 */
export const panelPlacement = (placement: MenuBarProps['placement']) => (placement === 'bottom' ? 'top-start' : 'bottom-start');

/**
 * Return whether the item has any submenu entries.
 * @param it - Menu item to test.
 * @returns True when a submenu exists.
 */
const hasSub = (it: MenuItem | undefined) => Boolean(it?.submenu?.length);
/**
 * Resolve the effective open panel id from controlled props or state.
 * @param s - Current menu bar state.
 * @param p - Menu bar props.
 * @returns Open panel id, or null.
 */
const openOf = (s: MenuBarState, p: MenuBarProps) => (p.open !== undefined ? p.open : s.open);
/**
 * Return whether the viewport is in phone layout.
 * @param p - Menu bar props carrying viewport width.
 * @returns True for the phone layout.
 */
const phone = (p: MenuBarProps) => isPhone(p.viewportWidth, p.breakpointPx);
/**
 * Wrap an overlay stack action as an emitted layer event.
 * @param payload - Stack action to emit.
 * @returns Emitted layer event.
 */
const layer = (payload: StackAction): Emit => ({ name: '$layer', payload });
/**
 * Build the overlay layer id for one top-level item.
 * @param p - Menu bar props carrying the id prefix.
 * @param itemId - Id of the top-level item.
 * @returns Combined layer id.
 */
const layerId = (p: MenuBarProps, itemId: string) => `${p.id}:${itemId}`;

/**
 * Set the open panel and emit the matching layer and focus events.
 * @param s - Current menu bar state.
 * @param p - Menu bar props.
 * @param next - Next open panel id, or null to close.
 * @returns Next state and emitted events.
 */
function setOpen(s: MenuBarState, p: MenuBarProps, next: string | null) {
  const was = openOf(s, p);
  if (was === next) return step(s);
  const emit: Emit[] = [{ name: 'onOpenChange', payload: next }];
  if (was !== null) emit.push(layer({ type: 'close', id: layerId(p, was) }));
  if (next !== null) {
    // Non-modal, no scroll lock: the phone sheet carries no scrim, lock or focus trap.
    emit.push(layer({ type: 'open', entry: { id: layerId(p, next), kind: 'menu', modal: false, locksScroll: false, trigger: null, lastFocusId: null } }));
    emit.push({ name: '$focus', payload: 'first' });   // first link
  } else emit.push({ name: '$focus', payload: 'trigger' });
  return step({ ...s, open: next, path: [] }, ...emit);
}

/**
 * Compute per-trigger attributes of a top-level item.
 * @param s - Current menu bar state.
 * @param p - Menu bar props.
 * @param index - Index of the top-level item.
 * @returns Attribute map for the trigger.
 */
export function triggerAttrs(s: MenuBarState, p: MenuBarProps, index: number): Attrs {
  const it = p.items[index];
  if (!it) return {};
  const st = itemStates(it, p.currentHref);
  return {
    type: 'button',
    'aria-expanded': hasSub(it) ? String(openOf(s, p) === it.id) : undefined,
    'aria-haspopup': hasSub(it) ? 'menu' : undefined,
    'aria-current': st.includes('current') ? 'page' : undefined,
    'aria-disabled': it.disabled ? 'true' : undefined,
    'data-state': st.join(' ') || undefined,
  };
}

export const core: Core<MenuBarProps, MenuBarState, MenuBarAction> = {
  id: 'menu-bar', contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: () => ({ open: null, focus: -1, path: [] }),
  reduce(s, a, p) {
    switch (a.type) {
      case 'focus': return p.items[a.index] ? step({ ...s, focus: a.index }) : step(s);
      case 'toggle': {
        const it = p.items[a.index];
        if (!it || it.disabled) return step(s);
        // a submenu opens a panel and never navigates; only a leaf does
        if (!hasSub(it)) return step({ ...s, focus: a.index }, ...(it.href ? [{ name: '$navigate', payload: it.href }] : []));
        return setOpen({ ...s, focus: a.index }, p, openOf(s, p) === it.id ? null : it.id);
      }
      case 'close': return setOpen(s, p, null);
      case 'drill': {
        const open = p.items.find((x) => x.id === openOf(s, p));
        const sub = open ? drill(open.submenu ?? [], s.path)[a.index] : undefined;
        if (!hasSub(sub) || sub?.disabled) return step(s);
        // Drill replaces level; focus falls to body and leave-grace closes the menu.
        return step({ ...s, path: [...s.path, a.index] }, { name: '$focus', payload: 'first' });
      }
      case 'back': return s.path.length ? step({ ...s, path: s.path.slice(0, -1) }) : step(s);
    }
  },
  states(s, p) {
    const out = new Set<string>([openOf(s, p) !== null ? 'open' : 'closed']);
    const walk = (items: readonly MenuItem[]) => items.forEach((it) => { itemStates(it, p.currentHref).forEach((x) => out.add(x)); walk(it.submenu ?? []); });
    walk(p.items);
    const f = p.items[s.focus];
    if (f) out.add('active');
    if (f?.disabled) out.add('disabled');
    return [...out];
  },
  keyboard: {
    Enter: (s, p) => (p.items[s.focus] ? { type: 'toggle', index: s.focus } : null),
    Space: (s, p) => (p.items[s.focus] ? { type: 'toggle', index: s.focus } : null),
    // deepest first; with nothing open the key propagates to the host
    Escape: (s, p) => (openOf(s, p) === null ? null : s.path.length ? { type: 'back' } : { type: 'close' }),
  },
  attrs(s, p, env) {
    const open = p.items.find((x) => x.id === openOf(s, p));
    const trail = open ? [open, ...menuPath(open.submenu ?? [], s.path)] : [];
    const parent = trail.length > 1 ? trail[trail.length - 2] : undefined;
    return {
      root: { 'data-placement': p.placement ?? 'top', 'data-panel-placement': panelPlacement(p.placement), 'data-state': core.states(s, p).join(' ') },
      group: {},
      indicator: { 'aria-hidden': 'true' },
      overflow: { type: 'button', 'aria-haspopup': 'menu', 'aria-label': env.t('more') },
      ...(phone(p) && parent ? { back: { type: 'button', 'aria-label': env.t('back', { parent: parent.label }) } } : {}),
    };
  },
  persistKeys: () => [],
};
