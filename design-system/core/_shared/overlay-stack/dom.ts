/** DOM side of the overlay stack; structural types only, the binding passes the real document. */
import type { LayerToken } from './core';

export interface ScrollDoc {
  body: { style: { overflow: string; paddingRight: string } };
  /** window.innerWidth - documentElement.clientWidth, measured by the caller before locking. */
  scrollbarWidth: number;
}
/**
 * Apply or release the body scroll lock for an overlay.
 *
 * @param doc - Document-like host with a body style object.
 * @param scroll - Lock, unlock, or null to leave the body untouched.
 * @returns Nothing.
 */
export function applyScroll(doc: ScrollDoc, scroll: 'lock' | 'unlock' | null): void {
  if (scroll === 'lock') {
    doc.body.style.overflow = 'hidden';
    doc.body.style.paddingRight = doc.scrollbarWidth > 0 ? `${doc.scrollbarWidth}px` : '';
  } else if (scroll === 'unlock') {
    doc.body.style.overflow = '';
    doc.body.style.paddingRight = '';
  }
}
/**
 * Focus an element by id without scrolling the viewport.
 *
 * @param root - Document-like host exposing getElementById.
 * @param id - Element id to focus, or null.
 * @returns True when an element was found and focused.
 */
export function focusElement(
  root: { getElementById(id: string): { focus(o?: { preventScroll?: boolean }): void } | null },
  id: string | null,
): boolean {
  const el = id ? root.getElementById(id) : null;
  if (!el) return false;
  el.focus({ preventScroll: true });
  return true;
}
/**
 * Build the CSS z-index expression for a layer token and order.
 *
 * @param z - Layer token and order offset.
 * @returns CSS calc() expression for the z-index.
 */
export const zIndexCss = (z: { token: LayerToken; order: number }): string =>
  `calc(var(--${z.token.replace('.', '-')}) + ${z.order})`;
