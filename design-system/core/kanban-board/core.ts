/** kanban-board core: columns, cards, keyboard and pointer drag state, and WIP limits. */
import type { ReactNode } from 'react';
import { CONTRACT_VERSION, hostStates, step, storageKey, type Attrs, type Core, type Emit, type Env, type Host } from '../_kit/core';

const MESSAGES = {
  wipBreach: '{count} over {limit}', wipAtLimit: '{count} at limit', empty: 'No cards', error: 'Could not load the board.',
  column: 'Column', overdue: 'Overdue', blocked: 'Blocked', moveTo: 'Move to…', saving: 'Saving…', dropHere: 'Drop here',
  count: '{count} cards', board: 'Board', lane: 'Lane: {name}', clearFilter: 'Clear filter', filtered: '{shown} of {total} cards shown',
  lifted: '{label} lifted. {column}, position {index} of {count}.',
  overTarget: '{column}, position {index} of {count}.',
  movedTo: '{label} moved to {column}, position {index} of {count}.',
  reordered: '{label} moved to position {index} of {count} in {column}.',
  cancelled: 'Move cancelled. {label} returned to {column}.',
} as const;

export interface BoardColumn { id: string; label: string; state: string; wipLimit: number | null; collapsed: boolean; count: number; color?: string }
export interface BoardCard {
  id: string; label: string; columnId: string; laneId: string | null; order: number; actor: unknown; overdue: boolean; blocked: boolean;
  leading?: ReactNode; estimate?: ReactNode;
  typeColor?: string | null; typeIcon?: ReactNode; keyLabel?: string | null;
  prStatus?: 'open' | 'merged' | 'closed' | null; prLabel?: string | null;
  /** Score pill text: a numeric value, an empty placeholder, or omitted to hide the pill. */
  score?: string | null;
  /** Parent rollup pill: brand-tinted with a stack glyph and never inline-editable. */
  scoreRollup?: boolean;
  scoreTitle?: string | null;
  scoreEditable?: boolean;
}
export interface KBProps extends Host {
  id: string; columns: readonly BoardColumn[]; cards: readonly BoardCard[]; lanes: readonly { id: string; label: string }[];
  keyboardMove: boolean; saving: boolean; error: string | null;
  /** The board's own accessible name; unset renders `messages.board`. */
  label?: string | null;
  /** The name `filter-chip` shows while `filtered`; the board never derives a filter of its own. */
  filterLabel?: string | null;
  /** The unfiltered total `filter-count` reads; unset sums `columns[].count`. */
  total?: number | null;
}
/**
 * A card in flight: `from` is where it started, `columnId` where it would land, `index` the slot it would
 * take there. `index` is a REMOVE-THEN-INSERT position in the target list — the target column's cards
 * WITHOUT the lifted card — so `0` is the first slot and the list's own length is the tail.
 */
export interface Lift { cardId: string; from: string; columnId: string; index: number; via: 'keyboard' | 'pointer' | 'longpress' }
/** `moved`: the last card an onMove was emitted for — it carries the indicator while `saving`. */
export interface KBState { focus: string | null; lift: Lift | null; collapsed: readonly string[]; moveTo: string | null; moved: string | null }
export type KBAction =
  | { type: 'focus'; cardId: string } | { type: 'focusStep'; by: 1 | -1 }
  | { type: 'lift'; cardId: string; via: Lift['via'] } | { type: 'shift'; by: 1 | -1 }
  | { type: 'over'; columnId: string; index: number } | { type: 'overIndex'; index: number }
  | { type: 'drop' } | { type: 'cancel' } | { type: 'open'; cardId: string }
  | { type: 'toggleLane'; columnId: string } | { type: 'openMoveTo'; cardId: string } | { type: 'closeMoveTo' }
  | { type: 'moveTo'; cardId: string; columnId: string };

const DECLARED = ['collapsed-lane', 'breached', 'queued', 'running', 'at-risk', 'selected', 'filtered', 'loading', 'empty', 'error', 'drop-target'] as const;
/**
 * Whether a column id exists on the board.
 *
 * @param p - the component props.
 * @param id - the column id.
 * @returns true when the column exists.
 */
const hasColumn = (p: KBProps, id: string) => p.columns.some((c) => c.id === id);
/**
 * Cards of one column (and one lane when given), by `order`.
 *
 * @param p - the component props.
 * @param columnId - the column id.
 * @param laneId - optional lane id.
 * @returns the sorted cards.
 */
export const cardsIn = (p: KBProps, columnId: string, laneId?: string): BoardCard[] =>
  p.cards.filter((c) => c.columnId === columnId && hasColumn(p, columnId) && (laneId === undefined || c.laneId === laneId))
    .sort((a, b) => a.order - b.order);
/**
 * Whether a column exceeds its WIP limit.
 *
 * @param c - the column.
 * @returns true when breached.
 */
export const breached = (c: BoardColumn): boolean => c.wipLimit !== null && c.count > c.wipLimit;
/**
 * Finds a card by id on an existing column.
 *
 * @param p - the component props.
 * @param id - the card id.
 * @returns the card or null.
 */
const cardOf = (p: KBProps, id: string | null) => p.cards.find((c) => c.id === id && hasColumn(p, c.columnId)) ?? null;
/**
 * Columns not collapsed in the state.
 *
 * @param p - the component props.
 * @param s - the component state.
 * @returns the open columns.
 */
const openColumns = (p: KBProps, s: KBState) => p.columns.filter((c) => !s.collapsed.includes(c.id));
/**
 * Whether saving or an error blocks moves.
 *
 * @param p - the component props.
 * @returns true when moves are blocked.
 */
const blocked = (p: KBProps) => p.saving || p.error !== null;
/**
 * Finds the open column adjacent to one in a direction.
 *
 * @param p - the component props.
 * @param s - the component state.
 * @param columnId - the current column id.
 * @param by - step direction.
 * @returns the neighbour id or null.
 */
function neighbour(p: KBProps, s: KBState, columnId: string, by: 1 | -1): string | null {
  const cols = openColumns(p, s); const i = cols.findIndex((c) => c.id === columnId);
  return i < 0 ? null : cols[i + by]?.id ?? null;
}
/**
 * The list length a drop lands in: target cards without the lifted card.
 *
 * @param p - the component props.
 * @param to - the target column id.
 * @param from - the source column id.
 * @returns the insert length.
 */
const insertLen = (p: KBProps, to: string, from: string): number => cardsIn(p, to).length - (to === from ? 1 : 0);
/**
 * The ONE emitter: clamps the index and suppresses a drop onto the same slot.
 *
 * @param p - the component props.
 * @param cardId - the moved card id.
 * @param from - the source column id.
 * @param to - the target column id.
 * @param index - the target index.
 * @returns the emitted events.
 */
const move = (p: KBProps, cardId: string, from: string, to: string, index: number): Emit[] => {
  const at = Math.max(0, Math.min(index, insertLen(p, to, from)));
  if (from === to && at === cardsIn(p, from).findIndex((c) => c.id === cardId)) return [];
  return [{ name: 'onMove', payload: { cardId, fromColumnId: from, toColumnId: to, index: at } }];
};
/**
 * The persistence key for a board.
 *
 * @param p - the component props.
 * @returns the storage key.
 */
const key = (p: KBProps) => storageKey('ui:kanban:collapsed:<board id>', p.id);

/**
 * Per-card attributes: lifted is grabbed, moved is busy while saving.
 *
 * @param s - the component state.
 * @param p - the component props.
 * @param cardId - the card id.
 * @returns the card attributes.
 */
export function cardAttrs(s: KBState, p: KBProps, cardId: string): Attrs {
  const state = [s.focus === cardId || s.lift?.cardId === cardId ? 'selected' : '', p.saving && s.moved === cardId ? 'saving' : ''].filter(Boolean).join(' ');
  return { 'aria-grabbed': s.lift?.cardId === cardId ? 'true' : 'false', 'aria-busy': p.saving && s.moved === cardId ? 'true' : undefined, 'data-state': state || undefined };
}
/**
 * Per-column attributes: state, drop-target, breach and aria-expanded.
 *
 * @param s - the component state.
 * @param p - the component props.
 * @param env - the core environment.
 * @param columnId - the column id.
 * @returns the column attributes.
 */
export function columnAttrs(s: KBState, p: KBProps, env: Env, columnId: string): Attrs {
  const c = p.columns.find((x) => x.id === columnId);
  if (!c) return {};
  const over = breached(c);
  return {
    'data-state': [c.state, over ? 'breached' : '', s.lift?.columnId === c.id ? 'drop-target' : ''].filter(Boolean).join(' ') || undefined,
    'aria-description': over ? env.t('wipBreach', { count: c.count, limit: c.wipLimit! }) : undefined,
    'aria-expanded': s.collapsed.includes(c.id) ? 'false' : 'true',
  };
}

/**
 * Builds a moveTo action for the focused card in a direction.
 *
 * @param s - the component state.
 * @param p - the component props.
 * @param by - step direction.
 * @returns the action or null.
 */
function moveBy(s: KBState, p: KBProps, by: 1 | -1): KBAction | null {
  const c = cardOf(p, s.focus); const to = c ? neighbour(p, s, c.columnId, by) : null;
  return c && to ? { type: 'moveTo', cardId: c.id, columnId: to } : null;
}

export const core: Core<KBProps, KBState, KBAction> = {
  id: 'kanban-board', contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: (p) => ({ focus: null, lift: null, collapsed: p.columns.filter((c) => c.collapsed).map((c) => c.id), moveTo: null, moved: null }),
  reduce(s, a, p) {
    switch (a.type) {
      case 'focus': return step(cardOf(p, a.cardId) ? { ...s, focus: a.cardId } : s);
      case 'focusStep': {
        const c = cardOf(p, s.focus); if (!c) return step(s);
        const list = cardsIn(p, c.columnId); const i = list.findIndex((x) => x.id === c.id);
        return step({ ...s, focus: list[Math.min(list.length - 1, Math.max(0, i + a.by))]!.id });
      }
      case 'lift': {
        const c = cardOf(p, a.cardId); if (!c || blocked(p)) return step(s);
        const index = cardsIn(p, c.columnId).findIndex((x) => x.id === c.id);
        return step({ ...s, focus: c.id, lift: { cardId: c.id, from: c.columnId, columnId: c.columnId, index, via: a.via } });
      }
      case 'shift': {
        if (!s.lift) return step(s);
        const to = neighbour(p, s, s.lift.columnId, a.by);
        return step(to ? { ...s, lift: { ...s.lift, columnId: to, index: cardsIn(p, to).length } } : s);
      }
      // Pointer drag dispatches over per frame: same armed slot returns same state.
      case 'over': {
        if (!s.lift || !hasColumn(p, a.columnId)) return step(s);
        const index = Math.max(0, Math.min(a.index, insertLen(p, a.columnId, s.lift.from)));
        return s.lift.columnId === a.columnId && s.lift.index === index ? step(s) : step({ ...s, lift: { ...s.lift, columnId: a.columnId, index } });
      }
      case 'overIndex': {
        if (!s.lift) return step(s);
        const index = Math.max(0, Math.min(a.index, insertLen(p, s.lift.columnId, s.lift.from)));
        return s.lift.index === index ? step(s) : step({ ...s, lift: { ...s.lift, index } });
      }
      case 'drop': {
        if (!s.lift) return step(s);
        const emit = move(p, s.lift.cardId, s.lift.from, s.lift.columnId, s.lift.index);
        return step({ ...s, lift: null, moved: emit.length ? s.lift.cardId : s.moved }, ...emit);
      }
      case 'cancel': return step({ ...s, lift: null, moveTo: null });
      case 'open': { const c = cardOf(p, a.cardId); return c ? step(s, { name: 'onCardOpen', payload: c }) : step(s); }
      case 'toggleLane': {
        if (!hasColumn(p, a.columnId)) return step(s);
        const collapsed = !s.collapsed.includes(a.columnId);
        const next = collapsed ? [...s.collapsed, a.columnId] : s.collapsed.filter((x) => x !== a.columnId);
        return step({ ...s, collapsed: next }, { name: 'onLaneToggle', payload: { columnId: a.columnId, collapsed } });
      }
      case 'openMoveTo': return step(cardOf(p, a.cardId) ? { ...s, moveTo: a.cardId } : s);
      case 'closeMoveTo': return step({ ...s, moveTo: null });
      case 'moveTo': {
        const c = cardOf(p, a.cardId); if (!c || blocked(p) || !hasColumn(p, a.columnId)) return step(s);
        // Control appends in target column; naming the card's own column stays a no-op.
        const list = cardsIn(p, a.columnId);
        const index = a.columnId === c.columnId ? list.findIndex((x) => x.id === c.id) : list.length;
        const emit = move(p, c.id, c.columnId, a.columnId, index);
        return step({ ...s, moveTo: null, focus: c.id, moved: emit.length ? c.id : s.moved }, ...emit);
      }
    }
  },
  states(s, p) {
    const out = new Set<string>();
    if (s.collapsed.length) out.add('collapsed-lane');
    for (const c of p.columns) { if (breached(c)) out.add('breached'); if ((DECLARED as readonly string[]).includes(c.state)) out.add(c.state); }
    if (s.focus || s.lift) out.add('selected');
    if (s.lift) out.add('drop-target');
    if (p.saving) out.add('saving');
    if (!p.cards.some((c) => hasColumn(p, c.columnId))) out.add('empty');
    if (p.error) out.add('error');
    for (const h of hostStates(p, DECLARED)) out.add(h);
    return [...out];
  },
  keyboard: {
    ArrowRight: (s, p) => (s.lift ? { type: 'shift', by: 1 } : p.keyboardMove && s.focus ? moveBy(s, p, 1) : null),
    ArrowLeft: (s, p) => (s.lift ? { type: 'shift', by: -1 } : p.keyboardMove && s.focus ? moveBy(s, p, -1) : null),
    ArrowDown: (s) => (s.lift ? { type: 'overIndex', index: s.lift.index + 1 } : s.focus ? { type: 'focusStep', by: 1 } : null),
    ArrowUp: (s) => (s.lift ? { type: 'overIndex', index: s.lift.index - 1 } : s.focus ? { type: 'focusStep', by: -1 } : null),
    Space: (s) => (s.lift ? { type: 'drop' } : s.focus ? { type: 'lift', cardId: s.focus, via: 'keyboard' } : null),
    Escape: (s) => (s.lift || s.moveTo ? { type: 'cancel' } : null),
    Enter: (s) => (s.focus && !s.lift ? { type: 'open', cardId: s.focus } : null),
  },
  attrs(s, p, env) {
    const focused = cardOf(p, s.lift?.cardId ?? s.focus);
    return {
      root: { role: 'region', 'data-state': core.states(s, p).join(' '), 'aria-busy': p.saving ? 'true' : undefined },
      card: focused ? cardAttrs(s, p, focused.id) : {},
      'board-column': focused ? columnAttrs(s, p, env, s.lift?.columnId ?? focused.columnId) : {},
      'narrow-select': { 'aria-label': env.t('column'), 'aria-haspopup': 'listbox', 'aria-expanded': s.moveTo ? 'true' : 'false' },
      status: { role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' },
      ...(p.error ? { error: { role: 'alert' } } : {}),
    };
  },
  persistKeys: (p) => [key(p)],
  persist: {
    save: (s, p) => ({ [key(p)]: [...s.collapsed] }),
    restore(s, p, stored) {
      const raw = stored[key(p)];
      const ids = new Set(p.columns.map((c) => c.id));
      return Array.isArray(raw) ? { ...s, collapsed: raw.filter((x): x is string => typeof x === 'string' && ids.has(x)) } : s;
    },
  },
};
