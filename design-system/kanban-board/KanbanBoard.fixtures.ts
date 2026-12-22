/** Story data for KanbanBoard consumed by the generated stories. */
import { createElement, useState, type ReactNode } from 'react';
import type { BoardCard, BoardColumn } from '../core/kanban-board/core';
import { KanbanBoard, type KanbanBoardProps } from './KanbanBoard';

/**
 * Build a lightweight actor record for card fixtures.
 *
 * @param id - Actor identifier.
 * @param name - Actor display name.
 * @returns An actor object without an avatar.
 */
const actor = (id: string, name: string) => ({ id, name, avatar: null });

/** Four columns, one of them with a limit it is under: the resting board is healthy, and the states add to it. */
export const COLUMNS: BoardColumn[] = [
  { id: 'backlog', label: 'Backlog', state: 'queued', wipLimit: null, collapsed: false, count: 4 },
  { id: 'doing', label: 'Started', state: 'running', wipLimit: 4, collapsed: false, count: 3 },
  { id: 'review', label: 'In review', state: 'at-risk', wipLimit: 2, collapsed: false, count: 2 },
  { id: 'done', label: 'Completed', state: '', wipLimit: null, collapsed: false, count: 3 },
];

/** Lanes group by a name that is NOT the card's actor, so a card's lane-label and its assignee are never the
 *  same caption. In the narrow frame both sit on the card, one captioned by a lane glyph and one by its avatar. */
export const LANES = [
  { id: 'dana', label: 'Payments' },
  { id: 'rui', label: 'Onboarding' },
];

/**
 * Build a board card fixture.
 *
 * @param id - Card identifier.
 * @param label - Card label text.
 * @param columnId - Column the card starts in.
 * @param laneId - Lane the card belongs to, or null.
 * @param order - Sort order inside the column.
 * @param extra - Optional partial card overrides.
 * @returns A complete board card.
 */
const card = (id: string, label: string, columnId: string, laneId: string | null, order: number, extra: Partial<BoardCard> = {}): BoardCard => ({
  id, label, columnId, laneId, order, actor: null, overdue: false, blocked: false, ...extra,
});

export const CARDS: BoardCard[] = [
  card('c1', 'Fix login redirect', 'backlog', 'dana', 1, { actor: actor('dana', 'Dana Alves') }),
  card('c7', 'Add dark mode toggle', 'backlog', 'dana', 2, { actor: actor('dana', 'Dana Alves'), overdue: true }),
  card('c2', 'Migrate billing tables', 'backlog', 'rui', 1, { actor: actor('rui', 'Rui Pinto'), blocked: true }),
  card('c3', 'Build onboarding checklist', 'doing', 'dana', 1, { actor: actor('dana', 'Dana Alves') }),
  card('c4', 'Refactor cycle rollover', 'doing', 'rui', 1, { overdue: true }),
  card('c5', 'Design settings sidebar', 'review', 'dana', 1, { actor: actor('dana', 'Dana Alves') }),
  card('c6', 'Ship Q4 roadmap', 'done', 'rui', 1),
];

/** One column over its own limit, and nothing else changed: the breached frame in isolation. */
export const COLUMNS_BREACHED: BoardColumn[] = COLUMNS.map((c) => (c.id === 'doing' ? { ...c, count: 6 } : c));

export const COLUMNS_COLLAPSED: BoardColumn[] = COLUMNS.map((c) => (c.id === 'review' ? { ...c, collapsed: true } : c));

/** Each state word is carried by a column, and a glyph sits beside it: the frame changes, the board does not. */
export const COLUMNS_QUEUED: BoardColumn[] = COLUMNS.map((c) => ({ ...c, state: 'queued' }));
export const COLUMNS_RUNNING: BoardColumn[] = [COLUMNS[0]!, { ...COLUMNS[1]!, state: 'running' }, COLUMNS[2]!, COLUMNS[3]!];
export const COLUMNS_AT_RISK: BoardColumn[] = COLUMNS.map((c) => (c.id === 'doing' ? { ...c, state: 'at-risk' } : c));

const base = {
  id: 'board-default', columns: COLUMNS, cards: CARDS, lanes: LANES, keyboardMove: true, saving: false, error: null,
  swimlanes: [], quickAdd: false, deletable: false, disabledGroups: [], dragAllowed: true,
  hasMore: false, loadingMore: false, loadMoreError: null, lazyRows: 0, subIssues: [],
};

/** Nested sub-issues attached to a card for the expansion stories. */
export const SUB_ISSUES = [
  { id: 'sub1', parentId: 'c1', label: 'Redirect loop on expired cookie', done: false },
  { id: 'sub2', parentId: 'c1', label: 'Update auth tests', done: true },
];

/** A board with workflow-disabled and drag-restricted columns. */
export const COLUMNS_DISABLED: BoardColumn[] = COLUMNS.map((c) => (c.id === 'review' ? c : c));

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  'collapsed-lane': { id: 'board-collapsed', columns: COLUMNS_COLLAPSED },
  'breached': { id: 'board-breached', columns: COLUMNS_BREACHED },
  'queued': { id: 'board-queued', columns: COLUMNS_QUEUED },
  'running': { id: 'board-running', columns: COLUMNS_RUNNING },
  'at-risk': { id: 'board-atrisk', columns: COLUMNS_AT_RISK },
  // selected is the card holding focus or a lift; the play tells the gesture.
  'selected': { id: 'board-selected', status: ['selected'] },
  'filtered': { id: 'board-filtered', status: ['filtered'], filterLabel: 'Overdue', total: 18 },
  'loading': { id: 'board-loading', status: ['loading'] },
  // The empty frame: no cards and no counts, so badges agree with each 'No cards'.
  'empty': { id: 'board-empty', columns: COLUMNS.map((c) => ({ ...c, count: 0 })), cards: [] },
  'error': { id: 'board-error', error: 'Could not load the board.' },
  // drop-target and saving come from the gesture or page; the play drives them.
  'drop-target': { id: 'board-droptarget' },
  'saving': { id: 'board-saving', saving: true },
  'disabled': { id: 'board-disabled', disabledGroups: ['review'] },
  'loading-more': { id: 'board-loading-more', loadingMore: true, hasMore: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  // Filtered reading: the API filtered count against the page's own total.
  'filter-count': { with: { status: ['filtered'], filterLabel: 'Overdue', total: 18 }, without: {} },
};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { ...base, id: 'board-long', cards: [card('long', 'Reconcile every open supplier invoice against the purchase order register and the goods receipt note for the quarter', 'backlog', 'dana', 1)] },
  emoji: { ...base, id: 'board-emoji', cards: [card('emoji', '🚀 Ship the migration', 'backlog', 'dana', 1)] },
  diacritics: { ...base, id: 'board-dia', cards: [card('dia', 'Verificar a configuração — ação', 'backlog', 'dana', 1)] },
  rtl: { ...base, id: 'board-rtl', cards: [card('rtl', 'تحقق من الإعداد', 'backlog', 'dana', 1)] },
};

// Page-side wrapper: the board is controlled, so onMove must re-list cards.

export interface DragMove { cardId: string; fromColumnId: string; toColumnId: string; index: number }

/**
 * Apply an emitted move to the card list and renumber target column order.
 * index is the slot in the target column without the lifted card (core.ts insertLen).
 *
 * @param cards - Current board cards.
 * @param moved - Emitted move to apply.
 * @returns A new card list with the move applied.
 */
export function applyMove(cards: readonly BoardCard[], moved: DragMove): BoardCard[] {
  const lifted = cards.find((c) => c.id === moved.cardId);
  if (lifted === undefined) return [...cards];
  const rest = cards.filter((c) => c.id !== moved.cardId);
  const target = rest.filter((c) => c.columnId === moved.toColumnId).sort((a, b) => a.order - b.order);
  target.splice(Math.max(0, Math.min(moved.index, target.length)), 0, lifted);
  const order = new Map(target.map((c, i) => [c.id, i + 1]));
  return [
    ...rest.map((c) => (c.columnId === moved.toColumnId ? { ...c, order: order.get(c.id) ?? c.order } : c)),
    { ...lifted, columnId: moved.toColumnId, order: order.get(lifted.id) ?? lifted.order },
  ];
}

/**
 * The page that owns `cards`: seeded from the story args and re-listed on every move.
 *
 * @param args - Kanban board props from the story.
 * @returns The controlled board element.
 */
function Board(args: KanbanBoardProps): ReactNode {
  const seed = args.cards ?? [];
  const [held, setHeld] = useState({ seed, cards: seed });
  // Story args are the seed (setArgs re-seeds); our own moves do not.
  if (held.seed !== seed) setHeld({ seed, cards: seed });
  return createElement(KanbanBoard, {
    ...args,
    cards: held.cards,
    onMove: (moved: DragMove) => setHeld((h) => ({ ...h, cards: applyMove(h.cards, moved) })),
  });
}

/**
 * The wrapper the generated stories mount every story through.
 *
 * @param args - Story args passed through to the board.
 * @returns The mounted board element.
 */
export const mount = (args: Record<string, unknown>): ReactNode =>
  createElement(Board, args as unknown as KanbanBoardProps);
