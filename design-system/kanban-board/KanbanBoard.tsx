/**
 * Kanban board component with drag-and-drop, keyboard moves and responsive lanes.
 */
import { AlertOctagon, Ban, ChevronDown, ChevronRight, CircleDot, GitPullRequest, GripVertical, Layers, Loader, Move, Rows3 } from 'lucide-react';
import { Avatar } from '../avatar/Avatar';
import { Button } from '../button/Button';
import {
  forwardRef, useCallback, useEffect, useRef, useState,
  type CSSProperties, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type MutableRefObject, type ReactNode,
} from 'react';
import { DropIndicator, GridList, GridListItem, useDragAndDrop } from 'react-aria-components';
import {
  core as boardCore, breached, cardsIn, columnAttrs, cardAttrs,
  type BoardCard, type BoardColumn, type KBAction, type KBProps, type KBState,
} from '../core/kanban-board/core';
import { type Store } from '../core/_kit/core';
import { useCore } from '../core/_kit/use-store';
import { useAnchorBox } from '../core/_shared/anchored/useAnchorBox';
import { bodyPortal } from '../core/_shared/anchored/portal';
import { translatorFor, type Translate } from '../messages';
import type { Slot } from '../types';

function ribbonInitials(name: string): string {
  return name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('') || '?';
}
function ribbonAvatarVariant(name: string): 0 | 1 | 2 {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return (hash % 3) as 0 | 1 | 2;
}

export interface QuickAddTypeOption {
  id: string;
  label: string;
  icon?: ReactNode;
  isDefault?: boolean;
}

export interface KanbanBoardProps extends Omit<HTMLAttributes<HTMLElement>, 'id'> {
  id: string;
  columns: ReadonlyArray<BoardColumn>;
  cards: ReadonlyArray<BoardCard>;
  lanes?: ReadonlyArray<{ id: string; label: string }>;
  keyboardMove?: boolean;
  saving?: boolean;
  error?: string | null;
  status?: ReadonlyArray<string>;
  /** The board region's own accessible name; unset renders `messages.board`. */
  label?: string | null;
  /** The name `filter-chip` shows while `filtered`; the board never derives a filter of its own. */
  filterLabel?: string | null;
  /** The unfiltered total `filter-count` reads; unset sums `columns[].count`. */
  total?: number | null;
  /** A move landed: `{ cardId, fromColumnId, toColumnId, index }`, where `index` is the slot in the target
   *  column WITHOUT the lifted card. A notification, not a mutation — `cards` stays the page's, and a page
   *  that does not re-list the moved card renders a board where every drag springs back. */
  onMove?: (payload: { cardId: string; fromColumnId: string; toColumnId: string; index: number }) => void;
  onCardOpen?: (card: BoardCard) => void;
  /** Pointer/focus hint so the page can prefetch the card's detail before it is opened. */
  onCardPrefetch?: (card: BoardCard) => void;
  /** Inline score edit commit; resolving false leaves the parent's notice/rollback in charge. */
  onCardScoreChange?: (cardId: string, value: string | null) => Promise<boolean | void> | boolean | void;
  onLaneToggle?: (payload: { columnId: string; collapsed: boolean }) => void;
  /** Swimlane sub-grouping (PLAN-02): bands drawn across columns; cards place by laneId. */
  swimlanes?: ReadonlyArray<{ id: string; label: string }>;
  /** Inline quick-add per column/lane. */
  quickAdd?: boolean;
  /** Ticket type choices rendered in the quick-add form; omitted keeps the title-only form. */
  quickAddTypes?: ReadonlyArray<QuickAddTypeOption>;
  /** Ticket type selected when the quick-add form opens; falls back to an option with isDefault. */
  quickAddDefaultTypeId?: string | null;
  /** Constrain the board to its parent's height and scroll each column body vertically. */
  fillHeight?: boolean;
  /** Compact ribbon board presentation (262px lanes, type-coloured ticket cards, dot-only lane heads). */
  ribbon?: boolean;
  onQuickAdd?: (payload: { columnId: string; laneId: string | null; label: string; typeId?: string | null }) => void;
  /** Drag-to-delete zone and confirmation. */
  deletable?: boolean;
  onDelete?: (payload: { cardId: string }) => void;
  /** Workflow-disabled columns: a drop is denied, restored and announced. */
  disabledGroups?: ReadonlyArray<string>;
  /** Drag-allowed restrictions: false disables pointer, keyboard and menu moves. */
  dragAllowed?: boolean;
  /** Pagination / load-more. */
  hasMore?: boolean;
  onLoadMore?: () => void;
  loadingMore?: boolean;
  loadMoreError?: string | null;
  onRetryLoadMore?: () => void;
  /** Lazy rows per column: render at most this many, revealing the rest on demand. */
  lazyRows?: number;
  /** Nested sub-issue expansion data and callback. */
  subIssues?: ReadonlyArray<{ id: string; parentId: string; label: string; done?: boolean; leading?: ReactNode; estimate?: ReactNode; score?: string | null }>;
  onSubIssueToggle?: (payload: { cardId: string; expanded: boolean }) => void;
  /** Custom drag preview for a lifted card. */
  dragPreview?: (card: BoardCard) => Slot;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
/** A control's box: the 44px target floor at every frame (M6). */
const TOUCH = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-sm ${FOCUS}`;
const GAP = 'gap-[var(--component-board-card-gap)]';
/** The state word a column and its cards carry, from the catalogue -- never a literal. */
const WORDS = ['queued', 'running', 'at-risk'] as const;
type Word = (typeof WORDS)[number];
const GLYPH: Record<Word, typeof CircleDot> = { queued: CircleDot, running: Loader, 'at-risk': AlertOctagon };
const RAIL: Record<Word, string> = {
  queued: 'var(--color-state-queued)', running: 'var(--color-state-running)', 'at-risk': 'var(--color-state-at-risk)',
};
/**
 * Map a column state string to a known state word.
 *
 * @param state - The column state.
 * @returns The state word, or null.
 */
const wordOf = (state: string): Word | null => ((WORDS as ReadonlyArray<string>).includes(state) ? (state as Word) : null);

/** The edge distances' FALLBACKS, used only when the token is absent: the live values are read from
 *  --space-5 and --space-1 at mount, so the dead band tracks the spacing scale rather than a literal. */
const EDGE_BAND = 24;      // --space-5 fallback: edge dead band
const EDGE_STEP = 4;       // --space-1 fallback per animation frame, ~240px/s at 60fps
/** The drag type the board writes and accepts: a card id, never a foreign payload. */
const CARD_TYPE = 'application/x-kanban-card';
/** The one id the keyboard's own insertion slot carries in a collection. */
const SLOT_ID = '__kanban-drop-indicator__';
const MENU_ANCHOR = {
  gapToken: '--space-1',
  edgeToken: '--space-2',
  widthToken: '--component-kanban-column-width',
  matchTriggerWidth: false,
};

/**
 * RAC reports the ITEM a drop lands on and which side of it; the core reads `index` as a slot in the target
 * list WITHOUT the lifted card (`core.ts` insertLen), so the lifted card's own position is discounted when
 * it sits in the same list and before the drop point.
 *
 * @param items - The target list items.
 * @param key - The drop target item key.
 * @param position - The drop position ('before' or after).
 * @param liftedId - The lifted card id, or null.
 * @returns The insertion index without the lifted card.
 */
function slotIndex(items: ReadonlyArray<BoardCard>, key: unknown, position: string | undefined, liftedId: string): number {
  const ids = items.map((c) => c.id);
  const at = key === undefined
    ? ids.length
    : (() => { const i = ids.indexOf(String(key)); return i < 0 ? ids.length : position === 'before' ? i : i + 1; })();
  const lifted = ids.indexOf(liftedId);
  return Math.max(0, at - (lifted >= 0 && lifted < at ? 1 : 0));
}
/**
 * The item key a RAC drop target names; undefined for the collection's own root.
 *
 * @param target - The drop target.
 * @returns The item key, or undefined.
 */
const targetKey = (target: { type: string; key?: unknown } | null): unknown => (target !== null && target.type === 'item' ? target.key : undefined);
/**
 * The drop position a RAC target reports.
 *
 * @param target - The drop target.
 * @returns The position string, or undefined.
 */
const targetPosition = (target: { type: string; dropPosition?: string } | null): string | undefined => (target !== null && target.type === 'item' ? target.dropPosition : undefined);

interface CardListProps {
  columnId: string;
  items: BoardCard[];
  store: Store<KBProps, KBState, KBAction>;
  props: KBProps;
  t: Translate;
  say: (text: string) => void;
  label: string;
  slotAt: number | null;
  slot: ReactNode;
  renderCard: (card: BoardCard) => ReactNode;
  canDrag: boolean;
  dragPreview?: (card: BoardCard) => Slot;
}

/**
 * One card list -- a column's, or one lane's -- as a RAC `ListBox` collection carrying the drag hooks.
 * RAC owns the pointer drag, the native drag preview and the drop indicator; every callback below only
 * DISPATCHES to the core, which stays the single source of truth and the only emitter of `onMove`.
 *
 * @param props - The card list props.
 * @returns The grid list element.
 */
function CardList({ columnId, items, store, props, t, say, label, slotAt, slot, renderCard, canDrag, dragPreview }: CardListProps) {
  const live = useRef({ items, columnId, props, t, say, canDrag, dragPreview });
  live.current = { items, columnId, props, t, say, canDrag, dragPreview };

  /** `over` alone: the column arms while the drag is over it, and an arm that names the armed slot is a no-op. */
  const aim = useCallback((key: unknown, position: string | undefined) => {
    if (!live.current.canDrag) return;
    const lift = store.get().lift;
    if (lift === null) return;
    store.dispatch({ type: 'over', columnId: live.current.columnId, index: slotIndex(live.current.items, key, position, lift.cardId) });
  }, [store]);

  /** `over` then `drop`: the reducer builds the payload, exactly as it does for the keyboard (§6.7). */
  const land = useCallback((key: unknown, position: string | undefined, cardId: string | null) => {
    if (!live.current.canDrag) return;
    const lift = store.get().lift;
    const id = cardId ?? lift?.cardId ?? null;
    if (id === null) return;
    store.dispatch({ type: 'over', columnId: live.current.columnId, index: slotIndex(live.current.items, key, position, id) });
    store.dispatch({ type: 'drop' });
  }, [store]);

  const { dragAndDropHooks } = useDragAndDrop<BoardCard>({
    acceptedDragTypes: [CARD_TYPE],
    getAllowedDropOperations: () => ['move'],
    getItems: (keys) => [...keys].map((k) => {
      const card = live.current.props.cards.find((c) => c.id === String(k));
      return { 'text/plain': card?.label ?? '', [CARD_TYPE]: String(k) };
    }),
    // Dispatch lift next frame, not in dragstart: a mid-drag render wedges the drag.
    onDragStart: (e) => {
      const id = String([...e.keys][0]!);
      requestAnimationFrame(() => store.dispatch({ type: 'lift', cardId: id, via: 'pointer' }));
    },
    onDragEnd: (e) => {
      if (e.dropOperation !== 'cancel') return;
      const lift = store.get().lift;
      if (lift === null) return;
      const card = live.current.props.cards.find((c) => c.id === lift.cardId);
      const column = live.current.props.columns.find((c) => c.id === card?.columnId);
      store.dispatch({ type: 'cancel' });
      live.current.say(live.current.t('cancelled', { label: card?.label ?? '', column: column?.label ?? '' }));
    },
    onDropEnter: (e) => aim(targetKey(e.target), targetPosition(e.target)),
    onMove: (e) => land(targetKey(e.target), targetPosition(e.target), String([...e.keys][0]!)),
    // External drops carry the id as drag data, not as a dragged key.
    onInsert: (e) => {
      const item = e.items.find((x) => x.kind !== 'directory') as { getText(type: string): Promise<string> };
      void item.getText(CARD_TYPE).then((id) => land(targetKey(e.target), targetPosition(e.target), id)).catch(() => undefined);
    },
    onRootDrop: () => land(undefined, undefined, null),
    // RAC draws this under the cursor; replaces a per-frame ghost element.
    renderDragPreview: (dragged) => {
      const id = String(dragged[0]?.['text/plain'] ?? '');
      const card = live.current.props.cards.find((c) => c.id === id);
      const custom = card && live.current.dragPreview ? live.current.dragPreview(card) : null;
      return (
        <div data-part="drag-preview" className="flex flex-col rounded-md border-[length:var(--border-width-hairline)] border-focus-ring bg-surface-card p-2 shadow-md">
          {custom ?? <span className="min-w-0 truncate text-body text-text-body">{dragged[0]?.['text/plain']}</span>}
        </div>
      );
    },
    renderDropIndicator: (target) => (
      <DropIndicator target={target}>
        <div data-part="drop-indicator" aria-hidden="true" className="h-2 shrink-0 rounded-md border-[length:var(--border-width-thin)] border-dashed border-focus-ring bg-surface-selected ds-list-enter" />
      </DropIndicator>
    ),
  });

  const kids: ReactNode[] = items.map((c) => (
    <GridListItem key={c.id} id={c.id} textValue={c.label} className="min-w-0">
      {renderCard(c)}
    </GridListItem>
  ));
  if (slotAt !== null) kids.splice(Math.min(slotAt, kids.length), 0, slot);

  return (
    // grow lets the collection span the drop band so free space accepts drops.
    <GridList aria-label={label} selectionMode="none" dragAndDropHooks={dragAndDropHooks} className={`flex min-w-0 grow flex-col ${GAP}`}>
      {kids}
    </GridList>
  );
}

export const KanbanBoard = forwardRef<HTMLElement, KanbanBoardProps>(function KanbanBoard(
  {
    id, columns, cards, lanes = [], keyboardMove = true, saving = false, error = null, status, label = null,
    filterLabel = null, total = null, onMove, onCardOpen, onCardPrefetch, onCardScoreChange, onLaneToggle, swimlanes = [], quickAdd = false, fillHeight = false, ribbon = false,
    quickAddTypes, quickAddDefaultTypeId, onQuickAdd, deletable = false, onDelete, disabledGroups = [], dragAllowed = true, hasMore = false,
    onLoadMore, loadingMore = false, loadMoreError = null, onRetryLoadMore, lazyRows = 0, subIssues = [],
    onSubIssueToggle, dragPreview, className, ...rest
  },
  ref,
) {
  const t = translatorFor('kanban-board');
  const [deletedIds, setDeletedIds] = useState<ReadonlyArray<string>>([]);
  useEffect(() => { setDeletedIds([]); }, [id]);
  const mergedCards = cards.filter((c) => !deletedIds.includes(c.id));
  const props: KBProps = { id, columns, cards: mergedCards, lanes, keyboardMove, saving, error, status, label, filterLabel, total };
  const env = { baseId: id, t };
  const disabledSet = new Set(disabledGroups);
  const bands = swimlanes.length > 0 ? swimlanes : lanes;

  const host = useRef<HTMLElement | null>(null);
  const attach = useCallback((node: HTMLElement | null) => {
    host.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as MutableRefObject<HTMLElement | null>).current = node;
  }, [ref]);

  // The frame is the container's, never the viewport's (§2).
  const [width, setWidth] = useState(0);
  const [breakpoint, setBreakpoint] = useState(768);
  const [base, setBase] = useState(260);
  const [band, setBand] = useState(EDGE_BAND);
  const [step, setStep] = useState(EDGE_STEP);
  const [visible, setVisible] = useState<string | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const menuAnchor = useRef<HTMLElement | null>(null);
  const menuPanelRef = useRef<HTMLDivElement | null>(null);
  /** The active option inside the open column menu: the menu is ONE listbox tab stop, not a stop per option. */
  const [optionAt, setOptionAt] = useState(0);
  /** Focus returns to the control that opened a menu, keyed by the id the menu was opened under. */
  const focusTrigger = useCallback((menuKey: string): void => {
    const root = host.current!;
    root.querySelector<HTMLElement>(menuKey === 'narrow'
      ? '[data-part="narrow-select"]'
      : `[data-card-id="${menuKey}"] [data-part="control"][data-actions="move"]`)?.focus();
  }, []);
  // The menu takes focus on open and returns it to its trigger on close.
  const lastMenu = useRef<string | null>(null);
  const returnFocus = useRef(false);
  useEffect(() => {
    if (menu !== null) document.querySelector<HTMLElement>('[data-menu]:not([hidden])')?.focus();
    else if (lastMenu.current !== null && returnFocus.current) focusTrigger(lastMenu.current);
    returnFocus.current = false;
    lastMenu.current = menu;
  }, [menu, focusTrigger]);
  useEffect(() => {
    const css = getComputedStyle(document.documentElement);
    const bp = parseFloat(css.getPropertyValue('--breakpoint-md'));
    if (Number.isFinite(bp)) setBreakpoint(bp);
    const dur = parseFloat(css.getPropertyValue('--duration-base'));
    if (Number.isFinite(dur)) setBase(dur);
    const sp5 = parseFloat(css.getPropertyValue('--space-5'));
    if (Number.isFinite(sp5)) setBand(sp5);
    const sp1 = parseFloat(css.getPropertyValue('--space-1'));
    if (Number.isFinite(sp1)) setStep(sp1);
  }, []);
  useEffect(() => {
    const el = host.current!;
    const measure = () => setWidth(el.getBoundingClientRect().width);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  /** Strictly `<`: 768 measures wide, so a board at exactly the threshold keeps its narrow-select. */
  const narrow = width > 0 && width < breakpoint;
  const menuBox = useAnchorBox(menu !== null, menuAnchor, menuPanelRef, MENU_ANCHOR);
  /** Lane bands are a WIDE-frame grouping: at the narrow frame each card carries its own `lane-label` (§2). */
  const banded = bands.length > 0 && !narrow;

  // One live region: RAC voices lift/target/drop; this announces settled moves.
  const [announce, setAnnounce] = useState('');
  const [denial, setDenial] = useState<string | null>(null);
  const [quickAt, setQuickAt] = useState<string | null>(null);
  const [quickLabel, setQuickLabel] = useState('');
  const [quickTypeId, setQuickTypeId] = useState<string>('');
  const [scoreEditId, setScoreEditId] = useState<string | null>(null);
  const [scoreDraft, setScoreDraft] = useState('');
  const scoreInputRef = useRef<HTMLInputElement | null>(null);
  const scoreCancelRef = useRef<string | null>(null);
  const scoreEditIdRef = useRef<string | null>(null);
  const [confirmCard, setConfirmCard] = useState<string | null>(null);
  const [expandedSub, setExpandedSub] = useState<ReadonlySet<string>>(() => new Set());
  const [lazyShown, setLazyShown] = useState<Record<string, number>>({});
  useEffect(() => {
    if (scoreEditId === null) return;
    const input = scoreInputRef.current;
    if (input) {
      input.focus();
      input.select();
    }
  }, [scoreEditId]);
  useEffect(() => {
    scoreEditIdRef.current = null;
    setScoreEditId(null);
    setScoreDraft('');
    scoreCancelRef.current = null;
  }, [id]);
  const say = useCallback((text: string) => {
    setAnnounce(text);
  }, []);

  const store = useCore<KBProps, KBState, KBAction>(boardCore, props, env, (e) => {
    if (e.name === 'onMove') {
      const moved = e.payload as { cardId: string; fromColumnId: string; toColumnId: string; index: number };
      const targetColumn = columns.find((c) => c.id === moved.toColumnId);
      if (!dragAllowed || disabledSet.has(moved.toColumnId)) {
        const message = t('denied', { column: targetColumn?.label ?? moved.toColumnId });
        setDenial(message);
        say(message);
        return;
      }
      setDenial(null);
      onMove?.(moved);
      const card = mergedCards.find((c) => c.id === moved.cardId);
      const column = targetColumn;
      const reorder = moved.fromColumnId === moved.toColumnId;
      const count = cardsIn(props, moved.toColumnId).length - (reorder ? 1 : 0) + 1;
      say(t(reorder ? 'reordered' : 'movedTo', {
        label: card?.label ?? '', column: column?.label ?? '', index: moved.index + 1, count,
      }));
    } else if (e.name === 'onCardOpen') onCardOpen?.(e.payload as BoardCard);
    else onLaneToggle?.(e.payload as { columnId: string; collapsed: boolean });
  });
  const state = store.get();
  const attrs = store.attrs();
  const states = store.states();
  const rootStates = [
    ...states,
    ...(disabledSet.size > 0 || !dragAllowed ? ['disabled'] : []),
    ...(loadingMore ? ['loading-more'] : []),
    ...(denial !== null ? ['failed'] : []),
  ];
  const loading = states.includes('loading');
  const filtered = states.includes('filtered');

  // Edge help: dragover carries pointer coords since native drag suppresses events.
  const advancedAt = useRef(0);
  const frame = useRef({ narrow, base, band, step });
  frame.current = { narrow, base, band, step };
  /** The scrollable ancestor a vertical edge scrolls, else the page. */
  const scroller = useCallback((el: HTMLElement | null): HTMLElement | null => {
    for (let p = el?.parentElement ?? null; p !== null; p = p.parentElement) {
      const oy = getComputedStyle(p).overflowY;
      if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight) return p;
    }
    return document.scrollingElement as HTMLElement | null;
  }, []);
  useEffect(() => {
    const onDragOver = (e: DragEvent) => {
      const el = host.current;
      const lift = store.get().lift;
      if (el === null || lift === null || lift.via !== 'pointer') return;
      const r = el.getBoundingClientRect();
      const top = Math.max(r.top, 0);
      const bottom = Math.min(r.bottom, window.innerHeight);
      const dy = e.clientY < top + frame.current.band ? -frame.current.step : e.clientY > bottom - frame.current.band ? frame.current.step : 0;
      if (dy !== 0) scroller(el)?.scrollBy(0, dy);
      const edge = e.clientX > r.right - frame.current.band ? 1 : e.clientX < r.left + frame.current.band ? -1 : 0;
      if (!frame.current.narrow || edge === 0) { advancedAt.current = 0; return; }
      const now = performance.now();
      if (now - advancedAt.current < frame.current.base) return;
      advancedAt.current = now;
      setVisible((v) => {
        const i = columns.findIndex((c) => c.id === (v ?? columns[0]?.id));
        return i < 0 ? v : columns[Math.min(columns.length - 1, Math.max(0, i + edge))]!.id;
      });
    };
    window.addEventListener('dragover', onDragOver);
    return () => window.removeEventListener('dragover', onDragOver);
  }, [store, scroller, columns]);

  // Map contract key names: spacebar is ' ' and chords use modifier keys.
  const norm = (e: ReactKeyboardEvent<HTMLElement>): string =>
    (e.key === ' ' ? 'Space' : e.key === 'Enter' && (e.metaKey || e.ctrlKey) ? 'Mod+Enter' : e.key);
  // Board keys apply to cards or a lifted drag only; other controls keep own keys.
  const hasKeys = (e: ReactKeyboardEvent<HTMLElement>): boolean => {
    const target = e.target as HTMLElement | null;
    if (target === null || target.closest('[data-menu]') !== null) return false;
    return target.getAttribute('data-part') === 'card' || store.get().lift !== null;
  };
  const onKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (!hasKeys(e) || !store.key(norm(e))) return;
    e.preventDefault();
  };
  // Capture Enter before RAC's drag handler so it opens the focused card's record.
  const hotkey = (key: string): boolean => key === 'Enter' || key === 'Mod+Enter';
  const onKeyDownCapture = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (!hasKeys(e)) return;
    const key = norm(e);
    if (!hotkey(key) || !store.key(key)) return;
    e.preventDefault();
    e.stopPropagation();
  };
  const onKeyUpCapture = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (hasKeys(e) && hotkey(norm(e))) e.stopPropagation();
  };

  // What is on screen and where the tab stop is (§8.2).
  const openCols = columns.filter((c) => !state.collapsed.includes(c.id));
  const narrowTarget = visible ?? openCols[0]?.id ?? columns[0]?.id ?? null;
  const visibleCols = narrow ? columns.filter((c) => c.id === narrowTarget) : columns;
  const shownIds = new Set(visibleCols.flatMap((c) => cardsIn(props, c.id).map((x) => x.id)));
  const firstCard = visibleCols.length > 0 ? cardsIn(props, visibleCols[0]!.id)[0]?.id ?? null : null;
  const roving = state.focus !== null && shownIds.has(state.focus) ? state.focus : firstCard;
  const displayCount = (col: BoardColumn): number => {
    const deletedHere = cards.filter((c) => c.columnId === col.id && deletedIds.includes(c.id)).length;
    return Math.max(0, col.count - deletedHere);
  };
  const shownCount = columns.reduce((n, c) => n + displayCount(c), 0);
  const totalCount = total ?? shownCount;

  const openCard = (card: BoardCard) => {
    store.dispatch({ type: 'open', cardId: card.id });
  };

  const closeMenu = (): void => { returnFocus.current = true; setMenu(null); };
  const openMenu = (menuKey: string, atIndex: number): void => { setOptionAt(atIndex < 0 ? 0 : atIndex); setMenu(menuKey); };

  /** The column list every control opens. It IS a listbox: ONE tab stop on the box, the active option named
   *  by aria-activedescendant and moved by the arrows -- not four separate tab stops with no arrow contract. */
  const columnMenu = (menuKey: string, onPick: (columnId: string) => void, current?: string): ReactNode => {
    const open = menu === menuKey;
    const optionId = (i: number): string => `${id}-${menuKey}-option-${columns[i]?.id ?? i}`;
    const commit = (i: number): void => { const c = columns[i]; if (c !== undefined) { onPick(c.id); closeMenu(); } };
    const onMenuKey = (e: ReactKeyboardEvent<HTMLElement>): void => {
      const last = columns.length - 1;
      if (e.key === 'ArrowDown') { e.preventDefault(); setOptionAt((a) => Math.min(last, a + 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setOptionAt((a) => Math.max(0, a - 1)); }
      else if (e.key === 'Home') { e.preventDefault(); setOptionAt(0); }
      else if (e.key === 'End') { e.preventDefault(); setOptionAt(last < 0 ? 0 : last); }
      else if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); commit(optionAt); }
      else if (e.key === 'Escape') { e.preventDefault(); closeMenu(); }
      // Tabbing out closes the list without returning focus to its trigger.
      else if (e.key === 'Tab') { returnFocus.current = false; setMenu(null); }
    };
    return bodyPortal(
      <div
        data-menu
        id={`${id}-${menuKey}-menu`}
        role="listbox"
        aria-label={t('column')}
        hidden={!open}
        aria-activedescendant={open ? optionId(optionAt) : undefined}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={onMenuKey}
        tabIndex={0}
        ref={open ? menuPanelRef : undefined}
        style={{
          left: menuBox?.left ?? 0,
          top: menuBox?.top ?? 0,
          maxHeight: menuBox?.maxHeight,
        }}
        className={`pointer-events-auto fixed z-[var(--layer-popover)] flex max-h-[var(--component-sheet-height-max)] w-[min(var(--component-kanban-column-width),calc(100vw-2*var(--space-2)))] flex-col gap-1 overflow-y-auto rounded-[var(--component-panel-radius)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-1 shadow-md${open ? ' ds-menu-drop' : ''}`}
      >
        {columns.map((c, i) => (
          <div
            key={c.id}
            id={optionId(i)}
            role="option"
            aria-selected={current === undefined ? visible === c.id : c.id === current}
            data-active={i === optionAt}
            onClick={() => commit(i)}
            className={`${TOUCH} w-full justify-start px-2 text-caption text-text-body hover:bg-surface-hover data-[active=true]:bg-surface-hover`}
          >
            <span className="truncate">{c.label}</span>
          </div>
        ))}
      </div>,
    );
  };

  useEffect(() => {
    if (scoreEditId === null) return;
    if (!mergedCards.some((entry) => entry.id === scoreEditId)) {
      scoreEditIdRef.current = null;
      setScoreEditId(null);
      setScoreDraft('');
    }
  }, [mergedCards, scoreEditId]);

  const beginScoreEdit = (c: BoardCard) => {
    if (!c.scoreEditable) return;
    scoreCancelRef.current = null;
    scoreEditIdRef.current = c.id;
    setScoreDraft(c.score ?? '');
    setScoreEditId(c.id);
  };
  const cancelScoreEdit = (c: BoardCard) => {
    if (scoreEditIdRef.current !== c.id) return;
    scoreEditIdRef.current = null;
    scoreCancelRef.current = c.id;
    setScoreEditId(null);
    setScoreDraft('');
  };
  const commitScoreEdit = (c: BoardCard, value?: string) => {
    if (scoreEditIdRef.current !== c.id) return;
    scoreEditIdRef.current = null;
    const raw = (value ?? scoreDraft).trim();
    setScoreEditId(null);
    setScoreDraft('');
    if (raw === (c.score ?? '')) return;
    if (!onCardScoreChange) return;
    try {
      void Promise.resolve(onCardScoreChange(c.id, raw === '' ? null : raw)).catch(() => undefined);
    } catch {
      /* parent reports validation errors */
    }
  };
  const scoreSlot = (c: BoardCard): ReactNode => {
    if (c.score === undefined) return null;
    if (scoreEditId === c.id) {
      const stop = (event: { stopPropagation: () => void }) => event.stopPropagation();
      return (
        <span
          className="ribbon-score-edit"
          onClick={stop}
          onPointerDown={stop}
          onMouseDown={stop}
          onKeyDown={stop}
        >
          <input
            ref={scoreInputRef}
            className="ribbon-score-input"
            aria-label={`Score for ${c.label}`}
            inputMode="decimal"
            autoComplete="off"
            autoFocus
            value={scoreDraft}
            onChange={(event) => setScoreDraft(event.target.value)}
            onBlur={(event) => {
              if (scoreCancelRef.current === c.id) {
                scoreCancelRef.current = null;
                return;
              }
              commitScoreEdit(c, event.currentTarget.value);
            }}
            onKeyDown={(event) => {
              event.stopPropagation();
              if (event.key === 'Enter') {
                event.preventDefault();
                commitScoreEdit(c, event.currentTarget.value);
              } else if (event.key === 'Escape') {
                event.preventDefault();
                cancelScoreEdit(c);
              }
            }}
          />
        </span>
      );
    }
    if (c.scoreRollup) {
      const rollupTitle = c.scoreTitle ?? 'Rollup of sub-issues';
      return (
        <span
          className="ribbon-score-pill ribbon-score-pill--rollup"
          title={rollupTitle}
          role="img"
          aria-label={`${c.score ?? '0'}, ${rollupTitle}`}
        >
          <Layers aria-hidden="true" data-icon />
          <span>{c.score ?? '0'}</span>
        </span>
      );
    }
    if (!c.scoreEditable) {
      return (
        <span
          className={`ribbon-score-pill${c.score === null || c.score === '' ? ' ribbon-score-pill--empty' : ''}`}
          aria-label={c.score ?? 'No score'}
        >
          {c.score ?? '–'}
        </span>
      );
    }
    return (
      <button
        type="button"
        className={`ribbon-score-pill${c.score === null || c.score === '' ? ' ribbon-score-pill--empty' : ''}`}
        aria-label={c.score === null || c.score === '' ? `Set score for ${c.label}` : c.score}
        title={c.score === null || c.score === '' ? 'Set score' : `Score ${c.score}`}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          beginScoreEdit(c);
        }}
        onPointerDown={(event) => event.stopPropagation()}
        onMouseDown={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
      >
        {c.score ?? '–'}
      </button>
    );
  };

  const card = (c: BoardCard, col: BoardColumn, laneId: string | null): ReactNode => {
    const word = wordOf(col.state);
    const busy = saving && state.moved === c.id;
    const shown = busy ? 'running' : word;
    const Glyph = shown === null ? null : GLYPH[shown as Word];
    const lifted = state.lift?.cardId === c.id;
    const tab = c.id === roving;
    const actorName = typeof (c.actor as { name?: unknown } | null)?.name === 'string' ? (c.actor as { name: string }).name : null;
    const laneName = laneId === null ? null : lanes.find((l) => l.id === laneId)?.label ?? null;
    const cardSubIssues = subIssues.filter((s) => s.parentId === c.id);
    const subIssueBlock = cardSubIssues.length > 0 ? (
      <div className="flex min-w-0 flex-col gap-1">
        <span className="contents" onClick={(event) => event.stopPropagation()}>
          <Button
            bare
            data-part="sub-issue-toggle"
            aria-expanded={expandedSub.has(c.id)}
            aria-label={t('toggleSubIssues', { label: c.label })}
            tabIndex={tab ? 0 : -1}
            onActivate={() => {
              const next = new Set(expandedSub);
              const open = !next.has(c.id);
              if (open) next.add(c.id); else next.delete(c.id);
              setExpandedSub(next);
              onSubIssueToggle?.({ cardId: c.id, expanded: open });
            }}
            className={`${TOUCH} justify-start px-1 text-caption text-text-muted`}
          >
            {expandedSub.has(c.id)
              ? <ChevronDown aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />
              : <ChevronRight aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />}
            <span>{t('subIssues', { count: cardSubIssues.length })}</span>
          </Button>
        </span>
        {expandedSub.has(c.id) && cardSubIssues.map((child) => (
          <div key={child.id} data-part="sub-issue" className="flex min-w-0 items-center gap-1 rounded-sm bg-surface-lane px-2 py-1 text-caption text-text-body">
            {child.leading ? (
              <span data-part="leading" className="inline-flex shrink-0 items-center">
                {child.leading}
              </span>
            ) : null}
            <span className="min-w-0 flex-1 truncate">{child.label}</span>
            {child.score !== undefined ? (
              <span
                data-part="estimate"
                className={`ribbon-score-pill${child.score === null || child.score === '' ? ' ribbon-score-pill--empty' : ''}`}
                aria-label={child.score ?? 'No score'}
              >
                {child.score ?? '–'}
              </span>
            ) : child.estimate ? (
              <span data-part="estimate" className="shrink-0 whitespace-nowrap text-caption tabular-nums text-text-muted">
                {child.estimate}
              </span>
            ) : null}
            {child.done ? <span className="shrink-0 text-text-muted">{t('done')}</span> : null}
          </div>
        ))}
      </div>
    ) : null;

    if (ribbon) {
      const prStatus = c.prStatus ?? null;
      const actorInitials = actorName ? ribbonInitials(actorName) : null;
      return (
        <article
          data-part="card"
          data-card-id={c.id}
          {...cardAttrs(state, props, c.id)}
          aria-label={c.label}
          title={c.label}
          tabIndex={tab ? 0 : -1}
          onPointerEnter={() => onCardPrefetch?.(c)}
          onPointerDown={() => onCardPrefetch?.(c)}
          onFocus={() => {
            onCardPrefetch?.(c);
            store.dispatch({ type: 'focus', cardId: c.id });
          }}
          onClick={() => openCard(c)}
          style={{ '--ribbon-accent': c.typeColor || 'var(--color-brand-500)' } as CSSProperties}
          className={[
            'ribbon-card', FOCUS,
            c.scoreRollup ? 'ribbon-card--parent' : '',
            lifted ? 'ribbon-card--lifted' : '',
            state.focus === c.id ? 'ribbon-card--focused' : '',
            busy ? 'pointer-events-none' : '',
          ].filter(Boolean).join(' ')}
        >
          <div className="ribbon-card-line">
            {c.typeIcon ? <span className="ribbon-ico" aria-hidden="true">{c.typeIcon}</span> : null}
            <span className="ribbon-title">{c.label}</span>
            {scoreSlot(c)}
          </div>
          <div className="ribbon-meta">
            {c.keyLabel ? <span className="ribbon-key">{c.keyLabel}</span> : null}
            {prStatus ? (
              <span
                className={`ribbon-pr ribbon-pr-${prStatus}`}
                role="img"
                aria-label={c.prLabel ?? `Pull request ${prStatus}`}
                title={c.prLabel ?? undefined}
              >
                <GitPullRequest aria-hidden="true" data-icon />
              </span>
            ) : null}
            {c.overdue ? <span className="ribbon-pill">{t('overdue')}</span> : null}
            {c.blocked ? <span className="ribbon-pill">{t('blocked')}</span> : null}
            {busy ? <span className="ribbon-pill">{t('saving')}</span> : null}
            {actorName && actorInitials ? (
              <span
                className="ribbon-avatar"
                data-variant={ribbonAvatarVariant(actorName)}
                title={actorName}
                role="img"
                aria-label={actorName}
              >
                {actorInitials}
              </span>
            ) : null}
            {narrow && laneName !== null ? (
              <span className="ribbon-lane" title={laneName}>{laneName}</span>
            ) : null}
            <span className="sr-only" onClick={(event) => event.stopPropagation()}>
              <Button
                bare
                data-part="control"
                data-actions="move"
                aria-label={t('moveTo')}
                aria-haspopup="listbox"
                aria-expanded={menu === c.id}
                tabIndex={tab ? 0 : -1}
                disabled={saving}
                onClickCapture={(event) => { menuAnchor.current = event.currentTarget as HTMLElement; }}
                onActivate={() => (menu === c.id ? closeMenu() : openMenu(c.id, columns.findIndex((x) => x.id === col.id)))}
              >
                {t('moveTo')}
              </Button>
            </span>
            {columnMenu(c.id, (columnId) => store.dispatch({ type: 'moveTo', cardId: c.id, columnId }), col.id)}
          </div>
          {subIssueBlock}
        </article>
      );
    }

    return (
      <article
        data-part="card"
        data-card-id={c.id}
        {...cardAttrs(state, props, c.id)}
        aria-label={c.label}
        title={c.label}
        tabIndex={tab ? 0 : -1}
        onPointerEnter={() => onCardPrefetch?.(c)}
        onPointerDown={() => onCardPrefetch?.(c)}
        onFocus={() => {
          onCardPrefetch?.(c);
          store.dispatch({ type: 'focus', cardId: c.id });
        }}
        onClick={() => openCard(c)}
        className={[
          'relative flex min-w-0 flex-col rounded-[var(--component-panel-radius)] border-[length:var(--border-width-hairline)] border-border-card bg-surface-card p-2 motion-safe:transition-transform duration-[var(--duration-base)] ease-[var(--easing-standard)]', GAP, FOCUS,
          lifted
            ? 'cursor-grabbing opacity-[var(--opacity-disabled)] motion-safe:scale-[1.03] motion-safe:rotate-[1.5deg] motion-safe:shadow-md'
            : 'cursor-grab shadow-sm hover:bg-surface-hover active:bg-surface-pressed motion-safe:active:scale-[var(--motion-press-scale)]',
          state.focus === c.id ? 'ring-[length:var(--focus-ring-width)] ring-focus-ring ring-offset-[length:var(--focus-ring-offset)] ring-offset-surface-default' : '',
          busy ? 'pointer-events-none' : '',
        ].filter(Boolean).join(' ')}
      >
        <div className="flex min-w-0 items-center gap-1">
          <span data-part="grip" aria-hidden="true" className="inline-flex shrink-0 text-text-muted">
            <GripVertical className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />
          </span>
          {c.leading ? (
            <span data-part="leading" className="inline-flex shrink-0 items-center">
              {c.leading}
            </span>
          ) : null}
          <span className="min-w-0 flex-1 truncate text-body text-text-body">{c.label}</span>
          <div className="relative flex shrink-0 items-center">
            {/* The control names the move; the list sits outside the card's click. */}
            <span className="contents" onClick={(event) => event.stopPropagation()}>
              <Button
                bare
                data-part="control"
                data-actions="move"
                aria-label={t('moveTo')}
                aria-haspopup="listbox"
                aria-expanded={menu === c.id}
                tabIndex={tab ? 0 : -1}
                disabled={saving}
                onClickCapture={(event) => { menuAnchor.current = event.currentTarget as HTMLElement; }}
                onActivate={() => (menu === c.id ? closeMenu() : openMenu(c.id, columns.findIndex((x) => x.id === col.id)))}
                className={`${TOUCH} text-text-muted`}
              >
                <Move data-icon aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />
              </Button>
            </span>
            {columnMenu(c.id, (columnId) => store.dispatch({ type: 'moveTo', cardId: c.id, columnId }), col.id)}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {c.overdue && (
            <span data-part="chip" className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-sm border-[length:var(--border-width-hairline)] border-state-overdue px-1 text-caption text-state-overdue">
              <AlertOctagon aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />
              {t('overdue')}
            </span>
          )}
          {c.blocked && (
            <span data-part="chip" className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-sm border-[length:var(--border-width-hairline)] border-state-breached px-1 text-caption text-state-breached">
              <Ban aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />
              {t('blocked')}
            </span>
          )}
          {shown !== null && Glyph !== null && (
            <span data-part="indicator" className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-sm px-1 text-caption text-text-muted">
              <Glyph aria-hidden="true" className={`h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0 ${shown === 'running' ? 'ds-spin' : ''}`} />
              {busy ? t('saving') : t(shown)}
            </span>
          )}
          {shown === null && col.state !== undefined && col.state !== '' && (
            <span data-part="indicator" className="inline-flex shrink-0 items-center whitespace-nowrap rounded-sm px-1 text-caption text-text-muted">
              {col.state}
            </span>
          )}
          {c.estimate ? (
            <span data-part="estimate" className="inline-flex shrink-0 items-center whitespace-nowrap rounded-sm px-1 text-caption tabular-nums text-text-muted">
              {c.estimate}
            </span>
          ) : null}
          {actorName !== null && (
            <>
              <span data-part="avatar" className="inline-flex shrink-0">
                <Avatar size="sm" name={actorName} />
              </span>
              <span data-part="chip" title={actorName} className="min-w-0 truncate text-caption text-text-muted">{actorName}</span>
            </>
          )}
          {narrow && laneName !== null && (
            <span data-part="lane-label" title={laneName} className="inline-flex min-w-0 items-center gap-1 text-caption text-text-muted">
              {/* The lane glyph keeps the caption distinct from the card's actor. */}
              <Rows3 aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />
              <span className="min-w-0 truncate">{laneName}</span>
            </span>
          )}
        </div>
        {subIssueBlock}
      </article>
    );
  };

  /** The slot a KEYBOARD lift arms: a position in the lane the lifted card itself sits in. RAC draws the
   *  pointer's own indicator, so this one exists only while `via` is `keyboard` -- never both at once. */
  const armedSlot = (col: BoardColumn): { laneId: string | null; index: number } | null => {
    const lift = state.lift;
    if (lift === null || lift.columnId !== col.id) return null;
    if (!banded) return { laneId: null, index: lift.index };
    const laneId = props.cards.find((c) => c.id === lift.cardId)?.laneId ?? null;
    const inLane = laneId === null ? [] : cardsIn(props, col.id, laneId).filter((c) => c.id !== lift.cardId);
    return { laneId, index: Math.min(lift.index, inLane.length) };
  };

  // inert takes the slot wrapper out of the accessibility tree as decoration.
  const keyboardSlot = (
    <GridListItem key={SLOT_ID} id={SLOT_ID} textValue=" " isDisabled inert className="min-w-0">
      <div data-part="drop-indicator" aria-hidden="true" className="min-h-[var(--component-field-height)] shrink-0 rounded-md border-[length:var(--border-width-thin)] border-dashed border-focus-ring bg-surface-selected ds-list-enter" />
    </GridListItem>
  );

  const quickTypeOptions = quickAddTypes ?? [];
  const hasQuickTypes = quickTypeOptions.length > 0;
  const quickDefaultTypeId =
    quickAddDefaultTypeId ?? quickTypeOptions.find((type) => type.isDefault)?.id ?? '';
  const quickTypeHasDefault = quickTypeOptions.some((type) => type.isDefault) || Boolean(quickAddDefaultTypeId);
  const selectedQuickType = quickTypeOptions.find((type) => type.id === quickTypeId) ?? null;

  useEffect(() => {
    if (quickAt === null || !hasQuickTypes) return;
    if (quickTypeId && quickTypeOptions.some((type) => type.id === quickTypeId)) return;
    if (quickDefaultTypeId && quickDefaultTypeId !== quickTypeId) setQuickTypeId(quickDefaultTypeId);
  }, [quickAt, quickTypeId, quickTypeOptions, quickDefaultTypeId, hasQuickTypes]);

  const columnBody = (col: BoardColumn, i: number): ReactNode => {
    const collapsed = state.collapsed.includes(col.id);
    const over = breached(col);
    const word = wordOf(col.state);
    const WordGlyph = word === null ? null : GLYPH[word];
    const rail = over ? 'var(--color-state-breached)' : word === null ? null : RAIL[word];
    // The core slot is for keyboard lifts only; RAC draws the pointer indicator.
    const armed = collapsed || state.lift?.via !== 'keyboard' ? null : armedSlot(col);
    const isArmed = !collapsed && state.lift?.columnId === col.id;
    const isDisabled = disabledSet.has(col.id);
    const quickForm = (laneId: string | null): ReactNode => {
      const key = `${col.id}|${laneId ?? ''}`;
      if (quickAt !== key) {
        return (
          <Button
            bare
            data-part="quick-add"
            data-actions="quick-add"
            aria-label={t('quickAdd')}
            onActivate={() => {
              setQuickAt(key);
              setQuickLabel('');
              setQuickTypeId(quickDefaultTypeId);
            }}
            className={`${TOUCH} w-full justify-start px-2 text-caption text-text-muted`}
          >
            <span>{ribbon ? '+ Add work item' : t('quickAdd')}</span>
          </Button>
        );
      }
      return (
        <form
          data-part="quick-add-form"
          onSubmit={(event) => {
            event.preventDefault();
            const label = quickLabel.trim();
            if (label === '') return;
            const payload: { columnId: string; laneId: string | null; label: string; typeId?: string | null } = {
              columnId: col.id, laneId, label,
            };
            if (hasQuickTypes) payload.typeId = quickTypeId || null;
            onQuickAdd?.(payload);
            setQuickAt(null);
            setQuickLabel('');
            say(t('added', { label }));
          }}
          className="flex min-w-0 items-center gap-1"
        >
          {hasQuickTypes ? (
            <span
              data-part="quick-add-type"
              className="inline-flex min-w-0 shrink-0 items-center gap-1 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-1"
            >
              {selectedQuickType?.icon ? (
                <span data-part="quick-add-type-icon" aria-hidden="true" className="inline-flex shrink-0 items-center">
                  {selectedQuickType.icon}
                </span>
              ) : null}
              <select
                data-part="quick-add-type-select"
                aria-label={t('ticketType')}
                value={quickTypeId}
                onChange={(event) => setQuickTypeId(event.target.value)}
                className="min-w-0 bg-transparent text-caption text-text-body focus-visible:outline-none"
              >
                {quickTypeHasDefault ? null : <option value="">{t('noType')}</option>}
                {quickTypeOptions.map((type) => (
                  <option key={type.id} value={type.id}>{type.label}</option>
                ))}
              </select>
            </span>
          ) : null}
          <input
            data-part="quick-add-input"
            aria-label={t('quickAdd')}
            value={quickLabel}
            onChange={(event) => setQuickLabel(event.target.value)}
            className={`${TOUCH} min-w-0 flex-1 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-body text-text-body`}
          />
          <button
            type="submit"
            data-part="quick-add-submit"
            className={`${TOUCH} rounded-sm bg-surface-brand px-2 text-caption text-text-on-brand`}
          >
            {t('add')}
          </button>
        </form>
      );
    };
    const lazyList = (items: BoardCard[], key: string): { items: BoardCard[]; more: number } => {
      if (lazyRows <= 0) return { items, more: 0 };
      const shown = lazyShown[key] ?? lazyRows;
      return { items: items.slice(0, shown), more: Math.max(0, items.length - shown) };
    };
    const body = banded
      ? bands.map((lane) => {
          const inLane = cardsIn(props, col.id, lane.id);
          const lazy = lazyList(inLane, `${col.id}|${lane.id}`);
          const at = armed !== null && armed.laneId === lane.id ? armed.index : null;
          return (
            <div key={lane.id} data-part="lane" data-lane-id={lane.id} title={lane.label} className={`flex min-w-0 grow flex-col rounded-sm bg-surface-lane p-2 ${GAP}`}>
              <div className="flex min-w-0 items-center gap-1">
                <span data-part="lane-label" title={lane.label} className="min-w-0 flex-1 truncate text-caption text-text-muted">{lane.label}</span>
                <span data-part="lane-count" className="shrink-0 rounded-full bg-surface-hover px-2 text-caption tabular-nums text-text-muted">{inLane.length}</span>
              </div>
              <CardList
                columnId={col.id} items={lazy.items} store={store} props={props} t={t} say={say} label={lane.label}
                slotAt={at} slot={keyboardSlot} renderCard={(c) => card(c, col, lane.id)}
                canDrag={dragAllowed && !isDisabled} dragPreview={dragPreview}
              />
              {lazy.more > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  data-part="lazy-more"
                  onActivate={() => setLazyShown((prev) => ({ ...prev, [`${col.id}|${lane.id}`]: (prev[`${col.id}|${lane.id}`] ?? lazyRows) + lazyRows }))}
                  className={`${TOUCH} w-full justify-center text-caption text-text-muted`}
                >
                  <span>{t('showMore', { count: lazy.more })}</span>
                </Button>
              )}
              {inLane.length === 0 && (
                <div data-part="empty" data-text="wrap" className="break-words text-caption text-text-muted">{at === null ? (ribbon ? 'No work items' : t('empty')) : t('dropHere')}</div>
              )}
              {quickAdd && !isDisabled && quickForm(lane.id)}
            </div>
          );
        })
      : (() => {
          const list = cardsIn(props, col.id);
          const lazy = lazyList(list, `${col.id}|`);
          const at = armed === null ? null : armed.index;
          return (
            <div className={`flex min-w-0 grow flex-col ${GAP}`}>
              <CardList
                columnId={col.id} items={lazy.items} store={store} props={props} t={t} say={say} label={col.label}
                slotAt={at} slot={keyboardSlot} renderCard={(c) => card(c, col, c.laneId)}
                canDrag={dragAllowed && !isDisabled} dragPreview={dragPreview}
              />
              {lazy.more > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  data-part="lazy-more"
                  onActivate={() => setLazyShown((prev) => ({ ...prev, [`${col.id}|`]: (prev[`${col.id}|`] ?? lazyRows) + lazyRows }))}
                  className={`${TOUCH} w-full justify-center text-caption text-text-muted`}
                >
                  <span>{t('showMore', { count: lazy.more })}</span>
                </Button>
              )}
              {list.length === 0 && (
                <div data-part="empty" data-text="wrap" className="break-words text-caption text-text-muted">{at === null ? (ribbon ? 'No work items' : t('empty')) : t('dropHere')}</div>
              )}
              {quickAdd && !isDisabled && quickForm(null)}
            </div>
          );
        })();

    return (
      <div
        key={col.id}
        data-part="board-column"
        data-column-id={col.id}
        {...columnAttrs(state, props, env, col.id)}
        data-disabled={isDisabled ? 'true' : undefined}
        aria-disabled={isDisabled || undefined}
        // aria-expanded belongs on the disclosure that owns it, not the band.
        aria-expanded={undefined}
        style={{ '--i': Math.min(i, 8) } as CSSProperties}
        className={[
          'flex min-w-0 flex-col rounded-[var(--component-panel-radius)] border-[length:var(--border-width-hairline)] bg-surface-raised p-2 ds-card-enter', GAP,
          isArmed ? 'border-focus-ring motion-safe:scale-[1.005]' : 'border-border-card',
          // The frame is the container's: narrow fills it, wide uses lane widths.
          narrow ? 'w-full' : 'w-[var(--component-board-lane-width)] shrink-0 grow-0',
          fillHeight && !narrow ? 'min-h-0 h-full self-stretch' : '',
        ].join(' ')}
      >
        {rail !== null && !ribbon && <div data-part="rail" aria-hidden="true" style={{ background: rail }} className={`h-[var(--space-1)] w-full shrink-0 [transform-origin:var(--origin-inline-start)] rounded-full ${over ? 'ds-at-risk-pulse' : 'ds-active-wash'}`} />}
        <div data-part="column-header" className={`${ribbon ? 'ribbon-lane-head flex items-center' : `flex ${narrow ? 'flex-col items-stretch gap-1' : 'items-baseline justify-between gap-1'}`}`}>
          <Button
            variant="ghost"
            size="sm"
            aria-expanded={!collapsed}
            onActivate={() => store.dispatch({ type: 'toggleLane', columnId: col.id })}
            className={ribbon
              ? 'ribbon-lane-toggle min-h-0 w-full min-w-0 justify-start text-start'
              : `${TOUCH} ${narrow ? 'w-full' : 'min-w-0 flex-1'} justify-start px-0! text-start`}
          >
            {ribbon ? (
              <>
                <span className="ribbon-lane-dot" style={{ background: col.color || 'var(--color-brand-500)' }} aria-hidden="true" />
                <span className="ribbon-lane-title" title={col.label}>{col.label}</span>
              </>
            ) : (
              <>
                {collapsed
                  ? <ChevronRight data-icon aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0 text-text-muted" />
                  : <ChevronDown data-icon aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0 text-text-muted" />}
                <span className="min-w-0 truncate text-heading text-text-heading" title={col.label}>{col.label}</span>
                {/* The column's own state carrier: word and glyph beside label. */}
                {word !== null && WordGlyph !== null && (
                  <span data-part="indicator" className="inline-flex shrink-0 items-center gap-1 text-caption text-text-muted">
                    <WordGlyph aria-hidden="true" className={`h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0 ${word === 'running' ? 'ds-spin' : ''}`} />
                    {t(word)}
                  </span>
                )}
              </>
            )}
          </Button>
          {!ribbon ? (
            /* Count and WIP note stack vertically so the heading keeps its full width; in the narrow column they sit below it. */
            <span className={`flex shrink-0 gap-0.5 ${narrow ? 'flex-row items-center justify-end gap-1 self-end' : 'self-center flex-col items-end'}`}>
              <span data-part="badge" aria-label={t('count', { count: displayCount(col) })} className="whitespace-nowrap rounded-[var(--component-badge-radius)] bg-surface-hover px-2 text-caption tabular-nums text-text-body">{displayCount(col)}</span>
              {over && (
                <span data-part="marker" className="whitespace-nowrap rounded-sm bg-surface-hover px-2 text-caption text-text-body">
                  {t('wipBreach', { count: col.count, limit: col.wipLimit! })}
                </span>
              )}
              {!over && col.wipLimit !== null && (col.count === col.wipLimit
                ? <span data-part="marker" className="whitespace-nowrap px-1 text-caption text-state-at-risk">{t('wipAtLimit', { count: col.count })}</span>
                : <span data-part="marker" className="whitespace-nowrap px-1 text-caption text-text-muted">{col.count} / {col.wipLimit}</span>)}
            </span>
          ) : null}
        </div>
        {!collapsed && <div data-part="column-body" className={`flex min-w-0 grow flex-col rounded-sm ${GAP} ${isArmed ? 'bg-surface-selected' : ''} ${fillHeight && !narrow ? 'min-h-0 flex-1 overflow-y-auto' : ''}`}>{body}</div>}
      </div>
    );
  };

  const lifted = state.lift;

  return (
    <section
      {...rest}
      ref={attach}
      id={id}
      role="region"
      aria-label={label ?? t('board')}
      data-ui="kanban-board"
      data-part="root"
      {...attrs.root}
      data-state={rootStates.join(' ')}
      data-narrow={narrow ? 'true' : 'false'}
      data-variant={ribbon ? 'ribbon' : undefined}
      onKeyDown={onKeyDown}
      onKeyDownCapture={onKeyDownCapture}
      onKeyUpCapture={onKeyUpCapture}
      className={`group relative flex w-full min-w-0 flex-col gap-2 rounded-[var(--component-panel-radius)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-3 text-text-body shadow-sm ds-suspends ${ribbon ? 'ribbon-board' : ''} ${fillHeight ? 'h-full min-h-0' : ''} ${className ?? ''}`}
    >
      {(!ribbon || narrow || filtered || lifted !== null) ? (
      <div data-part="toolbar" role="toolbar" className="flex flex-wrap items-center gap-2">
        <div className={`relative ${narrow ? 'w-full' : ''}`}>
          {/* Narrow shows one column at a time; this reaches the others. */}
          <Button
            variant="ghost"
            size="sm"
            data-part="narrow-select"
            {...attrs['narrow-select']}
            aria-expanded={menu === 'narrow'}
            hidden={!narrow}
            disabled={lifted !== null}
            onClickCapture={(event) => { menuAnchor.current = event.currentTarget as HTMLElement; }}
            onActivate={() => (menu === 'narrow' ? closeMenu() : openMenu('narrow', columns.findIndex((c) => c.id === narrowTarget)))}
            className={`${TOUCH} w-full justify-between border-[length:var(--border-width-hairline)] border-border-default! px-2! text-base! text-text-body`}
          >
            <span className="min-w-0 truncate">{columns.find((c) => c.id === narrowTarget)?.label ?? t('column')}</span>
            <ChevronDown data-icon aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />
          </Button>
          {narrow && columnMenu('narrow', (columnId) => setVisible(columnId))}
        </div>

        {filtered && (
          <span className="flex flex-wrap items-center gap-2">
            {filterLabel !== null && (
              <span data-part="filter-chip" className="whitespace-nowrap rounded-sm bg-surface-hover px-2 text-caption text-text-body">{filterLabel}</span>
            )}
            <span data-part="filter-count" className="whitespace-nowrap text-caption text-text-muted">{t('filtered', { shown: shownCount, total: totalCount })}</span>
          </span>
        )}

        {/* Every column is one tap away while a card is in flight (§6.5). */}
        {narrow && lifted !== null && (
          <div className="flex flex-wrap gap-1">
            {columns.map((c) => (
              <Button
                key={c.id}
                variant="ghost"
                size="sm"
                data-part="control"
                data-actions="move-to-column"
                aria-current={c.id === narrowTarget}
                onActivate={() => {
                  const from = lifted.from;
                  store.dispatch({ type: 'over', columnId: c.id, index: cardsIn(props, c.id).length - (c.id === from ? 1 : 0) });
                  store.dispatch({ type: 'drop' });
                }}
                className={`${TOUCH} text-caption ${c.id === narrowTarget ? 'text-text-body' : 'text-text-muted'}`}
              >
                <span className="whitespace-nowrap">{c.label}</span>
                <span className="tabular-nums text-text-muted">{c.count}</span>
              </Button>
            ))}
          </div>
        )}
      </div>
      ) : null}

      {loading ? (
        // The skeleton mirrors the loaded tree so the reserved height matches.
        <div aria-hidden="true" className={`flex min-w-0 ${narrow ? 'flex-col' : 'flex-row flex-nowrap'} ${GAP} ${fillHeight && !narrow ? 'min-h-0 flex-1 items-stretch' : ''}`}>
          {visibleCols.map((c) => (
            <div key={c.id} className={`flex min-w-0 flex-col rounded-[var(--component-panel-radius)] border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-2 ${GAP} ${narrow ? 'w-full' : 'w-[var(--component-board-lane-width)] shrink-0 grow-0'} ${fillHeight && !narrow ? 'min-h-0' : ''}`}>
              <div data-part="column-header" className={`flex ${narrow ? 'flex-col gap-1' : 'items-baseline justify-between gap-1'}`}>
                <span data-part="skeleton" className="block h-[var(--component-field-height)] w-24 rounded-sm bg-[color:color-mix(in_srgb,var(--color-surface-sunken)_calc(var(--opacity-surface-faint)*100%),transparent)] ds-pulse" />
                <span data-part="skeleton" className="block h-[var(--component-field-height)] w-8 shrink-0 rounded-full bg-[color:color-mix(in_srgb,var(--color-surface-sunken)_calc(var(--opacity-surface-faint)*100%),transparent)] ds-pulse" />
              </div>
              {banded ? lanes.map((lane) => (
                <div key={lane.id} className={`flex min-w-0 flex-col rounded-sm bg-surface-lane p-2 ${GAP}`}>
                  <span data-part="skeleton" className="block h-[var(--space-4)] w-20 rounded-sm bg-[color:color-mix(in_srgb,var(--color-surface-sunken)_calc(var(--opacity-surface-faint)*100%),transparent)] ds-pulse" />
                  {[0, 1].map((i) => (
                    <span key={i} data-part="skeleton" className="block h-[var(--component-field-height)] w-full rounded-sm bg-[color:color-mix(in_srgb,var(--color-surface-sunken)_calc(var(--opacity-surface-faint)*100%),transparent)] ds-pulse" />
                  ))}
                </div>
              )) : (
                [0, 1, 2].map((i) => (
                  <span key={i} data-part="skeleton" className="block h-[var(--component-field-height)] w-full rounded-sm bg-[color:color-mix(in_srgb,var(--color-surface-sunken)_calc(var(--opacity-surface-faint)*100%),transparent)] ds-pulse" />
                ))
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className={`flex min-w-0 ${narrow ? 'flex-col' : 'flex-row flex-nowrap'} ${GAP} ${ribbon ? 'ribbon-lanes' : ''} ${fillHeight && !narrow ? 'min-h-0 flex-1 items-stretch' : ''}`}>{visibleCols.map((c, i) => columnBody(c, i))}</div>
      )}

      {deletable && (
        <div
          data-part="delete-zone"
          role="button"
          tabIndex={0}
          aria-label={t('deleteZone')}
          onClick={() => { if (state.lift !== null) setConfirmCard(state.lift.cardId); }}
          onKeyDown={(event) => {
            if ((event.key === 'Enter' || event.key === ' ') && state.lift !== null) { event.preventDefault(); setConfirmCard(state.lift.cardId); }
          }}
          onDragOver={(event) => { event.preventDefault(); }}
          onDrop={(event) => {
            event.preventDefault();
            let cardId = '';
            try { cardId = event.dataTransfer?.getData(CARD_TYPE) || event.dataTransfer?.getData('text/plain') || ''; } catch { cardId = ''; }
            if (cardId !== '') setConfirmCard(cardId);
          }}
          className={`${TOUCH} w-full justify-center rounded-md border-[length:var(--border-width-thin)] border-dashed border-error bg-surface-alert p-2 text-caption text-error`}
        >
          {t('deleteZone')}
        </div>
      )}

      {confirmCard !== null && (
        <div data-part="confirm" role="alertdialog" aria-label={t('deleteConfirmTitle')} className="flex flex-wrap items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-overlay p-2">
          <span className="min-w-0 flex-1 break-words text-body text-text-body">
            {t('deleteConfirm', { label: mergedCards.find((c) => c.id === confirmCard)?.label ?? confirmCard })}
          </span>
          <Button
            variant="primary"
            size="sm"
            data-part="confirm-action"
            onActivate={() => {
              const target = confirmCard;
              setConfirmCard(null);
              setDeletedIds((prev) => [...prev, target]);
              onDelete?.({ cardId: target });
              say(t('deleted', { label: mergedCards.find((c) => c.id === target)?.label ?? target }));
            }}
            className={`${TOUCH} px-2 text-caption`}
          >
            <span>{t('confirm')}</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            data-part="cancel-action"
            onActivate={() => setConfirmCard(null)}
            className={`${TOUCH} px-2 text-caption`}
          >
            <span>{t('cancel')}</span>
          </Button>
        </div>
      )}

      {(hasMore || loadMoreError !== null) && (
        <div className="flex flex-wrap items-center gap-2">
          {hasMore && (
            <Button
              variant="outline"
              size="sm"
              data-part="load-more"
              disabled={loadingMore}
              onActivate={() => onLoadMore?.()}
              className={`${TOUCH} px-2 text-caption`}
            >
              <span>{loadingMore ? t('loadingMore') : t('loadMore')}</span>
            </Button>
          )}
          {loadMoreError !== null && (
            <div data-part="load-more-error" role="alert" className="flex flex-wrap items-center gap-2 text-caption text-error">
              <span className="min-w-0 break-words">{loadMoreError}</span>
              <Button
                variant="outline"
                size="sm"
                data-part="retry-load-more"
                onActivate={() => onRetryLoadMore?.()}
                className={`${TOUCH} px-2 text-caption`}
              >
                <span>{t('retry')}</span>
              </Button>
            </div>
          )}
        </div>
      )}

      {denial !== null && (
        <div data-part="denial-overlay" role="alert" data-text="wrap" className="break-words rounded-sm bg-surface-alert p-2 text-caption text-error">
          {denial}
        </div>
      )}

      <span data-part="status" {...attrs.status} className="sr-only">{announce}</span>

      <div data-part="error" {...attrs.error} hidden={error === null} data-text="wrap" className="break-words rounded-sm bg-[color:color-mix(in_srgb,var(--color-error)_calc(var(--opacity-tint)*100%),transparent)] p-2 text-body text-error">
        {error ?? t('error')}
      </div>
    </section>
  );
});
