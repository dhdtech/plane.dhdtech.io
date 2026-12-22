import { useEffect, useId, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import './animated-background-svg.css';

export interface AnimatedBackgroundSvgProps extends HTMLAttributes<HTMLDivElement> {
  /** A single CSS color, including var(--token). A nonempty colors palette takes precedence. */
  color?: string;
  colors?: readonly string[];
  /** Artwork opacity, clamped to 0–1. Foreground content is unaffected. */
  opacity?: number;
  paused?: boolean;
  ref?: Ref<HTMLDivElement>;
}
export interface SceneProps { w: number; h: number; id: string; palette: readonly string[] }
export const artworkOpacity = (value: number): number => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 1;
export const artworkPalette = (color?: string, colors?: readonly string[]): readonly string[] => {
  const supplied = colors?.filter((value) => value.trim().length > 0);
  return supplied?.length ? supplied : color?.trim() ? [color] : ['var(--color-artwork-1, currentColor)', 'var(--color-artwork-2, currentColor)', 'var(--color-artwork-3, currentColor)'];
};
export const ink = (palette: readonly string[], index: number): string => palette[index % palette.length] ?? 'currentColor';
/** The reference cadence every scene beat below is written against. `motion.ambient.duration` rescales it. */
export const AMBIENT_BASE_SECONDS = 24;
/**
 * A scene beat, resolved by the contracted tokens: `motion.ambient.duration` is the loop base and
 * `motion.ambient.scale` the multiplier, so a motion re-skin retunes every loop and delay together.
 * The argument keeps each scene's authored beat -- seconds at the 24 s reference -- and the ratio
 * makes the token the actual base; a token nobody reads is not a contract.
 */
export const ambientTime = (seconds: number): string =>
  'calc(' + Math.round(seconds / AMBIENT_BASE_SECONDS * 1000) / 1000 + ' * var(--motion-ambient-duration, 20s) * var(--motion-ambient-scale, 1))';
export const motion = (kind: 'drift' | 'breathe' | 'turn' | 'sway', index = 0): CSSProperties => ({
  animationName: 'ab-svg-' + kind, animationDuration: ambientTime(24 + index % 7 * 5), animationDelay: ambientTime(-index * 3.7),
});
export type Pt = readonly [number, number];
/** Tenths-rounder: one shared definition for the generated SVG coordinates and ambient timings every scene emits. */
export const r1 = (n: number): number => Math.round(n * 10) / 10;
/** Tonal mix against the artwork tint. `to` defaults so call sites that omit it keep their colour. */
export const mix = (c: string, p: number, to: string = 'var(--color-artwork-tint)'): string => 'color-mix(in oklab, ' + c + ' ' + p + '%, ' + to + ')';
/** Seeded PRNG (mulberry32): the family's one deterministic stream for scattered geometry. */
export const rng = (seed: number): (() => number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Ambient animation style factory. Pass an already scene-prefixed `name` where the scene prefixes its keyframes. */
export const anim = (name: string, dur: number, delay: number, extra?: CSSProperties): CSSProperties => ({ animationName: name, animationDuration: ambientTime(dur), animationDelay: ambientTime(-delay), ...extra });
/** Cubic-bezier path through points: the scene family's one curve generator. */
export const smooth = (pts: readonly Pt[]): string => pts.reduce((d, p2, i) => {
  if (i === 0) return 'M' + r1(p2[0]) + ' ' + r1(p2[1]);
  const p0 = pts[i - 2] ?? pts[i - 1] ?? p2, p1 = pts[i - 1] ?? p2, p3 = pts[i + 1] ?? p2;
  return d + 'C' + r1(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + r1(p1[1] + (p2[1] - p0[1]) / 6) + ' ' + r1(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + r1(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + r1(p2[0]) + ' ' + r1(p2[1]);
}, '');
export function Gradient({ id, palette, radial = false }: { id: string; palette: readonly string[]; radial?: boolean }) {
  const stops = [ink(palette, 0), ...palette.slice(1), ink(palette, 0)].map((color, i, list) => <stop key={i} offset={(i / (list.length - 1) * 100) + '%'} stopColor={color} stopOpacity={radial ? 1 - i / (list.length - 1) : 1} />);
  return radial ? <radialGradient id={id}>{stops}</radialGradient> : <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">{stops}</linearGradient>;
}
/** Positions derive from the measured rectangle; primitive radii stay in screen pixels. */
export function field(w: number, h: number, spacing: number) {
  const cols = Math.max(2, Math.ceil(w / spacing)), rows = Math.max(2, Math.ceil(h / spacing));
  return Array.from({ length: cols * rows }, (_, i) => ({ i, x: (i % cols + 0.5) * w / cols, y: (Math.floor(i / cols) + 0.5) * h / rows, size: Math.min(w / cols, h / rows) }));
}
export function AnimatedBackgroundSvg({ name, scene: Scene, color, colors, opacity = 1, paused = false, children, className, style, ref, ...rest }: AnimatedBackgroundSvgProps & { name: string; scene: (props: SceneProps) => ReactNode }) {
  const localRef = useRef<HTMLDivElement>(null);
  const id = 'ab-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [box, setBox] = useState({ w: 1000, h: 700 });
  const [reduced, setReduced] = useState(false);
  const [visible, setVisible] = useState(true);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const root = localRef.current;
    if (!root) return;
    const resize = () => {
      const w = Math.max(1, root.clientWidth), h = Math.max(1, root.clientHeight);
      setBox((previous) => previous.w === w && previous.h === h ? previous : { w, h });
    };
    resize();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
    ro?.observe(root);
    if (!ro) window.addEventListener('resize', resize);
    const io = typeof IntersectionObserver === 'function' ? new IntersectionObserver((entries) => setVisible(entries.some((entry) => entry.isIntersecting))) : null;
    io?.observe(root);
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const preference = () => setReduced(query.matches);
    const visibility = () => setHidden(document.hidden);
    preference(); visibility();
    query.addEventListener('change', preference);
    document.addEventListener('visibilitychange', visibility);
    return () => { ro?.disconnect(); io?.disconnect(); window.removeEventListener('resize', resize); query.removeEventListener('change', preference); document.removeEventListener('visibilitychange', visibility); };
  }, []);
  const halted = paused || reduced || !visible || hidden;
  return <div {...rest} ref={(node) => {
    localRef.current = node;
    if (typeof ref === 'function') return ref(node);
    if (ref) ref.current = node;
  }} className={['ab-svg-root', 'data-[state=paused]:[animation-play-state:paused] data-[state=static-frame]:[animation-play-state:paused]', className].filter(Boolean).join(' ')} style={style} data-ui={'animated-background-' + name} data-part="root" data-state={reduced ? 'static-frame' : halted ? 'paused' : 'running'}>
    <svg data-part="effect" aria-hidden="true" focusable="false" width="100%" height="100%" viewBox={'0 0 ' + box.w + ' ' + box.h} preserveAspectRatio="none" style={{ opacity: artworkOpacity(opacity) }}>
      <Scene {...box} id={id} palette={artworkPalette(color, colors)} />
    </svg>
    <div data-part="scrim" aria-hidden="true" />
    <div data-part="content">{children}</div>
  </div>;
}
