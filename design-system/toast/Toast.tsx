/** Toast notification component with variants, auto-dismiss and stacked positioning. */
import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type MutableRefObject,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Circle, CircleAlert, CircleCheck, CircleX, LoaderCircle, OctagonX, TriangleAlert, X } from 'lucide-react';
import { translatorFor } from '../messages';
import { Button } from '../button/Button';
import { IconButton } from '../icon-button/IconButton';
import { layoutStack } from '../core/toast/core';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info' | 'neutral' | 'critical';
export type ToastPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

/** One action row of a multi-action toast; the legacy actionLabel/onAction pair stays the single-action form. */
export interface ToastActionItem {
  key?: string | null;
  label: string;
  onAction?: () => void;
  dismiss?: boolean;
}

export interface ToastProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onClose'> {
  variant?: ToastVariant;
  position?: ToastPosition;
  /** An action toast never auto-dismisses, so this is also what decides whether the action control is shown. */
  autoDismiss?: boolean;
  /** How long the toast lives before it dismisses itself, resolved by the binding from the dwell token. */
  durationMs?: number;
  /** The action control's own label; the built-in word is used when the caller supplies none. */
  actionLabel?: string;
  /** Supplying this is what offers the action control -- it is the caller's effect, not a second close. */
  onAction?: () => void;
  /** Loading tone: renders the busy indicator, marks the toast busy and suspends auto-dismiss. */
  loading?: boolean;
  /** The loading message when `loading` is true. */
  loadingLabel?: string;
  /** Additional action items; every one is keyboard reachable in creation order. */
  actions?: Array<ToastActionItem>;
  /** Swipe dismissal: a drag beyond `swipeThreshold` dismisses, below it restores. */
  swipeToDismiss?: boolean;
  /** Horizontal drag distance in pixels that triggers a swipe dismissal. */
  swipeThreshold?: number;
  /** Fires when one of the `actions` items activates, carrying that item's label. */
  onActionSelect?: (label: string) => void;
  onClose?: () => void;
  children?: ReactNode;
}

/** The corner the toast renders in. The bottom pair clears the pinned footer, so it never covers it.
 *  The vertical inset carries `--toast-stack-offset`, the per-toast offset that keeps two live toasts
 *  at one corner from painting on top of each other; the horizontal inset never moves. */
const CORNER: Record<ToastPosition, string> = {
  'top-left':
    'top-[calc(env(safe-area-inset-top)+var(--space-4)+var(--toast-stack-offset))] left-[var(--space-4)]',
  'top-right':
    'top-[calc(env(safe-area-inset-top)+var(--space-4)+var(--toast-stack-offset))] right-[var(--space-4)]',
  'bottom-left':
    'bottom-[calc(env(safe-area-inset-bottom)+var(--component-footer-height)+var(--space-4)+var(--toast-stack-offset))] left-[var(--space-4)]',
  'bottom-right':
    'bottom-[calc(env(safe-area-inset-bottom)+var(--component-footer-height)+var(--space-4)+var(--toast-stack-offset))] right-[var(--space-4)]',
};

const GLYPH: Record<ToastVariant, typeof CircleAlert> = {
  success: CircleCheck,
  warning: TriangleAlert,
  error: CircleX,
  info: CircleAlert,
  // Same neutral mark as the badge's neutral tone.
  neutral: Circle,
  // A step past error: the octagon reads more severe than the plain cross.
  critical: OctagonX,
};

/** The tone is carried by the root's leading edge, so the declared inverse pair stays the pair actually painted. */
const TONE: Record<ToastVariant, string> = {
  success: 'border-s-success',
  warning: 'border-s-warning',
  error: 'border-s-error',
  info: 'border-s-info',
  // Neutral has no severity; edge is the card's plain divider.
  neutral: 'border-s-border-strong',
  // Its own token, a deeper red than error in both themes.
  critical: 'border-s-critical',
};

const ROOT =
  'fixed isolate z-[var(--layer-toast)] items-start gap-3 border-[length:var(--border-width-hairline)] border-border-strong border-s-[length:var(--border-width-heavy)] rounded-[var(--component-panel-radius)] ' +
  // Toast follows the theme; text-text-body flips with the surface.
  'bg-[var(--component-toast-bg)] p-4 text-text-body shadow-lg ' +
  'w-[calc(100vw-var(--space-5))] min-w-[var(--component-toast-width-min)] ' +
  'sm:w-auto sm:max-w-[var(--component-toast-width-max)] ' +
  'motion-safe:transition-transform motion-safe:duration-base motion-safe:ease-standard ' +
  'motion-safe:[animation:ds-card-enter_var(--duration-aggressive)_var(--easing-standard)_both]';

/** The live toasts, grouped by corner. Each entry measures itself and is pushed its stacked offset, so
 *  two toasts at one corner lay out one below the other through the core's `layoutStack` rather than
 *  painting on the identical inset. */
type StackNode = { height: number; setOffset: (px: number) => void };
const stacks = new Map<ToastPosition, StackNode[]>();

/**
 * The gap between stacked toasts, taken from the spacing scale.
 *
 * @param el - the toast element.
 * @returns the gap in pixels.
 */
const stackGapPx = (el: HTMLElement): number =>
  parseFloat(getComputedStyle(el).getPropertyValue('--space-3')) || 0;

/**
 * The dwell the timer runs on, resolved from the component's dwell token.
 *
 * @param el - the toast element.
 * @returns the dwell in milliseconds, or zero.
 */
const dwellMs = (el: HTMLElement): number =>
  parseFloat(getComputedStyle(el).getPropertyValue('--component-toast-dwell-ms')) || 0;

/**
 * Recomputes stacked offsets for one corner.
 *
 * @param position - the toast corner.
 * @param el - an element of the corner for token reads.
 * @returns nothing.
 */
function relayout(position: ToastPosition, el: HTMLElement): void {
  const list = stacks.get(position);
  if (!list || list.length === 0) return;
  // `cap` is the live count: every toast is laid out, none dropped to hidden overflow.
  const { offsets } = layoutStack(list.map((n) => n.height), stackGapPx(el), list.length);
  list.forEach((node, index) => node.setOffset(offsets[index]!));
}

export const Toast = forwardRef<HTMLDivElement, ToastProps>(function Toast(
  {
    variant = 'info',
    position = 'top-right',
    autoDismiss = true,
    durationMs,
    actionLabel,
    onAction,
    loading = false,
    loadingLabel,
    actions,
    swipeToDismiss = true,
    swipeThreshold = 80,
    onActionSelect,
    onClose,
    children,
    className,
    style,
    ...rest
  },
  ref,
) {
  const t = translatorFor('toast');
  const [dismissed, setDismissed] = useState(false);
  const [paused, setPaused] = useState(false);
  // Entrance is one-shot: the frame settles once and never loops at rest.
  const [entered, setEntered] = useState(false);
  const [offset, setOffset] = useState(0);
  const [dragDx, setDragDx] = useState(0);
  const dragRef = useRef<{ x: number; dx: number } | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // Root is read for height, tokens and stacking, so refs are kept together.
  const rootRef = useRef<HTMLDivElement | null>(null);
  const setRoot = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) (ref as MutableRefObject<HTMLDivElement | null>).current = node;
    },
    [ref],
  );

  useEffect(() => setEntered(true), []);

  // Register in the corner stack while mounted; relayout on sibling changes.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const node: StackNode = { height: 0, setOffset };
    const list = stacks.get(position) ?? [];
    if (!stacks.has(position)) stacks.set(position, list);
    list.push(node);
    const measure = () => {
      const height = el.offsetHeight;
      if (height !== node.height) {
        node.height = height;
        relayout(position, el);
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => {
      observer.disconnect();
      const live = stacks.get(position)!;
      live.splice(live.indexOf(node), 1);
      relayout(position, el);
    };
  }, [position]);

  const dismiss = useCallback(() => {
    setDismissed(true);
    closeRef.current?.();
  }, []);

  useEffect(() => {
    if (dismissed || !autoDismiss || loading) return;
    if (paused) return;
    const el = rootRef.current;
    const ms = durationMs ?? (el ? dwellMs(el) : 0);
    if (!ms) return;
    const id = window.setTimeout(dismiss, ms);
    return () => window.clearTimeout(id);
  }, [dismissed, autoDismiss, paused, dismiss, durationMs, loading]);

  const Glyph = loading ? LoaderCircle : (GLYPH[variant] ?? GLYPH.info);
  const state = dismissed ? 'closed' : loading ? 'open loading' : 'open';
  // Severity is announced: error or critical interrupts, the rest wait; loading is a polite busy status.
  const severe = !loading && (variant === 'error' || variant === 'critical');
  const toneClass = loading ? 'border-s-info' : (TONE[variant] ?? TONE.info);
  const rootClassName = [
    ROOT,
    CORNER[position] ?? CORNER['top-right'],
    toneClass,
    // `one` part: root stays in every state; dismissed hides rather than leaves.
    dismissed ? 'hidden' : 'flex',
    entered ? 'translate-y-0' : 'translate-y-2',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  // Portalled to layer root so a pinned toast resolves against a container with extent.
  const layerRoot = typeof document === 'undefined' ? null : document.body;
  if (!layerRoot) return null;

  return createPortal(
    <div
      {...rest}
      ref={setRoot}
      role={severe ? 'alert' : 'status'}
      aria-live={severe ? 'assertive' : 'polite'}
      aria-busy={loading ? true : undefined}
      className={rootClassName}
      style={
        {
          ...style,
          '--toast-stack-offset': `${offset}px`,
          ...(dragDx !== 0 ? { transform: `translateX(${dragDx}px)` } : null),
        } as CSSProperties
      }
      data-ui="toast"
      data-part="root"
      data-state={state}
      data-swiping={dragDx !== 0 ? '' : undefined}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onPointerDown={(event) => {
        rest.onPointerDown?.(event);
        if (!swipeToDismiss || dismissed) return;
        dragRef.current = { x: event.clientX, dx: 0 };
      }}
      onPointerMove={(event) => {
        rest.onPointerMove?.(event);
        if (!dragRef.current) return;
        const dx = event.clientX - dragRef.current.x;
        dragRef.current.dx = dx;
        setDragDx(dx);
      }}
      onPointerUp={(event) => {
        rest.onPointerUp?.(event);
        if (!dragRef.current) return;
        const dx = dragRef.current.dx;
        dragRef.current = null;
        setDragDx(0);
        if (Math.abs(dx) >= swipeThreshold) dismiss();
      }}
      onPointerCancel={() => {
        dragRef.current = null;
        setDragDx(0);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') dismiss();
      }}
    >
      {/* Glyph keeps its token box; the body gives way by wrapping. */}
      <span className="inline-flex size-[var(--icon-size-md)] shrink-0 items-center justify-center ds-check-pop [animation-delay:var(--duration-base)]">
        <Glyph
          data-part="icon"
          aria-hidden="true"
          focusable="false"
          className={loading ? 'size-full ds-spin' : 'size-full'}
        />
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        {/* text: wrap -- the message wraps and is never cut. */}
        <div className="text-body break-words ds-list-enter [animation-delay:var(--duration-base)]" data-part="body">
          {loading ? (loadingLabel ?? children) : children}
        </div>
        {/* Action offered only when the caller supplies its effect; text whole. */}
        {onAction && (
          <Button
            className="w-full self-start"
            data-part="trigger"
            onActivate={() => onAction()}
          >
            {actionLabel ?? t('action')}
          </Button>
        )}
        {/* Additional action items: every one is its own keyboard reachable control. */}
        {actions?.map((item, index) => (
          <Button
            key={item.key ?? `${item.label}-${index}`}
            className="w-full self-start"
            data-part="action"
            variant="outline"
            onActivate={() => {
              item.onAction?.();
              onActionSelect?.(item.label);
              if (item.dismiss) dismiss();
            }}
          >
            {item.label}
          </Button>
        ))}
      </div>

      {/* Close is icon-only; ring offset follows the surface the toast paints. */}
      <IconButton
        data-part="close"
        style="ghost"
        label={t('dismiss')}
        onActivate={dismiss}
        className="text-text-body focus-visible:ring-offset-surface-raised -me-1 -mt-1 motion-safe:transition-transform motion-safe:duration-base motion-safe:ease-standard motion-safe:active:rotate-[90deg] motion-safe:active:scale-[var(--motion-press-scale)]"
      >
        <X aria-hidden="true" focusable="false" className="size-[var(--icon-size-md)]" />
      </IconButton>
    </div>,
    layerRoot,
  );
});
