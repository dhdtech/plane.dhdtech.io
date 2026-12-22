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
@keyframes ab-filament-wave { from { transform: translate(-2.6%, -4.2%) skewY(-2.6deg); } to { transform: translate(2.6%, 4.2%) skewY(2.6deg); } }
@keyframes ab-filament-glint { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -1000; } }
`;

/** Three silk sheets; each thread is a lerp between the sheet's two edges, which cross at every twist. */
const SHEETS = [
  { c: .5, a: .12, H: .44, lt: 1, lm: 1.3, ph: 0, n: 1, hue: 0 },
  { c: .3, a: .1, H: .3, lt: .72, lm: 1.7, ph: 2.1, n: .55, hue: 1 },
  { c: .72, a: .1, H: .32, lt: .86, lm: 1.1, ph: 4.2, n: .55, hue: 2 },
];

function FilamentScene({ w, h, id, palette }: SceneProps) {
  const sheets = useMemo(() => {
    const lam = .95 * Math.min(w, h) + .3 * Math.max(w, h);
    const step = Math.max(22, w / 64);
    const x0 = -w * .08, x1 = w * 1.08, n = Math.ceil((x1 - x0) / step);
    const base = Math.max(56, Math.min(140, Math.round(h / 7)));
    return SHEETS.map((s) => {
      const count = Math.round(base * s.n);
      const mid = (x: number) => h * (s.c + s.a * Math.sin(2 * Math.PI * x / (lam * s.lm) + s.ph));
      const hw = (x: number) => h * s.H * Math.cos(2 * Math.PI * x / (lam * s.lt) + s.ph * 1.3);
      return Array.from({ length: count }, (_, j) => {
        const t = count === 1 ? 0 : j / (count - 1) * 2 - 1;
        const pts: Pt[] = Array.from({ length: n + 1 }, (_, k) => {
          const x = x0 + k * step;
          return [x, mid(x) + hw(x) * t + h * .012 * Math.sin(x / (lam * .23) + t * 4)];
        });
        return { d: smooth(pts), t };
      });
    });
  }, [w, h]);
  const u = (s: string) => 'url(#' + id + '-' + s + ')';
  const glints = sheets.flatMap((threads, s) => threads.filter((_, j) => j % 23 === 11).map((th, k) => ({ ...th, s, k })));
  return <>
    <style>{CSS}</style>
    <defs>
      <radialGradient id={id + '-ground'} gradientUnits="userSpaceOnUse" cx={w * .5} cy={h * .45} r={Math.hypot(w, h) * .6}>
        <stop offset="0" stopOpacity=".24" style={{ stopColor: mix(ink(palette, 0), 65, 'var(--color-artwork-tint)') }} />
        <stop offset=".6" stopOpacity=".08" style={{ stopColor: ink(palette, 1) }} />
        <stop offset="1" stopOpacity=".16" style={{ stopColor: mix(ink(palette, 2), 50, 'var(--color-artwork-shade)') }} />
      </radialGradient>
      {SHEETS.map((s, i) => <linearGradient key={i} id={id + '-silk' + i} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={w} y2={h * .3}>
        <stop offset="0" style={{ stopColor: ink(palette, s.hue) }} />
        <stop offset=".3" style={{ stopColor: mix(ink(palette, s.hue + 1), 55, 'var(--color-artwork-tint)') }} />
        <stop offset=".55" style={{ stopColor: mix(ink(palette, s.hue + 2), 85, 'var(--color-artwork-shade)') }} />
        <stop offset=".8" style={{ stopColor: mix(ink(palette, s.hue), 60, 'var(--color-artwork-tint)') }} />
        <stop offset="1" style={{ stopColor: ink(palette, s.hue + 1) }} />
      </linearGradient>)}
      <filter id={id + '-glow'} x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="3" /></filter>
    </defs>
    <rect width={w} height={h} fill={u('ground')} />
    {sheets.map((threads, s) => [0, 1, 2].map((g) => <g key={s + '-' + g} className="ab-motion" fill="none" stroke={u('silk' + s)} strokeLinecap="round" style={{ animationName: 'ab-filament-wave', animationDuration: ambientTime(22 + g * 5 + s * 3), animationDelay: ambientTime(-(s * 3 + g) * 4.1), animationDirection: (s + g) % 2 ? 'alternate-reverse' : 'alternate' }}>
      {threads.map((th, j) => j % 3 !== g ? null : <path key={j} d={th.d} strokeWidth={j % 12 === 0 ? 1.1 : .55} opacity={r1(((s ? .22 : .32) + .4 * (1 - Math.abs(th.t))) * 100) / 100} />)}
    </g>))}
    <g filter={u('glow')}>
      {glints.map((g, i) => <path key={i} className="ab-motion" d={g.d} pathLength={1000} fill="none" strokeWidth="4" strokeLinecap="round" strokeDasharray="45 955" style={{ stroke: mix(ink(palette, g.s), 35, 'var(--color-artwork-tint)'), animationName: 'ab-filament-glint', animationDuration: ambientTime(17 + i % 4 * 5), animationDelay: ambientTime(-i * 4.7), animationTimingFunction: 'linear', animationDirection: i % 2 ? 'reverse' : 'normal' }} />)}
    </g>
    {glints.map((g, i) => <path key={i} className="ab-motion" d={g.d} pathLength={1000} fill="none" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="45 955" style={{ stroke: mix(ink(palette, g.s), 10, 'var(--color-artwork-tint)'), animationName: 'ab-filament-glint', animationDuration: ambientTime(17 + i % 4 * 5), animationDelay: ambientTime(-i * 4.7), animationTimingFunction: 'linear', animationDirection: i % 2 ? 'reverse' : 'normal' }} />)}
  </>;
}
export function AnimatedBackgroundFilament(props: AnimatedBackgroundSvgProps) {
  return <AnimatedBackgroundSvg {...props} name="filament" scene={FilamentScene} />;
}
