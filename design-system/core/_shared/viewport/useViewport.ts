/**
 * Viewport hooks shared by every floating layer (tooltip, popover, dialog, drawer): whether the frame
 * is a phone (`breakpoint.sm`) and the visual viewport's height, so a sheet clears the on-screen
 * keyboard (M9). One implementation; each component imports it instead of keeping its own copy.
 */
import { useEffect, useState } from 'react';

/**
 * `breakpoint.sm` resolved from the token -- never a literal here, and re-read when the viewport changes.
 * @returns Whether the viewport is phone-sized.
 */
export function usePhone(): boolean {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const sm = getComputedStyle(document.documentElement).getPropertyValue('--breakpoint-sm').trim();
    const mq = window.matchMedia(sm ? `(max-width: ${sm})` : 'not all');
    const read = () => setPhone(mq.matches);
    read();
    mq.addEventListener('change', read);
    return () => mq.removeEventListener('change', read);
  }, []);
  return phone;
}

/**
 * The visual viewport's height, so the sheet clears the on-screen keyboard (M9).
 * @returns Visual viewport height in pixels.
 */
export function useVisualHeight(): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const read = () => setHeight(Math.round(window.visualViewport?.height ?? window.innerHeight));
    read();
    const vv = window.visualViewport;
    vv?.addEventListener('resize', read);
    vv?.addEventListener('scroll', read);
    window.addEventListener('resize', read);
    return () => {
      vv?.removeEventListener('resize', read);
      vv?.removeEventListener('scroll', read);
      window.removeEventListener('resize', read);
    };
  }, []);
  return height;
}
