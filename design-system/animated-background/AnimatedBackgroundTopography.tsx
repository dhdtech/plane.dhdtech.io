import { useMemo, type CSSProperties } from 'react';
import { AnimatedBackgroundSvg, ambientTime, ink, type AnimatedBackgroundSvgProps, type SceneProps } from './AnimatedBackgroundSvg';

const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const mix = (color: string, amount: number, toward = 'var(--color-artwork-tint)') => 'color-mix(in oklab, ' + color + ' ' + amount + '%, ' + toward + ')';
const anim = (name: string, duration: number, delay: number, extra: CSSProperties = {}): CSSProperties => ({ animationName: 'ab-topography-' + name, animationDuration: ambientTime(duration), animationDelay: ambientTime(delay), ...extra });
const r1 = (v: number) => Math.round(v * 10) / 10;
const KEYFRAMES = `
@keyframes ab-topography-drift { from { transform: translate(-26px, 16px) rotate(-.6deg); } to { transform: translate(26px, -16px) rotate(.6deg); } }
@keyframes ab-topography-glow { from { opacity: .3; transform: scale(.82) translate(-28px, 18px); } to { opacity: .9; transform: scale(1.18) translate(28px, -18px); } }
@keyframes ab-topography-glint { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -1000; } }
@keyframes ab-topography-pulse { from { opacity: .35; } to { opacity: .9; } }
`;
// [edge pairs] per marching-squares case; edges 0 top, 1 right, 2 bottom, 3 left.
const CASES: number[][] = [[], [3, 2], [2, 1], [3, 1], [0, 1], [3, 0, 2, 1], [0, 2], [3, 0], [3, 0], [0, 2], [0, 1, 3, 2], [0, 1], [3, 1], [2, 1], [3, 2], []];

interface Hill { x: number; y: number; s: number; a: number }
interface Terrain { levels: { d: string; t: number; index: boolean }[]; peaks: Hill[]; graticule: string; marks: string }

function buildTerrain(w: number, h: number): Terrain {
  const rand = seeded(7919);
  const count = Math.max(5, Math.min(64, Math.round((w * h) / 150000) + 3));
  const cols0 = Math.max(2, Math.round(Math.sqrt(count * w / h))), rows0 = Math.max(2, Math.ceil(count / cols0));
  const hills: Hill[] = [];
  for (let i = 0; i < cols0 * rows0; i++) {
    const x = ((i % cols0) + .15 + rand() * .7) / cols0 * w * 1.1 - w * .05;
    const y = (Math.floor(i / cols0) + .15 + rand() * .7) / rows0 * h * 1.1 - h * .05;
    hills.push({ x, y, s: 110 + rand() * 190, a: (rand() < .22 ? -1 : 1) * (.55 + rand() * .9) });
  }
  const ridge = rand() * Math.PI, phase = rand() * 6.28;
  const f = (x: number, y: number) => {
    let v = .32 * Math.sin((x * Math.cos(ridge) + y * Math.sin(ridge)) / 230 + phase) + .12 * Math.sin(x / 97 - y / 141);
    for (const k of hills) { const dx = x - k.x, dy = y - k.y; v += k.a * Math.exp(-(dx * dx + dy * dy) / (2 * k.s * k.s)); }
    return v;
  };
  const cell = Math.max(10, Math.min(26, Math.sqrt(w * h) / 105));
  const x0 = -cell * 2, y0 = -cell * 2;
  const cols = Math.ceil((w + cell * 4) / cell), rows = Math.ceil((h + cell * 4) / cell), stride = cols + 1;
  const grid = new Float64Array(stride * (rows + 1));
  let lo = Infinity, hi = -Infinity;
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const v = f(x0 + i * cell, y0 + j * cell);
    grid[j * stride + i] = v; if (v < lo) lo = v; if (v > hi) hi = v;
  }
  let step = .052;
  while ((hi - lo) / step > 58) step *= 1.15;
  const kLo = Math.ceil(lo / step), kHi = Math.floor(hi / step);
  const levels: Terrain['levels'] = [];
  for (let k = kLo; k <= kHi; k++) {
    const level = k * step;
    const pts = new Map<number, [number, number]>();
    const touch = new Map<number, number[]>();
    const segA: number[] = [], segB: number[] = [];
    const edgePoint = (i: number, j: number, e: number): number => {
      // horizontal edge (i,j)-(i+1,j) id = node*2, vertical (i,j)-(i,j+1) id = node*2+1
      const [ii, jj, vert] = e === 0 ? [i, j, 0] : e === 1 ? [i + 1, j, 1] : e === 2 ? [i, j + 1, 0] : [i, j, 1];
      const id = (jj * stride + ii) * 2 + vert;
      if (!pts.has(id)) {
        const a = grid[jj * stride + ii]!, b = vert ? grid[(jj + 1) * stride + ii]! : grid[jj * stride + ii + 1]!;
        const t = (level - a) / (b - a);
        pts.set(id, [x0 + (ii + (vert ? 0 : t)) * cell, y0 + (jj + (vert ? t : 0)) * cell]);
      }
      return id;
    };
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const n = j * stride + i;
      const c = (grid[n]! > level ? 8 : 0) | (grid[n + 1]! > level ? 4 : 0) | (grid[n + stride + 1]! > level ? 2 : 0) | (grid[n + stride]! > level ? 1 : 0);
      const pairs = CASES[c]!;
      for (let p = 0; p < pairs.length; p += 2) {
        const a = edgePoint(i, j, pairs[p]!), b = edgePoint(i, j, pairs[p + 1]!), s = segA.length;
        segA.push(a); segB.push(b);
        (touch.get(a) ?? touch.set(a, []).get(a)!).push(s);
        (touch.get(b) ?? touch.set(b, []).get(b)!).push(s);
      }
    }
    const used = new Uint8Array(segA.length);
    let d = '';
    const walk = (start: number, from?: number) => {
      const chain: number[] = from === undefined ? [start] : [from, start];
      let at = start;
      for (;;) {
        const next = (touch.get(at) ?? []).find((s) => !used[s]);
        if (next === undefined) break;
        used[next] = 1;
        at = segA[next] === at ? segB[next]! : segA[next]!;
        chain.push(at);
      }
      if (chain.length < 3) return;
      const P = chain.map((id) => pts.get(id)!);
      const mid = (a: [number, number], b: [number, number]) => r1((a[0] + b[0]) / 2) + ' ' + r1((a[1] + b[1]) / 2);
      d += 'M' + r1(P[0]![0]) + ' ' + r1(P[0]![1]) + 'L' + mid(P[0]!, P[1]!);
      for (let q = 1; q < P.length - 1; q++) d += 'Q' + r1(P[q]![0]) + ' ' + r1(P[q]![1]) + ' ' + mid(P[q]!, P[q + 1]!);
      d += 'L' + r1(P[P.length - 1]![0]) + ' ' + r1(P[P.length - 1]![1]);
    };
    for (const [id, list] of touch) if (list.length === 1 && !used[list[0]!]) walk(id);
    for (let s = 0; s < segA.length; s++) if (!used[s]) { used[s] = 1; walk(segB[s]!, segA[s]!); }
    if (d) levels.push({ d, t: (k - kLo) / Math.max(1, kHi - kLo), index: k % 5 === 0 });
  }
  const peaks = hills.filter((k) => k.a > 0).sort((a, b) => b.a - a.a).slice(0, Math.max(3, Math.min(9, Math.round(count / 4))));
  const gap = Math.max(120, Math.min(220, Math.sqrt(w * h) / 7));
  let graticule = '';
  for (let x = gap / 2; x < w; x += gap) graticule += 'M' + r1(x) + ' 0V' + h;
  for (let y = gap / 2; y < h; y += gap) graticule += 'M0 ' + r1(y) + 'H' + w;
  const marks = peaks.map((k) => 'M' + r1(k.x) + ' ' + r1(k.y - 5) + 'l5 8.5h-10z').join('');
  return { levels, peaks, graticule, marks };
}

function TopographyScene({ w, h, id, palette }: SceneProps) {
  const terrain = useMemo(() => buildTerrain(w, h), [w, h]);
  return <>
    <style>{KEYFRAMES}</style>
    <defs>
      <radialGradient id={id + '-ground'} cx="50%" cy="45%" r="75%">
        <stop offset="0" style={{ stopColor: ink(palette, 0), stopOpacity: .16 }} />
        <stop offset=".6" style={{ stopColor: ink(palette, 1), stopOpacity: .07 }} />
        <stop offset="1" style={{ stopColor: mix(ink(palette, 0), 70, 'var(--color-artwork-shade)'), stopOpacity: .14 }} />
      </radialGradient>
      {[0, 1, 2].map((i) => <radialGradient key={i} id={id + '-peak' + i}>
        <stop offset="0" style={{ stopColor: mix(ink(palette, i), 75), stopOpacity: .55 }} />
        <stop offset=".45" style={{ stopColor: ink(palette, i), stopOpacity: .2 }} />
        <stop offset="1" style={{ stopColor: ink(palette, i), stopOpacity: 0 }} />
      </radialGradient>)}
      <linearGradient id={id + '-relief'} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={w} y2={h}>
        <stop offset="0" style={{ stopColor: ink(palette, 0) }} />
        <stop offset=".5" style={{ stopColor: mix(ink(palette, 1), 80, 'var(--color-artwork-shade)') }} />
        <stop offset="1" style={{ stopColor: ink(palette, 2) }} />
      </linearGradient>
    </defs>
    <rect width={w} height={h} fill={'url(#' + id + '-ground)'} />
    <path d={terrain.graticule} fill="none" style={{ stroke: ink(palette, 1) }} strokeWidth=".6" strokeDasharray="2 6" opacity=".22" />
    {terrain.peaks.map((k, i) => <circle key={i} className="ab-motion" cx={k.x} cy={k.y} r={k.s * 2.3} fill={'url(#' + id + '-peak' + (i % 3) + ')'}
      style={anim('glow', 22 + (i % 5) * 4, -i * 5.3)} />)}
    <g className="ab-motion" style={anim('drift', 34, -9)}>
      {terrain.levels.map((l, i) => <path key={i} d={l.d} fill="none" strokeLinecap="round" strokeLinejoin="round"
        style={{ stroke: l.index ? mix(ink(palette, Math.floor(l.t * 2.99)), 85, 'var(--color-artwork-shade)') : 'url(#' + id + '-relief)' }}
        strokeWidth={l.index ? 1.7 : .8} opacity={l.index ? .78 : .32 + l.t * .3} />)}
      {terrain.levels.filter((l) => l.index).map((l, i) => <path key={'g' + i} className="ab-motion" d={l.d} fill="none" strokeLinecap="round"
        style={{ stroke: mix(ink(palette, i + 1), 45), ...anim('glint', 20 + (i % 3) * 6, -i * 4.1, { animationDirection: 'normal', animationTimingFunction: 'linear' }) }}
        strokeWidth="2.6" strokeDasharray="70 930" opacity=".9" />)}
      <path className="ab-motion" d={terrain.marks} style={{ fill: mix(ink(palette, 0), 80, 'var(--color-artwork-shade)'), ...anim('pulse', 16, -4) }} />
    </g>
  </>;
}

export function AnimatedBackgroundTopography(props: AnimatedBackgroundSvgProps) {
  return <AnimatedBackgroundSvg {...props} name="topography" scene={TopographyScene} />;
}
