/** Popover component built on Radix Popover state and Floating UI anchored positioning. */
import {
  Children,
  cloneElement,
  forwardRef,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';
import * as RadixPopover from '@radix-ui/react-popover';
import { autoUpdate, computePosition, flip, offset, shift, type Placement as EnginePlacement } from '@floating-ui/react';
import { Button } from '../button/Button';
import { Icon } from '../icon/Icon';
import type { ElementRef } from '../types';

export type PopoverPlacement = 'top' | 'bottom' | 'start' | 'end';
export type PopoverSide = 'top' | 'right' | 'bottom' | 'left';
export type PopoverAlign = 'start' | 'center' | 'end';

/** One data-driven menu row for the popover menu compatibility surface. */
export interface PopoverMenuItem {
  id: string;
  label: string;
  icon?: string | null;
  shortcut?: string | null;
  disabled?: boolean;
  separator?: boolean;
}

export interface PopoverProps extends Omit<ComponentPropsWithRef<'div'>, 'onSelect'> {
  /** The element the panel is positioned against when it is not the trigger. */
  anchor?: ElementRef;
  /** `start`/`end` are logical and follow the writing direction; the engine owns the collision flip. */
  placement?: PopoverPlacement;
  /** Physical side of the converted placement form; takes precedence over `placement`. */
  side?: PopoverSide;
  /** Cross-axis alignment on the requested side; defaults to `center`. */
  align?: PopoverAlign;
  /** Portal the panel to `portalTarget` or document.body; `false` renders it inline. */
  portal?: boolean;
  /** The element the portal renders into; defaults to document.body. */
  portalTarget?: ElementRef;
  /** Data-driven menu rows; when supplied the panel renders as a menu of items. */
  items?: Array<PopoverMenuItem>;
  /** Renders one item's content in place of the built-in row layout. */
  render?: (item: PopoverMenuItem, index: number) => ReactNode;
  /** Stable key for a data-driven item; defaults to the item id. */
  keyExtractor?: (item: PopoverMenuItem, index: number) => string;
  /** Fires when an enabled item is chosen; the menu closes and focus returns to the trigger. */
  onSelect?: (item: PopoverMenuItem) => void;
  /** Controlled open state. Omit for the uncontrolled form. */
  open?: boolean;
  /** Fires from the trigger, Escape and an outside click. */
  onOpenChange?: (open: boolean) => void;
}

const ROOT = 'relative inline-flex max-w-[var(--component-popover-width-max)] flex-col items-start';
const PANEL =
  'pointer-events-auto z-[var(--layer-popover)] flex flex-col overflow-hidden border-[length:var(--border-width-hairline)] border-border-default ' +
  'bg-[var(--color-surface-overlay)] text-text-body shadow-lg focus-visible:outline-none ' +
  'motion-safe:transition-[opacity,translate,scale] motion-safe:duration-slow ease-standard ' +
  'motion-reduce:transition-none';
const PANEL_WIDTH = 'min(var(--component-popover-width-max), calc(100vw - 2 * var(--space-2)))';
const PADDING = 8;

/**
 * The engine places on physical sides; the contract's `start`/`end` follow writing direction.
 *
 * @param placement - Logical placement, defaulting to below the trigger.
 * @param rtl - Whether the writing direction is right-to-left.
 * @returns The physical placement.
 */
const sideFor = (
  placement: PopoverPlacement | undefined,
  rtl: boolean,
  side?: PopoverSide,
): EnginePlacement => {
  const base: PopoverSide =
    side ??
    (placement === 'top'
      ? 'top'
      : placement === 'start'
        ? rtl
          ? 'right'
          : 'left'
        : placement === 'end'
          ? rtl
            ? 'left'
            : 'right'
          : 'bottom');
  return base;
};

/** Adds the cross-axis alignment suffix the engine expects; `center` is the engine's default. */
const placed = (side: EnginePlacement, align: PopoverAlign | undefined): EnginePlacement =>
  align && align !== 'center' ? (`${side}-${align}` as EnginePlacement) : side;

export const Popover = forwardRef<HTMLDivElement, PopoverProps>(function Popover(
  {
    anchor,
    placement,
    side: sideProp,
    align,
    portal = true,
    portalTarget,
    items,
    render,
    keyExtractor,
    onSelect,
    open,
    onOpenChange,
    className,
    children,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    ...rest
  },
  ref,
) {
  // Re-seed from the prop so controlled popovers still open and close locally.
  const [uncontrolled, setUncontrolled] = useState(open === true);
  const isOpen = uncontrolled;
  const baseId = useId();
  const panelId = `${baseId}-panel`;
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [rtl, setRtl] = useState(false);
  const [entered, setEntered] = useState(false);
  const [box, setBox] = useState<{ left: number; top: number; maxHeight: number; side: PopoverSide } | null>(null);
  const side = box?.side ?? (sideFor(placement, rtl, sideProp) as PopoverSide);

  useEffect(() => {
    if (open !== undefined) setUncontrolled(open);
  }, [open]);

  useEffect(() => {
    setHost(portalTarget ?? (typeof document === 'undefined' ? null : document.body));
  }, [portalTarget]);

  const change = useCallback(
    (next: boolean) => {
      setUncontrolled(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );

  useEffect(() => {
    setRtl(!!triggerRef.current && getComputedStyle(triggerRef.current).direction === 'rtl');
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setEntered(false);
      return;
    }
    const frame = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(frame);
  }, [isOpen]);

  // focus.entry: move focus into the panel when it opens.
  useEffect(() => {
    if (!isOpen) return;
    const surface = panelRef.current;
    if (!surface) return;
    const first = surface.querySelector<HTMLElement>(
      'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    (first ?? surface).focus({ preventScroll: true });
  }, [isOpen, side, host]);

  // focus.return: the trigger regains focus when nothing else took it on close.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !isOpen) {
      const active = document.activeElement;
      const lost = !active || active === document.body || triggerRef.current?.contains(active);
      if (lost) triggerRef.current?.focus({ preventScroll: true });
    }
    wasOpen.current = isOpen;
  }, [isOpen]);

  // Escape and an outside pointer press dismiss the non-modal layer.
  useEffect(() => {
    if (!isOpen) return;
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') change(false);
    };
    const down = (event: Event) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (triggerRef.current === target || triggerRef.current?.contains(target)) return;
      if (panelRef.current?.contains(target)) return;
      change(false);
    };
    document.addEventListener('keydown', key);
    document.addEventListener('pointerdown', down, true);
    return () => {
      document.removeEventListener('keydown', key);
      document.removeEventListener('pointerdown', down, true);
    };
  }, [isOpen, change]);

  // The engine resolves placement with flip and both-axis shift inside the viewport.
  useEffect(() => {
    if (!isOpen) return;
    const reference = anchor ?? triggerRef.current;
    const floating = panelRef.current;
    if (!reference || !floating) return;
    const update = () => {
      void computePosition(reference, floating, {
        placement: placed(sideFor(placement, rtl, sideProp), align),
        strategy: 'fixed',
        middleware: [offset(PADDING), flip({ padding: PADDING }), shift({ padding: PADDING, crossAxis: true })],
      }).then((result) => {
        const nextSide = result.placement.split('-')[0] as PopoverSide;
        const maxHeight =
          nextSide === 'top'
            ? Math.max(0, result.y - PADDING)
            : nextSide === 'bottom'
              ? Math.max(0, window.innerHeight - result.y - PADDING)
              : Math.max(0, window.innerHeight - 2 * PADDING);
        setBox((prev) =>
          prev &&
          prev.left === result.x &&
          prev.top === result.y &&
          prev.maxHeight === maxHeight &&
          prev.side === nextSide
            ? prev
            : { left: result.x, top: result.y, maxHeight, side: nextSide },
        );
      });
    };
    return autoUpdate(reference, floating, update);
  }, [isOpen, anchor, placement, rtl, host, sideProp, align]);

  // First child is the trigger label; the rest are the panel body.
  const kids = Children.toArray(children);
  const label = kids[0] ?? null;
  const body = kids.slice(1).map((node, index) => (isValidElement(node) ? cloneElement(node, { key: `body-${index}` }) : node));
  // Name the dialog from aria-label, aria-labelledby, or the trigger text.
  const panelLabelledBy = typeof ariaLabelledBy === 'string' ? ariaLabelledBy : undefined;
  const panelLabel = ariaLabel ?? (panelLabelledBy ? undefined : typeof label === 'string' ? label : undefined);
  const state = isOpen ? 'open' : 'closed';
  const panelClass = [
    PANEL,
    'rounded-[var(--component-panel-radius)]',
    entered ? 'opacity-100' : 'motion-safe:translate-y-[var(--space-1)] motion-safe:scale-90 opacity-0',
    'motion-reduce:translate-y-0 motion-reduce:scale-100 motion-reduce:opacity-100',
  ]
    .filter(Boolean)
    .join(' ');
  const panelStyle: CSSProperties = {
    position: 'fixed',
    pointerEvents: 'auto',
    left: box?.left ?? 0,
    top: box?.top ?? 0,
    width: PANEL_WIDTH,
    maxWidth: PANEL_WIDTH,
    maxHeight: box ? `min(${box.maxHeight}px, var(--component-sheet-height-max))` : undefined,
  };

  const isMenu = Array.isArray(items);
  const menuBody = isMenu
    ? items.map((item, index) => {
        if (item.separator) {
          return (
            <div
              key={`separator-${keyExtractor ? keyExtractor(item, index) : item.id ?? index}`}
              role="separator"
              data-ui="popover"
              data-part="separator"
              data-state={state}
              className="my-1 h-px w-full shrink-0 bg-border-default"
            />
          );
        }
        const key = keyExtractor ? keyExtractor(item, index) : item.id ?? `item-${index}`;
        return (
          <div
            key={key}
            role="menuitem"
            data-ui="popover"
            data-part="item"
            data-state={item.disabled ? 'disabled' : state}
            aria-disabled={item.disabled ? true : undefined}
            tabIndex={-1}
            className="flex min-h-[var(--component-field-height)] w-full cursor-pointer items-center gap-3 whitespace-nowrap rounded-md px-3 text-body text-text-body data-[state~=disabled]:cursor-not-allowed data-[state~=disabled]:text-text-muted hover:bg-surface-hover"
            onClick={() => {
              if (item.disabled) return;
              onSelect?.(item);
              change(false);
            }}
          >
            {render ? (
              render(item, index)
            ) : (
              <>
                {item.icon ? <Icon name={item.icon} size="md" /> : null}
                <span className="min-w-0 flex-1 whitespace-nowrap text-start">{item.label}</span>
                {item.shortcut ? (
                  <span data-ui="popover" data-part="shortcut" data-state={state} className="ms-auto text-caption text-text-muted">
                    {item.shortcut}
                  </span>
                ) : null}
              </>
            )}
          </div>
        );
      })
    : null;

  const panelEl = (
    <div
      ref={panelRef}
      id={panelId}
      tabIndex={-1}
      data-ui="popover"
      data-part="panel"
      data-state={state}
      data-side={side}
      data-align={align ?? 'center'}
      aria-live="off"
      role={isMenu ? 'menu' : 'dialog'}
      aria-label={panelLabel}
      aria-labelledby={panelLabelledBy}
      className={panelClass}
      style={panelStyle}
      onPointerDown={(event) => event.stopPropagation()}
      onFocus={(event) => event.stopPropagation()}
    >
      {isMenu ? (
        menuBody
      ) : (
        <div data-ui="popover" data-part="body" data-state={state} className="flex flex-col gap-3 overflow-y-auto p-4">
          {body}
        </div>
      )}
    </div>
  );

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="popover"
      data-part="root"
      data-state={state}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <RadixPopover.Root open={isOpen} onOpenChange={change} modal={false}>
        <RadixPopover.Trigger asChild>
          {/* Button keeps caller data-part and data-state through the Radix slot. */}
          {/* Radix's onClick reaches Button and is forwarded to the DOM button. */}
          <Button
            ref={triggerRef}
            type="button"
            data-part="trigger"
            data-state={state}
            variant="outline"
            aria-haspopup={isMenu ? 'menu' : 'dialog'}
            aria-expanded={isOpen}
            aria-controls={panelId}
            className="max-w-full cursor-pointer ds-suspends motion-safe:transition-transform motion-safe:duration-[var(--duration-base)] motion-safe:ease-standard  motion-safe:active:scale-[var(--motion-press-scale)]"
          >
            {label}
          </Button>
        </RadixPopover.Trigger>
        {/* An anchor makes the engine's reference that element, not the trigger. */}
        {anchor ? <RadixPopover.Anchor virtualRef={anchor as unknown as RefObject<HTMLElement>} /> : null}

        {isOpen && portal
          ? host && <RadixPopover.Portal container={host}>{panelEl}</RadixPopover.Portal>
          : null}
        {isOpen && !portal ? panelEl : null}
      </RadixPopover.Root>
    </div>
  );
});
