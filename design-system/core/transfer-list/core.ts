/** Core reducer and attribute helpers for the transfer-list component. */
import { CONTRACT_VERSION, step, type Attrs, type Core, type Env } from '../_kit/core';

const MESSAGES = { available: 'Available', assigned: 'Assigned', search: 'Search…', move: 'Move', empty: 'No items' } as const;

export interface TransferItem { id: string; label: string; description?: string | null }
export type Side = 'available' | 'assigned';
/** Local arrays only — filtering is client-side, this component's declared exception to the API-side search rule.
 *  `phone`: one list with a per-item move toggle and an Available/Assigned filter; otherwise two lists with move controls. */
export interface TLProps { available: readonly TransferItem[]; assigned: readonly TransferItem[]; disabled: boolean; phone: boolean }
/** `side`: the list holding the rollover (wide) or the phone filter. `control`: the move control holding focus, for Enter. */
export interface TLState { assigned: string[]; checked: string[]; query: Record<Side, string>; side: Side; focus: number; control: 'move' | Side | null }
export type TLAction =
  | { type: 'query'; side: Side; text: string } | { type: 'side'; side: Side } | { type: 'focus'; side: Side; index: number } | { type: 'step'; by: 1 | -1 }
  | { type: 'toggle'; id: string } | { type: 'move' } | { type: 'moveAll'; side: Side } | { type: 'control'; control: TLState['control'] };

/**
 * Partition items into assigned and available sides.
 * @param available - Items available to assign.
 * @param assigned - Currently assigned items.
 * @param assignedIds - Ids assigned, in move order.
 * @returns Object with assigned and available item lists.
 */
export function partition(available: readonly TransferItem[], assigned: readonly TransferItem[], assignedIds: readonly string[]) {
  const all = new Map([...available, ...assigned].map((i) => [i.id, i]));
  const chosen = assignedIds.flatMap((id) => { const i = all.get(id); return i ? [i] : []; });
  const ids = new Set(chosen.map((i) => i.id));
  return { assigned: chosen, available: [...all.values()].filter((i) => !ids.has(i.id)) };
}
/**
 * Fold a string for case- and accent-insensitive matching.
 * @param s - Source string.
 * @returns Folded string.
 */
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();
/**
 * Filter items by label and description, case- and accent-insensitively.
 * @param items - Items to filter.
 * @param q - Search query.
 * @returns Filtered items.
 */
export const filterItems = (items: readonly TransferItem[], q: string): TransferItem[] =>
  q.trim() === '' ? [...items] : items.filter((i) => fold(`${i.label} ${i.description ?? ''}`).includes(fold(q.trim())));
/**
 * Return the items a side shows after its filter.
 * @param s - Current transfer-list state.
 * @param p - Component props.
 * @param side - Side to display.
 * @returns Visible items for the side.
 */
export const shown = (s: TLState, p: TLProps, side: Side): TransferItem[] => filterItems(partition(p.available, p.assigned, s.assigned)[side], s.query[side]);
/**
 * Move the given ids to the assigned side and emit onChange.
 * @param s - Current transfer-list state.
 * @param ids - Ids to move.
 * @returns Next state.
 */
function moveIds(s: TLState, ids: readonly string[]) {
  if (!ids.length) return step(s);
  const out = s.assigned.filter((id) => !ids.includes(id));
  const add = ids.filter((id) => !s.assigned.includes(id));
  return step({ ...s, assigned: [...out, ...add], checked: s.checked.filter((id) => !ids.includes(id)) }, { name: 'onChange', payload: [...out, ...add] });
}

/**
 * Build per-side list, count and empty attributes.
 * @param s - Current transfer-list state.
 * @param p - Component props.
 * @param env - Localisation environment.
 * @param side - Side to describe.
 * @returns Attribute maps for the side.
 */
export function sideAttrs(s: TLState, p: TLProps, env: Env, side: Side): { list: Attrs; count: Attrs; empty?: Attrs } {
  const items = shown(s, p, side);
  return {
    list: { role: 'listbox', 'aria-label': env.t(side), 'aria-multiselectable': p.phone ? undefined : 'true', 'aria-disabled': p.disabled ? 'true' : undefined },
    count: { 'aria-label': env.t(side), 'data-count': String(items.length) },
    ...(items.length ? {} : { empty: { 'aria-label': env.t('empty') } }),
  };
}
/**
 * Build item attributes for wide selection or phone toggle modes.
 * @param s - Current transfer-list state.
 * @param p - Component props.
 * @param id - Item id.
 * @returns Item attribute map.
 */
export function itemAttrs(s: TLState, p: TLProps, id: string): Attrs {
  const on = s.assigned.includes(id);
  return p.phone
    ? { role: 'option', 'aria-pressed': on ? 'true' : 'false', 'aria-disabled': p.disabled ? 'true' : undefined }
    : { role: 'option', 'aria-selected': s.checked.includes(id) ? 'true' : 'false', 'aria-disabled': p.disabled ? 'true' : undefined };
}
/**
 * Return the currently focused item for the active side.
 * @param s - Current transfer-list state.
 * @param p - Component props.
 * @returns Focused item or undefined.
 */
const focusedItem = (s: TLState, p: TLProps) => (s.focus < 0 ? undefined : shown(s, p, s.side)[s.focus]);

export const core: Core<TLProps, TLState, TLAction> = {
  id: 'transfer-list', contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: (p) => ({ assigned: partition(p.available, p.assigned, p.assigned.map((i) => i.id)).assigned.map((i) => i.id), checked: [], query: { available: '', assigned: '' }, side: 'available', focus: -1, control: null }),
  reduce(s, a, p) {
    switch (a.type) {
      case 'query': return step({ ...s, query: { ...s.query, [a.side]: a.text }, focus: -1 });
      case 'side': return step({ ...s, side: a.side, focus: -1, control: null });
      case 'focus': return step(shown(s, p, a.side)[a.index] ? { ...s, side: a.side, focus: a.index, control: null } : s);
      case 'step': {
        const n = shown(s, p, s.side).length;
        return step(n ? { ...s, focus: Math.min(n - 1, Math.max(0, s.focus + a.by)), control: null } : s);
      }
      case 'control': return step({ ...s, control: a.control, focus: a.control ? -1 : s.focus });
      case 'toggle': {
        if (p.disabled || ![...p.available, ...p.assigned].some((i) => i.id === a.id)) return step(s);
        if (p.phone) return moveIds(s, [a.id]);
        return step({ ...s, checked: s.checked.includes(a.id) ? s.checked.filter((x) => x !== a.id) : [...s.checked, a.id] });
      }
      case 'move': return p.disabled ? step(s) : moveIds(s, s.checked);
      case 'moveAll': return p.disabled ? step(s) : moveIds(s, shown(s, p, a.side).map((i) => i.id));
    }
  },
  states(s, p) {
    const out = new Set<string>();
    // `selected` marks a toggled row (wide); `checked` marks an assigned-side row.
    if (focusedItem(s, p) || s.checked.length) out.add('selected');
    if (s.checked.length || s.assigned.length) out.add('checked');
    if (p.disabled) out.add('disabled');
    const sides: Side[] = p.phone ? [s.side] : ['available', 'assigned'];
    if (sides.some((x) => !shown(s, p, x).length)) out.add('empty');
    return [...out];
  },
  keyboard: {
    ArrowDown: (s) => (s.control ? null : { type: 'step', by: 1 }),
    ArrowUp: (s) => (s.control ? null : { type: 'step', by: -1 }),
    Space: (s, p) => { const i = focusedItem(s, p); return i ? { type: 'toggle', id: i.id } : null; },
    Enter: (s) => (s.control === 'move' ? { type: 'move' } : s.control ? { type: 'moveAll', side: s.control } : null),
  },
  attrs(s, p, env) {
    const side = sideAttrs(s, p, env, s.side);
    const item = focusedItem(s, p);
    return {
      root: { 'data-state': core.states(s, p).join(' '), 'data-layout': p.phone ? 'phone' : 'wide', 'aria-disabled': p.disabled ? 'true' : undefined },
      list: side.list,
      count: side.count,
      search: { role: 'searchbox', 'aria-label': env.t('search') },
      ...(item ? { item: itemAttrs(s, p, item.id) } : {}),
      ...(p.phone ? {} : { move: { 'aria-label': env.t('move'), 'aria-disabled': p.disabled || !s.checked.length ? 'true' : undefined } }),
      ...(side.empty ? { empty: side.empty } : {}),
    };
  },
  persistKeys: () => [],
};
