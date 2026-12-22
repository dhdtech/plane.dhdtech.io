/**
 * Menu core: open/close, submenu drill-down, keyboard roving and layer lifecycle.
 */
import { CONTRACT_VERSION, step, type Attrs, type Core, type Env } from '../_kit/core';
import type { LayerEntry, StackAction } from '../_shared/overlay-stack/core';
import { isPhone } from '../_shared/phone-sheet/core';

const MESSAGES = {"back": "Back", "options": "Options"} as const;

export interface MenuItem { id?: string; label: string; icon?: string | null; href?: string | null; shortcut?: string | null; disabled?: boolean; separator?: boolean; checked?: boolean; submenu?: readonly MenuItem[] }
export interface MenuProps {
  /** Layer id in the app-wide overlay stack. */
  id: string;
  items: readonly MenuItem[];
  /** Controlled: the binding dispatches `open` / `close` whenever it changes, mount included. */
  open: boolean;
  viewportWidth: number;
  /** breakpoint.sm in px. */
  breakpointPx: number;
}
/** path = indexes into nested submenus; active = index in the current level, -1 for none. */
export interface MenuState { open: boolean; path: readonly number[]; active: number }
export type MenuAction =
  | { type: 'open'; trigger?: LayerEntry['trigger'] } | { type: 'close' } | { type: 'move'; by: 1 | -1 } | { type: 'first' } | { type: 'last' }
  | { type: 'hover'; index: number } | { type: 'enter' } | { type: 'back' } | { type: 'activate' } | { type: 'escape' };

/**
 * Resolves the items at the current level for a drill-down path.
 *
 * @param items - The top-level menu items.
 * @param path - Indexes into nested submenus.
 * @returns The items of the current level.
 */
export const drill = (items: readonly MenuItem[], path: readonly number[]): readonly MenuItem[] =>
  path.reduce<readonly MenuItem[]>((level, i) => level[i]?.submenu ?? [], items);
/**
 * The items opened along `path`, outermost first.
 *
 * @param items - The top-level menu items.
 * @param path - Indexes into nested submenus.
 * @returns The opened items, outermost first.
 */
export function menuPath(items: readonly MenuItem[], path: readonly number[]): MenuItem[] {
  const out: MenuItem[] = [];
  let level = items;
  for (const i of path) { const it = level[i]; if (!it) break; out.push(it); level = it.submenu ?? []; }
  return out;
}
/**
 * Reports whether an item can be focused and activated.
 *
 * @param it - The menu item to check.
 * @returns True for a selectable item.
 */
export const selectable = (it: MenuItem | undefined) => Boolean(it && !it.separator && !it.disabled);
/**
 * Reports whether an item opens a non-empty submenu.
 *
 * @param it - The menu item to check.
 * @returns True when the item has children.
 */
const hasSub = (it: MenuItem | undefined) => Boolean(it && !it.separator && !it.disabled && it.submenu && it.submenu.length);
/**
 * Moves the active index by one selectable step, wrapping around the level.
 *
 * @param level - The current menu level.
 * @param from - The starting index.
 * @param by - Step direction.
 * @returns The next selectable index.
 */
export function stepIndex(level: readonly MenuItem[], from: number, by: 1 | -1): number {
  const n = level.length;
  for (let i = 1; i <= n; i++) { const k = (((from + by * i) % n) + n) % n; if (selectable(level[k])) return k; }
  return from;
}
/**
 * Finds the first selectable index in a level.
 *
 * @param level - The current menu level.
 * @returns The index or -1 when none.
 */
export function firstSelectable(level: readonly MenuItem[]): number { return level.findIndex(selectable); }
/**
 * Finds the last selectable index in a level.
 *
 * @param level - The current menu level.
 * @returns The index or -1 when none.
 */
export function lastSelectable(level: readonly MenuItem[]): number {
  for (let i = level.length - 1; i >= 0; i--) if (selectable(level[i])) return i;
  return -1;
}

/**
 * Builds a layer stack action wrapper.
 *
 * @param payload - The stack action payload.
 * @returns The wrapped layer action.
 */
const layer = (payload: StackAction) => ({ name: '$layer', payload });
/**
 * Reports whether the menu renders in phone sheet mode.
 *
 * @param p - The menu props.
 * @returns True when the viewport is phone-sized.
 */
const phone = (p: MenuProps) => isPhone(p.viewportWidth, p.breakpointPx);
/**
 * Resolves the items at the state's current drill level.
 *
 * @param s - The menu state.
 * @param p - The menu props.
 * @returns The items of the current level.
 */
const level = (s: MenuState, p: MenuProps) => drill(p.items, s.path);
/**
 * Returns the item at the state's active index in the current level.
 *
 * @param s - The menu state.
 * @param p - The menu props.
 * @returns The active item, or undefined.
 */
const current = (s: MenuState, p: MenuProps) => level(s, p)[s.active];

/**
 * Closes the menu and emits the matching open-change and layer events.
 *
 * @param s - The menu state.
 * @param p - The menu props.
 * @returns The next state step.
 */
function close(s: MenuState, p: MenuProps) {
  return s.open ? step({ open: false, path: [], active: -1 }, { name: 'onOpenChange', payload: false }, layer({ type: 'close', id: p.id })) : step(s);
}
/**
 * Enters the active item's submenu when it has one.
 *
 * @param s - The menu state.
 * @param p - The menu props.
 * @returns The next state step.
 */
function enter(s: MenuState, p: MenuProps) {
  const it = current(s, p);
  if (!hasSub(it)) return step(s);
  return step({ ...s, path: [...s.path, s.active], active: firstSelectable(it?.submenu ?? []) });
}
/**
 * Steps back to the parent level of the current drill path.
 *
 * @param s - The menu state.
 * @returns The next state step.
 */
function back(s: MenuState) {
  if (!s.path.length) return step(s);
  return step({ ...s, path: s.path.slice(0, -1), active: s.path[s.path.length - 1] ?? -1 });
}

/**
 * Per-row attributes of an item (a many part) in the current level.
 *
 * @param s - The menu state.
 * @param p - The menu props.
 * @param env - The core environment.
 * @param index - The item index in the current level.
 * @returns The item attributes.
 */
export function itemAttrs(s: MenuState, p: MenuProps, env: Env, index: number): Attrs {
  const it = level(s, p)[index];
  if (!it || it.separator) return { role: 'separator' };
  return {
    id: `${env.baseId}-item-${[...s.path, index].join('-')}`,
    role: it.checked === undefined ? 'menuitem' : 'menuitemcheckbox',
    'aria-checked': it.checked === undefined ? undefined : String(it.checked),
    'aria-disabled': it.disabled ? 'true' : undefined,
    'aria-haspopup': it.submenu?.length ? 'menu' : undefined,
    'data-active': s.active === index ? '' : undefined,
  };
}

export const core: Core<MenuProps, MenuState, MenuAction> = {
  id: 'menu', contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: () => ({ open: false, path: [], active: -1 }),
  reduce(s, a, p) {
    switch (a.type) {
      case 'open': {
        if (s.open) return step(s);
        const entry: LayerEntry = { id: p.id, kind: 'menu', modal: false, locksScroll: phone(p), trigger: a.trigger ?? null, lastFocusId: null };
        return step({ open: true, path: [], active: firstSelectable(p.items) }, { name: 'onOpenChange', payload: true }, layer({ type: 'open', entry }));
      }
      case 'close': return close(s, p);
      case 'move': return step({ ...s, active: stepIndex(level(s, p), s.active, a.by) });
      case 'first': return step({ ...s, active: firstSelectable(level(s, p)) });
      case 'last': return step({ ...s, active: lastSelectable(level(s, p)) });
      case 'hover': { const it = level(s, p)[a.index]; return it && !it.separator ? step({ ...s, active: a.index }) : step(s); }
      case 'enter': return enter(s, p);
      case 'back': return back(s);
      case 'activate': {
        const it = current(s, p);
        // a disabled item never activates
        if (!selectable(it)) return step(s);
        if (hasSub(it)) return enter(s, p);
        const r = close(s, p);
        return step(r.state, { name: '$activate', payload: it }, ...r.emit);
      }
      // wide: one submenu level at a time; phone: the sheet closes the whole menu
      case 'escape': return !phone(p) && s.path.length ? back(s) : close(s, p);
    }
  },
  states(s, p) {
    if (!s.open) return ['closed'];
    const out = ['open'];
    const it = current(s, p);
    if (it) out.push('active');
    if (it?.disabled) out.push('disabled');
    if (level(s, p).some((x) => x.checked)) out.push('selected');
    return out;
  },
  keyboard: {
    ArrowDown: (s) => (s.open ? { type: 'move', by: 1 } : { type: 'open' }),
    ArrowUp: (s) => (s.open ? { type: 'move', by: -1 } : null),
    ArrowRight: (s) => (s.open ? { type: 'enter' } : null),
    ArrowLeft: (s) => (s.open && s.path.length ? { type: 'back' } : null),
    Enter: (s) => (s.open ? { type: 'activate' } : { type: 'open' }),
    Space: (s) => (s.open ? { type: 'activate' } : { type: 'open' }),
    Home: (s) => (s.open ? { type: 'first' } : null),
    End: (s) => (s.open ? { type: 'last' } : null),
    Escape: (s) => (s.open ? { type: 'escape' } : null),
  },
  attrs(s, p, env) {
    const panelId = `${env.baseId}-panel`;
    // The back row is described wherever a level has a parent to return to.
    const drilled = s.open && s.path.length > 0;
    return {
      root: { 'data-state': core.states(s, p).join(' ') },
      trigger: { type: 'button', 'aria-haspopup': 'menu', 'aria-expanded': s.open ? 'true' : 'false', 'aria-controls': panelId, 'aria-label': env.t('options') },
      panel: {
        id: panelId, role: 'menu', hidden: s.open ? undefined : true,
        'aria-activedescendant': s.open && s.active >= 0 ? `${env.baseId}-item-${[...s.path, s.active].join('-')}` : undefined,
        'data-sheet': phone(p) ? '' : undefined,
      },
      separator: { role: 'separator' },
      // the first row of a nested level steps back to its parent
      ...(drilled ? { back: { type: 'button', 'aria-label': env.t('back') } } : {}),
    };
  },
  persistKeys: () => [],
};
