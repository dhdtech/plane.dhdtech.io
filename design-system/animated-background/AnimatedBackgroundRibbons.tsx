import { useMemo } from 'react';
import { AnimatedBackgroundSvg, ambientTime, ink, type AnimatedBackgroundSvgProps, type SceneProps } from './AnimatedBackgroundSvg';

type Pt = [number, number];
const r1 = (n: number) => Math.round(n * 10) / 10;
const mix = (c: string, p: number, to: string) => 'color-mix(in oklab, ' + c + ' ' + p + '%, ' + to + ')';
const smooth = (pts: Pt[]) => pts.reduce((d, p2, i) => {
  if (i === 0) return 'M' + r1(p2[0]) + ' ' + r1(p2[1]);
  const p0 = pts[i - 2] ?? pts[i - 1] ?? p2, p1 = pts[i - 1] ?? p2, p3 = pts[i + 1] ?? p2;
  return d + 'C' + r1(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + r1(p1[1] + (p2[1] - p0[1]) / 6) + ' ' + r1(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + r1(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + r1(p2[0]) + ' ' + r1(p2[1]);
}, '');

const CSS = `
@keyframes ab-ribbons-drift { from { transform: translate(-3.2%, 4.4%) rotate(-3deg); } to { transform: translate(3.2%, -4.4%) rotate(3deg); } }
@keyframes ab-ribbons-twist { from { transform: scaleY(.82); } to { transform: scaleY(1.14); } }
@keyframes ab-ribbons-glint { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -1000; } }
`;
const THREADS = [-.7, -.42, -.14, .14, .42, .7];

function RibbonsScene({ w, h, id, palette }: SceneProps) {
  const ribbons = useMemo(() => {
    const count = w >= h ? 4 : 3;
    const lo = Math.min(w, h), hi = Math.max(w, h);
    const W = Math.min(h * .11, w * .22);
    const lam = .9 * lo + .3 * hi, tau0 = Math.max(380, 1.1 * lo);
    const x0 = -w * .15, x1 = w * 1.15;
    return Array.from({ length: count }, (_, i) => {
      const base = h * (.17 + .66 * i / (count - 1));
      const ph = i * 2.3 + .7, psi = i * 1.7, tau = tau0 * (1 + (i % 3) * .18), slope = (i % 2 ? -.18 : .14) * h;
      const c = (x: number) => base + h * .1 * Math.sin(2 * Math.PI * x / lam + ph) + slope * (x / w - .5);
      const hw = (x: number) => W * Math.cos(2 * Math.PI * x / tau + psi);
      const zero = (k: number) => ((k + .5) * Math.PI - psi) * tau / (2 * Math.PI);
      const kMin = Math.floor((2 * Math.PI * x0 / tau + psi) / Math.PI - .5), kMax = Math.ceil((2 * Math.PI * x1 / tau + psi) / Math.PI - .5);
      const faces: { d: string; front: boolean }[] = [];
      for (let k = kMin; k < kMax; k++) {
        const a = Math.max(x0, zero(k)), b = Math.min(x1, zero(k + 1));
        if (b <= a) continue;
        const xs = Array.from({ length: 17 }, (_, m) => a + (b - a) * m / 16);
        const top: Pt[] = xs.map((x) => [x, c(x) - hw(x)]);
        const bottom: Pt[] = xs.slice().reverse().map((x) => [x, c(x) + hw(x)]);
        faces.push({ d: smooth(top) + smooth(bottom).replace(/^M/, 'L') + 'Z', front: hw((a + b) / 2) > 0 });
      }
      const step = Math.max(14, tau / 28), n = Math.ceil((x1 - x0) / step);
      const line = (f: number) => smooth(Array.from({ length: n + 1 }, (_, m): Pt => { const x = x0 + m * step; return [x, c(x) - hw(x) * f]; }));
      return { faces, edges: [line(1), line(-1)], threads: THREADS.map(line) };
    });
  }, [w, h]);
  const u = (s: string) => 'url(#' + id + '-' + s + ')';
  const drift = (i: number) => ({ animationName: 'ab-ribbons-drift', animationDuration: ambientTime(28 + i * 5), animationDelay: ambientTime(-i * 7.3) });
  return <>
    <style>{CSS}</style>
    <defs>
      <radialGradient id={id + '-ground'} gradientUnits="userSpaceOnUse" cx={w * .38} cy={h * .4} r={Math.hypot(w, h) * .7}>
        <stop offset="0" stopOpacity=".24" style={{ stopColor: mix(ink(palette, 0), 60, 'var(--color-artwork-tint)') }} />
        <stop offset=".55" stopOpacity=".08" style={{ stopColor: ink(palette, 1) }} />
        <stop offset="1" stopOpacity=".2" style={{ stopColor: mix(ink(palette, 2), 45, 'var(--color-artwork-shade)') }} />
      </radialGradient>
      {ribbons.map((_, i) => [
        <linearGradient key={'f' + i} id={id + '-front' + i} x1="0" y1="0" x2="1" y2=".25">
          <stop offset="0" style={{ stopColor: mix(ink(palette, i), 45, 'var(--color-artwork-shade)') }} />
          <stop offset=".22" style={{ stopColor: ink(palette, i) }} />
          <stop offset=".46" style={{ stopColor: mix(ink(palette, i), 40, 'var(--color-artwork-tint)') }} />
          <stop offset=".54" style={{ stopColor: mix(ink(palette, i), 18, 'var(--color-artwork-tint)') }} />
          <stop offset=".78" style={{ stopColor: mix(ink(palette, i + 1), 85, 'var(--color-artwork-shade)') }} />
          <stop offset="1" style={{ stopColor: mix(ink(palette, i), 40, 'var(--color-artwork-shade)') }} />
        </linearGradient>,
        <linearGradient key={'b' + i} id={id + '-back' + i} x1="0" y1=".25" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: mix(ink(palette, i + 1), 30, 'var(--color-artwork-shade)') }} />
          <stop offset=".4" style={{ stopColor: mix(ink(palette, i + 1), 65, 'var(--color-artwork-shade)') }} />
          <stop offset=".6" style={{ stopColor: mix(ink(palette, i + 2), 70, 'var(--color-artwork-tint)') }} />
          <stop offset="1" style={{ stopColor: mix(ink(palette, i + 1), 30, 'var(--color-artwork-shade)') }} />
        </linearGradient>,
      ])}
      <filter id={id + '-shadow'} x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation={r1(Math.max(8, h * .018))} /></filter>
    </defs>
    <rect width={w} height={h} fill={u('ground')} />
    <g filter={u('shadow')} opacity=".3" transform={'translate(0 ' + r1(h * .035) + ')'}>
      {ribbons.map((r, i) => <g key={i} className="ab-motion" style={drift(i)}>{r.faces.map((f, k) => <path key={k} d={f.d} style={{ fill: mix(ink(palette, i), 35, 'var(--color-artwork-shade)') }} />)}</g>)}
    </g>
    {ribbons.map((r, i) => <g key={i} className="ab-motion" style={drift(i)}>
      <g className="ab-motion" style={{ animationName: 'ab-ribbons-twist', animationDuration: ambientTime(19 + i * 4), animationDelay: ambientTime(-i * 5.1) }}>
        {r.faces.map((f, k) => <path key={k} d={f.d} fill={u((f.front ? 'front' : 'back') + i)} opacity=".9" />)}
        <g fill="none" strokeWidth=".6" opacity=".38" style={{ stroke: mix(ink(palette, i), 30, 'var(--color-artwork-tint)') }}>
          {r.threads.map((d, k) => <path key={k} d={d} />)}
        </g>
        <g fill="none" strokeWidth="1.3" opacity=".85" style={{ stroke: mix(ink(palette, i), 25, 'var(--color-artwork-tint)') }}>
          {r.edges.map((d, k) => <path key={k} d={d} />)}
        </g>
        <path className="ab-motion" d={r.edges[0]} pathLength={1000} fill="none" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="55 945" style={{ stroke: mix(ink(palette, i), 8, 'var(--color-artwork-tint)'), animationName: 'ab-ribbons-glint', animationDuration: ambientTime(18 + i * 4), animationDelay: ambientTime(-i * 5.9), animationTimingFunction: 'linear', animationDirection: i % 2 ? 'reverse' : 'normal' }} />
      </g>
    </g>)}
  </>;
}
export function AnimatedBackgroundRibbons(props: AnimatedBackgroundSvgProps) {
  return <AnimatedBackgroundSvg {...props} name="ribbons" scene={RibbonsScene} />;
}
