import { useMemo, type CSSProperties } from 'react';
import { AnimatedBackgroundSvg, ambientTime, ink, type AnimatedBackgroundSvgProps, type SceneProps } from './AnimatedBackgroundSvg';

const mix = (c: string, p: number, o = 'var(--color-artwork-tint)') => 'color-mix(in oklab, ' + c + ' ' + p + '%, ' + o + ')';
const r1 = (n: number) => Math.round(n * 10) / 10;
const anim = (name: string, dur: number, delay: number, extra?: CSSProperties): CSSProperties => ({ animationName: name, animationDuration: ambientTime(dur), animationDelay: ambientTime(-delay), ...extra });

/** World units: camera height 1, Z = depth; a line at depth Z sits D/Z px from the horizon, x = cx + X·D/Z. */
const Z0 = 0.8, SP = 0.17, ZMAX = 9, SHIFT = 4;

interface Plane { lines: { y: number; d: number[] }[]; verticals: string; depth: number }

function plane(w: number, D: number): Plane {
  const zAt = (k: number) => Z0 + k * SP;
  const count = Math.ceil((ZMAX - Z0) / SP) + SHIFT;
  const lines = Array.from({ length: count + 1 }, (_, k) => {
    const y = D / zAt(k);
    return { y, d: [1, 2, 3, 4].map((j) => r1(D / zAt(k - j) - y)) };
  });
  const J = Math.ceil(w / 2 / (SP * D)) + 2;
  let verticals = '';
  for (let j = -J; j <= J; j++) verticals += 'M' + r1(w / 2) + ' 0L' + r1(w / 2 + j * SP * D * 1.6) + ' ' + r1(D * 1.6);
  return { lines, verticals, depth: D };
}

function GridScene({ w, h, id, palette }: SceneProps) {
  const geo = useMemo(() => {
    const hy = h * (w > h ? 0.47 : 0.44);
    const floor = plane(w, h - hy), ceiling = plane(w, hy);
    const band = (h - hy) / ZMAX;
    const scan = Array.from({ length: 16 }, (_, k) => r1(Math.pow(k + 1, 1.6) * band * 0.08));
    return { hy, floor, ceiling, band, scan };
  }, [w, h]);
  const { hy, floor, ceiling, band, scan } = geo;
  const c0 = ink(palette, 0), c1 = ink(palette, 1);
  const css = '@keyframes ab-grid-scroll{0%{transform:translateY(0)}25%{transform:translateY(var(--ab-grid-1))}50%{transform:translateY(var(--ab-grid-2))}75%{transform:translateY(var(--ab-grid-3))}100%{transform:translateY(var(--ab-grid-4))}}'
    + '@keyframes ab-grid-glint{from{stroke-dashoffset:0}to{stroke-dashoffset:-100}}'
    + '@keyframes ab-grid-pulse{from{opacity:.55;transform:scaleX(.92)}to{opacity:1;transform:scaleX(1.06)}}'
    + '@keyframes ab-grid-sway{from{transform:translateX(-3.5%)}to{transform:translateX(3.5%)}}';
  const LOOP = 22;
  const drawPlane = (p: Plane, key: string, flip: boolean) => <g key={key} transform={flip ? 'translate(0 ' + r1(hy) + ') scale(1 -1)' : 'translate(0 ' + r1(hy) + ')'}>
    <g filter={'url(#' + id + '-glow)'} fill="none" stroke={'url(#' + id + '-line)'}>
      <g className="ab-motion" style={anim('ab-grid-sway', 34, flip ? 21 : 4, { transformBox: 'view-box' })}>
        <path d={p.verticals} strokeWidth={1.2} strokeOpacity={0.85} />
      </g>
      {p.lines.map((l, k) => <path key={k} className="ab-motion" d={'M-10 ' + r1(l.y) + 'H' + r1(w + 10)} strokeWidth={1.4}
        style={{ ...anim('ab-grid-scroll', LOOP, 0, { animationDirection: 'normal', animationTimingFunction: 'linear' }), '--ab-grid-1': l.d[0] + 'px', '--ab-grid-2': l.d[1] + 'px', '--ab-grid-3': l.d[2] + 'px', '--ab-grid-4': l.d[3] + 'px' } as CSSProperties} />)}
    </g>
    <rect x={-10} y={-1} width={w + 20} height={r1(p.depth * 0.3)} fill={'url(#' + id + '-haze)'} />
  </g>;
  return <>
    <defs>
      <style>{css}</style>
      <linearGradient id={id + '-ground'} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: mix(c0, 10, 'var(--color-artwork-shade)') }} />
        <stop offset={r1(hy / h * 100) + '%'} style={{ stopColor: mix(c1, 52, 'var(--color-artwork-shade)') }} />
        <stop offset="1" style={{ stopColor: mix(c0, 8, 'var(--color-artwork-shade)') }} />
      </linearGradient>
      <linearGradient id={id + '-line'} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={w} y2="0">
        {[ink(palette, 1), ink(palette, 0), mix(ink(palette, 2), 80), ink(palette, 0), ink(palette, 1)].map((c, k) => <stop key={k} offset={k / 4} style={{ stopColor: mix(c, 72) }} />)}
      </linearGradient>
      <linearGradient id={id + '-haze'} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopOpacity={0.95} style={{ stopColor: mix(c1, 52, 'var(--color-artwork-shade)') }} />
        <stop offset=".3" stopOpacity={0.6} style={{ stopColor: mix(c1, 40, 'var(--color-artwork-shade)') }} />
        <stop offset="1" stopOpacity={0} style={{ stopColor: mix(c1, 30, 'var(--color-artwork-shade)') }} />
      </linearGradient>
      <radialGradient id={id + '-sun'} cx="50%" cy="50%" r="50%">
        <stop offset="0" stopOpacity={0.85} style={{ stopColor: mix(c1, 45) }} />
        <stop offset=".35" stopOpacity={0.35} style={{ stopColor: c1 }} />
        <stop offset="1" stopOpacity={0} style={{ stopColor: c0 }} />
      </radialGradient>
      <linearGradient id={id + '-edge'} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopOpacity={0} style={{ stopColor: mix(c1, 30) }} />
        <stop offset=".5" stopOpacity={1} style={{ stopColor: mix(c1, 22) }} />
        <stop offset="1" stopOpacity={0} style={{ stopColor: mix(c1, 30) }} />
      </linearGradient>
      <linearGradient id={id + '-band'} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopOpacity={0} style={{ stopColor: c1 }} />
        <stop offset=".5" stopOpacity={0.7} style={{ stopColor: mix(c1, 45) }} />
        <stop offset="1" stopOpacity={0} style={{ stopColor: c1 }} />
      </linearGradient>
      <filter id={id + '-glow'} x="-5%" y="-5%" width="110%" height="110%">
        <feGaussianBlur stdDeviation="2.6" result="b" />
        <feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
    </defs>
    <rect width={w} height={h} fill={'url(#' + id + '-ground)'} />
    {drawPlane(ceiling, 'c', true)}
    {drawPlane(floor, 'f', false)}
    <rect y={r1(hy - band * 2.4)} width={w} height={r1(band * 4.8)} fill={'url(#' + id + '-band)'} />
    <g transform={'translate(' + r1(w / 2) + ' ' + r1(hy) + ')'}>
      <ellipse className="ab-motion" rx={r1(Math.max(w * 0.42, 260))} ry={r1(band * 1.8)} fill={'url(#' + id + '-sun)'} style={anim('ab-grid-pulse', 18, 6)} />
    </g>
    <g fill="none" strokeWidth={0.8}>
      {scan.map((d, k) => <path key={k} d={'M0 ' + r1(hy - d) + 'H' + r1(w) + 'M0 ' + r1(hy + d) + 'H' + r1(w)} stroke={'url(#' + id + '-edge)'} strokeOpacity={0.5 - k * 0.028} />)}
    </g>
    <path d={'M0 ' + r1(hy) + 'H' + r1(w)} stroke={'url(#' + id + '-edge)'} strokeWidth={1.6} />
    <path className="ab-motion" d={'M0 ' + r1(hy) + 'H' + r1(w)} pathLength={100} strokeDasharray="4 96" strokeLinecap="round" strokeWidth={1.8} style={{ stroke: mix(c1, 12), ...anim('ab-grid-glint', 16, 3, { animationDirection: 'normal', animationTimingFunction: 'linear' }) }} />
  </>;
}
export function AnimatedBackgroundGrid(props: AnimatedBackgroundSvgProps) {
  return <AnimatedBackgroundSvg {...props} name="grid" scene={GridScene} />;
}
