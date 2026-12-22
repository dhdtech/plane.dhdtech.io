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
@keyframes ab-undertow-east { from { transform: translate(-5.2%, 1.4%); } to { transform: translate(5.2%, -1.4%); } }
@keyframes ab-undertow-west { from { transform: translate(5.2%, -1.2%); } to { transform: translate(-5.2%, 1.2%); } }
@keyframes ab-undertow-glint { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -1000; } }
`;

function UndertowScene({ w, h, id, palette }: SceneProps) {
  const bands = useMemo(() => {
    const K = Math.max(5, Math.min(12, Math.round(h / 110)));
    const lam = .9 * Math.min(w, h) + .25 * Math.max(w, h);
    const step = Math.max(24, lam / 18);
    const x0 = -w * .14, x1 = w * 1.14;
    const gap = h / K;
    return Array.from({ length: K }, (_, i) => {
      const base = -gap * .4 + i * gap * 1.08;
      const ph = i * 1.9, ph2 = i * 2.7 + 1;
      const A = gap * .95, A2 = A * .38;
      const y = (x: number) => base + A * Math.sin(2 * Math.PI * x / lam + ph) + A2 * Math.sin(2 * Math.PI * x / (lam * .41) + ph2);
      const n = Math.ceil((x1 - x0) / step);
      const edge = (dy: number): Pt[] => Array.from({ length: n + 1 }, (_, k) => { const x = x0 + k * step; return [x, y(x) + dy]; });
      const top = smooth(edge(0));
      const fill = top + 'L' + r1(x1) + ' ' + r1(h + gap * 2) + 'L' + r1(x0) + ' ' + r1(h + gap * 2) + 'Z';
      const seams = Array.from({ length: 8 }, (_, j) => smooth(edge((j + 1) * gap * (.07 + j * .012))));
      return { top, fill, seams };
    });
  }, [w, h]);
  const u = (s: string) => 'url(#' + id + '-' + s + ')';
  return <>
    <style>{CSS}</style>
    <defs>
      <radialGradient id={id + '-ground'} gradientUnits="userSpaceOnUse" cx={w * .28} cy={h * .08} r={Math.hypot(w, h) * .8}>
        <stop offset="0" stopOpacity=".26" style={{ stopColor: mix(ink(palette, 0), 60, 'var(--color-artwork-tint)') }} />
        <stop offset=".5" stopOpacity=".08" style={{ stopColor: ink(palette, 1) }} />
        <stop offset="1" stopOpacity=".2" style={{ stopColor: mix(ink(palette, 2), 55, 'var(--color-artwork-shade)') }} />
      </radialGradient>
      {bands.map((_, i) => <linearGradient key={i} id={id + '-band' + i} x1="0" y1="0" x2=".25" y2="1">
        <stop offset="0" stopOpacity=".34" style={{ stopColor: mix(ink(palette, i), 55, 'var(--color-artwork-tint)') }} />
        <stop offset=".18" stopOpacity=".16" style={{ stopColor: ink(palette, i) }} />
        <stop offset=".55" stopOpacity=".07" style={{ stopColor: mix(ink(palette, i + 1), 80, 'var(--color-artwork-shade)') }} />
        <stop offset="1" stopOpacity=".02" style={{ stopColor: mix(ink(palette, i), 50, 'var(--color-artwork-shade)') }} />
      </linearGradient>)}
    </defs>
    <rect width={w} height={h} fill={u('ground')} />
    {bands.map((b, i) => <g key={i} className="ab-motion" style={{ animationName: i % 2 ? 'ab-undertow-west' : 'ab-undertow-east', animationDuration: ambientTime(26 + i % 4 * 4), animationDelay: ambientTime(-i * 4.3) }}>
      <path d={b.fill} fill={u('band' + i)} />
      <g fill="none" style={{ stroke: mix(ink(palette, i + 1), 45, 'var(--color-artwork-tint)') }}>
        {b.seams.map((d, j) => <path key={j} d={d} strokeWidth={j % 3 === 0 ? .9 : .55} opacity={r1((.72 - j * .07) * 100) / 100} />)}
      </g>
      <path d={b.top} fill="none" strokeWidth="1.4" opacity=".85" style={{ stroke: mix(ink(palette, i), 40, 'var(--color-artwork-tint)') }} />
      {i % 2 === 1 && <path className="ab-motion" d={b.top} pathLength={1000} fill="none" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="70 930" style={{ stroke: mix(ink(palette, i), 15, 'var(--color-artwork-tint)'), animationName: 'ab-undertow-glint', animationDuration: ambientTime(18 + i % 3 * 5), animationDelay: ambientTime(-i * 3.1), animationTimingFunction: 'linear', animationDirection: i % 4 === 1 ? 'normal' : 'reverse' }} />}
    </g>)}
  </>;
}
export function AnimatedBackgroundUndertow(props: AnimatedBackgroundSvgProps) {
  return <AnimatedBackgroundSvg {...props} name="undertow" scene={UndertowScene} />;
}
