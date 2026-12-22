/** Fit-to-view effect for the lineage graph frame. */
import { useEffect } from 'react';
import { useReactFlow } from '@xyflow/react';

/**
 * Fit every node at zoom <= 1, on mount and on every content change. The viewport is derived from THIS
 * component's own layout, not from the library's internal bounds: React Flow keeps a stale `position`
 * for a node whose height it has just re-measured, and a fit against that leaves the tallest card
 * overhanging the pane. The formula is the library's own `getViewportForBounds`.
 *
 * It lives here rather than in either mode's frame because BOTH modes fit their pane the same way: one
 * fit, one formula, and neither mode can drift from the other's.
 *
 * @param props - The content signature, measured bounds and host element ref.
 * @returns Null; the effect updates the React Flow viewport.
 */
export function FitToView({ signature, bounds, hostRef }: {
  signature: string;
  bounds: { x: number; w: number; h: number };
  hostRef: { current: HTMLElement | null };
}) {
  const flow = useReactFlow();
  useEffect(() => {
    const el = hostRef.current;
    if (!el || !(bounds.w > 0) || !(bounds.h > 0)) return;
    const [W, H] = [el.clientWidth, el.clientHeight];
    if (!(W > 0) || !(H > 0)) return;
    const PAD = 0.2;
    const zoom = Math.max(0.1, Math.min(1, W / (bounds.w * (1 + PAD)), H / (bounds.h * (1 + PAD))));
    flow.setViewport({
      x: W / 2 - (bounds.x + bounds.w / 2) * zoom,
      y: H / 2 - (bounds.h / 2) * zoom,
      zoom,
    });
  }, [flow, signature, bounds.w, bounds.h, bounds.x, hostRef]);
  return null;
}
