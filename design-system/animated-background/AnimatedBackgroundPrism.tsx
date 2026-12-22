import { useMemo, type CSSProperties } from 'react';
import { AnimatedBackgroundSvg, ambientTime, ink, type AnimatedBackgroundSvgProps, type SceneProps } from './AnimatedBackgroundSvg';

type V3 = [number, number, number];
const mix = (c: string, p: number, o = 'var(--color-artwork-tint)') => 'color-mix(in oklab, ' + c + ' ' + p + '%, ' + o + ')';
const r1 = (n: number) => Math.round(n * 10) / 10;
function prng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const anim = (name: string, dur: number, delay: number, extra?: CSSProperties): CSSProperties => ({ animationName: name, animationDuration: ambientTime(dur), animationDelay: ambientTime(-delay), ...extra });
const norm = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const LIGHT = norm([-0.55, 0.75, 0.62]);

interface Face { d: string; tone: number }
interface Crystal { x: number; y: number; layer: number; ci: number; faces: Face[]; hull: string; hullPts: [number, number][]; dur: number; delay: number; v: number }

function hull(pts: [number, number][]): [number, number][] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: [number, number], a: [number, number], b: [number, number]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: [number, number][] = [], up: [number, number][] = [];
  for (const q of p) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of [...p].reverse()) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

/** A hexagonal crystal (prism body, pointed ends), rotated in 3D, back faces culled, faces lit by one light. */
function crystal(rand: () => number, s: number) {
  const k = 6, off = rand() * Math.PI, hb = 0.4 + rand() * 0.55, ht = hb + 0.5 + rand() * 0.7, hbt = hb + 0.3 + rand() * 0.5;
  const ring = (y: number): V3[] => Array.from({ length: k }, (_, i) => { const a = off + i * 2 * Math.PI / k; return [Math.cos(a), y, Math.sin(a)]; });
  const U = ring(hb), L = ring(-hb), T: V3 = [0, ht, 0], B: V3 = [0, -hbt, 0];
  const ax = (rand() - 0.5) * 1.6, ay = rand() * Math.PI * 2, az = (rand() - 0.5) * 1.4;
  const [sx, cx, sy, cy, sz, cz] = [Math.sin(ax), Math.cos(ax), Math.sin(ay), Math.cos(ay), Math.sin(az), Math.cos(az)];
  const rot = ([x0, y0, z0]: V3): V3 => {
    const y1 = y0 * cx - z0 * sx, z1 = y0 * sx + z0 * cx;
    const x2 = x0 * cy + z1 * sy, z2 = -x0 * sy + z1 * cy;
    return [x2 * cz - y1 * sz, x2 * sz + y1 * cz, z2];
  };
  const polys: V3[][] = [];
  for (let i = 0; i < k; i++) { const j = (i + 1) % k; polys.push([T, U[i], U[j]], [U[i], L[i], L[j], U[j]], [B, L[j], L[i]]); }
  const faces: Face[] = [];
  for (const poly of polys) {
    const P = poly.map(rot);
    const [a, b, c] = P;
    const u: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v: V3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = norm([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
    const m = P.reduce((acc, q) => [acc[0] + q[0], acc[1] + q[1], acc[2] + q[2]] as V3, [0, 0, 0] as V3);
    if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) n = [-n[0], -n[1], -n[2]];
    if (n[2] <= 0.01) continue;
    const lit = n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2];
    faces.push({ d: 'M' + P.map((q) => r1(q[0] * s) + ' ' + r1(-q[1] * s)).join('L') + 'Z', tone: lit > 0.55 ? 0 : lit > 0.08 ? 1 : 2 });
  }
  const pts = hull([T, B, ...U, ...L].map(rot).map((q) => [r1(q[0] * s), r1(-q[1] * s)] as [number, number]));
  return { faces, hullPts: pts, hull: 'M' + pts.map((q) => q[0] + ' ' + q[1]).join('L') + 'Z' };
}

function PrismScene({ w, h, id, palette }: SceneProps) {
  const nc = Math.min(palette.length, 3);
  const geo = useMemo(() => {
    const rand = prng(0x9e37a1);
    const n = Math.max(9, Math.min(42, Math.round(w * h / 140000)));
    const cols = Math.max(1, Math.round(Math.sqrt(n * w / h))), rows = Math.max(1, Math.round(n / cols));
    const cw = w / cols, chh = h / rows, cell = Math.sqrt(cw * chh);
    const crystals: Crystal[] = [];
    let ci = 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const roll = rand(), layer = roll < 0.42 ? 0 : roll < 0.78 ? 1 : 2;
      const s = cell * [0.16, 0.24, 0.34][layer] * (0.8 + rand() * 0.4);
      const x = (c + 0.15 + rand() * 0.7) * cw, y = (r + 0.15 + rand() * 0.7) * chh;
      crystals.push({ x, y, layer, ci: ci++, ...crystal(rand, s), dur: 22 + rand() * 16, delay: rand() * 40, v: rand() < 0.5 ? 0 : 1 });
    }
    // one hero crystal near the visual centre, always in front
    const hs = Math.min(w, h) * 0.2;
    const hero: Crystal = { x: w * (0.5 + (rand() - 0.5) * 0.2), y: h * (0.5 + (rand() - 0.5) * 0.15), layer: 2, ci: ci++, ...crystal(rand, hs), dur: 30, delay: 7, v: 1 };
    crystals.push(hero);
    const near = crystals.filter((q) => q.layer === 2);
    const sources = [hero, ...near.filter((q) => q !== hero).sort((a, b) => Math.abs(a.x - w / 2) - Math.abs(b.x - w / 2)).slice(0, Math.max(1, Math.round(w / 1400)))];
    const reach = Math.hypot(w, h) * 1.1;
    const beams = sources.map((q, i) => {
      const right = q.x < w * 0.55;
      const out = (right ? 1 : -1) * (12 + rand() * 22) + (right ? 0 : 180);
      const bend = (right ? -1 : 1) * (38 + rand() * 18);
      return { x: q.x, y: q.y, out, inAngle: out + bend, reach, delay: i * 5.3 + rand() * 6 };
    });
    const sparkle = Array.from({ length: Math.round(Math.min(260, w * h / 16000)) }, () => 'M' + r1(rand() * w) + ' ' + r1(rand() * h) + 'h0').join('');
    const echo = Array.from({ length: 14 }, (_, i) => 1.18 + i * 0.13);
    return { crystals, hero, beams, sparkle, echo };
  }, [w, h]);

  const tone = (c: string, t: number): [string, string] => t === 0 ? [mix(c, 30), mix(c, 72)] : t === 1 ? [mix(c, 88), c] : [mix(c, 55, 'var(--color-artwork-shade)'), mix(c, 28, 'var(--color-artwork-shade)')];
  const bandColor = (b: number) => mix(ink(palette, b), [42, 70, 100, 82, 62][b], b < 3 ? 'var(--color-artwork-tint)' : 'var(--color-artwork-shade)');
  const css = '@keyframes ab-prism-tumble-a{from{transform:translate(-18px,24px) rotate(-16deg)}to{transform:translate(20px,-24px) rotate(16deg)}}'
    + '@keyframes ab-prism-tumble-b{from{transform:translate(20px,-22px) rotate(14deg) scale(.94)}to{transform:translate(-22px,24px) rotate(-14deg) scale(1.06)}}'
    + '@keyframes ab-prism-beam{from{opacity:.35}to{opacity:1}}'
    + '@keyframes ab-prism-glint{from{stroke-dashoffset:0}to{stroke-dashoffset:-100}}'
    + '@keyframes ab-prism-echo{from{transform:rotate(-10deg) scale(.95)}to{transform:rotate(10deg) scale(1.05)}}'
    + '@keyframes ab-prism-dust{from{transform:translate(-30px,22px);opacity:.3}to{transform:translate(30px,-24px);opacity:.9}}';
  const drawCrystal = (q: Crystal, glint: boolean) => {
    const c = ink(palette, q.ci);
    const g = q.ci % nc;
    return <g key={q.ci} transform={'translate(' + r1(q.x) + ' ' + r1(q.y) + ')'}>
      <g className="ab-motion" style={anim(q.v ? 'ab-prism-tumble-b' : 'ab-prism-tumble-a', q.dur, q.delay)}>
        {q.faces.map((f, i) => <path key={i} d={f.d} fill={'url(#' + id + '-f' + g + f.tone + ')'} fillOpacity={0.86} strokeWidth={0.8} strokeLinejoin="round" style={{ stroke: mix(c, 45) }} strokeOpacity={0.55} />)}
        {glint && <path className="ab-motion" d={q.hull} pathLength={100} fill="none" strokeWidth={1.6} strokeLinecap="round" strokeDasharray="9 91" style={{ stroke: mix(c, 18), ...anim('ab-prism-glint', 14 + q.ci % 5 * 2, q.delay, { animationDirection: 'normal', animationTimingFunction: 'linear' }) }} />}
      </g>
    </g>;
  };
  const { crystals, hero, beams, sparkle, echo } = geo;
  const c0 = ink(palette, 0);
  return <>
    <defs>
      <style>{css}</style>
      <radialGradient id={id + '-ground'} cx="50%" cy="38%" r="78%">
        <stop offset="0" style={{ stopColor: mix(c0, 30, 'var(--color-artwork-shade)') }} />
        <stop offset=".6" style={{ stopColor: mix(c0, 14, 'var(--color-artwork-shade)') }} />
        <stop offset="1" style={{ stopColor: mix(c0, 6, 'var(--color-artwork-shade)') }} />
      </radialGradient>
      {Array.from({ length: nc }, (_, g) => [0, 1, 2].map((t) => {
        const [a, b] = tone(ink(palette, g), t);
        return <linearGradient key={g + '-' + t} id={id + '-f' + g + t} x1="0" y1="0" x2="1" y2="1"><stop offset="0" style={{ stopColor: a }} /><stop offset="1" style={{ stopColor: b }} /></linearGradient>;
      }))}
      {[0, 1, 2, 3, 4].map((b) => <linearGradient key={b} id={id + '-bm' + b} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopOpacity={0.6} style={{ stopColor: bandColor(b) }} /><stop offset=".35" stopOpacity={0.24} style={{ stopColor: bandColor(b) }} /><stop offset="1" stopOpacity={0} style={{ stopColor: bandColor(b) }} /></linearGradient>)}
      <linearGradient id={id + '-bin'} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopOpacity={0} style={{ stopColor: mix(c0, 25) }} /><stop offset="1" stopOpacity={0.7} style={{ stopColor: mix(c0, 25) }} /></linearGradient>
      <filter id={id + '-far'} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2" /></filter>
    </defs>
    <rect width={w} height={h} fill={'url(#' + id + '-ground)'} />
    <g transform={'translate(' + r1(hero.x) + ' ' + r1(hero.y) + ')'} fill="none" strokeWidth={0.8}>
      <g className="ab-motion" style={anim('ab-prism-echo', 34, 9)}>
        {echo.map((k, i) => <path key={i} d={hero.hull} transform={'scale(' + r1(k * 100) / 100 + ')'} vectorEffect="non-scaling-stroke" style={{ stroke: ink(palette, i) }} strokeOpacity={0.5 - i * 0.03} />)}
      </g>
    </g>
    <g filter={'url(#' + id + '-far)'} opacity={0.42}>{crystals.filter((q) => q.layer === 0).map((q) => drawCrystal(q, false))}</g>
    <path className="ab-motion" d={sparkle} strokeWidth={1.7} strokeLinecap="round" style={{ stroke: mix(c0, 40), ...anim('ab-prism-dust', 26, 4) }} />
    {beams.map((b, i) => <g key={i} transform={'translate(' + r1(b.x) + ' ' + r1(b.y) + ')'}>
      <g className="ab-motion" style={anim('ab-prism-beam', 18 + i * 3, b.delay)}>
        <path transform={'rotate(' + r1(b.inAngle) + ')'} d={'M' + r1(-b.reach) + ' -7L0 -2.5L0 2.5L' + r1(-b.reach) + ' 7Z'} fill={'url(#' + id + '-bin)'} />
        <g transform={'rotate(' + r1(b.out) + ')'}>
          {[0, 1, 2, 3, 4].map((k) => {
            const a1 = (k - 2.5) * 2.4 * Math.PI / 180, a2 = (k - 1.5) * 2.4 * Math.PI / 180;
            return <path key={k} d={'M0 ' + (k - 2.5) + 'L' + r1(b.reach * Math.cos(a1)) + ' ' + r1(b.reach * Math.sin(a1)) + 'L' + r1(b.reach * Math.cos(a2)) + ' ' + r1(b.reach * Math.sin(a2)) + 'L0 ' + (k - 1.5) + 'Z'} fill={'url(#' + id + '-bm' + k + ')'} />;
          })}
        </g>
      </g>
    </g>)}
    <g opacity={0.78}>{crystals.filter((q) => q.layer === 1).map((q) => drawCrystal(q, false))}</g>
    <g>{crystals.filter((q) => q.layer === 2).map((q) => drawCrystal(q, true))}</g>
  </>;
}
export function AnimatedBackgroundPrism(props: AnimatedBackgroundSvgProps) {
  return <AnimatedBackgroundSvg {...props} name="prism" scene={PrismScene} />;
}
