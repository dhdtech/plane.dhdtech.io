/** Portal target manager, layer stacking policy and scroll lock for modal portals. */

export type ModalPortalLayer = 'base' | 'sticky' | 'drawer' | 'dialog' | 'popover' | 'notifications' | 'toast';
export type ModalPortalPosition = 'center' | 'top';

/** BR-4: base < sticky < drawer < dialog < popover < notifications < toast. */
export const LAYER_ORDER: readonly ModalPortalLayer[] = [
  'base',
  'sticky',
  'drawer',
  'dialog',
  'popover',
  'notifications',
  'toast',
];

/** Stacking order inside one layer: a later open sits above an earlier one. */
const LAYER_RANK: Record<ModalPortalLayer, number> = {
  base: 0,
  sticky: 1,
  drawer: 2,
  dialog: 3,
  popover: 4,
  notifications: 5,
  toast: 6,
};

export interface PortalStackEntry {
  readonly id: string;
  readonly layer: ModalPortalLayer;
  readonly order: number;
  readonly onDismiss: () => void;
}

const nodes = new Map<string, HTMLElement>();
let stack: PortalStackEntry[] = [];
let nextId = 0;
let scrollLocks = 0;

/**
 * Resolve the target a portal id renders into: the explicit target, else the existing portal
 * node's parent, else document.body.
 *
 * @param portalId - Logical portal id.
 * @param explicit - Optional explicit target element.
 * @returns The resolved target element.
 */
export function resolvePortalTarget(portalId: string, explicit?: HTMLElement | null): HTMLElement {
  if (explicit && explicit.isConnected) return explicit;
  const cached = nodes.get(portalId);
  if (cached?.parentElement) return cached.parentElement;
  if (typeof document !== 'undefined') {
    const existing = findPortalNode(portalId);
    if (existing?.parentElement) return existing.parentElement;
    return document.body;
  }
  return explicit ?? (undefined as unknown as HTMLElement);
}

/**
 * Find a portal node in the document by portal id.
 *
 * @param portalId - Logical portal id.
 * @returns The node or null.
 */
function findPortalNode(portalId: string): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  const direct = document.getElementById(`portal-${portalId}`);
  if (direct) return direct;
  for (const el of document.querySelectorAll<HTMLElement>('[data-portal-id][data-part="portal"]')) {
    if (el.getAttribute('data-portal-id') === portalId) return el;
  }
  return null;
}

/**
 * Create the portal node for a portal id or reuse the one already in the document.
 *
 * @param portalId - Logical portal id.
 * @param explicit - Optional explicit target element.
 * @returns The portal node, or null outside the browser.
 */
export function ensurePortalNode(portalId: string, explicit?: HTMLElement | null): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  let node = nodes.get(portalId);
  if (!node || !node.isConnected) {
    node =
      findPortalNode(portalId) ??
      ((): HTMLElement => {
        const el = document.createElement('div');
        el.id = `portal-${portalId}`;
        el.setAttribute('data-portal-id', portalId);
        el.setAttribute('data-ui', 'modal-portal');
        el.setAttribute('data-part', 'portal');
        el.className = 'contents';
        return el;
      })();
  }
  const target = resolvePortalTarget(portalId, explicit);
  if (node.parentElement !== target) target.appendChild(node);
  nodes.set(portalId, node);
  return node;
}

/**
 * Register an open portal in the layer stack and compute its z-index.
 *
 * @param layer - Layer the portal belongs to.
 * @param onDismiss - Closes this portal when it is the topmost entry.
 * @returns Entry id, order within the layer and the CSS z-index.
 */
export function openPortal(
  layer: ModalPortalLayer,
  onDismiss: () => void,
): { id: string; order: number; zIndex: string } {
  const id = `modal-portal-${++nextId}`;
  const order = stack.filter((e) => e.layer === layer).reduce((max, e) => Math.max(max, e.order), 0) + 1;
  stack = [...stack, { id, layer, order, onDismiss }];
  return { id, order, zIndex: `calc(var(--layer-${layer}) * 100 + ${order})` };
}

/**
 * Remove a closed portal from the layer stack.
 *
 * @param id - Entry id returned by `openPortal`.
 * @returns Nothing.
 */
export function closePortal(id: string): void {
  stack = stack.filter((e) => e.id !== id);
}

/**
 * The topmost open portal, ranked by layer order then open order within the layer.
 *
 * @returns The top entry, or null when none is open.
 */
export function topPortal(): PortalStackEntry | null {
  const sorted = [...stack].sort((a, b) => LAYER_RANK[a.layer] - LAYER_RANK[b.layer] || a.order - b.order);
  return sorted.at(-1) ?? null;
}

/**
 * Whether a portal id is the topmost open layer -- only it traps focus and handles Escape.
 *
 * @param id - Entry id to test.
 * @returns True when it is topmost.
 */
export function isTopPortal(id: string | null): boolean {
  if (!id) return false;
  return topPortal()?.id === id;
}

/**
 * Close the topmost portal through its own dismiss path.
 *
 * @returns True when a portal was dismissed.
 */
export function dismissTopPortal(): boolean {
  const top = topPortal();
  if (!top) return false;
  top.onDismiss();
  return true;
}

/**
 * Reference-counted body scroll lock shared by every open modal portal.
 *
 * @returns Nothing.
 */
export function lockScroll(): void {
  if (typeof document === 'undefined') return;
  if (scrollLocks === 0) {
    document.body.style.overflow = 'hidden';
    document.body.setAttribute('data-modal-scroll-locked', '');
  }
  scrollLocks += 1;
}

/**
 * Release one body scroll lock; the body is restored when the last portal closes.
 *
 * @returns Nothing.
 */
export function unlockScroll(): void {
  if (typeof document === 'undefined') return;
  scrollLocks = Math.max(0, scrollLocks - 1);
  if (scrollLocks === 0) {
    document.body.style.overflow = '';
    document.body.removeAttribute('data-modal-scroll-locked');
  }
}
