import { useMemo, type CSSProperties } from 'react';
import { AnimatedBackgroundSvg, ambientTime, ink, type AnimatedBackgroundSvgProps, type SceneProps } from './AnimatedBackgroundSvg';

const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const mix = (color: string, amount: number, toward = 'var(--color-artwork-tint)') => 'color-mix(in oklab, ' + color + ' ' + amount + '%, ' + toward + ')';
const anim = (name: string, duration: number, delay: number, extra: CSSProperties = {}): CSSProperties => ({ animationName: 'ab-constellation-' + name, animationDuration: ambientTime(duration), animationDelay: ambientTime(delay), ...extra });
const r1 = (v: number) => Math.round(v * 10) / 10;
const dot = (x: number, y: number) => 'M' + r1(x) + ' ' + r1(y) + 'h0';
const KEYFRAMES = `
@keyframes ab-constellation-sky { from { transform: translate(-40px, 14px); } to { transform: translate(40px, -14px); } }
@keyframes ab-constellation-twinkle { from { opacity: .22; } to { opacity: 1; } }
@keyframes ab-constellation-star { from { opacity: .45; transform: scale(.7) rotate(-8deg); } to { opacity: 1; transform: scale(1.15) rotate(8deg); } }
@keyframes ab-constellation-nebula { from { opacity: .4; transform: scale(.9) rotate(-4deg); } to { opacity: .95; transform: scale(1.14) rotate(4deg); } }
@keyframes ab-constellation-trace { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -260; } }
`;
const FAINT_GROUPS = 6, MID_GROUPS = 4;

interface Sky {
  faint: string[]; mid: string[];
  bright: { x: number; y: number; s: number; c: number }[];
  figures: { lines: string; nodes: string; c: number }[];
  clouds: { x: number; y: number; rx: number; ry: number; a: number; c: number }[];
  band: { x: number; y: number; rx: number; ry: number; a: number };
}

function buildSky(w: number, h: number): Sky {
  const rand = seeded(1301);
  const pad = Math.max(w, h) * .03 + 40;
  const W = w + pad * 2, H = h + pad * 2, area = W * H;
  const angle = -18 - rand() * 14, rad = angle * Math.PI / 180;
  const cx = w / 2, cy = h / 2, diag = Math.hypot(w, h);
  const gauss = () => (rand() + rand() + rand() - 1.5) / 1.5;
  const onBand = () => { const t = (rand() - .5) * diag * 1.1, n = gauss() * Math.min(w, h) * .2; return [cx + t * Math.cos(rad) - n * Math.sin(rad), cy + t * Math.sin(rad) + n * Math.cos(rad)] as const; };
  const anywhere = () => [rand() * W - pad, rand() * H - pad] as const;
  const faint = Array.from({ length: FAINT_GROUPS }, () => '');
  const nFaint = Math.round(area / 5200);
  for (let i = 0; i < nFaint; i++) { const [x, y] = rand() < .4 ? onBand() : anywhere(); faint[i % FAINT_GROUPS] += dot(x, y); }
  const mid = Array.from({ length: MID_GROUPS }, () => '');
  const nMid = Math.round(area / 20000);
  for (let i = 0; i < nMid; i++) { const [x, y] = rand() < .3 ? onBand() : anywhere(); mid[i % MID_GROUPS] += dot(x, y); }
  const bright = Array.from({ length: Math.max(6, Math.round(area / 150000)) }, (_, i) => { const [x, y] = anywhere(); return { x, y, s: 5 + rand() * 9, c: i }; });
  const count = Math.max(2, Math.min(18, Math.round((w * h) / 380000)));
  const cols = Math.max(1, Math.round(Math.sqrt(count * w / h))), rows = Math.max(1, Math.ceil(count / cols));
  const cellW = w / cols, cellH = h / rows, reach = Math.min(cellW, cellH);
  const figures: Sky['figures'] = [];
  for (let k = 0; k < cols * rows; k++) {
    if (k >= count && rand() < .5) continue;
    const ox = (k % cols + .25 + rand() * .5) * cellW, oy = (Math.floor(k / cols) + .25 + rand() * .5) * cellH;
    const stars: [number, number][] = [[ox, oy]];
    const edges: [number, number][] = [];
    const n = 5 + Math.floor(rand() * 5);
    let heading = rand() * 6.28;
    for (let s = 1; s < n; s++) {
      const from = rand() < .7 ? s - 1 : Math.floor(rand() * s);
      heading += (rand() - .5) * 2.2;
      const len = reach * (.1 + rand() * .14) + 24;
      const p = stars[from]!;
      stars.push([p[0] + Math.cos(heading) * len, p[1] + Math.sin(heading) * len]);
      edges.push([from, s]);
    }
    if (n > 5 && rand() < .6) edges.push([n - 1, Math.max(0, n - 4)]);
    let lines = '', nodes = '';
    for (const [a, b] of edges) {
      const A = stars[a]!, B = stars[b]!, d = Math.hypot(B[0] - A[0], B[1] - A[1]), gap = Math.min(7, d / 4);
      const ux = (B[0] - A[0]) / d, uy = (B[1] - A[1]) / d;
      lines += 'M' + r1(A[0] + ux * gap) + ' ' + r1(A[1] + uy * gap) + 'L' + r1(B[0] - ux * gap) + ' ' + r1(B[1] - uy * gap);
    }
    for (const [x, y] of stars) nodes += dot(x, y);
    figures.push({ lines, nodes, c: k });
  }
  const clouds = Array.from({ length: Math.max(3, Math.min(9, Math.round((w * h) / 900000) + 2)) }, (_, i) => {
    const r = Math.sqrt((w * h) / 4) * (.35 + rand() * .3);
    const [x, y] = rand() < .6 ? onBand() : anywhere();
    return { x, y, rx: r * (1.1 + rand() * .6), ry: r * (.5 + rand() * .3), a: angle + (rand() - .5) * 40, c: i };
  });
  return { faint, mid, bright, figures, clouds, band: { x: cx, y: cy, rx: diag * .62, ry: Math.min(w, h) * .3 + 40, a: angle } };
}

function ConstellationScene({ w, h, id, palette }: SceneProps) {
  const sky = useMemo(() => buildSky(w, h), [w, h]);
  const deep = mix(ink(palette, 0), 30, 'var(--color-artwork-shade)');
  return <>
    <style>{KEYFRAMES}</style>
    <defs>
      <linearGradient id={id + '-night'} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: deep, stopOpacity: .9 }} />
        <stop offset=".6" style={{ stopColor: mix(ink(palette, 0), 45, 'var(--color-artwork-shade)'), stopOpacity: .82 }} />
        <stop offset="1" style={{ stopColor: mix(ink(palette, 1), 55, 'var(--color-artwork-shade)'), stopOpacity: .78 }} />
      </linearGradient>
      {[0, 1, 2].map((i) => <radialGradient key={i} id={id + '-cloud' + i}>
        <stop offset="0" style={{ stopColor: mix(ink(palette, i), 75), stopOpacity: .4 }} />
        <stop offset=".5" style={{ stopColor: ink(palette, i), stopOpacity: .14 }} />
        <stop offset="1" style={{ stopColor: ink(palette, i), stopOpacity: 0 }} />
      </radialGradient>)}
      <radialGradient id={id + '-band'}>
        <stop offset="0" style={{ stopColor: mix(ink(palette, 1), 35), stopOpacity: .26 }} />
        <stop offset=".55" style={{ stopColor: mix(ink(palette, 0), 60), stopOpacity: .1 }} />
        <stop offset="1" style={{ stopColor: ink(palette, 0), stopOpacity: 0 }} />
      </radialGradient>
      <radialGradient id={id + '-halo'}>
        <stop offset="0" style={{ stopColor: 'color-mix(in oklab, var(--color-artwork-tint) 100%, transparent)', stopOpacity: .9 }} />
        <stop offset=".18" style={{ stopColor: mix(ink(palette, 1), 30), stopOpacity: .5 }} />
        <stop offset="1" style={{ stopColor: ink(palette, 1), stopOpacity: 0 }} />
      </radialGradient>
      <linearGradient id={id + '-line'} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={w} y2={h}>
        <stop offset="0" style={{ stopColor: mix(ink(palette, 0), 35) }} />
        <stop offset=".5" style={{ stopColor: mix(ink(palette, 1), 35) }} />
        <stop offset="1" style={{ stopColor: mix(ink(palette, 2), 35) }} />
      </linearGradient>
    </defs>
    <rect width={w} height={h} fill={'url(#' + id + '-night)'} />
    <g className="ab-motion" style={anim('sky', 40, -13)}>
      <ellipse cx={sky.band.x} cy={sky.band.y} rx={sky.band.rx} ry={sky.band.ry} transform={'rotate(' + r1(sky.band.a) + ' ' + r1(sky.band.x) + ' ' + r1(sky.band.y) + ')'} fill={'url(#' + id + '-band)'} />
      {sky.clouds.map((c) => <g key={c.c} transform={'rotate(' + r1(c.a) + ' ' + r1(c.x) + ' ' + r1(c.y) + ')'}>
        <ellipse className="ab-motion" cx={c.x} cy={c.y} rx={c.rx} ry={c.ry} fill={'url(#' + id + '-cloud' + (c.c % 3) + ')'} style={anim('nebula', 26 + (c.c % 4) * 5, -c.c * 6.1)} />
      </g>)}
      {sky.faint.map((d, i) => <path key={'f' + i} className="ab-motion" d={d} strokeLinecap="round" strokeWidth="1.1"
        style={{ stroke: mix(ink(palette, i), 30), ...anim('twinkle', 14 + i * 2.3, -i * 3.1) }} />)}
      {sky.mid.map((d, i) => <path key={'m' + i} className="ab-motion" d={d} strokeLinecap="round" strokeWidth="2.1"
        style={{ stroke: mix(ink(palette, i + 1), 22), ...anim('twinkle', 17 + i * 3.4, -i * 4.7) }} />)}
      {sky.figures.map((f) => <g key={'c' + f.c}>
        <path d={f.lines} fill="none" style={{ stroke: 'url(#' + id + '-line)' }} strokeWidth=".9" strokeLinecap="round" opacity=".55" />
        <path className="ab-motion" d={f.lines} fill="none" strokeLinecap="round" strokeWidth="1.6" strokeDasharray="22 238" opacity=".95"
          style={{ stroke: mix(ink(palette, f.c + 1), 15), ...anim('trace', 16 + (f.c % 4) * 4, -f.c * 2.9, { animationDirection: 'normal', animationTimingFunction: 'linear' }) }} />
        <path d={f.nodes} strokeLinecap="round" strokeWidth="11" opacity=".2" style={{ stroke: mix(ink(palette, f.c), 50) }} />
        <path d={f.nodes} strokeLinecap="round" strokeWidth="3.4" style={{ stroke: mix(ink(palette, f.c), 12) }} />
      </g>)}
      {sky.bright.map((s) => <g key={'b' + s.c} className="ab-motion" style={anim('star', 15 + (s.c % 6) * 3, -s.c * 2.3)}>
        <circle cx={s.x} cy={s.y} r={s.s * 2.4} fill={'url(#' + id + '-halo)'} />
        <path d={'M' + r1(s.x - s.s * 2) + ' ' + r1(s.y) + 'H' + r1(s.x + s.s * 2) + 'M' + r1(s.x) + ' ' + r1(s.y - s.s * 2) + 'V' + r1(s.y + s.s * 2)}
          strokeWidth=".7" strokeLinecap="round" opacity=".7" style={{ stroke: mix(ink(palette, s.c), 20) }} />
      </g>)}
    </g>
  </>;
}

export function AnimatedBackgroundConstellation(props: AnimatedBackgroundSvgProps) {
  return <AnimatedBackgroundSvg {...props} name="constellation" scene={ConstellationScene} />;
}
