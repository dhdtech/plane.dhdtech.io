/** Core state machine for toast notifications with auto-dismiss and overlay layering. */
import { CONTRACT_VERSION, step, type Core } from '../_kit/core';
import type { LayerEntry, StackAction } from '../_shared/overlay-stack/core';

const MESSAGES = {"dismiss": "Dismiss", "action": "Action"} as const;

export type ToastVariant = 'success' | 'error' | 'warning' | 'info' | 'neutral' | 'critical';
export type ToastPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
export interface ToastProps {
  /** Layer id in the app-wide overlay stack. */
  id: string;
  variant?: ToastVariant | null;
  position?: ToastPosition | null;
  /** Only false keeps the toast until it is dismissed. */
  autoDismiss?: boolean | null;
  /** Resolved by the binding from the motion/token it uses. */
  durationMs: number;
}
export interface ToastState { open: boolean; remainingMs: number; paused: boolean }
export type ToastAction =
  | { type: 'show' } | { type: 'pause'; elapsedMs: number } | { type: 'resume' }
  | { type: 'expire' } | { type: 'dismiss' };

/**
 * Return whether the toast auto-dismisses.
 *
 * @param p - Toast props.
 * @returns True unless autoDismiss is explicitly false.
 */
const auto = (p: ToastProps) => p.autoDismiss !== false;
/**
 * Build the overlay stack entry for a toast.
 *
 * @param p - Toast props.
 * @returns The layer entry.
 */
const entry = (p: ToastProps): LayerEntry => ({ id: p.id, kind: 'toast', modal: false, locksScroll: false, trigger: null, lastFocusId: null });
/**
 * Wrap an overlay stack action as a core emit.
 *
 * @param payload - Stack action payload.
 * @returns The layer emit.
 */
const layer = (payload: StackAction) => ({ name: '$layer', payload });

/**
 * Compute offsets of the visible toasts, newest first, capped at cap.
 *
 * @param heights - Toast heights in pixels.
 * @param gapPx - Gap between toasts in pixels.
 * @param cap - Maximum number of visible toasts.
 * @returns Visible offsets and the hidden count.
 */
export function layoutStack(heights: readonly number[], gapPx: number, cap: number): { offsets: number[]; hidden: number } {
  const shown = Math.max(0, Math.min(heights.length, Math.floor(cap)));
  const offsets: number[] = [];
  let y = 0;
  for (let i = 0; i < shown; i++) { offsets.push(y); y += (heights[i] ?? 0) + gapPx; }
  return { offsets, hidden: heights.length - shown };
}

/**
 * Close an open toast and emit onClose plus the layer close action.
 *
 * @param s - Current toast state.
 * @param p - Toast props.
 * @returns The next step.
 */
function close(s: ToastState, p: ToastProps) {
  if (!s.open) return step(s);
  return step({ ...s, open: false, paused: false }, { name: 'onClose' }, layer({ type: 'close', id: p.id }));
}

export const core: Core<ToastProps, ToastState, ToastAction> = {
  id: 'toast', contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: (p) => ({ open: false, remainingMs: p.durationMs, paused: false }),
  reduce(s, a, p) {
    switch (a.type) {
      case 'show': {
        if (s.open) return step(s);
        const next = { open: true, remainingMs: p.durationMs, paused: false };
        return auto(p)
          ? step(next, layer({ type: 'open', entry: entry(p) }), { name: '$timer', payload: next.remainingMs })
          : step(next, layer({ type: 'open', entry: entry(p) }));
      }
      case 'pause':
        return s.open && !s.paused ? step({ ...s, paused: true, remainingMs: Math.max(0, s.remainingMs - Math.max(0, a.elapsedMs)) }) : step(s);
      case 'resume':
        if (!s.open || !s.paused) return step(s);
        return auto(p) ? step({ ...s, paused: false }, { name: '$timer', payload: s.remainingMs }) : step({ ...s, paused: false });
      case 'expire': return s.paused || !auto(p) ? step(s) : close(s, p);
      case 'dismiss': return close(s, p);
    }
  },
  states: (s) => [s.open ? 'open' : 'closed'],
  keyboard: { Escape: (s) => (s.open ? { type: 'dismiss' } : null) },
  attrs: (s, p, env) => {
    const variant = p.variant ?? 'info';
    // An error or critical toast interrupts; every other tone waits its turn.
    const severe = variant === 'error' || variant === 'critical';
    return {
      root: {
        role: severe ? 'alert' : 'status', 'aria-live': severe ? 'assertive' : 'polite',
        'data-state': s.open ? 'open' : 'closed', 'data-variant': variant, 'data-position': p.position ?? 'bottom-right',
      },
      icon: { 'aria-hidden': 'true', 'data-icon': variant },
      close: { type: 'button', 'aria-label': env.t('dismiss') },
    };
  },
  persistKeys: () => [],
};
