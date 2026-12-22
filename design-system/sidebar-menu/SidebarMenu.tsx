/**
 * Sidebar navigation menu component: collapsible rail, frame layout, and modal drawer.
 */
import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { ChevronRight, Dot, Lock, LockOpen, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { EmptyState } from '../empty-state/EmptyState';
import { Icon } from '../icon/Icon';
import { translatorFor } from '../messages';
import { breakpointValue, useMediaQuery } from '../core/_kit/use-core';
import { Skeleton } from '../skeleton/Skeleton';
import type { NavNode } from '../types';
// Import each part from its own file: the barrel makes every component depend on all.
import { Button } from '../button/Button';
import { Link } from '../link/Link';

/**
 * The ONE side navigation component: `sidebar` was merged into it. It owns three keys with ONE WRITER
 * each -- the collapse boolean, the open set and the lock -- so the rail collapse and the lock cannot
 * clobber one another, and it carries the menu at any depth. A parent row is ONE target that toggles its
 * group and never navigates; only leaves navigate. The accordion is PER LEVEL and is never seeded.
 */
export type SidebarSide = 'left' | 'right';
/**
 * `rail` is a column of its own at every width. `frame` is the areas of an application, beside an `AppShell`
 * frame: under `breakpoint.lg` it stays the collapsed rail and its expand control asks for the layer the phone
 * opens, over the content; and the icons keep the collapsed rail's column when it is wide or open.
 */
export type SidebarLayout = 'rail' | 'frame';
export type SidebarLock = 'open' | 'closed' | null;

export interface SidebarMenuProps extends Omit<React.HTMLAttributes<HTMLElement>, 'id'> {
  id: string;
  side?: SidebarSide;
  layout?: SidebarLayout;
  nodes: Array<NavNode>;
  collapsed?: boolean | null;
  openNodes?: Array<string> | null;
  multi?: boolean;
  lockable?: boolean;
  locked?: SidebarLock;
  /** On a desktop `frame`, a collapsed rail expands as an overlay while the pointer is over it or
   *  keyboard focus is inside it, without shifting the content beside it. It collapses again on
   *  leave/blur unless the lock pins it open. */
  hoverExpand?: boolean;
  open?: boolean;
  header?: ReactNode;
  footer?: ReactNode;
  onOpenNodesChange?: (ids: Array<string>) => void;
  onLockedChange?: (value: SidebarLock) => void;
  onOpenChange?: (open: boolean) => void;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** The node to mark current, BRANCH or leaf alike -- so a host that owns the tree's selection can
   *  state it without it being derived from the URL. Unset/null keeps the URL-resolved leaf. */
  currentId?: string | null;
  /** The node the reader activated, by id. A branch still toggles its group AND reports; a leaf
   *  reports instead of navigating. Names no prop the component declares, so it is a NON-state event. */
  onNodeActivate?: (id: string) => void;
}

/**
 * Storage key for the sidebar's collapsed flag.
 *
 * @param id - Sidebar menu id.
 * @returns The storage key.
 */
const collapsedKeyOf = (id: string): string => `ui:sidebar-menu:collapsed:${id}`;
/**
 * Storage key for the sidebar's open node list.
 *
 * @param id - Sidebar menu id.
 * @returns The storage key.
 */
const openKeyOf = (id: string): string => `ui:sidebar-menu:open:${id}`;
/**
 * Storage key for the sidebar's lock value.
 *
 * @param id - Sidebar menu id.
 * @returns The storage key.
 */
const lockedKeyOf = (id: string): string => `ui:sidebar-menu:locked:${id}`;

/**
 * Storage is hostile input: anything that is not exactly the declared shape means the declared default.
 *
 * @param key - Storage key to read.
 * @returns The stored boolean, or null.
 */
const readBool = (key: string): boolean | null => {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    const value = JSON.parse(raw) as unknown;
    return typeof value === 'boolean' ? value : null;
  } catch {
    return null;
  }
};
/**
 * Read the stored lock value, validating its shape.
 *
 * @param key - Storage key to read.
 * @returns The stored lock value, or null.
 */
const readLock = (key: string): SidebarLock => {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    const value = JSON.parse(raw) as unknown;
    return value === 'open' || value === 'closed' ? value : null;
  } catch {
    return null;
  }
};
/**
 * The stored path is shaped, so it is versioned: `{v:1, open:[...]}`. An unknown `v` is dropped.
 *
 * @param key - Storage key to read.
 * @returns Valid stored open node ids.
 */
const readPath = (key: string): Array<string> => {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return [];
    const value = JSON.parse(raw) as { v?: unknown; open?: unknown };
    if (!value || value.v !== 1 || !Array.isArray(value.open)) return [];
    return value.open.filter((x): x is string => typeof x === 'string');
  } catch {
    return [];
  }
};
/**
 * Write a value to storage, ignoring blocked storage.
 *
 * @param key - Storage key.
 * @param value - JSON-serializable value.
 */
const write = (key: string, value: unknown): void => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage blocked: the menu still works, it just forgets */
  }
};

/**
 * An id absent from the tree is dropped; a path that is no longer a chain is truncated to its valid prefix.
 *
 * @param nodes - Navigation tree nodes.
 * @param ids - Stored open node ids.
 * @returns Valid chain of open node ids.
 */
function validPath(nodes: Array<NavNode>, ids: Array<string>): Array<string> {
  const chain: Array<string> = [];
  let level = nodes;
  for (const id of ids) {
    const found = level.find((n) => n.id === id);
    if (!found || !found.children || found.children.length === 0) break;
    chain.push(id);
    level = found.children;
  }
  return chain;
}

/**
 * All descendant node ids of one node, depth-first.
 *
 * @param node - Node whose descendants are collected.
 * @returns Descendant node ids.
 */
const descendants = (node: NavNode): Array<string> =>
  (node.children ?? []).flatMap((child) => [child.id, ...descendants(child)]);

/**
 * Ancestor ids of one node, root first.
 *
 * @param nodes - Navigation tree nodes.
 * @param id - Node id to locate.
 * @returns Ancestor node ids.
 */
const ancestorsOf = (nodes: Array<NavNode>, id: string): Array<string> => {
  const walk = (list: Array<NavNode>, up: Array<string>): Array<string> | null => {
    for (const node of list) {
      if (node.id === id) return up;
      const hit = walk(node.children ?? [], [...up, node.id]);
      if (hit) return hit;
    }
    return null;
  };
  return walk(nodes, []) ?? [];
};

/**
 * Label of one node by id.
 *
 * @param nodes - Navigation tree nodes.
 * @param id - Node id to locate.
 * @returns The node label, or an empty string.
 */
const labelOf = (nodes: Array<NavNode>, id: string): string => {
  const walk = (list: Array<NavNode>): string | null => {
    for (const node of list) {
      if (node.id === id) return node.label;
      const hit = walk(node.children ?? []);
      if (hit) return hit;
    }
    return null;
  };
  return walk(nodes) ?? '';
};

/**
 * Whether any node in the tree still has unloaded children.
 *
 * @param nodes - Navigation tree nodes.
 * @returns True when a node has undefined children.
 */
const containsAsync = (nodes: Array<NavNode>): boolean =>
  nodes.some((n) => n.children === undefined || (n.children.length > 0 && containsAsync(n.children)));

/**
 * The nav panel's declared gap, read from the token the system ships rather than a literal in this file.
 *
 * @returns The panel offset in pixels.
 */
const navPanelOffset = (): number => {
  if (typeof document === 'undefined') return 6;
  const px = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--component-nav-panel-offset'));
  return Number.isFinite(px) && px >= 0 ? px : 6;
};

/** What Tab can reach inside the layer: out of the accessibility tree and out of a hidden group's box. */
const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
/**
 * Collect visible focusable descendants under one root.
 *
 * @param root - Element to search.
 * @returns Focusable elements in document order.
 */
const focusableIn = (root: HTMLElement): Array<HTMLElement> => {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => el.getClientRects().length > 0 && el.getAttribute('aria-hidden') !== 'true',
  );
};

/**
 * Current document path, search and hash.
 *
 * @returns The current route string.
 */
const here = (): string => (typeof location === 'undefined' ? '' : location.pathname + location.search + location.hash);
/**
 * Resolved against the DOCUMENT's own URL, so a relative, absolute or hash href all compare fairly.
 *
 * @param href - Href to compare with the current route.
 * @returns True when the href resolves to the current route.
 */
const sameHref = (href: string): boolean => {
  if (typeof location === 'undefined') return false;
  try {
    const url = new URL(href, location.href);
    return url.pathname + url.search + url.hash === here();
  } catch {
    return false;
  }
};

/**
 * The navigation signal: a history or hash navigation re-reads the current route.
 *
 * @returns The current route string.
 */
function useLocation(): string {
  const [at, setAt] = useState(() => here());
  useEffect(() => {
    const read = () => setAt(here());
    window.addEventListener('popstate', read);
    window.addEventListener('hashchange', read);
    return () => {
      window.removeEventListener('popstate', read);
      window.removeEventListener('hashchange', read);
    };
  }, []);
  return at;
}

/**
 * The first leaf whose href is the current route -- at most one in the tree, ever.
 *
 * @param nodes - Navigation tree nodes.
 * @param at - Current route string.
 * @returns The matching leaf and its ancestor trail, or null.
 */
function findCurrent(nodes: Array<NavNode>, at: string): { id: string; trail: Array<string> } | null {
  const walk = (list: Array<NavNode>, trail: Array<string>): { id: string; trail: Array<string> } | null => {
    for (const node of list) {
      if (node.children && node.children.length > 0) {
        const hit = walk(node.children, [...trail, node.id]);
        if (hit) return hit;
      } else if (node.href && at !== '' && sameHref(node.href)) {
        return { id: node.id, trail };
      }
    }
    return null;
  };
  return at === '' ? null : walk(nodes, []);
}

const ROW =
  'relative flex min-h-[var(--component-nav-row-height)] w-full items-center gap-2 rounded-md ' +
  'text-start text-body text-text-body transition-[color,transform] duration-fast ease-standard hover:bg-surface-hover ' +
  'motion-safe:active:scale-[var(--motion-press-scale)]  ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] ' +
  'focus-visible:ring-offset-surface-default cursor-pointer ' +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] ' +
  'aria-disabled:cursor-not-allowed aria-disabled:opacity-[var(--opacity-disabled)]';

/** A composed Button wraps the children it is handed in a `label` slot of its own, and the rail's parts are
 *  not inline: inside that wrapper they would STACK -- a 62 px row where the geometry says 44. `display:
 *  contents` takes the wrapper out of the box tree, so the rail's parts are laid out by the ROW frame again,
 *  exactly as they were when the row WAS the button; `whitespace-normal` keeps the declared `clamp:2` label
 *  alive under the primitive's own `whitespace-nowrap`, which inherits straight through `contents`. Only the
 *  composed BUTTONS carry it: a `Link` renders its children unwrapped, and the selector would land on the
 *  rail's own label there and take its box away. */
const COMPOSE = '[&>span[data-part=label]]:contents [&>span[data-part=label]]:whitespace-normal';

interface RowCtx {
  railed: boolean;
  inPanel: boolean;
}

export const SidebarMenu = forwardRef<HTMLElement, SidebarMenuProps>(function SidebarMenu(
  {
    id,
    side = 'left',
    layout = 'rail',
    nodes,
    collapsed,
    openNodes,
    multi = false,
    lockable = false,
    locked,
    hoverExpand = false,
    open = false,
    header,
    footer,
    onOpenNodesChange,
    onLockedChange,
    onOpenChange,
    onCollapsedChange,
    currentId,
    onNodeActivate,
    className,
    ...rest
  },
  ref,
) {
  const t = translatorFor('sidebar-menu');
  const collapsedKey = collapsedKeyOf(id);
  const openKey = openKeyOf(id);
  const lockedKey = lockedKeyOf(id);
  const at = useLocation();

  const [internalCollapsed, setInternalCollapsed] = useState<boolean>(() => readBool(collapsedKey) ?? false);
  const [internalLocked, setInternalLocked] = useState<SidebarLock>(() => readLock(lockedKey));
  // Restore is gated: read stored path only while lock is open; never seed otherwise.
  const [internalOpen, setInternalOpen] = useState<Array<string>>(() =>
    (locked ?? readLock(lockedKey)) === 'open' ? validPath(nodes, readPath(openKey)) : [],
  );
  const [pressed, setPressed] = useState<string | null>(null);
  const [flyout, setFlyout] = useState<{ id: string; top: number; left: number; right: number } | null>(null);
  /** The rail's name for the row the pointer or focus is on. It is a LAYER, not a child of the rail: the
   *  rail clips its own overflow (measured: the body is `overflow-x-hidden` and the root `overflow-hidden`,
   *  so an in-flow tooltip can never paint past the 4rem rail), and only a `fixed` layer escapes a clip set
   *  by an ancestor that is not its containing block. `auto` on the unused edge is what keeps it a tip and
   *  not a full-width band. */
  const [railTip, setRailTip] = useState<{ label: string; top: number; left: number | 'auto'; right: number | 'auto' } | null>(
    null,
  );

  const rootRef = useRef<HTMLElement | null>(null);
  const toggleRef = useRef<HTMLButtonElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  const isCollapsed = collapsed ?? internalCollapsed;
  const lock = locked ?? internalLocked;
  const openList = useMemo(() => (openNodes ?? internalOpen) as Array<string>, [openNodes, internalOpen]);
  const drawerOpen = open === true;
  /** The lock is a PIN, not a second collapse: it overrides the rendered position, never the collapsed key. */
  const belowLg = useMediaQuery(`(width < ${breakpointValue('lg', '1024px')})`);
  const overContent = layout === 'frame' && belowLg;
  /** Hover/focus expand is a desktop frame affordance only: the mobile drawer and an explicit lock
   *  pin each own their own expansion. */
  const hoverExpandable =
    layout === 'frame' && hoverExpand && !drawerOpen && !overContent && isCollapsed && lock === null;
  const hoverExpanded = hoverExpandable && (hovered || focused);
  /** The open drawer has the room for its labels, whatever the rail beside it was. */
  const railed = drawerOpen
    ? false
    : hoverExpanded
      ? false
      : lock === 'open'
        ? false
        : lock === 'closed' || overContent
          ? true
          : isCollapsed;
  /** In the COLLAPSED rail every branch is closed, so the lock is absent -- unless the pin itself is what
   *  collapsed it, in which case the header has to carry the control that releases it. */
  const showLock = lockable && (!railed || lock !== null);

  // currentId wins over the route (branch or leaf alike); unset keeps the route's leaf.
  const current = useMemo(
    () => (currentId === undefined || currentId === null ? findCurrent(nodes, at) : { id: currentId, trail: ancestorsOf(nodes, currentId) }),
    [nodes, at, currentId],
  );
  const openSet = useMemo(() => new Set(openList), [openList]);
  const loading = containsAsync(nodes);

  const states = [
    lock === 'open' ? 'locked-open' : lock === 'closed' ? 'locked-closed' : '',
    railed ? 'collapsed' : 'expanded',
    drawerOpen ? 'open' : 'closed',
    loading ? 'loading' : '',
    nodes.length === 0 ? 'empty' : '',
  ].filter(Boolean);

  const emitOpen = useCallback(
    (next: Array<string>) => {
      if (openNodes === undefined || openNodes === null) {
        setInternalOpen(next);
        write(openKey, { v: 1, open: next });
      }
      onOpenNodesChange?.(next);
    },
    [openNodes, openKey, onOpenNodesChange],
  );

  /** The accordion, per level, at every depth: opening a node closes its siblings and every deeper node. */
  const toggleNode = useCallback(
    (node: NavNode) => {
      const wasOpen = openSet.has(node.id);
      if (!wasOpen) {
        const keep = multi ? openList : ancestorsOf(nodes, node.id);
        emitOpen([...keep.filter((x) => x !== node.id), node.id]);
      } else {
        const drop = new Set([node.id, ...descendants(node)]);
        emitOpen(openList.filter((x) => !drop.has(x)));
      }
    },
    [nodes, openList, openSet, multi, emitOpen],
  );

  const closeDrawer = useCallback(() => onOpenChange?.(false), [onOpenChange]);

  /** Activating a leaf clears the open set; a route change is a close path, so the drawer goes with it. */
  const activateLeaf = useCallback(() => {
    emitOpen([]);
    if (drawerOpen) closeDrawer();
  }, [emitOpen, drawerOpen, closeDrawer]);

  // Drawer is modal: focus enters, siblings inert, focus returns on every close.
  useEffect(() => {
    if (!drawerOpen) return undefined;
    const node = rootRef.current;
    const active = document.activeElement as HTMLElement | null;
    // The opener left with the layer, so focus may already be on body.
    const back = active === document.body ? toggleRef.current : active;
    node?.querySelector<HTMLElement>('[data-part="link"], [data-part="trigger"]')?.focus();
    const siblings = Array.from(node!.parentElement!.children).filter((el) => {
      const part = el.getAttribute('data-part');
      return el !== node && part !== 'scrim' && part !== 'tooltip' && !el.hasAttribute('inert');
    });
    siblings.forEach((el) => el.setAttribute('inert', ''));
    const body = document.body;
    const previous = body.style.overflow;
    body.style.overflow = 'hidden';
    return () => {
      body.style.overflow = previous;
      siblings.forEach((el) => el.removeAttribute('inert'));
      if (back?.isConnected) back.focus();
    };
  }, [drawerOpen]);

  // Lock key is written whenever the lock moves; collapsed key has its own writer.
  const settledLock = useRef<SidebarLock | undefined>(undefined);
  useEffect(() => {
    if (settledLock.current === lock) return;
    const first = settledLock.current === undefined;
    settledLock.current = lock;
    if (!first || lock !== null) write(lockedKey, lock);
  }, [lock, lockedKey]);

  // A collapsing rail hides its rows; focus must land somewhere real, never on `body`.
  useEffect(() => {
    if (!railed) return;
    const active = document.activeElement as HTMLElement | null;
    if (active && rootRef.current?.contains(active) && active !== toggleRef.current) toggleRef.current?.focus();
  }, [railed]);

  const onRootKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    // Tab wraps first to last inside the open drawer instead of leaving it.
    if (event.key === 'Tab' && drawerOpen) {
      const list = focusableIn(rootRef.current!);
      if (list.length > 0) {
        const first = list[0]!;
        const last = list[list.length - 1]!;
        const active = document.activeElement as HTMLElement | null;
        const inside = active !== null && rootRef.current?.contains(active) === true;
        if (event.shiftKey && (!inside || active === first)) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (!inside || active === last)) {
          event.preventDefault();
          first.focus();
        }
      }
    }
    if (event.key !== 'Escape') return;
    const deepest = [...openList].sort((a, b) => ancestorsOf(nodes, b).length - ancestorsOf(nodes, a).length)[0];
    if (deepest) {
      event.stopPropagation();
      emitOpen(openList.filter((x) => x !== deepest));
      rootRef.current
        ?.querySelector<HTMLElement>(`[data-node="${CSS.escape(deepest)}"]`)
        ?.querySelector<HTMLElement>('[data-part="trigger"], [data-part="link"]')
        ?.focus();
      return;
    }
    if (drawerOpen) {
      event.stopPropagation();
      closeDrawer();
      return;
    }
    // Nothing open and no drawer: the key is NOT handled, so it propagates to the host.
  };

  const openFlyout = (node: NavNode, trigger: HTMLElement) => {
    const box = trigger.getBoundingClientRect();
    const offset = navPanelOffset();
    setFlyout(
      side === 'right'
        ? { id: node.id, top: box.top, left: 0, right: Math.max(0, window.innerWidth - box.left + offset) }
        : { id: node.id, top: box.top, left: box.right + offset, right: 0 },
    );
  };

  /** The rail row's own name, shown as a layer while the pointer or focus is on it. Logical: a tip opens
   *  toward the row's END edge, so RTL needs no second branch in the markup. */
  const showTip = (node: NavNode, target: HTMLElement) => {
    const box = target.getBoundingClientRect();
    const offset = navPanelOffset();
    const rtl = typeof document !== 'undefined' && getComputedStyle(target).direction === 'rtl';
    setRailTip(
      rtl
        ? { label: node.label, top: box.top + box.height / 2, left: 'auto', right: Math.max(0, window.innerWidth - box.left + offset) }
        : { label: node.label, top: box.top + box.height / 2, left: box.right + offset, right: 'auto' },
    );
  };

  const renderRows = (list: Array<NavNode>, depth: number, ctx: RowCtx, groupId?: string, open?: boolean): ReactNode => (
    <ul
      data-part="group"
      id={groupId}
      hidden={open === false}
      inert={open === false}
      className="relative m-0 flex list-none flex-col gap-3 p-0"
      style={{ '--row-depth': String(depth) } as CSSProperties}
    >
      {list.map((node) => renderRow(node, depth, ctx))}
    </ul>
  );

  const renderRow = (node: NavNode, depth: number, ctx: RowCtx): ReactNode => {
    const kids = node.children;
    const loaded = kids !== undefined && kids !== null;
    // Pending children mean a loading trigger, not a leaf: busy row owns its group.
    const pending = kids === undefined;
    const hasKids = pending || (loaded && kids.length > 0);
    const disabled = node.disabled === true;
    const isRootRail = ctx.railed && !ctx.inPanel && depth === 0;
    const isCurrent = current?.id === node.id;
    const onCurrentTrail = !isCurrent && current !== null && current.trail.includes(node.id);
    const flyoutOpen = isRootRail && loaded && hasKids && flyout?.id === node.id;
    const inlineOpen = hasKids && openSet.has(node.id);
    const shown = isRootRail ? flyoutOpen : inlineOpen;

    const rowStates = [
      disabled ? 'disabled' : '',
      hasKids ? (shown ? 'expanded' : 'collapsed') : '',
      isCurrent ? 'current' : '',
      onCurrentTrail ? 'contains-current' : '',
      pressed === node.id ? 'active' : '',
    ].filter(Boolean);

    const labelClass = [
      'min-w-0 flex-1 line-clamp-2 text-start',
      ctx.railed && depth === 0 ? 'sr-only' : '',
    ]
      .filter(Boolean)
      .join(' ');

    // Rail inset !-weighted over Button's px-4 keeps icons centred and indents.
    const indent = isRootRail
      ? 'justify-center px-0!'
      : layout === 'frame'
        ? 'ps-[calc((var(--component-sidebar-size-collapsed)-var(--icon-size-md))/2-var(--space-2)-var(--border-width-hairline)+var(--component-nav-indent-step)*var(--row-depth))]! pe-2!'
        : 'ps-[calc(var(--component-nav-indent-step)*var(--row-depth))]! pe-2!';

    const shared = {
      // Weighted ! so the primitive's font-medium cannot flatten current-row weight.
      className: [ROW, indent, isCurrent ? 'bg-surface-selected! font-medium!' : 'font-normal!'].join(' '),
      onPointerDown: () => setPressed(node.id),
      onPointerUp: () => setPressed(null),
      onPointerLeave: () => setPressed(null),
      onBlur: () => setPressed(null),
    };

    const groupId = `${id}-group-${node.id}`;
    // Ancestor current leaf is stated in a hidden description naming the destination.
    const descriptionId = onCurrentTrail && current ? `${id}-current-${node.id}` : undefined;

    const inner = (
      <>
        <span
          data-ui="sidebar-menu"
          data-part="icon"
          aria-hidden="true"
          className="flex size-[var(--icon-size-md)] shrink-0 items-center justify-center [&>svg]:size-full"
        >
          {depth === 0 || isRootRail ? (
            node.icon ? (
              <Icon name={node.icon} size="md" aria-hidden="true" focusable="false" />
            ) : (
              <Dot aria-hidden="true" focusable="false" className="size-[var(--icon-size-md)]" />
            )
          ) : null}
        </span>
        <span data-ui="sidebar-menu" data-part="label" className={labelClass} title={node.label}>
          {node.label}
        </span>
        {/* Only when present: an empty indicator box would read as a missing glyph. */}
        {onCurrentTrail || hasKids ? (
          <span data-ui="sidebar-menu" data-part="indicator" aria-hidden="true" className="ms-auto flex shrink-0 items-center gap-1 text-text-muted">
            {onCurrentTrail ? <span className="size-2 rounded-full bg-surface-brand ds-dot-breath ds-suspends" /> : null}
            <ChevronRight
              className={[
                'size-[var(--icon-size-sm)] transition-transform duration-base ease-standard rtl:rotate-180 motion-reduce:transition-none',
                shown ? 'rotate-90' : '',
              ].join(' ')}
            />
          </span>
        ) : null}
        {onCurrentTrail && descriptionId ? (
          <span className="sr-only" id={descriptionId}>
            {labelOf(nodes, current!.id)}
          </span>
        ) : null}
      </>
    );

    // Row trigger is Button; data-ui separates parts; onClick chains currentTarget.
    const row = hasKids ? (
      <Button
        {...shared}
        className={[shared.className, COMPOSE].join(' ')}
        variant="ghost"
        data-part="trigger"
        aria-expanded={shown}
        aria-controls={isRootRail ? `${groupId}-panel` : groupId}
        // A pending branch announces loading on the row that owns the placeholder.
        aria-busy={pending || undefined}
        aria-describedby={descriptionId}
        aria-current={isCurrent ? 'page' : undefined}
        disabled={disabled}
        onClick={(event) => {
          if (isRootRail) {
            if (flyoutOpen) setFlyout(null);
            else openFlyout(node, event.currentTarget);
          }
          // Toggle behavior unchanged; report which folder the reader chose.
          toggleNode(node);
          onNodeActivate?.(node.id);
        }}
      >
        {inner}
      </Button>
    ) : node.href && !onNodeActivate ? (
      <Link
        {...shared}
        // Row !-weighted over inline-link variant: body ink, no underline.
        className={[shared.className, 'no-underline! text-text-body!'].join(' ')}
        data-part="link"
        href={node.href}
        aria-current={isCurrent ? 'page' : undefined}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : undefined}
        // aria-disabled does not stop an <a>; cancel the activation explicitly.
        onClick={(event) => {
          if (disabled) event.preventDefault();
        }}
        onActivate={() => {
          if (!disabled) activateLeaf();
        }}
      >
        {inner}
      </Link>
    ) : (
      // Host-owned activation renders a non-navigating leaf; otherwise unchanged.
      <Button
        {...shared}
        className={[shared.className, COMPOSE].join(' ')}
        variant="ghost"
        data-part="trigger"
        aria-current={isCurrent ? 'page' : undefined}
        disabled={disabled}
        onActivate={() => {
          if (onNodeActivate) onNodeActivate(node.id);
          else activateLeaf();
        }}
      >
        {inner}
      </Button>
    );

    // In the rail level-1 branch moves to flyout; pending branches own their group.
    const children = isRootRail ? null : pending ? (
      <ul
        data-part="group"
        id={groupId}
        aria-busy="true"
        className="relative m-0 flex list-none flex-col gap-3 p-0"
        style={{ '--row-depth': String(depth + 1) } as CSSProperties}
      >
        <li data-part="item" className="list-none">
          <div data-part="skeleton" aria-busy="true" className="flex flex-col gap-2 p-2">
            <Skeleton variant="menu" />
          </div>
        </li>
      </ul>
    ) : hasKids ? (
      renderRows(kids, depth + 1, ctx, groupId, inlineOpen)
    ) : null;

    const panel =
      isRootRail && loaded && hasKids ? (
        <div
          data-part="panel"
          hidden={!flyoutOpen}
          style={{ top: flyout?.top ?? 0, left: flyout?.left ?? 0, right: flyout?.right ?? 0 }}
          className="fixed z-[var(--layer-popover)] max-h-[var(--component-nav-panel-max-height,70svh)] w-[var(--component-sidebar-size-expanded)] overflow-y-auto rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-2 shadow-[var(--component-nav-panel-shadow)]"
        >
          <p className="px-3 py-1 text-caption font-medium text-text-muted">{node.label}</p>
          {renderRows(kids, 0, { ...ctx, inPanel: true }, `${groupId}-panel`, true)}
        </div>
      ) : null;

    return (
      <li
        data-part="item"
        data-node={node.id}
        data-state={rowStates.length ? rowStates.join(' ') : undefined}
        className={[
          'relative list-none',
          // [length:...] keeps px; bar sits in the rail inset beside the icon column.
          isCurrent
            ? '-ms-2 border-s-[length:var(--component-nav-row-current-bar)] border-surface-brand ps-[calc(var(--space-2)-var(--component-nav-row-current-bar))]'
            : '',
        ]
          .filter(Boolean)
          .join(' ')}
        // Rail row name shows as a layer on pointer/focus; the li owns both handlers.
        onPointerEnter={(event) => {
          if (ctx.railed) showTip(node, event.currentTarget);
        }}
        onPointerLeave={() => {
          if (ctx.railed) setRailTip(null);
        }}
        onFocus={(event) => {
          if (ctx.railed) showTip(node, event.currentTarget);
        }}
        onBlur={() => {
          if (ctx.railed) setRailTip(null);
        }}
        key={node.id}
      >
        {depth > 0 && !isRootRail ? (
          <span
            aria-hidden="true"
            className={[
              'pointer-events-none absolute inset-y-0 w-px bg-[var(--component-nav-tree-guide)]',
              // Current item starts at rail edge; others at the rail inset.
              isCurrent
                ? 'start-[calc(var(--component-nav-indent-step)*var(--row-depth)-var(--component-nav-row-current-bar))]'
                : 'start-[calc(var(--component-nav-indent-step)*var(--row-depth)-var(--space-2))]',
            ].join(' ')}
          />
        ) : null}
        {row}
        {panel}
        {children}
      </li>
    );
  };

  const rootClass = [
    'isolate flex shrink-0 flex-col border-border-card bg-surface-canvas',
    side === 'right' ? 'border-s' : 'border-e',
    // Open layer stretches between insets; h-full under top pushed footer off-screen.
    drawerOpen
      ? 'fixed inset-y-0 z-[var(--layer-drawer)] w-full shadow-lg max-sm:top-[var(--component-header-height)] sm:w-[var(--component-sidebar-size-expanded)]'
      : hoverExpanded
        ? // Hover/focus expansion leaves flow; spacer below holds content place.
          'absolute inset-y-0 z-[var(--layer-drawer)] w-[var(--component-sidebar-size-expanded)] overflow-hidden shadow-lg max-sm:hidden'
        : [
            'relative h-full',
            railed ? 'w-[var(--component-sidebar-size-collapsed)]' : 'w-[var(--component-sidebar-size-expanded)]',
            'overflow-hidden max-sm:hidden',
          ].join(' '),
    drawerOpen || hoverExpanded ? (side === 'right' ? 'end-0' : 'start-0') : '',
    'ds-suspends motion-safe:transition-transform motion-safe:duration-base motion-safe:ease-standard',
    hoverExpand ? 'motion-safe:transition-[transform,width]' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  /** The header's own controls keep their LAYOUT only -- `w-fit` so a control never becomes a full row,
   *  and `ms-auto` on the lock and the close. The floor, the inset, the radius, the chrome and the focus
   *  ring are the Button primitive's, and this component no longer restates them. */
  const iconButton = 'ms-auto w-fit';
  const iconOnly = 'size-[var(--icon-size-md)] shrink-0';

  return (
    <>
      <nav
        {...rest}
        ref={(node) => {
          rootRef.current = node;
          if (typeof ref === 'function') ref(node);
          else if (ref) (ref as { current: HTMLElement | null }).current = node;
        }}
        className={rootClass}
        data-ui="sidebar-menu"
        data-part="root"
        data-state={states.join(' ')}
        data-side={side}
        data-menu-id={id}
        // Open layer is a modal dialog over a scrim; closed rail keeps navigation role.
        role={drawerOpen ? 'dialog' : undefined}
        aria-modal={drawerOpen ? true : undefined}
        onKeyDown={onRootKeyDown}
        onPointerEnter={() => {
          if (hoverExpandable) setHovered(true);
        }}
        onPointerLeave={() => {
          if (hovered) setHovered(false);
          setRailTip(null);
        }}
        onFocus={(event) => {
          // Focusing the toggle on collapse bounce must not re-expand the overlay.
          if (hoverExpandable && event.target !== toggleRef.current) setFocused(true);
        }}
        onBlur={(event) => {
          if (!focused) return;
          const next = event.relatedTarget as Node | null;
          if (next && rootRef.current?.contains(next)) return;
          setFocused(false);
        }}
      >
        <div data-part="header" className="flex shrink-0 items-center gap-3 border-b-[length:var(--border-width-hairline)] border-border-card p-2">
          <Button
            variant="ghost"
            data-part="toggle"
            ref={toggleRef}
            hidden={drawerOpen}
            className={['w-fit', COMPOSE].join(' ')}
            aria-expanded={!railed}
            title={railed ? t('expand') : t('collapse')}
            onActivate={() => {
              if (overContent) {
                onOpenChange?.(true);
                return;
              }
              // Hover-expanded rail is already collapsed; drop transient expansion.
              if (hoverExpanded) {
                setHovered(false);
                setFocused(false);
                return;
              }
              const next = !railed;
              if (collapsed === undefined || collapsed === null) {
                setInternalCollapsed(next);
                write(collapsedKey, next);
              }
              onCollapsedChange?.(next);
            }}
          >
            <span data-ui="sidebar-menu" data-part="icon" aria-hidden="true" className="flex size-[var(--icon-size-md)] shrink-0 items-center justify-center [&>svg]:size-full">
              {railed ? (
                <PanelLeftOpen className={['rtl:rotate-180', iconOnly].join(' ')} />
              ) : (
                <PanelLeftClose className={['rtl:rotate-180', iconOnly].join(' ')} />
              )}
            </span>
            <span className="sr-only">{railed ? t('expand') : t('collapse')}</span>
          </Button>
          {/* The lock is always releasable and absent from the collapsed rail. */}
          {/* Lock persists when set or released and never writes the collapsed key. */}
          {showLock ? (
            <Button
              variant="ghost"
              data-part="lock"
              aria-pressed={lock === 'open'}
              title={t('lock')}
              className={['cursor-pointer', iconButton, COMPOSE].join(' ')}
              onActivate={() => {
                const next: SidebarLock = lock === 'open' ? null : 'open';
                // Releasing the pin also drops transient hover/focus expansion.
                if (next === null) {
                  setHovered(false);
                  setFocused(false);
                }
                if (locked === undefined || locked === null) {
                  setInternalLocked(next);
                  write(lockedKey, next);
                }
                onLockedChange?.(next);
              }}
            >
              <span data-ui="sidebar-menu" data-part="icon" aria-hidden="true" className="flex size-[var(--icon-size-md)] shrink-0 items-center justify-center [&>svg]:size-full">
                {lock === 'open' ? <Lock className={iconOnly} /> : <LockOpen className={iconOnly} />}
              </span>
              <span className="sr-only">{t('lock')}</span>
            </Button>
          ) : null}
          {header}
          <Button
            variant="ghost"
            data-part="close"
            hidden={!drawerOpen}
            className={['cursor-pointer', iconButton, COMPOSE].join(' ')}
            onActivate={closeDrawer}
          >
            <span data-ui="sidebar-menu" data-part="icon" aria-hidden="true" className="flex size-[var(--icon-size-md)] shrink-0 items-center justify-center [&>svg]:size-full">
              <X className={iconOnly} />
            </span>
            <span className="whitespace-nowrap">{t('close')}</span>
          </Button>
        </div>
        {/* The body owns its vertical scroll and NEVER scrolls sideways (M2). */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden p-2">
          {nodes.length > 0 ? renderRows(nodes, 0, { railed, inPanel: false }) : null}
          <div data-part="empty" hidden={nodes.length > 0} className="p-3">
            <EmptyState title={t('empty')} />
          </div>
          {/* One skeleton always in frame; pending branch owns it. */}
          {!loading ? (
            <div data-part="skeleton" hidden className="flex flex-col gap-2 p-2">
              <Skeleton variant="menu" />
            </div>
          ) : null}
        </div>
        <div data-part="footer" hidden={footer == null} className="mt-auto shrink-0 border-t-[length:var(--border-width-hairline)] border-border-card p-2">
          {footer}
        </div>
      </nav>
      {/* Open layer leaves the row; content keeps its place beside it. */}
      {overContent && drawerOpen ? (
        <div aria-hidden="true" className="w-[var(--component-sidebar-size-collapsed)] shrink-0 max-sm:hidden" />
      ) : null}
      {/* Inert spacer holds the collapsed column so content never shifts. */}
      {hoverExpanded ? (
        <div
          data-ui="sidebar-menu"
          data-part="hover-spacer"
          aria-hidden="true"
          inert
          className="w-[var(--component-sidebar-size-collapsed)] shrink-0 max-sm:hidden"
        />
      ) : null}
      {/* Tooltip is a fixed sibling outside the rail's overflow-hidden clip. */}
      {railed && railTip ? (
        <span
          data-ui="sidebar-menu"
          data-part="tooltip"
          aria-hidden="true"
          style={{ top: railTip.top, left: railTip.left, right: railTip.right }}
          className="pointer-events-none fixed z-[var(--layer-popover)] -translate-y-1/2 whitespace-nowrap rounded-md bg-[var(--component-tooltip-bg)] px-2 py-1 text-caption text-[var(--component-tooltip-fg)] shadow-md"
        >
          {railTip.label}
        </span>
      ) : null}
      {/* Scrim sits below the sticky header so its close stays hit-testable. */}
      <div
        data-part="scrim"
        hidden={!drawerOpen}
        aria-hidden="true"
        onClick={closeDrawer}
        className="fixed inset-0 z-[calc(var(--layer-sticky)-1)] bg-scrim opacity-[var(--opacity-scrim)]"
      />
    </>
  );
});
