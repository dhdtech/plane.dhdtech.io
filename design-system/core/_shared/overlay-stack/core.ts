/**
 * One stack for every floating layer: z-order by layer.* tokens, ref-counted scroll lock,
 * Escape closes the top layer only, an outside pointer closes the layer it left, focus returns
 * to the layer underneath.
 */
export type LayerToken = 'layer.drawer' | 'layer.dialog' | 'layer.popover' | 'layer.notifications' | 'layer.toast';
export type LayerKind = 'drawer' | 'dialog' | 'popover' | 'menu' | 'tooltip' | 'notifications' | 'toast';
/** contract.json layer.* order: drawer < dialog < popover < notifications < toast. */
export const LAYER_ORDER: readonly LayerToken[] = ['layer.drawer', 'layer.dialog', 'layer.popover', 'layer.notifications', 'layer.toast'];
const TOKEN: Readonly<Record<LayerKind, LayerToken>> = {
  drawer: 'layer.drawer', dialog: 'layer.dialog', popover: 'layer.popover', menu: 'layer.popover',
  tooltip: 'layer.popover', notifications: 'layer.notifications', toast: 'layer.toast',
};
/** Return the layer token that sets a layer kind's z-order.
 * @param kind - Layer kind.
 * @returns The matching layer token.
 */
export const tokenOf = (kind: LayerKind): LayerToken => TOKEN[kind];

export interface LayerEntry {
  readonly id: string; readonly kind: LayerKind; readonly modal: boolean; readonly locksScroll: boolean;
  /** The element that opened this layer, and the layer that element lives in (null = the page). */
  readonly trigger: { readonly elementId: string; readonly layerId: string | null } | null;
  /** The last element focused inside this layer, so focus can return to it. */
  readonly lastFocusId: string | null;
}
export type Stack = readonly LayerEntry[];
export type StackAction =
  | { type: 'open'; entry: LayerEntry } | { type: 'close'; id: string }
  /** focusedLayerId is informational: Escape always closes the top layer only. */
  | { type: 'escape'; focusedLayerId: string | null } | { type: 'focus'; layerId: string; elementId: string }
  /** The pointer went outside `layerId` -- the part the contract declares `dismiss: 'outside'` (§11). */
  | { type: 'outside'; layerId: string };
export interface StackResult { stack: Stack; closed: readonly string[]; focus: string | null; scroll: 'lock' | 'unlock' | null }

/** Return a result that leaves the stack unchanged.
 * @param stack - Current stack.
 * @returns Result with no changes.
 */
const unchanged = (stack: Stack): StackResult => ({ stack, closed: [], focus: null, scroll: null });
/** Rank an entry by its layer token order and stack position.
 * @param s - Current stack.
 * @param e - Entry to rank.
 * @returns Numeric rank for sorting.
 */
const rank = (s: Stack, e: LayerEntry) => LAYER_ORDER.indexOf(tokenOf(e.kind)) * 10_000 + s.indexOf(e);
/** Sort a stack from lowest to highest rank.
 * @param s - Stack to sort.
 * @returns Sorted copy of the stack.
 */
const sorted = (s: Stack) => [...s].sort((a, b) => rank(s, a) - rank(s, b));
/** Return the topmost entry of a stack.
 * @param s - Stack to inspect.
 * @returns Top entry or null.
 */
const top = (s: Stack) => sorted(s).at(-1) ?? null;
/** Return whether any entry in the stack locks scroll.
 * @param s - Stack to inspect.
 * @returns True when a layer locks scroll.
 */
const locks = (s: Stack) => s.some((e) => e.locksScroll);

/** Return the ids of layers nested under a layer.
 * @param s - Current stack.
 * @param id - Parent layer id.
 * @returns Flattened descendant layer ids.
 */
function descendants(s: Stack, id: string): string[] {
  return s.filter((e) => e.trigger?.layerId === id).flatMap((e) => [...descendants(s, e.id), e.id]);
}
/** True when a modal layer above `layerId` (null = the page) makes it unreachable.
 * @param s - Current stack.
 * @param layerId - Layer id to test, or null for the page.
 * @returns True when the layer is inert.
 */
export function isInert(s: Stack, layerId: string | null): boolean {
  const modal = sorted(s).filter((e) => e.modal).at(-1);
  if (!modal) return false;
  if (layerId === null) return true;
  const me = s.find((e) => e.id === layerId);
  return !me || rank(s, me) < rank(s, modal);
}
/** Close a layer and its descendants and choose the next focus target.
 * @param s - Current stack.
 * @param id - Layer id to close.
 * @returns Updated stack result.
 */
function close(s: Stack, id: string): StackResult {
  const target = s.find((e) => e.id === id);
  if (!target) return unchanged(s);
  const closed = [...descendants(s, id), id];
  const next = s.filter((e) => !closed.includes(e.id));
  const t = target.trigger;
  const triggerLive = t !== null && (t.layerId === null
    ? !isInert(next, null)
    : next.some((e) => e.id === t.layerId) && !isInert(next, t.layerId));
  const focus = t !== null && triggerLive ? t.elementId : top(next)?.lastFocusId ?? null;
  return { stack: next, closed, focus, scroll: locks(s) && !locks(next) ? 'unlock' : null };
}
/** Apply a stack action and return the next stack and side effects.
 * @param s - Current stack.
 * @param a - Action to apply.
 * @returns Updated stack result.
 */
export function stackReduce(s: Stack, a: StackAction): StackResult {
  switch (a.type) {
    case 'open': {
      if (s.some((e) => e.id === a.entry.id)) return unchanged(s);
      const next = [...s, a.entry];
      return { stack: next, closed: [], focus: null, scroll: !locks(s) && locks(next) ? 'lock' : null };
    }
    case 'close': return close(s, a.id);
    case 'escape': {
      const t = top(s);
      return t ? close(s, t.id) : unchanged(s);
    }
    case 'focus':
      return unchanged(s.map((e) => (e.id === a.layerId ? { ...e, lastFocusId: a.elementId } : e)));
    case 'outside': return close(s, a.layerId);
  }
}
/** Return the layer token and stack order for a layer id.
 * @param s - Current stack.
 * @param id - Layer id to look up.
 * @returns Token and order, or null when absent.
 */
export function zOf(s: Stack, id: string): { token: LayerToken; order: number } | null {
  const e = s.find((x) => x.id === id);
  return e ? { token: tokenOf(e.kind), order: s.indexOf(e) } : null;
}
