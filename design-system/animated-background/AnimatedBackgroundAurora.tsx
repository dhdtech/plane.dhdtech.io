import { useMemo } from 'react';
import { AnimatedBackgroundSvg, ambientTime, ink, type AnimatedBackgroundSvgProps, type SceneProps } from './AnimatedBackgroundSvg';

type Pt = [number, number];
const r1 = (n: number) => Math.round(n * 10) / 10;
const mix = (c: string, p: number, to: string) => 'color-mix(in oklab, ' + c + ' ' + r1(p) + '%, ' + to + ')';
const smooth = (pts: Pt[]) => pts.reduce((d, p2, i) => {
  if (i === 0) return 'M' + r1(p2[0]) + ' ' + r1(p2[1]);
  const p0 = pts[i - 2] ?? pts[i - 1] ?? p2, p1 = pts[i - 1] ?? p2, p3 = pts[i + 1] ?? p2;
  return d + 'C' + r1(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + r1(p1[1] + (p2[1] - p0[1]) / 6) + ' ' + r1(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + r1(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + r1(p2[0]) + ' ' + r1(p2[1]);
}, '');
const seeded = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

const CSS = `
@keyframes ab-aurora-sway { from { transform: translateX(-4%) skewX(-9deg); } to { transform: translateX(4%) skewX(9deg); } }
@keyframes ab-aurora-ripple { from { transform: translateX(-1%) scaleY(.95); } to { transform: translateX(1%) scaleY(1.05); } }
@keyframes ab-aurora-shimmer { from { opacity: .35; } to { opacity: 1; } }
@keyframes ab-aurora-twinkle { from { opacity: .3; } to { opacity: 1; } }
@keyframes ab-aurora-glint { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -1000; } }
`;
/** Band offsets above the hem as a fraction of curtain height — dense at the hem, sparse at the fading top; negatives spill glow below. */
const BANDS = [-.13, -.06, -.025, 0, .015, .035, .06, .09, .13, .18, .24, .31, .39, .48, .58, .69, .81, .93, 1.05];

function AuroraScene({ w, h, id, palette }: SceneProps) {
  const g = useMemo(() => {
    const rnd = seeded(97);
    const lam = .7 * Math.min(w, h) + .35 * Math.max(w, h);
    const step = Math.max(14, lam / 22);
    const pad = Math.max(w * .07, h * .15), x0 = -pad, x1 = w + pad, n = Math.ceil((x1 - x0) / step);
    const xs = Array.from({ length: n + 1 }, (_, k) => x0 + k * step);
    const C = Math.max(3, Math.min(5, Math.round(w / h * 1.1) + 2));
    const curtains = Array.from({ length: C }, (_, i) => {
      const tall = h > w;
      const base = h * ((tall ? .64 : .54) + (tall ? .18 : .24) * ((i * 3) % C) / Math.max(1, C - 1));
      const H = h * ((tall ? .58 : .5) + .16 * rnd());
      const l1 = lam * (.75 + .5 * rnd()), ph = rnd() * 6.28, ph2 = rnd() * 6.28, ph3 = rnd() * 6.28;
      const hem = (x: number) => base + h * .075 * Math.sin(2 * Math.PI * x / l1 + ph) + h * .03 * Math.sin(2 * Math.PI * x / (l1 * .37) + ph2);
      const rag = (x: number) => .78 + .16 * Math.sin(2 * Math.PI * x / (l1 * .23) + ph3) + .08 * Math.sin(2 * Math.PI * x / (l1 * .071) + ph);
      const curve = (f: number): Pt[] => xs.map((x) => [x, hem(x) - f * H * (f > 0 ? rag(x) : 1)]);
      const bands = BANDS.slice(0, -1).map((f, k) => {
        const f2 = BANDS[k + 1] ?? f;
        return { f: (f + f2) / 2, d: smooth(curve(f)) + smooth(curve(f2).reverse()).replace(/^M/, 'L') + 'Z' };
      });
      const R = Math.max(22, Math.min(80, Math.round(w / 16)));
      const rays = Array.from({ length: R }, (_, k) => {
        const x = x0 + (k + rnd()) * (x1 - x0) / R, ht = H * rag(x) * (.5 + .55 * rnd());
        return { x, y: hem(x) - ht, ht, wd: 1.2 + rnd() * rnd() * 9, o: .35 + rnd() * .65 };
      });
      return { bands, rays, hem: smooth(curve(0)) };
    });
    const stars = Array.from({ length: Math.max(36, Math.min(90, Math.round(w * h / 24000))) }, () => ({ x: rnd() * w, y: rnd() * rnd() * h * .85, r: .4 + rnd() * rnd() * 1.4, o: .35 + rnd() * .65 }));
    const ridge = (top: number, amp: number, seed: number): string => {
      const pr = seeded(seed), stepR = Math.max(8, h * .015);
      const pts: Pt[] = Array.from({ length: Math.ceil(w / stepR) + 3 }, (_, k) => { const x = -stepR + k * stepR; return [x, h * top - h * amp * (.55 * Math.sin(x / (h * .5) + seed) + .3 * Math.sin(x / (h * .17) + seed * 2) + .15 * pr())]; });
      return smooth(pts) + 'L' + r1(w + stepR * 2) + ' ' + r1(h + 2) + 'L' + r1(-stepR) + ' ' + r1(h + 2) + 'Z';
    };
    return { curtains, stars, far: ridge(.9, .04, 3), near: ridge(.94, .045, 7) };
  }, [w, h]);
  const u = (s: string) => 'url(#' + id + '-' + s + ')';
  const band = (i: number, f: number) => {
    if (f < 0) return { c: ink(palette, i), o: r1(.34 * Math.exp(f / .035) * 100) / 100 };
    const t = Math.min(1, f / .9), white = Math.max(0, 1 - f / .07) * 55;
    return { c: mix(mix(ink(palette, i), 100 - t * 100, ink(palette, i + 1)), 100 - white, 'var(--color-artwork-tint)'), o: r1((.9 * Math.pow(1 - t, 1.8) + .02) * 100) / 100 };
  };
  return <>
    <style>{CSS}</style>
    <defs>
      <linearGradient id={id + '-sky'} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: mix(ink(palette, 0), 10, 'var(--color-artwork-shade)') }} />
        <stop offset=".6" style={{ stopColor: mix(ink(palette, 1), 15, 'var(--color-artwork-shade)') }} />
        <stop offset=".9" style={{ stopColor: mix(ink(palette, 0), 26, 'var(--color-artwork-shade)') }} />
      </linearGradient>
      {g.curtains.map((_, i) => <linearGradient key={i} id={id + '-ray' + i} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopOpacity="0" style={{ stopColor: ink(palette, i + 1) }} />
        <stop offset=".5" stopOpacity=".3" style={{ stopColor: ink(palette, i + 1) }} />
        <stop offset=".88" stopOpacity=".8" style={{ stopColor: ink(palette, i) }} />
        <stop offset="1" stopOpacity=".95" style={{ stopColor: mix(ink(palette, i), 45, 'var(--color-artwork-tint)') }} />
      </linearGradient>)}
    </defs>
    <rect width={w} height={h} fill={u('sky')} />
    {[0, 1, 2].map((k) => <g key={k} className="ab-motion" style={{ fill: mix(ink(palette, k), 18, 'var(--color-artwork-tint)'), animationName: 'ab-aurora-twinkle', animationDuration: ambientTime(18 + k * 5), animationDelay: ambientTime(-k * 6.5) }}>
      {g.stars.map((s, i) => i % 3 !== k ? null : <circle key={i} cx={r1(s.x)} cy={r1(s.y)} r={r1(s.r * 10) / 10} opacity={r1(s.o * 100) / 100} />)}
    </g>)}
    {g.curtains.map((c, i) => <g key={i} className="ab-motion" style={{ animationName: 'ab-aurora-sway', animationDuration: ambientTime(22 + i % 3 * 4), animationDelay: ambientTime(-i * 7.1), transformOrigin: '50% 100%' }}>
      {c.bands.map((b, k) => { const s = band(i, b.f); return <path key={k} d={b.d} opacity={r1(s.o * 75) / 100} style={{ fill: s.c }} />; })}
      <g fill={u('ray' + i)}>
        {c.rays.map((r, k) => <rect key={k} className={k % 3 ? undefined : 'ab-motion'} x={r1(r.x)} y={r1(r.y)} width={r1(r.wd)} height={r1(r.ht)} opacity={r1(r.o * 100) / 100} style={k % 3 ? undefined : { animationName: 'ab-aurora-shimmer', animationDuration: ambientTime(18 + k % 4 * 3), animationDelay: ambientTime(-k * 2.3 - i * 5) }} />)}
      </g>
      <path className="ab-motion" d={c.hem} fill="none" strokeWidth="1.1" opacity=".55" style={{ stroke: mix(ink(palette, i), 30, 'var(--color-artwork-tint)'), animationName: 'ab-aurora-ripple', animationDuration: ambientTime(18 + i % 2 * 5), animationDelay: ambientTime(-i * 4.3) }} />
      <path className="ab-motion" d={c.hem} pathLength={1000} fill="none" strokeWidth="3" strokeLinecap="round" strokeDasharray="70 930" style={{ stroke: mix(ink(palette, i), 10, 'var(--color-artwork-tint)'), animationName: 'ab-aurora-glint', animationDuration: ambientTime(20 + i % 3 * 5), animationDelay: ambientTime(-i * 6.1), animationTimingFunction: 'linear', animationDirection: i % 2 ? 'reverse' : 'normal' }} />
    </g>)}
    <path d={g.far} style={{ fill: mix(ink(palette, 0), 12, 'var(--color-artwork-shade)') }} />
    <path d={g.near} style={{ fill: mix(ink(palette, 1), 5, 'var(--color-artwork-shade)') }} />
  </>;
}
export function AnimatedBackgroundAurora(props: AnimatedBackgroundSvgProps) {
  return <AnimatedBackgroundSvg {...props} name="aurora" scene={AuroraScene} />;
}
