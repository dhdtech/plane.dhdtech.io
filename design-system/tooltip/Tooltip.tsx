/** Tooltip: a hover/focus/tap-triggered tip built on Radix Tooltip, themed with component tokens. */
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import * as RadixTooltip from '@radix-ui/react-tooltip';
import { portalHost } from '../core/_shared/anchored/portal';
import { tokenPx } from '../core/_kit/react';
import { usePhone, useVisualHeight } from '../core/_shared/viewport/useViewport';

export type TooltipPlacement = 'top' | 'bottom' | 'start' | 'end';
export type TooltipTriggerMode = 'hover' | 'focus-visible' | 'hover+focus-visible';
export type TooltipSide = 'top' | 'right' | 'bottom' | 'left';
export type TooltipAlign = 'start' | 'center' | 'end';

export interface TooltipProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'content'> {
  /** The tip's text. Decoration only -- it never becomes the trigger's accessible name. */
  content?: string;
  /** Optional heading line of the rich layout; part of the trigger's accessible description with `content`. */
  heading?: string;
  /** Optional secondary content under the body in the rich layout. */
  secondary?: ReactNode;
  /** `start`/`end` are logical and follow the writing direction; the engine owns the collision flip. */
  placement?: TooltipPlacement;
  /** Converted placement form: the physical side, taking precedence over `placement` when set. */
  side?: TooltipSide;
  /** Cross-axis alignment of the converted placement form; defaults to `center`. */
  align?: TooltipAlign;
  /** Suppresses pointer and tap opening at phone widths unless `renderByDefault` is set. */
  suppressOnMobile?: boolean;
  /** Renders the tip on mobile too, overriding mobile suppression. */
  renderByDefault?: boolean;
  /** Milliseconds the pointer must rest on the trigger before the panel opens. */
  openDelay?: number;
  /** Which inputs open the panel; `disabled` closes every path. */
  trigger?: TooltipTriggerMode;
  /** `true` closes every path -- hover, focus, click and long-press. */
  disabled?: boolean;
  /**
   * The `open` state's driver on the page: the panel is drawn while it is true, so a frame can render the
   * tip without a gesture. Every gesture path still drives it when the prop is omitted.
   */
  open?: boolean;
  children?: ReactNode;
}

/**
 * Physical side per logical placement; the engine flips it when the viewport has no room (contract effect).
 * The converted `side` prop wins when present; `placement` top/bottom convert to the matching vertical side.
 *
 * @param placement - Logical placement requested by the caller.
 * @param rtl - Whether the writing direction is right-to-left.
 * @param side - Converted physical side, taking precedence when set.
 * @returns The resolved physical side.
 */
const sideFor = (
  placement: TooltipPlacement | undefined,
  rtl: boolean,
  side?: TooltipSide,
): 'top' | 'bottom' | 'left' | 'right' => {
  if (side) return side;
  if (placement === 'bottom') return 'bottom';
  if (placement === 'start') return rtl ? 'right' : 'left';
  if (placement === 'end') return rtl ? 'left' : 'right';
  return 'top';
};

const LONG_PRESS_MS = 500;

export const Tooltip = forwardRef<HTMLSpanElement, TooltipProps>(function Tooltip(
  {
    content,
    heading,
    secondary,
    placement,
    side,
    align = 'center',
    suppressOnMobile = true,
    renderByDefault = false,
    openDelay,
    trigger = 'hover+focus-visible',
    disabled = false,
    open,
    children,
    className,
    ...rest
  },
  ref,
) {
  // Seeded from the prop and re-seeded on change, so it still opens locally.
  const [inner, setInner] = useState(open === true);
  const isOpen = inner;
  const baseId = useId();
  const panelId = `${baseId}-panel`;
  const triggerRef = useRef<HTMLSpanElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [rtl, setRtl] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [entered, setEntered] = useState(false);
  // Offset and collision padding come from component tokens read after mount.
  const [offset, setOffset] = useState(8);
  const [collisionPadding, setCollisionPadding] = useState(8);
  const hoverTimer = useRef<number | null>(null);
  const pressTimer = useRef<number | null>(null);
  const phone = usePhone();
  const visualHeight = useVisualHeight();

  // openDelay unset opens as soon as the pointer rests.
  const delay = typeof openDelay === 'number' ? Math.max(0, openDelay) : 0;
  // Mobile suppression holds gesture paths back unless render-by-default (or an explicit open frame) is set.
  const mobileSuppressed = phone && suppressOnMobile && !renderByDefault && open !== true;
  const hoverAllowed = !disabled && !mobileSuppressed && trigger !== 'focus-visible';
  const focusAllowed = !disabled && !mobileSuppressed && trigger !== 'hover';
  const panelVisible = isOpen && !mobileSuppressed;
  const state = disabled ? 'disabled' : isOpen ? 'open' : 'closed';

  const setOpen = useCallback((next: boolean) => setInner(next), []);

  useEffect(() => {
    if (open !== undefined) setInner(open);
  }, [open]);

  const clearTimers = useCallback(() => {
    if (hoverTimer.current !== null) window.clearTimeout(hoverTimer.current);
    if (pressTimer.current !== null) window.clearTimeout(pressTimer.current);
    hoverTimer.current = null;
    pressTimer.current = null;
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  useEffect(() => {
    setRtl(!!triggerRef.current && getComputedStyle(triggerRef.current).direction === 'rtl');
  }, [isOpen]);

  useEffect(() => {
    setOffset(tokenPx(document.documentElement, 'component.tooltip.offset', 8));
    setCollisionPadding(tokenPx(document.documentElement, 'component.tooltip.collision.padding', 8));
  }, []);

  // A frame after mount flips entered so the panel fade transition runs.
  useEffect(() => {
    if (!isOpen) {
      setEntered(false);
      return;
    }
    const frame = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(frame);
  }, [isOpen]);

  // Dismiss on outside pointerdown or Escape; a trigger tap toggles instead.
  useEffect(() => {
    if (!isOpen || disabled) return;
    const down = (event: Event) => {
      const target = event.target as Node | null;
      if (target && (triggerRef.current === target || triggerRef.current?.contains(target))) return;
      if (target && panelRef.current?.contains(target)) return;
      setOpen(false);
      setPinned(false);
    };
    // A suppressed mobile tip ignores gesture paths, so no document listeners are needed.
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        setPinned(false);
      }
    };
    document.addEventListener('pointerdown', down, true);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', down, true);
      document.removeEventListener('keydown', key);
    };
  }, [isOpen, disabled, setOpen]);

  // Hover opens after openDelay; focus opens where the mode allows it.
  const onEnter = () => {
    if (!hoverAllowed) return;
    clearTimers();
    hoverTimer.current = window.setTimeout(() => setOpen(true), delay);
  };
  // Child handler runs before Radix's and cancels the hover path the mode forbids.
  const onMove = (event: { preventDefault: () => void }) => {
    if (!hoverAllowed) event.preventDefault();
  };
  const onLeave = () => {
    if (hoverTimer.current !== null) window.clearTimeout(hoverTimer.current);
    hoverTimer.current = null;
    // A pinned tip survives pointer leave; outside tap, second tap or Escape dismisses.
    if (!pinned) setOpen(false);
  };
  const onFocus = (event: FocusEvent<HTMLSpanElement>) => {
    // Only keyboard focus opens the tip; a pointer click is not :focus-visible.
    if (focusAllowed && (event.target as HTMLElement).matches(':focus-visible')) setOpen(true);
  };
  const onBlur = () => {
    if (!pinned) setOpen(false);
  };

  return (
    <span
      {...rest}
      ref={ref}
      data-ui="tooltip"
      data-part="root"
      data-state={state}
      className={[`relative inline-flex max-w-[var(--component-tooltip-width-max)] items-center ds-suspends`, className].filter(Boolean).join(' ')}
      style={visualHeight > 0 ? ({ '--tooltip-vvh': `${visualHeight}px` } as Record<string, string>) : undefined}
    >
      <RadixTooltip.Provider delayDuration={delay} skipDelayDuration={0}>
        <RadixTooltip.Root open={isOpen && !disabled} onOpenChange={setOpen} delayDuration={delay}>
          <RadixTooltip.Trigger asChild>
            <span
              ref={triggerRef}
              data-ui="tooltip"
              data-part="trigger"
              data-state={state}
              tabIndex={0}
              aria-disabled={disabled || undefined}
              onPointerEnter={onEnter}
              onPointerMove={onMove}
              onPointerLeave={onLeave}
              onFocus={onFocus}
              onBlur={onBlur}
              onPointerDown={() => {
                if (disabled) return;
                clearTimers();
                // Long press opens the tip where a tap activates the control.
                pressTimer.current = window.setTimeout(() => {
                  pressTimer.current = null;
                  setPinned(true);
                  setOpen(true);
                }, LONG_PRESS_MS);
              }}
              onPointerUp={clearTimers}
              onPointerCancel={clearTimers}
              onClick={() => {
                if (disabled) return;
                clearTimers();
                // A tap opens and pins the tip at every width, including phones.
                if (phone || !hoverAllowed || !focusAllowed) {
                  const next = !isOpen || !pinned;
                  setPinned(next);
                  setOpen(next);
                }
              }}
              className="inline-flex min-h-[var(--component-tooltip-target-min)] max-w-full items-center overflow-hidden text-ellipsis whitespace-nowrap"
            >
              {children}
            </span>
          </RadixTooltip.Trigger>
          {panelVisible ? (
          <RadixTooltip.Portal container={portalHost()}>
            <RadixTooltip.Content
              ref={panelRef}
              id={panelId}
              data-ui="tooltip"
              data-part="panel"
              data-state={state}
              data-rich={heading || secondary ? '' : undefined}
              role="tooltip"
              side={sideFor(placement, rtl, side)}
              align={align}
              sideOffset={offset}
              collisionPadding={collisionPadding}
              className={[
                'z-[var(--layer-popover)] max-w-[min(var(--component-tooltip-width-max),var(--tooltip-vvh,100vh))] rounded-md',
                'bg-[var(--component-tooltip-bg)] px-3 py-2 text-caption text-[var(--component-tooltip-fg)] shadow-lg',
                'motion-safe:transition-[opacity,translate] motion-safe:duration-[var(--duration-fast)] ease-[var(--easing-standard)]',
                'ds-tt-pin [animation-delay:var(--duration-slow)]',
                entered ? 'opacity-100 motion-safe:translate-y-0' : 'opacity-0 motion-safe:translate-y-[var(--space-1)]',
                'motion-reduce:opacity-100 motion-reduce:translate-y-0 motion-reduce:transition-none',
              ].join(' ')}
              style={{ maxWidth: 'min(var(--component-tooltip-width-max), calc(100vw - var(--space-6)))' }}
            >
              {heading ? (
                <span
                  data-ui="tooltip"
                  data-part="title"
                  data-state={state}
                  className="mb-1 block break-words font-semibold"
                >
                  {heading}
                </span>
              ) : null}
              {/* content: wrap -- breaks between words, capped at declared width. */}
              <span data-ui="tooltip" data-part="content" data-state={state} className="block break-words ds-field-enter [animation-delay:var(--duration-fast)]">
                {content}
              </span>
              {secondary ? (
                <span
                  data-ui="tooltip"
                  data-part="description"
                  data-state={state}
                  className="mt-1 block break-words opacity-[var(--opacity-muted,0.8)]"
                >
                  {secondary}
                </span>
              ) : null}
            </RadixTooltip.Content>
          </RadixTooltip.Portal>
          ) : null}
        </RadixTooltip.Root>
      </RadixTooltip.Provider>
    </span>
  );
});
