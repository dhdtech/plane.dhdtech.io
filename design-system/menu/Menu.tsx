/** Menu component: trigger, anchored portaled panel, submenu drill-down and keyboard focus. */
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentPropsWithRef,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../button/Button';
import { createStore, type Emit } from '../core/_kit/core';
import {
  core,
  drill,
  itemAttrs,
  menuPath,
  type MenuAction,
  type MenuItem as CoreMenuItem,
  type MenuProps as CoreProps,
  type MenuState,
} from '../core/menu/core';
import { stackReduce, type Stack, type StackAction } from '../core/_shared/overlay-stack/core';
import { applyScroll } from '../core/_shared/overlay-stack/dom';
import { useAnchorBox } from '../core/_shared/anchored/useAnchorBox';
import { Icon } from '../icon/Icon';
import type { MenuItem } from '../types';

export interface MenuProps extends ComponentPropsWithRef<'div'> {
  /** The rows, nested arbitrarily deep through `submenu`. */
  items?: Array<MenuItem>;
  /** Controlled open state: the page opens the panel through it, and the trigger toggles it. */
  open?: boolean;
  /** Fires from the trigger, Escape, an outside click and an activation. */
  onOpenChange?: (open: boolean) => void;
  /** This menu's own name: the trigger's visible text and its aria-label. Defaults to the core's "Options". */
  label?: string;
  /**
   * Drive the menu from a control the CALLER owns, in place of the built-in trigger. The render prop
   * receives the binding -- spread it onto that control, which keeps its own `data-part`, and Menu still
   * owns the panel, the roving focus, the aria-controls wiring and the anchored placement.
   */
  trigger?: (props: MenuTriggerProps) => ReactNode;
}

/** The binding an external `trigger` render prop receives. */
export interface MenuTriggerProps {
  ref: (node: HTMLButtonElement | null) => void;
  id: string;
  'aria-haspopup': 'menu';
  'aria-expanded': 'true' | 'false';
  'aria-controls': string;
  onClick: () => void;
}

type Store = ReturnType<typeof createStore<CoreProps, MenuState, MenuAction>>;

const RING =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const ROW =
  'flex min-h-[var(--component-field-height)] w-full cursor-pointer items-center gap-3 whitespace-nowrap rounded-md px-3 text-body text-text-body ' +
  `data-[active]:bg-surface-hover data-[state~=disabled]:text-text-muted aria-disabled:cursor-not-allowed ${RING}`;
const ROOT =
  'relative inline-flex max-w-[var(--component-popover-width-max)] flex-col items-start group ds-suspends';
const PANEL_WIDTH = 'min(var(--component-popover-width-max), calc(100vw - 2 * var(--space-2)))';
const ANCHOR = {
  gapToken: '--space-1',
  edgeToken: '--space-2',
  widthToken: '--component-popover-width-max',
  matchTriggerWidth: false,
};

/** `KeyboardEvent.key` spellings onto the contract's key names -- the contract is the vocabulary. */
const KEY_ALIAS: Readonly<Record<string, string>> = { ' ': 'Space', Spacebar: 'Space', Esc: 'Escape' };
/**
 * Maps KeyboardEvent.key spellings onto the contract's key names.
 * @param event - Keyboard event carrying the key.
 * @returns Contract key name.
 */
const keyName = (event: { key: string }) => KEY_ALIAS[event.key] ?? event.key;

/**
 * The vertical scrollbar width, or zero outside the browser.
 * @returns Scrollbar width in pixels.
 */
const scrollbarWidth = () =>
  typeof window === 'undefined' ? 0 : Math.max(0, window.innerWidth - document.documentElement.clientWidth);
/**
 * The body inline style object used for scroll locking.
 * @returns Body style object.
 */
const bodyStyle = () => document.body.style as unknown as { overflow: string; paddingRight: string };

export const Menu = forwardRef<HTMLDivElement, MenuProps>(function Menu(
  { items = [], open, onOpenChange, label, trigger, className, onKeyDown, ...rest },
  ref,
) {
  const baseId = useId();
  const t = useMemo(() => (key: string) => core.messages[key] ?? key, []);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const stackRef = useRef<Stack>([]);
  const cb = useRef({ onOpenChange });
  cb.current.onOpenChange = onOpenChange;
  const [entered, setEntered] = useState(false);

  const props: CoreProps = {
    id: baseId,
    items: items as unknown as readonly CoreMenuItem[],
    open: open === true,
    viewportWidth: 0,
    breakpointPx: Number.NaN,
  };
  const env = useMemo(() => ({ baseId, t }), [baseId, t]);
  const store = useMemo<Store>(() => createStore(core, props, env), [env]);

  const state = useSyncExternalStore(
    useCallback((fn: () => void) => store.subscribe(fn), [store]),
    useCallback(() => store.get(), [store]),
    useCallback(() => store.get(), [store]),
  );
  useLayoutEffect(() => {
    store.setProps(props);
  });

  const attrs = core.attrs(state, props, env);
  const states = core.states(state, props);
  const openNow = state.open;
  const level = drill(props.items, state.path);
  const parents = menuPath(props.items, state.path);
  const box = useAnchorBox(openNow, triggerRef, panelRef, ANCHOR);

  // Layer side effects: the scroll lock is the overlay stack's, ref-counted.
  const applyLayer = useCallback((action: StackAction) => {
    const result = stackReduce(stackRef.current, action);
    stackRef.current = result.stack;
    if (result.scroll) applyScroll({ body: { style: bodyStyle() }, scrollbarWidth: scrollbarWidth() }, result.scroll);
  }, []);

  useEffect(() => {
    const off = store.onEmit((event: Emit) => {
      if (event.name === 'onOpenChange') cb.current.onOpenChange?.(event.payload as boolean);
      else if (event.name === '$layer') applyLayer(event.payload as StackAction);
      else if (event.name === '$activate') {
        const item = event.payload as CoreMenuItem;
        // Only a leaf navigates: the core never emits this for a submenu.
        if (item?.href) window.location.assign(item.href);
      }
    });
    return () => {
      off();
      if (stackRef.current.length) {
        applyScroll({ body: { style: bodyStyle() }, scrollbarWidth: 0 }, 'unlock');
        stackRef.current = [];
      }
    };
  }, [store, applyLayer]);

  // Controlled: dispatch open/close on every prop change, mount included.
  useEffect(() => {
    store.dispatch({ type: open ? 'open' : 'close' });
  }, [open, store]);

  useEffect(() => {
    if (!openNow) {
      setEntered(false);
      return;
    }
    const frame = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(frame);
  }, [openNow]);

  // focus.entry is the active item; focus.return is the trigger, on every close path.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (!openNow) {
      if (wasOpen.current) triggerRef.current?.focus({ preventScroll: true });
      wasOpen.current = false;
      return;
    }
    wasOpen.current = true;
    const active = panelRef.current?.querySelector<HTMLElement>('[data-part="item"][data-active]');
    (active ?? panelRef.current)?.focus({ preventScroll: true });
  }, [openNow, state.active, state.path]);

  // A press outside detaches; a press on the trigger never dismisses, it toggles.
  useEffect(() => {
    if (!openNow) return;
    const down = (event: Event) => {
      const target = event.target as Node | null;
      if (target && triggerRef.current?.contains(target)) return;
      if (target && panelRef.current?.contains(target)) return;
      store.dispatch({ type: 'close' });
    };
    document.addEventListener('pointerdown', down, true);
    return () => document.removeEventListener('pointerdown', down, true);
  }, [openNow, store]);

  const onKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    const name = keyName(event);
    const target = event.target as HTMLElement;
    // Let Enter reach trigger/back buttons, and Space the row; intercept the rest.
    if (name === 'Enter' && target.tagName === 'BUTTON' && (target === triggerRef.current || target.dataset.part === 'back')) return;
    if (store.key(name)) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const backLabel = parents[parents.length - 1]?.label ?? t('back');
  const panelState = openNow ? 'open' : 'closed';
  const panelClass = [
    'pointer-events-auto z-[var(--layer-popover)] flex min-w-0 max-w-[var(--component-popover-width-max)] flex-col overflow-y-auto overscroll-contain ' +
      'border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised text-text-body shadow-lg focus-visible:outline-none ' +
      'motion-safe:transition-[opacity,transform] motion-safe:duration-[var(--duration-base)] ease-[var(--easing-standard)] motion-reduce:transition-none',
    'fixed max-h-[var(--component-sheet-height-max)] min-w-[var(--size-widget-min)] rounded-[var(--component-panel-radius)] ds-menu-drop',
    entered ? 'opacity-100' : 'opacity-0 motion-safe:translate-y-[var(--space-1)]',
    'motion-reduce:translate-y-0 motion-reduce:opacity-100',
  ].join(' ');
  const panelStyle: CSSProperties = box
    ? { pointerEvents: 'auto', left: box.left, top: box.top, maxHeight: `min(${box.maxHeight}px, var(--component-sheet-height-max))`, maxWidth: PANEL_WIDTH }
    : { pointerEvents: 'auto', left: 0, top: 0, maxWidth: PANEL_WIDTH };

  const triggerId = `${baseId}-trigger`;
  const panelId = `${baseId}-panel`;
  const toggle = () =>
    store.dispatch({
      type: openNow ? 'close' : 'open',
      trigger: triggerRef.current ? { elementId: triggerRef.current.id, layerId: null } : undefined,
    } as MenuAction);

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="menu"
      data-part="root"
      data-state={states.join(' ')}
      className={[ROOT, className].filter(Boolean).join(' ')}
      onKeyDown={onKey}
    >
      {trigger ? (
        trigger({
          ref: (node: HTMLButtonElement | null) => {
            triggerRef.current = node;
          },
          id: triggerId,
          'aria-haspopup': 'menu',
          'aria-expanded': openNow ? 'true' : 'false',
          'aria-controls': panelId,
          onClick: toggle,
        })
      ) : (
        <Button
          {...attrs.trigger}
          aria-label={label ?? t('options')}
          ref={triggerRef}
          data-part="trigger"
          id={triggerId}
          variant="outline"
          className="cursor-pointer px-3"
          onActivate={toggle}
        >
          {/* No data-icon: this md glyph rides the label, not the size-4 slot. */}
          {/* One flex child groups glyph and word so the trigger frame aligns them. */}
          <span className="inline-flex items-center gap-2">
            <Icon name="more-horizontal" size="md" data-part="icon" className="ds-ellipsis-dots group-data-[state~=open]:[animation-play-state:paused]" />
            <span data-ui="menu" data-part="label" data-state={openNow ? 'open' : 'closed'} className="whitespace-nowrap">
              {label ?? t('options')}
            </span>
          </span>
        </Button>
      )}

      {openNow && typeof window !== 'undefined' ? createPortal(
        <div
          {...attrs.panel}
          ref={panelRef}
          data-ui="menu"
          data-part="panel"
          data-state={panelState}
          aria-live="off"
          aria-labelledby={triggerId}
          tabIndex={0}
          className={panelClass}
          style={panelStyle}
          onPointerDown={(event) => event.stopPropagation()}
          onFocus={(event) => event.stopPropagation()}
        >
          {/* The drilled level's back control; the root level carries none. */}
          {attrs.back ? (
            <Button
              {...attrs.back}
              id={`${baseId}-back`}
              aria-label={backLabel}
              role="menuitem"
              data-part="back"
              data-part-label=""
              // bare: the back row uses the row class layout, same as the item rows.
              bare
              className={`${ROW} ds-row-enter`}
              onActivate={() => store.dispatch({ type: 'back' })}
            >
              <Icon name="chevron-left" size="md" data-part="icon" />
              <span data-ui="menu" data-part="label" data-state={panelState} className="whitespace-nowrap">
                {backLabel}
              </span>
            </Button>
          ) : null}

          {level.map((item, index) => {
            const row = itemAttrs(state, props, env, index);
            if (item.separator) {
              return (
                <div
                  key={`separator-${[...state.path, index].join('-')}`}
                  {...row}
                  data-ui="menu"
                  data-part="separator"
                  data-state={panelState}
                  className="my-1 h-px w-full shrink-0 bg-[color:color-mix(in_srgb,var(--color-border-default)_calc(var(--opacity-surface)*100%),transparent)] ds-active-wash"
                />
              );
            }
            const itemState =
              [
                state.active === index ? 'active' : null,
                item.disabled ? 'disabled' : null,
                item.checked ? 'selected' : null,
              ]
                .filter(Boolean)
                .join(' ') || 'closed';
            return (
              <div
                key={item.id ?? `item-${[...state.path, index].join('-')}`}
                {...row}
                aria-label={item.label}
                data-ui="menu"
                data-part="item"
                data-state={itemState}
                tabIndex={-1}
                style={{ '--i': Math.min(index, 8) } as CSSProperties}
                className={`${ROW} data-[state~=selected]:bg-surface-selected ds-row-enter motion-safe:active:[animation:ds-row-confirm_var(--duration-base)_var(--easing-standard)_both]`}
                onClick={() => {
                  store.dispatch({ type: 'hover', index });
                  store.dispatch({ type: 'activate' });
                }}
                onMouseEnter={() => store.dispatch({ type: 'hover', index })}
                onFocus={() => store.dispatch({ type: 'hover', index })}
              >
                {item.icon ? <Icon name={item.icon} size="md" data-part="icon" /> : null}
                <span data-ui="menu" data-part="label" data-state={itemState} className="min-w-0 flex-1 whitespace-nowrap text-start">
                  {item.label}
                </span>
                {item.checked ? <Icon name="check" size="sm" data-part="icon" className="shrink-0" /> : null}
                {item.shortcut ? (
                  <span
                    data-ui="menu"
                    data-part="shortcut"
                    data-state={itemState}
                    className="ms-auto hidden whitespace-nowrap text-caption text-text-muted sm:inline"
                  >
                    {item.shortcut}
                  </span>
                ) : null}
                {item.submenu && item.submenu.length > 0 ? (
                  <Icon name="chevron-right" size="sm" data-part="icon" />
                ) : null}
              </div>
            );
          })}
        </div>,
        document.body,
      ) : null}
    </div>
  );
});
