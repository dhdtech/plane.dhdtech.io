import { useEffect, useRef, useState, type ComponentType } from 'react';
import { expect, waitFor } from 'storybook/test';
import type { AnimatedBackgroundSvgProps } from './AnimatedBackgroundSvg';

export const backgroundControls = {
  color: { control: 'color', description: 'One CSS color (hex, oklch, or var(--token)). Used when colors is empty.' },
  colors: { control: 'object', description: 'Ordered CSS color palette. A nonempty list overrides color; [] restores color or theme tokens.' },
  opacity: { control: { type: 'range', min: 0, max: 1, step: .05 }, description: 'Artwork alpha only. Content stays opaque.' },
  paused: { control: 'boolean', description: 'Freeze motion while retaining the complete artwork.' },
} as const;
export const backgroundArgs = { colors: [], opacity: 1, paused: false };
export function Fullscreen({ component: Component, args }: { component: ComponentType<AnimatedBackgroundSvgProps>; args: AnimatedBackgroundSvgProps }) {
  return <div style={{ width: '100%', height: '100svh' }}><Component {...args}/></div>;
}
/** Actual-size geometry, scaled only in the documentation preview to fit its available column. */
export function SizePreview({ component: Component, args, width, height }: { component: ComponentType<AnimatedBackgroundSvgProps>; args: AnimatedBackgroundSvgProps; width: number; height: number }) {
  const host = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const node = host.current;
    if (!node) return;
    const measure = () => setScale(Math.min(1, node.clientWidth / width));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [width]);
  return <div ref={host} style={{ width: '100%', maxWidth: width, marginInline: 'auto' }}>
    <div style={{ height: height * scale, position: 'relative', overflow: 'hidden' }}>
      <div style={{ width, height, transform: 'scale(' + scale + ')', transformOrigin: 'top left' }}><Component {...args}/></div>
    </div>
    <p style={{ padding: 12, margin: 0, fontSize: 12, color: 'var(--color-text-muted)' }}>{width} × {height} · native SVG · preview scaled to fit</p>
  </div>;
}
/** The state a frame proves. `running` and `paused` come from the `paused` arg; `static-frame` is the
 *  reduced-motion state the platform setting puts the component in (see `motionPreference`). */
export type BackgroundState = 'running' | 'paused' | 'static-frame';
/**
 * A story's `beforeEach` runs before it renders, so a stub installed there is in place when the component
 * reads `prefers-reduced-motion` on mount. Freezing the query to one value makes the two states a host
 * machine's own preference would otherwise flip (`paused` when the host has no preference, `static-frame`
 * when it has one) deterministic. Restored when the story unmounts.
 */
export function motionPreference(reduce: boolean): () => void {
  const original = window.matchMedia;
  window.matchMedia = ((query: string) => query.includes('prefers-reduced-motion')
    ? { matches: reduce, media: query, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false } as unknown as MediaQueryList
    : original(query)) as typeof window.matchMedia;
  return () => { window.matchMedia = original; };
}
export async function provesSvg({ canvasElement }: { canvasElement: HTMLElement }, state?: BackgroundState) {
  const root = canvasElement.querySelector('[data-ui^="animated-background-"]');
  await expect(root).not.toBeNull();
  if (!root) return;
  const svg = root.querySelector('svg');
  await expect(svg).not.toBeNull();
  if (!svg) return;
  await waitFor(() => {
    const box = root.getBoundingClientRect(), art = svg.getBoundingClientRect();
    expect(box.width * box.height).toBeGreaterThan(0);
    expect(Math.abs(box.width - art.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(box.height - art.height)).toBeLessThanOrEqual(1);
  });
  await expect(svg.querySelector('canvas, foreignObject, image')).toBeNull();
  await expect(svg.querySelectorAll('path, circle, rect, ellipse').length).toBeGreaterThan(1);
  await expect(svg.getAttribute('aria-hidden')).toBe('true');
  await expect(getComputedStyle(svg).pointerEvents).toBe('none');
  if (!state) return;
  await expect(root.getAttribute('data-state'), 'the declared state is on the root').toBe(state);
  if (state === 'running') return;
  // A frozen frame runs no animation, and it still paints: the still is the complete artwork, never blank.
  const moving = Array.from(root.querySelectorAll<SVGElement>('.ab-motion'));
  await expect(moving.length, 'the artwork carries motion to freeze').toBeGreaterThan(0);
  for (const node of moving) await expect(getComputedStyle(node).animationPlayState, 'a frozen frame runs no animation').toBe('paused');
}
