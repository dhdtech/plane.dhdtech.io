/**
 * Pan policy: on touch, one finger scrolls the page; the canvas pans with two fingers, or
 * with one finger after a tap activates it. Mouse and pen always pan. The binding calls
 * preventDefault only when pans() is true, so a one-finger swipe over an inactive canvas
 * scrolls the page.
 */
export interface PanState { active: boolean; x: number; y: number; scale: number }
export type PanAction =
  | { type: 'tap' } | { type: 'deactivate' }
  | { type: 'drag'; dx: number; dy: number; pointers: number; touch: boolean }
  | { type: 'zoom'; by: number } | { type: 'reset' };
export interface PanLimits { min: number; max: number }

/**
 * Create the initial pan state.
 *
 * @returns The resting inactive pan state.
 */
export const panInit = (): PanState => ({ active: false, x: 0, y: 0, scale: 1 });
/**
 * Decide whether a gesture pans the canvas.
 *
 * @param s - Current pan state.
 * @param pointers - Number of active pointers.
 * @param touch - Whether the pointer is touch input.
 * @returns True when the binding should suppress default scrolling.
 */
export const pans = (s: PanState, pointers: number, touch: boolean): boolean => !touch || pointers >= 2 || s.active;
/**
 * Reduce a pan action into the next pan state.
 *
 * @param s - Current pan state.
 * @param a - Action to apply.
 * @param lim - Zoom limits for the canvas.
 * @returns The next pan state.
 */
export function panReduce(s: PanState, a: PanAction, lim: PanLimits): PanState {
  switch (a.type) {
    case 'tap': return s.active ? s : { ...s, active: true };
    case 'deactivate': return s.active ? { ...s, active: false } : s;
    case 'drag': return pans(s, a.pointers, a.touch) ? { ...s, x: s.x + a.dx, y: s.y + a.dy } : s;
    case 'zoom': return { ...s, scale: Math.min(lim.max, Math.max(lim.min, s.scale * a.by)) };
    case 'reset': return { ...panInit(), active: s.active };
  }
}
