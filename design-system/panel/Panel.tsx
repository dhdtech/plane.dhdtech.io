/** Card or surface container with a shared padding map and header, body and footer regions. */
import {
  Children,
  cloneElement,
  forwardRef,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { MoreHorizontal } from 'lucide-react';
import { Button } from '../button/Button';
import { createStore } from '../core/_kit/core';
import {
  core as menuCore,
  itemAttrs,
  type MenuAction,
  type MenuItem as CoreMenuItem,
  type MenuProps as CoreMenuProps,
  type MenuState,
} from '../core/menu/core';
import { EmptyState } from '../empty-state/EmptyState';
import { ErrorState } from '../error-state/ErrorState';
import { translatorFor } from '../messages';
import { Skeleton } from '../skeleton/Skeleton';

/** §21 — a card or surface container whose one padding map is read by every region. */
export type PanelPadding = 'none' | 'sm' | 'md' | 'lg';
export type PanelVariant = 'elevated' | 'bordered' | 'glass';
export type PanelState = 'loading' | 'error' | 'empty';

export interface PanelProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: string;
  headerActions?: ReactNode;
  footer?: ReactNode;
  padding?: PanelPadding;
  variant?: PanelVariant;
  /**
   * The three declared states carry no prop of their own, so the contract's state hook is their
   * carrier: the frame is put in `loading`, `error` or `empty` through this attribute.
   */
  'data-state'?: PanelState;
}

const DEFAULT_PADDING: PanelPadding = 'md';
const DEFAULT_VARIANT: PanelVariant = 'bordered';

/**
 * ONE map for the whole surface. The header, the body and the footer index the same entry, so two
 * derivations of one scale cannot drift (D6) -- and the phone step-down (lg -> md, md -> sm,
 * sm -> sm, none -> none) is stated once per step rather than as a chain of ternaries that can
 * fall through to the default.
 */
const PADDING: Record<PanelPadding, string> = {
  none: 'p-1',
  sm: 'p-[var(--component-panel-padding-sm)]',
  // Phone step-down: md uses token sm, lg uses token md; from sm up use md/lg.
  md: 'p-[var(--component-panel-padding-sm)] sm:p-[var(--component-panel-padding-md)]',
  lg: 'p-[var(--component-panel-padding-md)] sm:p-[var(--component-panel-padding-lg)]',
};

const VARIANT: Record<PanelVariant, string> = {
  elevated: 'border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised shadow-md',
  bordered: 'border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised',
  glass: 'border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised shadow-md',
};

const ROOT = 'relative flex w-full flex-col rounded-lg text-text-body';

/** The overflow trigger's own frame; the menu's is the §13 dropdown, laid under the header. */
const TRIGGER_CLASS =
  'min-w-[var(--component-field-height)] cursor-pointer motion-safe:transition-transform motion-safe:duration-fast motion-safe:ease-standard motion-safe:active:scale-[var(--motion-press-scale)]';
const MENU_CLASS =
  'absolute end-0 top-full z-[var(--layer-popover)] mt-1 flex min-w-[var(--size-12)] flex-col rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-1 shadow-md ds-menu-drop';
/** The focus ring the shared menu core's rows wear -- the token pair, never a literal. */
const ITEM_RING =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-raised';
/** The loading body reserves one line of body text, so the frame does not collapse then jump. */
const LOADING_RESERVE = 'min-h-[var(--size-6)]';

/** `KeyboardEvent.key` spellings onto the contract's key names -- the contract is the vocabulary. */
const KEY_ALIAS: Readonly<Record<string, string>> = { ' ': 'Space', Spacebar: 'Space', Esc: 'Escape' };

type MenuStore = ReturnType<typeof createStore<CoreMenuProps, MenuState, MenuAction>>;

export const Panel = forwardRef<HTMLDivElement, PanelProps>(function Panel(
  {
    title,
    headerActions,
    footer,
    padding = DEFAULT_PADDING,
    variant = DEFAULT_VARIANT,
    className,
    children,
    ...rest
  },
  ref,
) {
  const state = rest['data-state'];
  const loading = state === 'loading';
  const titleId = useId();
  const menuId = useId();
  const overflowRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  // Surface travels up once (A4/A5); offset gated, so reduced motion is at rest.
  const [entered, setEntered] = useState(false);
  useEffect(() => setEntered(true), []);
  const t = useMemo(() => translatorFor('panel'), []);
  const hasActions = headerActions !== null && headerActions !== undefined;

  // Overflow reuses shared menu core; shadow items only, no sheet scroll lock.
  const actions = useMemo(() => Children.toArray(headerActions), [headerActions]);
  const menuItems = useMemo<CoreMenuItem[]>(
    () => actions.map((_, index) => ({ id: `${menuId}-item-${index}`, label: '' })),
    [actions, menuId],
  );
  const menuEnv = useMemo(() => ({ baseId: menuId, t }), [menuId, t]);
  const menuStore = useMemo<MenuStore>(
    () =>
      createStore(
        menuCore,
        { id: menuId, items: menuItems, open: false, viewportWidth: 0, breakpointPx: Number.NaN },
        menuEnv,
      ),
    [menuEnv],
  );
  const menuState = useSyncExternalStore(
    useCallback((fn: () => void) => menuStore.subscribe(fn), [menuStore]),
    useCallback(() => menuStore.get(), [menuStore]),
    useCallback(() => menuStore.get(), [menuStore]),
  );
  const menuProps: CoreMenuProps = {
    id: menuId,
    items: menuItems,
    open: menuState.open,
    viewportWidth: 0,
    breakpointPx: Number.NaN,
  };
  useLayoutEffect(() => {
    menuStore.setProps(menuProps);
  });
  const menuAttrs = menuCore.attrs(menuState, menuProps, menuEnv);
  const open = menuState.open;

  // focus.entry is the active item; focus.return is the trigger, on every close path.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (!open) {
      if (wasOpen.current) overflowRef.current?.focus({ preventScroll: true });
      wasOpen.current = false;
      return;
    }
    wasOpen.current = true;
    menuRef.current?.querySelector<HTMLElement>('[data-active]')?.focus({ preventScroll: true });
  }, [open, menuState.active]);

  // Pointer down outside trigger and menu closes it; shared menu rule.
  useEffect(() => {
    if (!open) return;
    const down = (event: Event) => {
      const target = event.target as Node | null;
      if (target && overflowRef.current?.contains(target)) return;
      if (target && menuRef.current?.contains(target)) return;
      menuStore.dispatch({ type: 'close' });
    };
    document.addEventListener('pointerdown', down, true);
    return () => document.removeEventListener('pointerdown', down, true);
  }, [open, menuStore]);

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const name = KEY_ALIAS[event.key] ?? event.key;
    const target = event.target as HTMLElement;
    // Enter/Space reach a real button natively; otherwise activate the highlighted row.
    if (target.tagName === 'BUTTON' && (name === 'Enter' || name === ' ')) return;
    if (menuStore.key(name)) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const rootClassName = [
    ROOT,
    VARIANT[variant] ?? VARIANT[DEFAULT_VARIANT],
    // A2 on root; entrance and hover lift use translate/opacity beside transform.
    'ds-suspends motion-safe:transition-[translate,opacity,scale] motion-safe:duration-aggressive',
    entered ? 'translate-y-0 opacity-100' : 'motion-safe:translate-y-4 motion-safe:opacity-0',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  const region = PADDING[padding] ?? PADDING[DEFAULT_PADDING];

  return (
    <div
      {...rest}
      ref={ref}
      className={rootClassName}
      data-ui="panel"
      data-part="root"
      // Written after the spread, so only the declared channel sets state attrs.
      data-state={state}
      data-padding={padding}
      data-variant={variant}
      role={title ? 'region' : undefined}
      aria-labelledby={title ? titleId : undefined}
      aria-busy={loading ? 'true' : undefined}
    >
      {/* No title or actions: the surface must not reserve a header's padding. */}
      {title || hasActions ? (
      <div data-part="header" className={[region, 'flex items-center gap-2'].filter(Boolean).join(' ')}>
        <div className="relative flex min-w-0 flex-1 items-center gap-2" onKeyDown={onKeyDown}>
          {title ? (
            // text: single -- ellipsis; aria-labelledby still carries the full title.
            <h2
              id={titleId}
              // title keeps the full string reachable on narrower phones.
              title={title}
              className="min-w-0 flex-1 truncate text-heading font-semibold text-text-heading"
            >
              {title}
            </h2>
          ) : null}
          {/* Overflow trigger stays in every frame; hidden with no actions. */}
          <Button
            {...menuAttrs.trigger}
            ref={overflowRef}
            variant="ghost"
            size="sm"
            data-part="overflow"
            id={menuId}
            aria-label={t('more')}
            className={TRIGGER_CLASS}
            hidden={!hasActions}
            onActivate={() => menuStore.dispatch({ type: open ? 'close' : 'open' })}
          >
            <MoreHorizontal
              aria-hidden="true"
              focusable="false"
              className={`size-[var(--icon-size-md)] motion-safe:transition-transform motion-safe:duration-base motion-safe:ease-standard ${open ? 'rotate-90' : ''}`}
            />
          </Button>
          {open && hasActions ? (
            <div
              ref={menuRef}
              id={menuAttrs.panel?.id as string | undefined}
              role="menu"
              aria-labelledby={menuId}
              aria-activedescendant={menuAttrs.panel?.['aria-activedescendant'] as string | undefined}
              tabIndex={-1}
              className={MENU_CLASS}
            >
              {actions.map((child, index) => {
                const row = itemAttrs(menuState, menuProps, menuEnv, index);
                const active = menuState.active === index;
                const base = [
                  isValidElement(child)
                    ? ((child as ReactElement<Record<string, unknown>>).props.className as string | undefined)
                    : undefined,
                  ITEM_RING,
                  'rounded-md ds-flag-pop',
                  active ? 'bg-surface-hover' : undefined,
                ]
                  .filter(Boolean)
                  .join(' ');
                const style = { '--i': Math.min(index, 8) } as CSSProperties;
                if (!isValidElement(child)) {
                  return (
                    <span key={`action-${index}`} {...row} tabIndex={-1} className={base} style={style}>
                      {child}
                    </span>
                  );
                }
                const el = child as ReactElement<Record<string, unknown>>;
                return cloneElement(el, {
                  ...row,
                  key: `action-${index}`,
                  // Action takes menu item role; no nested interactive element.
                  tabIndex: -1,
                  className: base,
                  style: { ...((el.props.style as CSSProperties | undefined) ?? {}), ...style },
                  // Row follows pointer and focus; activation picks active item.
                  onFocus: () => menuStore.dispatch({ type: 'hover', index }),
                  onClick: (event: ReactMouseEvent) => {
                    (el.props.onClick as ((e: ReactMouseEvent) => void) | undefined)?.(event);
                    menuStore.dispatch({ type: 'activate' });
                  },
                });
              })}
            </div>
          ) : null}
        </div>
      </div>
      ) : null}
      <div data-part="body" className={[region, 'min-w-0'].filter(Boolean).join(' ')}>
        {loading ? (
          // §18: shared Skeleton reserves the line so the panel does not jump.
          <Skeleton variant="line" className={LOADING_RESERVE} />
        ) : state === 'error' ? (
          // §20: shared ErrorState (role=alert) states failures uniformly.
          typeof children === 'string' ? <ErrorState message={children} /> : children
        ) : state === 'empty' ? (
          // §19: shared EmptyState (role=status); body text raised to text-body.
          typeof children === 'string' ? (
            <EmptyState description={children} className="[&_[data-part=body]]:text-text-body" />
          ) : (
            children
          )
        ) : (
          children
        )}
      </div>
      <div
        data-part="footer"
        className={[region, footer ? 'flex flex-col gap-2 sm:flex-row sm:justify-end' : 'hidden']
          .filter(Boolean)
          .join(' ')}
      >
        {footer}
      </div>
    </div>
  );
});
