/** Web-only phone sheet helpers: sample and watch the viewport, resolve a token to px. */
import type { ViewportSample } from './core';

interface Listens { addEventListener(n: string, f: () => void): void; removeEventListener(n: string, f: () => void): void }
interface VVLike extends Listens { height: number; offsetTop: number }
export interface WinLike extends Partial<Listens> { innerWidth: number; innerHeight: number; visualViewport?: VVLike | null }

/**
 * Samples the current window and visual viewport dimensions.
 * @param win - the window-like object to sample.
 * @returns the viewport sample.
 */
export const sampleViewport = (win: WinLike): ViewportSample => ({
  width: win.innerWidth, layoutHeight: win.innerHeight,
  vvHeight: win.visualViewport?.height ?? win.innerHeight, vvOffsetTop: win.visualViewport?.offsetTop ?? 0,
});

/**
 * Watches viewport changes on visualViewport, falling back to window resize.
 * @param win - the window-like object to watch.
 * @param cb - callback invoked with each viewport sample.
 * @returns an unsubscribe function.
 */
export function watchViewport(win: WinLike, cb: (v: ViewportSample) => void): () => void {
  const on = () => cb(sampleViewport(win));
  const vv = win.visualViewport;
  if (vv) {
    vv.addEventListener('resize', on); vv.addEventListener('scroll', on);
    return () => { vv.removeEventListener('resize', on); vv.removeEventListener('scroll', on); };
  }
  if (!win.addEventListener || !win.removeEventListener) return () => {};
  const w = win as Listens;
  w.addEventListener('resize', on);
  return () => w.removeEventListener('resize', on);
}

interface ProbeLike { style: { position: string; visibility: string; height: string }; getBoundingClientRect(): { height: number } }
interface DocLike { documentElement: unknown; body: { appendChild(n: unknown): unknown; removeChild(n: unknown): unknown }; createElement(tag: 'div'): ProbeLike }
export interface StyleWinLike { document: DocLike; getComputedStyle(el: unknown): { getPropertyValue(n: string): string } }

/**
 * A length token (`--breakpoint-sm`, `--component-header-height`, `--component-sheet-height-max`) in px.
 * Resolved through layout, so rem / vh / calc() values work; NaN when the token is unset.
 * @param win - the style window whose document hosts the probe element.
 * @param token - the CSS custom property name to resolve.
 * @returns the token length in pixels, or NaN when unset.
 */
export function readTokenPx(win: StyleWinLike, token: string): number {
  const doc = win.document;
  if (win.getComputedStyle(doc.documentElement).getPropertyValue(token).trim() === '') return Number.NaN;
  const probe = doc.createElement('div');
  probe.style.position = 'absolute';
  probe.style.visibility = 'hidden';
  probe.style.height = `var(${token})`;
  doc.body.appendChild(probe);
  const h = probe.getBoundingClientRect().height;
  doc.body.removeChild(probe);
  return h;
}
