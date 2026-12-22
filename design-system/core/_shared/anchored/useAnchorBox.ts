/** Fixed-viewport anchoring for trigger popups, clamped inside the viewport edges. */
import { useLayoutEffect, useState, type RefObject } from 'react';
import { readTokenPx } from '../phone-sheet/dom';

export interface AnchorBox {
  left: number;
  top: number;
  maxHeight: number;
  width: number;
}

export interface AnchorPlacementInput {
  trigger: Pick<DOMRect, 'top' | 'bottom' | 'left'>;
  panelWidth: number;
  panelHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  gap: number;
  edge: number;
}

/**
 * Computes a fixed box under the trigger, flipping above and clamping inside the viewport.
 *
 * @param input - Measured trigger, panel and viewport dimensions with spacing.
 * @returns Left, top, available height and panel width.
 */
export function anchorPlacement(input: AnchorPlacementInput): AnchorBox {
  const { trigger, panelWidth, panelHeight, viewportWidth, viewportHeight, gap, edge } = input;
  const below = viewportHeight - trigger.bottom - gap - edge;
  const above = trigger.top - gap - edge;
  const flip = panelHeight > below && above > below;
  const maxHeight = Math.max(0, flip ? above : below);
  const top = flip
    ? Math.max(edge, trigger.top - Math.min(panelHeight, maxHeight) - gap)
    : trigger.bottom + gap;
  const left = Math.max(edge, Math.min(trigger.left, viewportWidth - panelWidth - edge));
  return { left, top, maxHeight, width: panelWidth };
}

export interface AnchorConfig {
  gapToken: string;
  edgeToken: string;
  widthToken: string;
  matchTriggerWidth: boolean;
}

const FALLBACK_SPACE = 8;

/**
 * Tracks the fixed box for an open trigger popup across resize, scroll and size changes.
 *
 * @param open - Whether the panel is open.
 * @param triggerRef - Trigger element ref.
 * @param panelRef - Portaled panel element ref.
 * @param config - Token names and width mode.
 * @returns The anchored box, or null while closed.
 */
export function useAnchorBox(
  open: boolean,
  triggerRef: RefObject<HTMLElement | null>,
  panelRef: RefObject<HTMLElement | null>,
  config: AnchorConfig,
): AnchorBox | null {
  const [box, setBox] = useState<AnchorBox | null>(null);
  const { gapToken, edgeToken, widthToken, matchTriggerWidth } = config;
  useLayoutEffect(() => {
    if (!open) {
      setBox(null);
      return;
    }
    const trigger = triggerRef.current;
    if (!trigger) return;
    const place = () => {
      const panel = panelRef.current;
      const rect = trigger.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const gapPx = readTokenPx(window, gapToken);
      const edgePx = readTokenPx(window, edgeToken);
      const widthPx = readTokenPx(window, widthToken);
      const gap = Number.isFinite(gapPx) ? gapPx : FALLBACK_SPACE;
      const edge = Number.isFinite(edgePx) ? edgePx : FALLBACK_SPACE;
      const viewportMax = viewportWidth - 2 * edge;
      const maxWidth = Math.max(0, Math.min(Number.isFinite(widthPx) ? widthPx : viewportMax, viewportMax));
      const panelWidth = matchTriggerWidth
        ? Math.min(rect.width > 0 ? rect.width : maxWidth, maxWidth)
        : (panel?.offsetWidth ?? 0);
      const next = anchorPlacement({
        trigger: rect,
        panelWidth,
        panelHeight: panel?.offsetHeight ?? 0,
        viewportWidth,
        viewportHeight,
        gap,
        edge,
      });
      setBox((prev) =>
        prev &&
        prev.left === next.left &&
        prev.top === next.top &&
        prev.maxHeight === next.maxHeight &&
        prev.width === next.width
          ? prev
          : next,
      );
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    if (typeof ResizeObserver === 'undefined') {
      return () => {
        window.removeEventListener('resize', place);
        window.removeEventListener('scroll', place, true);
      };
    }
    const observer = new ResizeObserver(place);
    observer.observe(trigger);
    if (panelRef.current) observer.observe(panelRef.current);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      observer.disconnect();
    };
  }, [open, triggerRef, panelRef, gapToken, edgeToken, widthToken, matchTriggerWidth]);
  return box;
}
