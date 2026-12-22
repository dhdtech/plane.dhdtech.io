import { useMemo, type CSSProperties } from 'react';
import { AnimatedBackgroundSvg, ambientTime, ink, type AnimatedBackgroundSvgProps, type SceneProps } from './AnimatedBackgroundSvg';

const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mix = (a: string, pct: number, b: string) => 'color-mix(in oklab, ' + a + ' ' + Math.round(pct) + '%, ' + b + ')';
const f = (n: number) => n.toFixed(1);
const KEYFRAMES = '@keyframes ab-origami-glide{0%{transform:translate(-32px,18px) rotate(-7deg)}100%{transform:translate(32px,-18px) rotate(7deg)}}'
  + '@keyframes ab-origami-flap{0%{transform:scaleY(1)}100%{transform:scaleY(.42)}}'
  + '@keyframes ab-origami-fold{0%{transform:scaleY(1)}100%{transform:scaleY(.52)}}'
  + '@keyframes ab-origami-turn{0%{transform:rotate(-8deg) translate(-20px,12px)}100%{transform:rotate(8deg) translate(20px,-12px)}}'
  + '@keyframes ab-origami-trail{from{stroke-dashoffset:0}to{stroke-dashoffset:-120}}';

function OrigamiScene({ w, h, id, palette }: SceneProps) {
  const geo = useMemo(() => {
    const rand = rng(1452);
    const jitter = (cell: number, j: number) => {
      const cols = Math.ceil(w / cell) + 1, rows = Math.ceil(h / cell) + 1;
      const cw = w / (cols - 1), ch = h / (rows - 1);
      const out: { x: number; y: number; c: number; i: number }[] = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push({ x: (c + (r % 2 ? 0.5 : 0) - 0.25 + (rand() - 0.5) * j) * cw, y: (r - 0.25 + (rand() - 0.5) * j) * ch, c: Math.min(cw, ch), i: out.length });
      return out;
    };
    const sheets = jitter(Math.min(900, Math.max(250, Math.sqrt((w * h) / 7))), 0.5).map(({ x, y, c, i }) => {
      const R = c * (0.62 + rand() * 0.3);
      return { x, y, i, R, rot: rand() * 180, bx: (rand() - 0.5) * R * 0.9, by: R * (0.45 + rand() * 0.45), dx: (rand() - 0.5) * R * 0.9, dy: R * (0.4 + rand() * 0.45), dur: 28 + rand() * 12, delay: -rand() * 40 };
    });
    const planes = jitter(Math.min(470, Math.max(128, Math.sqrt((w * h) / 30))), 0.7).map(({ x, y, c, i }) => {
      const L = c * (0.36 + rand() * 0.22);
      return { x, y, i, L, rot: -24 + (rand() - 0.5) * 50, trail: rand() < 0.55, bend: (rand() - 0.5) * 1.2, dur: 18 + rand() * 12, fdur: 14 + rand() * 9, delay: -rand() * 30, tdur: 16 + rand() * 10 };
    });
    return { sheets, planes };
  }, [w, h]);

  const p0 = ink(palette, 0);
  const anim = (name: string, dur: number, delay: number, extra: CSSProperties = {}): CSSProperties => ({ animationName: name, animationDuration: ambientTime(dur), animationDelay: ambientTime(delay), transformBox: 'view-box', transformOrigin: '0 0', ...extra });
  const sheetTop = (s: (typeof geo.sheets)[number]) => `M${f(-s.R)} 0L${f(s.bx)} ${f(-s.by)}L${f(s.R)} 0Z`;
  const sheetBot = (s: (typeof geo.sheets)[number]) => `M${f(-s.R)} 0L${f(s.R)} 0L${f(s.dx)} ${f(s.dy)}Z`;
  const wingTop = (L: number) => `M${f(L)} 0L0 ${f(-L * 0.42)}L${f(L * 0.16)} 0Z`;
  const wingBot = (L: number) => `M${f(L)} 0L${f(L * 0.16)} 0L0 ${f(L * 0.42)}Z`;
  const keel = (L: number) => `M${f(L)} 0L${f(L * 0.16)} 0L${f(L * 0.08)} ${f(L * 0.12)}Z`;
  const planeShape = (L: number) => `M${f(L)} 0L0 ${f(-L * 0.42)}L${f(L * 0.16)} 0L0 ${f(L * 0.42)}Z`;
  return <>
    <defs>
      <style>{KEYFRAMES}</style>
      <linearGradient id={id + '-paper'} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" style={{ stopColor: mix(p0, 6, 'var(--color-artwork-tint)') }} />
        <stop offset="1" style={{ stopColor: mix(ink(palette, 1), 16, 'var(--color-artwork-tint)') }} />
      </linearGradient>
      <filter id={id + '-soft'} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9" /></filter>
    </defs>
    <rect width={w} height={h} fill={'url(#' + id + '-paper)'} />
    <g filter={'url(#' + id + '-soft)'} style={{ fill: mix(p0, 45, 'var(--color-artwork-shade)') }} opacity=".1">
      {geo.sheets.map((s) => <g key={s.i} transform={`translate(${f(s.x + 18)} ${f(s.y + 26)})`}><path className="ab-motion" style={anim('ab-origami-turn', s.dur, s.delay)} d={sheetTop(s) + sheetBot(s)} transform={`rotate(${f(s.rot)})`} /></g>)}
    </g>
    {geo.sheets.map((s) => {
      const k = ink(palette, s.i);
      return <g key={s.i} transform={`translate(${f(s.x)} ${f(s.y)})`}>
        <g className="ab-motion" style={anim('ab-origami-turn', s.dur, s.delay)}>
          <g transform={`rotate(${f(s.rot)})`}>
            <path d={sheetTop(s)} style={{ fill: mix(k, 9, 'var(--color-artwork-tint)') }} />
            <path className="ab-motion" style={{ ...anim('ab-origami-fold', s.dur * 0.7, s.delay), fill: mix(k, 22, 'var(--color-artwork-tint)') }} d={sheetBot(s)} />
            <path d={`M${f(-s.R)} 0H${f(s.R)}`} style={{ stroke: mix(k, 30, 'var(--color-artwork-tint)') }} strokeWidth="1" />
          </g>
        </g>
      </g>;
    })}
    <g filter={'url(#' + id + '-soft)'} style={{ fill: mix(p0, 50, 'var(--color-artwork-shade)') }} opacity=".24">
      {geo.planes.map((p) => <g key={p.i} transform={`translate(${f(p.x + p.L * 0.12)} ${f(p.y + p.L * 0.22)}) rotate(${f(p.rot)})`}><path className="ab-motion" style={anim('ab-origami-glide', p.dur, p.delay)} d={planeShape(p.L)} /></g>)}
    </g>
    {geo.planes.map((p) => {
      const k = ink(palette, p.i + 1);
      return <g key={p.i} transform={`translate(${f(p.x)} ${f(p.y)}) rotate(${f(p.rot)})`}>
        <g className="ab-motion" style={anim('ab-origami-glide', p.dur, p.delay)}>
          {p.trail && <path className="ab-motion" style={anim('ab-origami-trail', p.tdur, p.delay, { animationDirection: 'normal', animationTimingFunction: 'linear', stroke: mix(k, 55, 'var(--color-artwork-tint)') })} d={`M${f(-p.L * 0.08)} 0C${f(-p.L * 0.9)} ${f(p.L * 0.15 * p.bend)} ${f(-p.L * 1.5)} ${f(-p.L * 0.6 * p.bend)} ${f(-p.L * 2.6)} ${f(-p.L * 0.25 * p.bend)}`} fill="none" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="1 11" />}
          <path className="ab-motion" style={{ ...anim('ab-origami-flap', p.fdur, p.delay), fill: mix(k, 78, 'var(--color-artwork-tint)') }} d={wingBot(p.L)} />
          <path d={keel(p.L)} style={{ fill: mix(k, 62, 'var(--color-artwork-shade)') }} />
          <path d={wingTop(p.L)} style={{ fill: mix(k, 22, 'var(--color-artwork-tint)') }} />
          <path d={`M${f(p.L)} 0L${f(p.L * 0.16)} 0`} style={{ stroke: mix(k, 40, 'var(--color-artwork-shade)') }} strokeWidth=".8" />
        </g>
      </g>;
    })}
  </>;
}
export function AnimatedBackgroundOrigami(props: AnimatedBackgroundSvgProps) {
  return <AnimatedBackgroundSvg {...props} name="origami" scene={OrigamiScene} />;
}
