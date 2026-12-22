/** MenuBar component: top or bottom navigation bar with overflow panel and phone sheet. */
import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ComponentType,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { autoUpdate, flip, offset, shift, size, useFloating } from '@floating-ui/react';
import {
  Archive,
  ArrowLeft,
  BarChart3,
  Briefcase,
  Check,
  ChevronDown,
  ChevronRight,
  FileText,
  Home,
  Inbox,
  LayoutGrid,
  MoreHorizontal,
  Search,
  Settings,
  User,
} from 'lucide-react';
import { Button, type ButtonProps } from '../button/Button';
import { IconButton, type IconButtonProps } from '../icon-button/IconButton';
import { Link, type LinkProps } from '../link/Link';
import { core, itemStates, panelPlacement, triggerAttrs, type MenuBarItem, type MenuBarProps as CoreProps } from '../core/menu-bar/core';
import { drill, menuPath } from '../core/menu/core';
import { createStore, type Core, type Emit, type Env, type Store } from '../core/_kit/core';
import { translatorFor } from '../messages';
import type { MenuItem } from '../types';

/** §41 — one bar, two placements: the header's at `top`, the footer's at `bottom`. */
export type MenuBarPlacement = 'top' | 'bottom';

export interface MenuBarProps extends Omit<HTMLAttributes<HTMLElement>, 'onChange'> {
  items: MenuItem[];
  placement?: MenuBarPlacement;
  open?: string | null;
  onOpenChange?: (open: string | null) => void;
}

// The declared timers: an open delay on the bar, and a close grace to travel a panel.
const OPEN_DELAY = 120;
const CLOSE_GRACE = 250;

/**
 * Read a length token in px, falling back when unavailable.
 *
 * @param name - CSS custom property name.
 * @param fallback - Value to use when the token cannot be read.
 * @returns Token value in pixels.
 */
function tokenPx(name: string, fallback: number): number {
  if (typeof window === 'undefined') return fallback;
  const px = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  return Number.isFinite(px) && px > 0 ? px : fallback;
}

/** The declared icon set, resolved to one pack: an item names a glyph, never a drawing. */
const GLYPH: Record<string, ComponentType<Record<string, unknown>>> = {
  home: Home,
  briefcase: Briefcase,
  chart: BarChart3,
  archive: Archive,
  settings: Settings,
  user: User,
  search: Search,
  inbox: Inbox,
  document: FileText,
  grid: LayoutGrid,
};

const ROOT =
  'relative z-[var(--layer-sticky)] flex w-full max-w-full items-center motion-safe:transition-colors';
// `placement=top` pads the notch; `placement=bottom` pads the home indicator.
const ROOT_TOP = 'sticky top-0 pt-[env(safe-area-inset-top)]';
const ROOT_BOTTOM = 'sticky bottom-0 pb-[env(safe-area-inset-bottom)]';
const GROUP = 'flex min-w-0 flex-1 items-center gap-1 overflow-hidden';
/** The ring every control in the bar draws: one declared width and offset, never a literal, so a re-skin
 *  reaches every row, trigger and panel row through the token layer alone. */
const RING =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
/** The declared state vocabulary, drawn on every row: a disabled row dims and refuses the pointer, an open
 *  or active row carries the surface, and the ancestor of the live route carries a leading bar -- a carrier
 *  the token layer owns and that is a shape before it is a colour. */
const STATE_CUES = [
  'data-[state~=disabled]:[opacity:var(--opacity-disabled)] data-[state~=disabled]:cursor-not-allowed',
  'data-[state~=open]:bg-surface-hover data-[state~=active]:bg-surface-hover',
  'data-[state~=contains-current]:border-s-[length:var(--component-nav-row-current-bar)] data-[state~=contains-current]:border-surface-brand',
].join(' ');
// A panel row: one shared definition for leaf, branch, back and parent rows.
const ROW = [
  'relative flex min-h-[var(--component-nav-row-height)] w-full min-w-0 cursor-pointer items-center gap-3 rounded-md px-3 text-body text-text-body ds-row-enter',
  'transition-colors duration-fast ease-standard hover:bg-surface-hover',
  RING,
  STATE_CUES,
].join(' ');
// Bar items sit inline and never shrink; panel rows take the full level width.
const BAR_ITEM = [
  'relative inline-flex min-h-[var(--component-nav-row-height)] shrink-0 cursor-pointer items-center gap-2 rounded-md px-2 text-caption text-text-body',
  'transition-colors duration-fast ease-standard hover:bg-surface-hover',
  RING,
  STATE_CUES,
  'motion-safe:active:scale-[var(--motion-press-scale)]',
].join(' ');
const ICON = 'size-[var(--icon-size-md)] shrink-0';
// Directional glyphs mirror under RTL; item glyphs never do.
const MIRROR = 'size-[var(--icon-size-md)] shrink-0 rtl:-scale-x-100';
// `whole`: one line in full; no ellipsis may truncate the label.
const LABEL = 'min-w-0 flex-1 whitespace-nowrap';
const WORD = 'min-w-0 whitespace-nowrap';
const OVERFLOW_BUTTON = [
  'relative inline-flex min-h-[var(--component-nav-row-height)] min-w-[var(--component-nav-row-height)] shrink-0 cursor-pointer items-center justify-center rounded-md text-text-body',
  'transition-colors duration-fast ease-standard hover:bg-surface-hover',
  RING,
  'motion-safe:active:scale-[var(--motion-press-scale)]',
].join(' ');
// The panel carries its layer; without z-index it paints under positioned chrome.
const PANEL = [
  'z-[var(--layer-popover)] flex min-w-[var(--size-widget-min)] flex-col gap-1 overflow-y-auto rounded-md border-[length:var(--border-width-hairline)] border-border-default p-1 ds-menu-drop',
  'bg-[var(--color-surface-overlay)] [box-shadow:var(--component-nav-panel-shadow)]',
].join(' ');
const SHEET = [
  'pointer-events-auto fixed z-[var(--layer-popover)] flex w-[min(calc(100vw-2*var(--space-2)),var(--component-popover-width-max))] flex-col gap-1 overflow-y-auto rounded-md border-[length:var(--border-width-hairline)] border-border-default p-2 shadow-lg',
  'bg-[var(--color-surface-overlay)] ds-menu-drop',
].join(' ');

/** The composed parts: §12's Button for every bar control, §8's Link for every destination. */
const TRIGGER_PART = { 'data-part': 'trigger' } as ButtonProps;
const BACK_PART = { 'data-part': 'back' } as ButtonProps;

/**
 * Cast link props carrying bar markers and an optional disabled destination.
 *
 * @param props - Link props plus data markers.
 * @returns Link props.
 */
const linkProps = (props: Omit<LinkProps, 'href'> & { href?: string } & Record<string, unknown>): LinkProps =>
  props as unknown as LinkProps;

/**
 * Read the small breakpoint in pixels.
 *
 * @returns Breakpoint value in pixels.
 */
function breakpointPx(): number {
  if (typeof document === 'undefined') return 640;
  const px = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--breakpoint-sm'));
  return Number.isFinite(px) && px > 0 ? px : 640;
}

/**
 * Track the viewport width for the phone form.
 *
 * @returns Current viewport width.
 */
function useViewportWidth(): number {
  const [width, setWidth] = useState(() => (typeof window === 'undefined' ? 0 : window.innerWidth));
  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    onResize();
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return width;
}

/**
 * Track the live route path for current-state cues.
 *
 * @returns Current pathname.
 */
function useCurrentHref(): string {
  const [href, setHref] = useState(() => (typeof window === 'undefined' ? '' : window.location.pathname));
  useEffect(() => {
    const onRoute = () => setHref(window.location.pathname);
    window.addEventListener('popstate', onRoute);
    window.addEventListener('hashchange', onRoute);
    return () => {
      window.removeEventListener('popstate', onRoute);
      window.removeEventListener('hashchange', onRoute);
    };
  }, []);
  return href;
}

/**
 * Report whether the platform supports hover pointing.
 *
 * @returns True when hover is available.
 */
function hoverCapable(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(hover: hover)').matches;
}

/**
 * §41 is a nav of disclosure buttons and links, never an application menu: `aria-haspopup` is dropped
 * from what the core computes, and the disclosure pair (`aria-expanded` + `aria-controls`) is what the
 * trigger carries instead. A menubar moves every destination out of the link list and out of the Tab
 * order, which is a regression nothing on screen shows.
 *
 * @param attrs - Trigger attributes from the core.
 * @returns Attributes without aria-haspopup.
 */
function stripHaspopup(attrs: Record<string, string | boolean | undefined>): Record<string, string | boolean | undefined> {
  const { 'aria-haspopup': _menu, ...rest } = attrs;
  return rest;
}

/**
 * Bind the bar's core to React: the store is created once per instance, props are pushed into it
 * after every render, and a reducer bump re-renders on every state the core changes. The reducer,
 * the keyboard map and the state machine stay in the core -- never here.
 *
 * @param barCore - Menu bar core definition.
 * @param props - Menu bar props pushed into the store.
 * @param env - Component environment.
 * @param onEmit - Callback receiving core emits.
 * @returns The bound store.
 */
function useBarStore<P extends object, S, A>(
  barCore: Core<P, S, A>,
  props: P,
  env: Env,
  onEmit: (e: Emit) => void,
): Store<P, S, A> {
  const emitRef = useRef(onEmit);
  emitRef.current = onEmit;
  const storeRef = useRef<Store<P, S, A> | null>(null);
  if (storeRef.current === null) storeRef.current = createStore(barCore, props, env);
  const store = storeRef.current;
  const [, bump] = useReducer((n: number) => n + 1, 0);
  useEffect(() => store.subscribe(bump), [store]);
  useEffect(() => store.onEmit((e) => emitRef.current(e)), [store]);
  useEffect(() => {
    store.setProps(props);
  });
  return store;
}

let barInstances = 0;

/**
 * Find the panel's first focusable link or button.
 *
 * @param panel - Panel element.
 * @returns First link, or null.
 */
function firstLink(panel: HTMLElement | null): HTMLElement | null {
  return panel?.querySelector<HTMLElement>('a[href], button:not([disabled])') ?? null;
}

export const MenuBar = forwardRef<HTMLElement, MenuBarProps>(function MenuBar(
  // `open` has no default: `null` is the contract's uncontrolled default.
  { items, placement = 'top', open, onOpenChange, className, 'aria-label': ariaLabel, ...rest },
  ref,
) {
  const t = translatorFor('menu-bar');
  const tMenu = translatorFor('menu');
  const width = useViewportWidth();
  const currentHref = useCurrentHref();
  // One id per instance: it keys the panels' ids and the aria-controls that name them.
  const instanceId = useRef<string | null>(null);
  if (instanceId.current === null) instanceId.current = `menu-bar-${(barInstances += 1)}`;
  const baseId = instanceId.current;
  const [breakpointSm, setBreakpointSm] = useState(640);
  const [sheetOpen, setSheetOpen] = useState(false);
  // How many top-level items fit the row; the rest move to the overflow trigger.
  const [fitted, setFitted] = useState(Number.POSITIVE_INFINITY);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const groupRef = useRef<HTMLDivElement | null>(null);
  const overflowRef = useRef<HTMLButtonElement | null>(null);
  const triggerRefs = useRef(new Map<string, HTMLButtonElement>());
  // Only a keyboard open moves focus into the panel; a pointer click must not.
  const keyboardOpen = useRef(false);
  // Tracks a keyboard activation until onActivate reads and clears it.
  const keyboardActivation = useRef(false);
  // Hover opened this item; a confirming tap keeps it open instead of toggling.
  const hoverOpened = useRef<string | null>(null);
  const pendingFocus = useRef<'first' | 'trigger' | null>(null);
  // Panel being closed, captured before React drops it, so focus can return.
  const openIdRef = useRef<string | null>(null);
  const lastClosedId = useRef<string | null>(null);
  const openTimer = useRef<number | null>(null);
  const closeTimer = useRef<number | null>(null);

  useEffect(() => setBreakpointSm(breakpointPx()), []);
  const phone = width > 0 && width <= breakpointSm;
  // An empty bar owns no overflow trigger and no sheet at any frame.
  const empty = items.length === 0;
  // Overflow is icon-only; on phone it is the collapsed bar and borrows the label.
  const overflowId = `${baseId}trigger-overflow`;
  const overflowPart = { 'data-part': 'overflow', label: phone && ariaLabel ? ariaLabel : t('more') } as IconButtonProps;

  const barProps = useMemo<CoreProps>(
    () => ({
      id: `${baseId}:bar`,
      items: items as MenuBarItem[],
      placement,
      open,
      currentHref,
      viewportWidth: width,
      breakpointPx: breakpointSm,
    }),
    [baseId, items, placement, open, currentHref, width, breakpointSm],
  );

  const onEmit = useCallback(
    (e: Emit) => {
      if (e.name === 'onOpenChange') onOpenChange?.(e.payload as string | null);
      else if (e.name === '$focus') {
        const payload = e.payload as 'first' | 'trigger';
        // Remember which panel closed so focus returns to its own trigger.
        if (payload === 'trigger') lastClosedId.current = openIdRef.current;
        pendingFocus.current = payload;
      }
    },
    [onOpenChange],
  );

  const store = useBarStore(core, barProps, { baseId, t }, onEmit);
  const state = store.get();
  const attrs = store.attrs();
  const openId = open !== undefined ? open : state.open;
  openIdRef.current = openId;
  const openItem = items.find((item) => item.id === openId) ?? null;
  // The core and contract item shapes match; the contract's type is stricter.
  const trail = (openItem ? [openItem, ...menuPath(openItem.submenu ?? [], state.path)] : []) as MenuItem[];
  const level = (openItem ? drill(openItem.submenu ?? [], state.path) : items) as MenuItem[];
  const head = trail.length > 0 ? trail[trail.length - 1] : undefined;
  const parent = trail.length > 1 ? trail[trail.length - 2] : undefined;
  const sheetVisible = phone && !empty && (openId != null || sheetOpen);
  const panelId = (itemId: string) => `${baseId}panel-${itemId}`;

  const dispatch = store.dispatch;
  const clearTimers = useCallback(() => {
    if (openTimer.current != null) window.clearTimeout(openTimer.current);
    if (closeTimer.current != null) window.clearTimeout(closeTimer.current);
    openTimer.current = null;
    closeTimer.current = null;
  }, []);
  useEffect(() => clearTimers, [clearTimers]);

  // Derived before effects: the fit decides which items the row holds.
  const shown = phone ? [] : items.slice(0, Math.max(0, Math.min(fitted, items.length)));
  const overflowing = !phone && shown.length < items.length;

  // Place the panel with left/top: ds-menu-drop animates transform over inline styles.
  const { refs, floatingStyles } = useFloating({
    placement: panelPlacement(placement),
    strategy: 'fixed',
    transform: false,
    middleware: [
      offset(tokenPx('--component-nav-panel-offset', 6)),
      flip(),
      shift({ padding: 8 }),
      size({
        apply({ availableHeight, elements }) {
          elements.floating.style.maxHeight = `${Math.max(120, availableHeight)}px`;
        },
      }),
    ],
    whileElementsMounted: autoUpdate,
  });

  useEffect(() => {
    if (openId != null) {
      refs.setReference(triggerRefs.current.get(openId) ?? overflowRef.current ?? null);
      return;
    }
    // The overflow trigger anchors the phone sheet and the wide non-fit items.
    refs.setReference((phone && sheetOpen) || (!phone && overflowing) ? overflowRef.current : null);
  }, [openId, refs, phone, overflowing, sheetOpen]);

  // The panel node, so focus requests land on its first link.
  const setPanelNode = useCallback(
    (node: HTMLDivElement | null) => {
      panelRef.current = node;
      refs.setFloating(node);
    },
    [refs],
  );

  useEffect(() => {
    const want = pendingFocus.current;
    pendingFocus.current = null;
    if (want === 'first') {
      // Only a keyboard open moves focus into the panel; hover must not.
      if (keyboardOpen.current) firstLink(panelRef.current)?.focus();
      keyboardOpen.current = false;
    } else if (want === 'trigger') {
      // Prefer the closed panel's trigger; at phone width the overflow takes focus.
      const owner = triggerRefs.current.get(lastClosedId.current as string);
      if (owner) owner.focus();
      else overflowRef.current?.focus();
    }
  });

  // The phone sheet is non-modal: no scrim or lock; a press outside closes it.
  useEffect(() => {
    if (!phone || !sheetVisible) return;
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target)) return;
      setSheetOpen(false);
      dispatch({ type: 'close' });
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, [phone, sheetVisible, dispatch]);

  // Fit items to measured room; the rest overflow, and shrink-0 keeps widths stable.
  useEffect(() => {
    const group = groupRef.current;
    if (!group || phone) {
      setFitted(Number.POSITIVE_INFINITY);
      return;
    }
    const nodes = Array.from(group.querySelectorAll<HTMLElement>('[data-bar-item]'));
    if (nodes.length === 0) {
      setFitted(0);
      return;
    }
    const room = group.clientWidth;
    const gap = tokenPx('--component-nav-bar-item-gap', 4);
    const overflow = tokenPx('--component-nav-row-height', 44);
    let used = 0;
    let count = 0;
    for (let i = 0; i < nodes.length; i++) {
      const next = used + nodes[i].getBoundingClientRect().width + (i > 0 ? gap : 0);
      const rest = nodes.length - (i + 1);
      if (next + (rest > 0 ? overflow + gap : 0) > room && i > 0) break;
      used = next;
      count = i + 1;
    }
    setFitted((was) => (was === count ? was : count));
  }, [phone, items, width, fitted]);


  const closeSheet = useCallback(() => {
    setSheetOpen(false);
    dispatch({ type: 'close' });
  }, [dispatch]);

  const onKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Escape') return;
    // Handled only when something is open; otherwise the key propagates to the host.
    if (openId == null && !sheetOpen) return;
    event.stopPropagation();
    if (!phone && sheetOpen) {
      setSheetOpen(false);
      overflowRef.current?.focus();
      event.preventDefault();
      return;
    }
    if (sheetOpen && openId == null) {
      // Sheet top level has no panel; close the sheet and return focus.
      setSheetOpen(false);
      overflowRef.current?.focus();
    } else if (state.path.length > 0) dispatch({ type: 'back' });
    else dispatch({ type: 'close' });
    event.preventDefault();
  };

  const glyphOf = (name: string | null | undefined, className = ICON) => {
    const Glyph = name ? GLYPH[name] : undefined;
    if (!Glyph) return null;
    return <Glyph data-part="icon" aria-hidden="true" focusable={false} className={className} />;
  };

  /** A panel's rows share ONE label column: an item that names no glyph still reserves the glyph's box,
   *  so its label lands where every other row's label lands. The bar is exempt -- its items are laid out
   *  inline and have no column to agree on. */
  const panelGlyph = (item: MenuItem) =>
    glyphOf(item.icon) ?? <span aria-hidden="true" className={`${ICON} block`} />;

  const statesOf = (item: MenuItem, extra: string[] = []): string | undefined => {
    const parts = [...itemStates(item, currentHref), ...extra];
    return parts.length > 0 ? parts.join(' ') : undefined;
  };

  /** A leaf: only a leaf navigates, so only a leaf carries a destination. */
  const leaf = (item: MenuItem, key: string, className = ROW, bar = false) => (
    <Link
      key={key}
      {...linkProps({
        // A disabled leaf carries no destination: the attribute is absent, not emptied.
        href: item.disabled ? undefined : item.href ?? '#',
        'data-bar-item': bar ? '' : undefined,
        'data-state': statesOf(item, item.disabled ? ['disabled'] : []),
      })}
      variant="underline-on-hover"
      aria-current={itemStates(item, currentHref).includes('current') ? 'page' : undefined}
      aria-disabled={item.disabled ? true : undefined}
      // Row class owns the look; Link's variant would re-style and underline it.
      className={`${className} text-text-body! no-underline!`}
      // The Link owns the destination; disabled leaves prevent default in capture.
      onClickCapture={(event) => {
        if (item.disabled) event.preventDefault();
        else setSheetOpen(false);
      }}
    >
      {bar ? glyphOf(item.icon) : panelGlyph(item)}
      {/* Link has no label slot, so the row declares the part it names. */}
      <span data-part="label" className={LABEL}>
        {item.label}
      </span>
      {itemStates(item, currentHref).includes('current') ? (
        <span data-part="indicator" className="inline-flex shrink-0 items-center">
          <Check aria-hidden="true" focusable={false} className={`${ICON} ds-check-pop`} />
        </span>
      ) : null}
    </Link>
  );

  /** A parent: it opens, and it never navigates. Inside a panel it drills down in place. */
  const branch = (item: MenuItem, key: string, index: number, className = ROW) => (
    <Button
      key={key}
      {...TRIGGER_PART}
      {...({ 'data-state': statesOf(item, item.disabled ? ['disabled'] : []) } as ButtonProps)}
      // bare keeps the row class in charge; a framed Button would wrap and stack rows.
      bare
      aria-disabled={item.disabled ? true : undefined}
      className={className}
      onActivate={() => {
        keyboardOpen.current = true;
        // At sheet top level a parent opens a panel; inside, it drills down.
        if (openId == null) dispatch({ type: 'toggle', index });
        else dispatch({ type: 'drill', index });
      }}
    >
      {panelGlyph(item)}
      {/* bare has no label slot, so the row declares the part it names. */}
      <span data-part="label" className={LABEL}>
        {item.label}
      </span>
      <span data-part="indicator" className="inline-flex shrink-0 items-center">
        <ChevronRight aria-hidden="true" focusable={false} className={MIRROR} />
      </span>
    </Button>
  );

  /** A top-level item in the wide bar: a disclosure button, never an application menu. */
  const topTrigger = (item: MenuItem, index: number) => {
    const declared = stripHaspopup(triggerAttrs(state, barProps, index));
    const isOpen = openId === item.id;
    return (
      <Button
        key={item.id}
        {...(declared as unknown as ButtonProps)}
        {...TRIGGER_PART}
        id={`${baseId}trigger-${item.id}`}
        ref={(node) => {
          if (node) triggerRefs.current.set(item.id, node);
          else triggerRefs.current.delete(item.id);
        }}
        {...({
          'data-item': item.id,
          'data-bar-item': '',
          'data-state': statesOf(item, [isOpen ? 'open' : 'closed', ...(item.disabled ? ['disabled'] : [])]),
        } as ButtonProps)}
        // bare keeps BAR_ITEM as layout and avoids a framed button around the bar.
        bare
        aria-expanded={isOpen}
        aria-controls={panelId(item.id)}
        disabled={item.disabled || undefined}
        className={BAR_ITEM}
        // Keyboard opens move focus into the panel; clicks leave focus on the button.
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') keyboardActivation.current = true;
        }}
        onPointerDown={() => {
          keyboardActivation.current = false;
        }}
        onActivate={() => {
          keyboardOpen.current = keyboardActivation.current;
          keyboardActivation.current = false;
          // A tap confirming a hover-opened item keeps it open; a second tap closes.
          if (hoverOpened.current === item.id && isOpen) {
            hoverOpened.current = null;
            return;
          }
          hoverOpened.current = null;
          dispatch({ type: 'toggle', index });
        }}
        onPointerEnter={() => {
          if (!hoverCapable() || item.disabled) return;
          clearTimers();
          keyboardOpen.current = false;
          openTimer.current = window.setTimeout(() => {
            if (isOpen) return;
            hoverOpened.current = item.id;
            dispatch({ type: 'toggle', index });
          }, OPEN_DELAY);
        }}
      >
        {panelGlyph(item)}
        {/* bare has no label slot, so the row declares the part it names. */}
        <span data-part="label" className={WORD}>
          {item.label}
        </span>
        <span data-part="indicator" className="inline-flex shrink-0 items-center">
          <ChevronDown
            aria-hidden="true"
            focusable={false}
            className={`${ICON} motion-safe:transition-transform motion-safe:duration-base motion-safe:ease-standard${isOpen ? ' rotate-180' : ''}`}
          />
        </span>
      </Button>
    );
  };

  /** The row that returns one level. One definition, two frames: the wide panel renders it only once a
   *  drill has happened -- the only state the wide frame can be in with somewhere to go back to -- while
   *  the sheet shows it at every depth, where at the top level it closes the sheet instead. */
  const backRow = (
    <Button
      {...BACK_PART}
      // bare keeps the back row on one line so slots do not stack.
      bare
      className={ROW}
      aria-label={parent ? t('back', { parent: parent.label }) : tMenu('back')}
      onActivate={() => {
        if (state.path.length > 0) dispatch({ type: 'back' });
        else closeSheet();
      }}
    >
      <ArrowLeft data-part="icon" aria-hidden="true" focusable={false} className={MIRROR} />
      <span data-part="label" className={WORD}>
        {parent ? t('back', { parent: parent.label }) : tMenu('back')}
      </span>
    </Button>
  );

  const sheetHeading = (
    <div className="flex min-h-[var(--component-nav-row-height)] items-center gap-2">{openId != null || parent ? backRow : null}</div>
  );

  const rows = (
    <>
      {head && openItem ? (
        // The panel's first row is the parent's own destination, with its label.
        <Link
          {...linkProps({ href: head.href ?? head.submenu?.[0]?.href ?? '#', 'data-part': 'parent-item' })}
          variant="underline-on-hover"
          className={`${ROW} text-text-body! no-underline!`}
        >
          {/* It reserves the glyph column so its label aligns with rows below. */}
          <span aria-hidden="true" className={`${ICON} block`} />
          {/* Link has no label slot, so the row declares the part it names. */}
          <span data-part="label" className={LABEL}>
            {head.label}
          </span>
        </Link>
      ) : null}
      {level.map((item, index) =>
        (item.submenu ?? []).length > 0 ? branch(item, `${item.id ?? index}-branch`, index) : leaf(item, `${item.id ?? index}-leaf`),
      )}
    </>
  );

  const rootClassName = [ROOT, placement === 'bottom' ? ROOT_BOTTOM : ROOT_TOP, className].filter(Boolean).join(' ');
  const widePanel = !phone && openId != null;
  // Wide, the overflow holds the items that did not fit, in its own panel.
  const overflowPanelOpen = !phone && overflowing && sheetOpen && openId == null;

  useEffect(() => {
    if (!overflowPanelOpen) return;
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || overflowRef.current?.contains(target)) return;
      setSheetOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [overflowPanelOpen]);

  return (
    <nav
      {...rest}
      ref={ref}
      data-ui="menu-bar"
      data-part="root"
      role="navigation"
      // Forwarded, not swallowed: the page names the landmark and collapsed trigger.
      aria-label={ariaLabel}
      data-placement={placement}
      data-state={attrs.root?.['data-state']}
      className={rootClassName}
      onKeyDown={onKeyDown}
      onPointerLeave={() => {
        if (!hoverCapable()) return;
        // Close only on pointer leave and focus outside; keyboard panels survive.
        clearTimers();
        closeTimer.current = window.setTimeout(() => {
          if (openId != null && panelRef.current?.contains(document.activeElement)) return;
          if (openId != null) {
            keyboardOpen.current = false;
            hoverOpened.current = null;
            dispatch({ type: 'close' });
          }
        }, CLOSE_GRACE);
      }}
    >
      <div data-part="group" ref={groupRef} className={GROUP}>
        {shown.map((item, index) =>
          (item.submenu ?? []).length > 0 ? topTrigger(item, index) : leaf(item, `${item.id}-leaf-top`, BAR_ITEM, true),
        )}

        {/* Inside the root: phone collapsed trigger; wide holds overflow. */}
        {!empty && (phone || overflowing) ? (
          <IconButton
            {...(stripHaspopup(attrs.overflow) as unknown as IconButtonProps)}
            {...overflowPart}
            ref={overflowRef}
            id={overflowId}
            style="ghost"
            // Names only its own panel: phone sheet or overflow, not an item panel.
            aria-expanded={phone ? sheetVisible : overflowPanelOpen}
            aria-controls={
              phone ? (openId != null ? panelId(openId) : undefined) : overflowPanelOpen ? `${baseId}panel-more` : undefined
            }
            className={OVERFLOW_BUTTON}
            onActivate={() => {
              keyboardOpen.current = true;
              // Wide holds overflow; phone is the collapsed bar.
              if (sheetOpen) {
                setSheetOpen(false);
                if (openId != null) dispatch({ type: 'close' });
                return;
              }
              dispatch({ type: 'close' });
              setSheetOpen(true);
            }}
          >
            <MoreHorizontal data-part="icon" aria-hidden="true" focusable={false} className={ICON} />
          </IconButton>
        ) : null}
      </div>

      {widePanel
        ? createPortal(
            <div
              ref={setPanelNode}
              id={panelId(openId as string)}
              role="region"
              aria-labelledby={`${baseId}trigger-${openId}`}
              style={floatingStyles}
              className={PANEL}
              onPointerLeave={clearTimers}
              onPointerEnter={clearTimers}
            >
              {/* Drilled levels need this row to get back in the wide panel. */}
              {state.path.length > 0 ? backRow : null}
              {rows}
            </div>,
            document.body,
          )
        : null}

      {overflowPanelOpen
        ? createPortal(
            <div
              ref={setPanelNode}
              id={`${baseId}panel-more`}
              role="region"
              aria-labelledby={overflowId}
              style={floatingStyles}
              className={PANEL}
              onPointerLeave={clearTimers}
              onPointerEnter={clearTimers}
            >
              {items.map((item, index) =>
                index < shown.length ? null : (item.submenu ?? []).length > 0 ? (
                  branch(item, `${item.id}-more-branch`, index)
                ) : (
                  leaf(item, `${item.id}-more-leaf`)
                ),
              )}
            </div>,
            document.body,
          )
        : null}

      {sheetVisible
        ? createPortal(
            <div
              ref={setPanelNode}
              id={openId != null ? panelId(openId) : undefined}
              role="dialog"
              aria-labelledby={overflowId}
              style={floatingStyles}
              className={`${SHEET} max-h-[var(--component-sheet-height-max)]`}
            >
              {sheetHeading}
              {rows}
            </div>,
            document.body,
          )
        : null}
    </nav>
  );
});
