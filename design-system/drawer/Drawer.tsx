/**
 * Drawer component: overlay, persistent or permanent edge panel with a phone sheet form.
 */
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type ReactNode,
} from 'react';
import * as RadixDialog from '@radix-ui/react-dialog';
import { portalHost } from '../core/_shared/anchored/portal';
import { Drawer as Vaul } from 'vaul';
import { Button } from '../button/Button';
import { usePhone, useVisualHeight } from '../core/_shared/viewport/useViewport';
import { Icon } from '../icon/Icon';
import { translatorFor } from '../messages';

export type DrawerPlacement = 'left' | 'right' | 'bottom';
export type DrawerVariant = 'overlay' | 'persistent' | 'permanent';

export interface DrawerProps extends ComponentPropsWithRef<'div'> {
  /** The wide form's edge. Below `breakpoint.sm` every placement renders the `fullscreen` state. */
  placement?: DrawerPlacement;
  /** Controlled open state. */
  open?: boolean;
  /** The panel's own size step; `component.drawer.size` is the default. */
  size?: string;
  /** `persistent`/`permanent` reserve the panel's inset beside the content (`expanded`/`collapsed`). */
  variant?: DrawerVariant;
  /**
   * The optional control that opens the drawer (`parts.trigger`, multiplicity `optional`). Given none,
   * the drawer renders NO trigger -- never an invented "Open" button.
   */
  trigger?: ReactNode;
  /** Fires from every close path -- the close control, Escape and the scrim. */
  onOpenChange?: (open: boolean) => void;
}

/**
 * The ring. Every control it lands on sits on the raised panel, so its offset follows that surface
 * (`surface-raised`), never the page behind it.
 */
const RING =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-raised';
/**
 * The root is the box the contract's `sizing` declares -- `component.drawer.size` wide, `fill` below
 * `breakpoint.sm` -- and the panel is pinned to the viewport inside it, so the wrapper never moves the
 * control that opened the layer.
 */
const ROOT =
  'relative z-[var(--layer-drawer)] inline-flex w-[var(--component-drawer-size)] flex-col items-start ' +
  'max-sm:flex max-sm:w-full';
/** A frame with no trigger of its own still owes the canvas a box (the layer's own anchor). */
const ROOT_NO_TRIGGER = 'min-h-[var(--space-4)] min-w-[var(--space-4)]';
const SCRIM =
  'pointer-events-auto fixed inset-0 bg-scrim opacity-[var(--opacity-scrim)]! motion-safe:transition-[opacity] ' +
  'motion-safe:duration-[var(--duration-aggressive)] ease-[var(--easing-standard)]';
const PANEL =
  'pointer-events-auto fixed z-[var(--layer-dialog)] flex flex-col overflow-hidden border-border-card ' +
  'bg-[var(--color-surface-overlay)] text-text-body shadow-lg focus-visible:outline-none ' +
  'motion-safe:transition-[opacity,transform] motion-safe:duration-[var(--duration-slow)] ease-[var(--easing-standard)] ' +
  'motion-reduce:transition-none';
const REGION = 'flex flex-col gap-3 px-4 py-4';
const CLOSE =
  'inline-flex size-[var(--component-field-height)] shrink-0 items-center justify-center rounded-[var(--component-button-radius)] text-text-muted ' +
  `${RING} hover:bg-surface-hover hover:text-text-heading`;
/**
 * The shared Button `outline` frame (`button/Button.tsx`) carries the look for the trigger and the
 * footer action; only the touch floor stays local. No `!` overrides. The footer, on the raised panel,
 * re-points its ring offset to that surface -- the trigger, on the page, keeps Button's own default.
 */
const ACTION = 'min-h-[var(--component-field-height)]';
const ACTION_ON_PANEL = `${ACTION} focus-visible:ring-offset-surface-raised`;

/**
 * The root's scoped motion. OPACITY ambient, never a transform: the panel is `fixed` and is rendered
 * INSIDE this wrapper (into the portal div it carries), so a transform here would make the root the
 * panel's containing block and the edge pinning would collapse.
 */
const ROOT_MOTION =
  'ds-flag-breathe';
/** The press kick + hover lift the closed-state controls owe. */
const CONTROL_MOTION =
  'motion-safe:transition-transform motion-safe:duration-[var(--duration-base)] ease-[var(--easing-standard)] ' +
  'motion-safe:active:scale-[var(--motion-press-scale)] ';

/** The wide form's box per placement; logical start/end, so left and right swap under RTL. Width is the size map's. */
const PLACEMENT: Record<DrawerPlacement, string> = {
  left: 'inset-y-0 start-0 h-full border-e',
  right: 'inset-y-0 end-0 h-full border-s',
  bottom: 'inset-x-0 bottom-0 rounded-t-lg border-t-[length:var(--border-width-hairline)]',
};
/** The `size` map: `expanded` is `component.drawer.size`, `collapsed` its own step -- both from tokens, never a literal. */
const DRAWER_WIDTH = 'w-[var(--component-drawer-size)]';
const DRAWER_WIDTH_COLLAPSED = 'w-[var(--component-drawer-size-collapsed,var(--component-drawer-size))]';

export const Drawer = forwardRef<HTMLDivElement, DrawerProps>(function Drawer(
  { placement = 'right', open, size, variant = 'overlay', trigger, onOpenChange, className, children, ...rest },
  ref,
) {
  // aria-label and aria-labelledby go to the panel, never the role-less root.
  const { 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, ...rootProps } = rest;
  // Re-seed from the open prop so a controlled drawer still closes from its own paths.
  const [uncontrolled, setUncontrolled] = useState(open === true);
  const isOpen = uncontrolled;
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const triggerFocus = useRef<HTMLButtonElement | null>(null);
  const phone = usePhone();
  const visualHeight = useVisualHeight();
  const t = useMemo(() => translatorFor('drawer'), []);
  const [entered, setEntered] = useState(false);
  const name = typeof ariaLabel === 'string' ? ariaLabel : undefined;
  const labelledBy = ariaLabelledby ?? (name !== undefined ? titleId : undefined);

  useEffect(() => {
    if (!isOpen) {
      setEntered(false);
      return;
    }
    const frame = requestAnimationFrame(() => setEntered(true));
    // Fallback timer flips entered if the animation frame is throttled.
    const fallback = setTimeout(() => setEntered(true), 250);
    return () => { cancelAnimationFrame(frame); clearTimeout(fallback); };
  }, [isOpen]);

  useEffect(() => {
    if (open !== undefined) setUncontrolled(open);
  }, [open]);

  const change = useCallback(
    (next: boolean) => {
      setUncontrolled(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );

  // Below breakpoint.sm every placement is fullscreen, above the keyboard (M9).
  const fullscreen = phone;
  // persistent/permanent reserve an inset, not modal; only overlay and phone are.
  const reserved = !fullscreen && (variant === 'persistent' || variant === 'permanent');
  const collapsed = reserved && size === 'sm';
  const states = [
    isOpen ? 'open' : 'closed',
    isOpen && fullscreen ? 'fullscreen' : null,
    isOpen && reserved ? (collapsed ? 'collapsed' : 'expanded') : null,
  ].filter(Boolean) as string[];

  // Bottom sheet is capped by component.sheet.height.max; others by the viewport.
  const cap =
    fullscreen || placement !== 'bottom'
      ? 'max-h-[var(--drawer-vvh,100vh)]'
      : 'max-h-[min(var(--component-sheet-height-max),var(--drawer-vvh,100vh))]';
  const width = fullscreen || placement === 'bottom' ? 'w-full' : collapsed ? DRAWER_WIDTH_COLLAPSED : DRAWER_WIDTH;

  const panelClass = [
    PANEL,
    cap,
    fullscreen ? 'inset-x-0 bottom-0 top-[var(--component-header-height)] border-t-[length:var(--border-width-hairline)]' : PLACEMENT[placement],
    width,
    entered
      ? 'opacity-100 translate-y-0 translate-x-0'
      : fullscreen
        ? 'opacity-0 motion-safe:translate-y-full'
        : placement === 'left'
          ? 'opacity-0 motion-safe:-translate-x-full'
          : placement === 'right'
            ? 'opacity-0 motion-safe:translate-x-full'
            : 'opacity-0 motion-safe:translate-y-full',
    'motion-reduce:translate-y-0 motion-reduce:translate-x-0 motion-reduce:opacity-100',
  ]
    .filter(Boolean)
    .join(' ');

  const close = () => change(false);

  // focus.entry: focus the close control on phone; wide forms rely on the engine.
  useEffect(() => {
    if (!isOpen || !fullscreen) return;
    const frame = requestAnimationFrame(() => closeRef.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [isOpen, fullscreen]);

  // On the phone sheet Escape closes it and the trigger takes focus back.
  const wasOpen = useRef(isOpen);
  useEffect(() => {
    if (wasOpen.current && !isOpen && (fullscreen || reserved)) triggerFocus.current?.focus({ preventScroll: true });
    wasOpen.current = isOpen;
  }, [isOpen, fullscreen, reserved]);

  // Close on Escape only when no layer above already consumed it (defaultPrevented).
  useEffect(() => {
    if (!isOpen || !fullscreen) return;
    const key = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === 'Escape') change(false);
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [isOpen, fullscreen, change]);

  const body = (
    <>
      <div
        data-ui="drawer"
        data-part="header"
        className={`${REGION} flex-row items-start justify-between gap-3 whitespace-normal break-words`}
      >
        {name !== undefined ? (
          <h2 id={titleId} data-part-label="" className="min-w-0 text-heading font-semibold text-text-heading ds-link-enter [animation-delay:var(--stagger-step)]">
            {name}
          </h2>
        ) : null}
        <Button
          ref={closeRef}
          variant="ghost"
          size="sm"
          data-ui="drawer"
          data-part="close"
          data-part-label=""
          aria-label={t('close')}
          onActivate={close}
          /* Close is the field-height target in muted ink over the primitive. */
          className={`${CLOSE} ${CONTROL_MOTION} text-text-muted!`}
        >
          <Icon name="close" data-part="icon" data-icon aria-hidden="true" focusable="false" />
        </Button>
      </div>
      {/* The body scrolls; keyboard needs a tab stop here. */}
      <div
        data-ui="drawer"
        data-part="body"
        data-state={states.join(' ')}
        tabIndex={0}
        className={`${REGION} min-h-0 flex-1 overflow-y-auto`}
      >
        {children}
      </div>
      <div
        data-ui="drawer"
        data-part="footer"
        className={`${REGION} pb-[max(var(--space-4),env(safe-area-inset-bottom))]`}
      >
        <Button
          variant="outline"
          size="md"
          data-part-label=""
          onActivate={close}
          className={`${ACTION_ON_PANEL} ${CONTROL_MOTION}`}
        >
          {t('close')}
        </Button>
      </div>
    </>
  );

  const triggerClass =
    `${ACTION} pointer-events-auto relative motion-safe:transition-transform motion-safe:duration-[var(--duration-base)] ` +
    'ease-[var(--easing-standard)] motion-safe:active:scale-[var(--motion-press-scale)]';

  const rootNode = (engine: 'radix' | 'vaul' | 'region') => (
    <div
      {...rootProps}
      ref={ref}
      data-ui="drawer"
      data-part="root"
      data-state={states.join(' ')}
      data-placement={fullscreen ? 'fullscreen' : placement}
      data-sheet={isOpen && fullscreen ? '' : undefined}
      className={[ROOT, trigger == null ? ROOT_NO_TRIGGER : '', ROOT_MOTION, className].filter(Boolean).join(' ')}
      style={isOpen && fullscreen && visualHeight > 0 ? ({ '--drawer-vvh': `${visualHeight}px` } as Record<string, string>) : undefined}
    >
      {trigger != null ? (
        engine === 'region' ? (
          <Button
            ref={triggerFocus}
            variant="outline"
            size="md"
            data-ui="drawer"
            data-part="trigger"
            data-state={isOpen ? 'open' : 'closed'}
            onActivate={() => change(!isOpen)}
            className={triggerClass}
          >
            {trigger}
          </Button>
        ) : engine === 'vaul' ? (
          <Vaul.Trigger asChild>
            <Button
              ref={triggerFocus}
              variant="outline"
              size="md"
              data-ui="drawer"
              data-part="trigger"
              data-state={isOpen ? 'open' : 'closed'}
              className={triggerClass}
            >
              {trigger}
            </Button>
          </Vaul.Trigger>
        ) : (
          <RadixDialog.Trigger asChild>
            <Button
              ref={triggerFocus}
              variant="outline"
              size="md"
              data-ui="drawer"
              data-part="trigger"
              data-state={isOpen ? 'open' : 'closed'}
              className={triggerClass}
            >
              {trigger}
            </Button>
          </RadixDialog.Trigger>
        )
      ) : null}

      {isOpen ? (
        <>
          {engine !== 'region' ? (
            engine === 'vaul' ? (
              <Vaul.Overlay
                data-ui="drawer"
                data-part="scrim"
                data-state="open"
                aria-hidden="true"
                onClick={close}
                className={SCRIM}
              />
            ) : (
              <RadixDialog.Overlay
                data-ui="drawer"
                data-part="scrim"
                data-state="open"
                aria-hidden="true"
                onClick={close}
                className={SCRIM}
              />
            )
          ) : null}
          {engine === 'region' ? (
            /* persistent/permanent are a region: no scrim, no scroll lock. */
            <div
              data-ui="drawer"
              data-part="panel"
              data-state={states.join(' ')}
              role="region"
              aria-labelledby={labelledBy}
              aria-label={ariaLabel}
              className={panelClass}
            >
              {body}
            </div>
          ) : engine === 'vaul' ? (
            <Vaul.Portal container={portalHost()}>
              <Vaul.Content
                data-ui="drawer"
                data-part="panel"
                data-state={states.join(' ')}
                aria-modal={true}
                aria-labelledby={labelledBy}
                aria-label={ariaLabel}
                className={panelClass}
              >
                {body}
              </Vaul.Content>
            </Vaul.Portal>
          ) : (
            <RadixDialog.Portal container={portalHost()}>
              <RadixDialog.Content
                data-ui="drawer"
                data-part="panel"
                data-state={states.join(' ')}
                aria-modal={true}
                aria-labelledby={labelledBy}
                aria-label={ariaLabel}
                onPointerDownOutside={(event) => {
                  const target = event.target as Node | null;
                  const el = triggerFocus.current;
                  if (target && (el === target || el?.contains(target))) event.preventDefault();
                }}
                className={panelClass}
              >
                {body}
              </RadixDialog.Content>
            </RadixDialog.Portal>
          )}
        </>
      ) : null}
    </div>
  );

  if (fullscreen) {
    return (
      <Vaul.Root
        open={isOpen}
        onOpenChange={change}
        direction="bottom"
        // No drag-to-dismiss; close, scrim and Escape are the declared paths.
        dismissible={false}
        shouldScaleBackground={false}
      >
        {rootNode('vaul')}
      </Vaul.Root>
    );
  }

  // persistent/permanent are not modals: no Radix Root, focus trap or scroll lock.
  if (reserved) return rootNode('region');

  return (
    <RadixDialog.Root open={isOpen} onOpenChange={change} modal>
      {rootNode('radix')}
    </RadixDialog.Root>
  );
});
