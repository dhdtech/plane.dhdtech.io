/** Browser-only portal helpers that render overlay layers into `document.body`. */
import type { ReactNode, ReactPortal } from 'react';
import { createPortal } from 'react-dom';

/**
 * Render an overlay into the document body, skipping server rendering.
 *
 * @param children - The overlay content to portal.
 * @returns The portal, or null outside the browser.
 */
export function bodyPortal(children: ReactNode): ReactPortal | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  return createPortal(children, document.body);
}

/**
 * Return the portal host element for primitives that own their own portal.
 *
 * @returns The document body in the browser, or undefined on the server.
 */
export function portalHost(): HTMLElement | undefined {
  if (typeof document === 'undefined') return undefined;
  return document.body;
}
