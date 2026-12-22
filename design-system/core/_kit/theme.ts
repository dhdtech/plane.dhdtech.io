/**
 * The active surface, one module for the whole library: an explicit `data-theme` on <html> wins, and
 * with no attribute the OS preference decides. Every cut that must match the ground imports this module.
 */
import { useSyncExternalStore } from 'react';

export type Surface = 'light' | 'dark';

/** The media query the stylesheet's `:root:not([data-theme])` dark block keys on. */
const DARK_QUERY = '(prefers-color-scheme: dark)';

/**
 * Return whether the OS prefers a dark colour scheme.
 *
 * @returns True when dark is preferred.
 */
const prefersDark = (): boolean => typeof matchMedia === 'function' && matchMedia(DARK_QUERY).matches;

/**
 * The surface as tokens.css paints it: an explicit `data-theme` is authoritative; with the attribute
 * absent, the OS preference is the palette's own rule.
 *
 * @returns The active surface.
 */
export function documentSurface(): Surface {
  if (typeof document === 'undefined') return 'light';
  const theme = document.documentElement.dataset.theme;
  if (theme === 'dark') return 'dark';
  if (theme === 'light') return 'light';
  return prefersDark() ? 'dark' : 'light';
}

const listeners = new Set<() => void>();
let observer: MutationObserver | null = null;
let media: MediaQueryList | null = null;

/**
 * Notify every surface listener.
 *
 * @returns Nothing.
 */
const notify = (): void => {
  for (const listener of listeners) listener();
};

// One observer and one media subscription, wired on first subscriber, never torn down.
/**
 * Install the theme observer and media subscription once for the module.
 *
 * @returns Nothing.
 */
function wire(): void {
  if (typeof document === 'undefined') return;
  if (!observer && typeof MutationObserver !== 'undefined') {
    observer = new MutationObserver(notify);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }
  if (!media && typeof matchMedia === 'function') {
    media = matchMedia(DARK_QUERY);
    media.addEventListener('change', notify);
  }
}

/**
 * Subscribe to surface changes.
 *
 * @param listener - The callback to invoke on change.
 * @returns An unsubscribe function.
 */
export function subscribeSurface(listener: () => void): () => void {
  listeners.add(listener);
  wire();
  return () => {
    listeners.delete(listener);
  };
}

/**
 * The active surface as a live value: one listener set, one observer, one media-query subscription.
 *
 * @returns The active surface.
 */
export function useSurface(): Surface {
  return useSyncExternalStore(subscribeSurface, documentSurface, () => 'light' as const);
}
