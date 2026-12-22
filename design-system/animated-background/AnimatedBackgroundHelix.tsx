import { useMemo, type CSSProperties } from 'react';
import { AnimatedBackgroundSvg, ambientTime, ink, type AnimatedBackgroundSvgProps, type SceneProps } from './AnimatedBackgroundSvg';

const mix = (c: string, p: number, o = 'var(--color-artwork-tint)') => 'color-mix(in oklab, ' + c + ' ' + p + '%, ' + o + ')';
const r1 = (n: number) => Math.round(n * 10) / 10;
function prng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const anim = (name: string, dur: number, delay: number, extra?: CSSProperties): CSSProperties => ({ animationName: name, animationDuration: ambientTime(dur), animationDelay: ambientTime(-delay), ...extra });

interface Strand { back: string; front: string; core: string }
interface Helix { i: number; cx: number; cy: number; tilt: number; A: number; lambda: number; depth: number; half: number; a: Strand; b: Strand; rungsFront: string; rungsBack: string; beadsFront: string; beadsBack: string; dur: number; delay: number; dir: number }

/** Two strands phase-shifted by π; z = cos(phase) splits each into back (z<0), front (z≥0) and core (z>0.55) runs. */
function strands(half: number, A: number, lambda: number) {
  const step = lambda / 28, k = (2 * Math.PI) / lambda;
  const build = (ph: number): Strand => {
    const runs: Record<keyof Strand, string> = { back: '', front: '', core: '' };
    const open: Record<keyof Strand, boolean> = { back: false, front: false, core: false };
    for (let x = -half; x <= half + step; x += step) {
      const t = k * x + ph, y = r1(A * Math.sin(t)), z = Math.cos(t);
      const inRun: Record<keyof Strand, boolean> = { back: z < 0.08, front: z > -0.08, core: z > 0.55 };
      for (const key of ['back', 'front', 'core'] as const) {
        if (inRun[key]) { runs[key] += (open[key] ? 'L' : 'M') + r1(x) + ' ' + y; open[key] = true; } else open[key] = false;
      }
    }
    return runs;
  };
  let rungsFront = '', rungsBack = '', beadsFront = '', beadsBack = '';
  for (let x = -half; x <= half; x += lambda / 10) {
    const t = k * x, y = r1(A * Math.sin(t)), z = Math.cos(t);
    const seg = 'M' + r1(x) + ' ' + y + 'L' + r1(x) + ' ' + -y;
    if (Math.abs(z) > 0.25) rungsFront += seg; else rungsBack += seg;
    const fy = z >= 0 ? y : -y, by = z >= 0 ? -y : y;
    beadsFront += 'M' + r1(x) + ' ' + fy + 'h0';
    beadsBack += 'M' + r1(x) + ' ' + by + 'h0';
  }
  return { a: build(0), b: build(Math.PI), rungsFront, rungsBack, beadsFront, beadsBack };
}

function HelixScene({ w, h, id, palette }: SceneProps) {
  const geo = useMemo(() => {
    const rand = prng(0x4e11c5);
    const rows = Math.max(4, Math.min(8, Math.round(h / 175)));
    const band = h / rows, S = Math.max(0.6, Math.min(1.4, Math.min(w, h) / 900));
    const list: Helix[] = [];
    const make = (cx: number, cy: number, tilt: number, A: number, depth: number) => {
      const lambda = A * (3.2 + rand() * 0.8), rad = tilt * Math.PI / 180;
      const half = (w / Math.cos(rad) + h * Math.abs(Math.tan(rad))) / 2 + lambda * 1.5;
      const i = list.length;
      list.push({ i, cx, cy, tilt, A, lambda, depth, half, ...strands(half, A, lambda), dur: 16 + rand() * 12 + (1 - depth) * 10, delay: rand() * 30, dir: i % 2 ? 1 : -1 });
    };
    for (let r = 0; r < rows; r++) {
      const depth = r % 2 ? 0.55 : 0.32 + rand() * 0.15;
      make(w / 2, (r + 0.5) * band + (rand() - 0.5) * band * 0.3, (rand() - 0.5) * 14, Math.min(band * 0.42, 130 * S) * (0.55 + depth * 0.6), depth);
    }
    const heroes = w > h * 1.9 ? 2 : 1;
    for (let k = 0; k < heroes; k++) make(w / 2, h * (heroes === 1 ? 0.52 : 0.33 + k * 0.36), (k % 2 ? 9 : -11) * Math.max(0.25, Math.min(1, 1.4 * h / w)), Math.min(h * (heroes === 1 ? 0.17 : 0.14), 190 * S), 1);
    return list;
  }, [w, h]);

  const c0 = ink(palette, 0);
  const css = '@keyframes ab-helix-spin-l{from{transform:translateX(0)}to{transform:translateX(var(--ab-helix-l))}}'
    + '@keyframes ab-helix-float{from{transform:translateY(-22px) rotate(-1.2deg)}to{transform:translateY(22px) rotate(1.2deg)}}';
  const near = (x: Helix) => x.depth > 0.9;
  const draw = (x: Helix) => {
    const ca = ink(palette, x.i), cb = ink(palette, x.i + 1);
    const sw = 1 + x.depth * 4.2;
    const spin = { ...anim('ab-helix-spin-l', x.dur, x.delay, { animationDirection: 'normal', animationTimingFunction: 'linear' }), '--ab-helix-l': r1(x.dir * x.lambda) + 'px' } as CSSProperties;
    return <g key={x.i} transform={'translate(' + r1(x.cx) + ' ' + r1(x.cy) + ') rotate(' + r1(x.tilt) + ')'}>
      <g className="ab-motion" style={anim('ab-helix-float', 24 + x.i % 4 * 4, x.delay * 0.7)}>
        <g className="ab-motion" style={spin} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={x.a.back} strokeWidth={r1(sw * 0.45)} style={{ stroke: mix(ca, 55, 'var(--color-artwork-shade)') }} strokeOpacity={0.5} />
          <path d={x.b.back} strokeWidth={r1(sw * 0.45)} style={{ stroke: mix(cb, 55, 'var(--color-artwork-shade)') }} strokeOpacity={0.5} />
          <path d={x.beadsBack} strokeWidth={r1(sw * 1.1)} style={{ stroke: mix(ca, 50, 'var(--color-artwork-shade)') }} strokeOpacity={0.55} />
          <path d={x.rungsBack} strokeWidth={r1(Math.max(0.8, sw * 0.3))} style={{ stroke: mix(cb, 70) }} strokeOpacity={0.18} />
          <path d={x.rungsFront} strokeWidth={r1(Math.max(0.8, sw * 0.42))} stroke={'url(#' + id + '-rung)'} strokeOpacity={0.5} />
          {near(x) && [-2, -1, 1, 2].map((o) => <path key={o} d={x.a.front} transform={'translate(0 ' + r1(o * sw * 0.9) + ')'} strokeWidth={0.7} style={{ stroke: mix(ca, 50) }} strokeOpacity={0.28} />)}
          <path d={x.a.front} strokeWidth={r1(sw)} style={{ stroke: ca }} />
          <path d={x.b.front} strokeWidth={r1(sw)} style={{ stroke: cb }} />
          <path d={x.a.core} strokeWidth={r1(sw * 0.38)} style={{ stroke: mix(ca, 35) }} strokeOpacity={0.9} />
          <path d={x.b.core} strokeWidth={r1(sw * 0.38)} style={{ stroke: mix(cb, 35) }} strokeOpacity={0.9} />
          <path d={x.beadsFront} strokeWidth={r1(sw * 1.7)} style={{ stroke: mix(ca, 25) }} />
        </g>
      </g>
    </g>;
  };
  return <>
    <defs>
      <style>{css}</style>
      <radialGradient id={id + '-ground'} cx="62%" cy="58%" r="80%">
        <stop offset="0" style={{ stopColor: mix(c0, 28, 'var(--color-artwork-shade)') }} />
        <stop offset=".55" style={{ stopColor: mix(ink(palette, 1), 12, 'var(--color-artwork-shade)') }} />
        <stop offset="1" style={{ stopColor: mix(c0, 5, 'var(--color-artwork-shade)') }} />
      </radialGradient>
      <linearGradient id={id + '-rung'} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: mix(ink(palette, 0), 60) }} />
        <stop offset="1" style={{ stopColor: mix(ink(palette, 1), 60) }} />
      </linearGradient>
      <filter id={id + '-far'} x="-5%" y="-30%" width="110%" height="160%"><feGaussianBlur stdDeviation="2" /></filter>
    </defs>
    <rect width={w} height={h} fill={'url(#' + id + '-ground)'} />
    <g filter={'url(#' + id + '-far)'} opacity={0.5}>{geo.filter((x) => x.depth < 0.5).map(draw)}</g>
    <g opacity={0.75}>{geo.filter((x) => x.depth >= 0.5 && !near(x)).map(draw)}</g>
    {geo.filter(near).map(draw)}
  </>;
}
export function AnimatedBackgroundHelix(props: AnimatedBackgroundSvgProps) {
  return <AnimatedBackgroundSvg {...props} name="helix" scene={HelixScene} />;
}
