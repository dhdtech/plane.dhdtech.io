import { useMemo, type CSSProperties } from 'react';
import { AnimatedBackgroundSvg, ink, rng, mix, r1, anim, type AnimatedBackgroundSvgProps, type SceneProps } from './AnimatedBackgroundSvg';
const KEYFRAMES = `
@keyframes ab-rain-fall { from { transform: translate(calc(-1 * var(--ab-rain-dx)), calc(-1 * var(--ab-rain-dy))); } to { transform: translate(0, 0); } }
@keyframes ab-rain-slide { 0% { transform: translateY(0); opacity: 0; } 6% { opacity: 1; } 94% { opacity: 1; } 100% { transform: translateY(var(--ab-rain-dy)); opacity: 0; } }
@keyframes ab-rain-bokeh { from { opacity: .35; transform: scale(.92); } to { opacity: 1; transform: scale(1.06); } }
@keyframes ab-rain-mist { from { transform: translateX(-5%); opacity: .45; } to { transform: translateX(5%); opacity: 1; } }
`;
const TILT = 13 * Math.PI / 180, TAN = Math.tan(TILT);
// far → near: tile period (×h), density (px² per streak), length, width, opacity, loop seconds
const DEPTHS = [
  { period: 1, area: 3000, len: [10, 20], width: .7, alpha: .35, dur: 36 },
  { period: 1.5, area: 8000, len: [22, 38], width: 1.1, alpha: .5, dur: 24 },
  { period: 2, area: 26000, len: [44, 80], width: 1.6, alpha: .65, dur: 15 },
] as const;

interface Weather {
  layers: { d: string; dx: number; dy: number; head: number; gap: number }[];
  drops: { x: number; y: number; r: number }[]; glintSmall: string; glintLarge: string;
  sliders: { x: number; r: number; trail: number; dur: number; phase: number }[];
  bokeh: { x: number; y: number; r: number; c: number }[];
}

function buildWeather(w: number, h: number): Weather {
  const rand = rng(5051);
  const layers = DEPTHS.map((L) => {
    const P = h * L.period, dx = P * TAN;
    const left = -dx - 60, right = w + 60, n = Math.round(((right - left) * P) / L.area);
    let d = '';
    for (let i = 0; i < n; i++) {
      const x = left + rand() * (right - left), y = rand() * P, len = L.len[0] + rand() * (L.len[1] - L.len[0]);
      const ex = len * Math.sin(TILT), ey = len * Math.cos(TILT);
      for (let m = 0; m < 2; m++) d += 'M' + r1(x + m * dx) + ' ' + r1(y + m * P - len) + 'l' + r1(ex) + ' ' + r1(ey);
    }
    return { d, dx, dy: P, head: L.len[0] * .5, gap: L.len[0] * .55 };
  });
  const drops: Weather['drops'] = [];
  let glintSmall = '', glintLarge = '';
  const nDrops = Math.max(24, Math.round((w * h) / 40000));
  for (let i = 0; i < nDrops; i++) {
    const r = 1.6 + Math.pow(rand(), 3.2) * 11, x = rand() * w, y = rand() * h;
    drops.push({ x, y, r });
    const g = 'M' + r1(x - r * .35) + ' ' + r1(y - r * .4) + 'h0';
    if (r > 5) glintLarge += g; else glintSmall += g;
  }
  const nSliders = Math.max(2, Math.min(9, Math.round(w / 520)));
  const sliders = Array.from({ length: nSliders }, (_, i) => ({
    x: (i + .2 + rand() * .6) * w / nSliders, r: 4 + rand() * 3.5, trail: 50 + rand() * 110, dur: 26 + rand() * 12, phase: rand(),
  }));
  const bokeh = Array.from({ length: Math.max(8, Math.min(56, Math.round((w * h) / 110000))) }, (_, i) => {
    const y = h * (.25 + Math.pow(rand(), .7) * .8);
    return { x: rand() * w, y, r: 16 + rand() * Math.min(70, Math.min(w, h) * .09), c: i };
  });
  return { layers, drops, glintSmall, glintLarge, sliders, bokeh };
}

function RainScene({ w, h, id, palette }: SceneProps) {
  const weather = useMemo(() => buildWeather(w, h), [w, h]);
  return <>
    <style>{KEYFRAMES}</style>
    <defs>
      <linearGradient id={id + '-night'} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: mix(ink(palette, 0), 22, 'var(--color-artwork-shade)'), stopOpacity: .92 }} />
        <stop offset=".65" style={{ stopColor: mix(ink(palette, 0), 40, 'var(--color-artwork-shade)'), stopOpacity: .86 }} />
        <stop offset="1" style={{ stopColor: mix(ink(palette, 1), 45, 'var(--color-artwork-shade)'), stopOpacity: .82 }} />
      </linearGradient>
      {[0, 1, 2].map((i) => <radialGradient key={i} id={id + '-bokeh' + i}>
        <stop offset="0" style={{ stopColor: mix(ink(palette, i), 80), stopOpacity: .45 }} />
        <stop offset=".8" style={{ stopColor: mix(ink(palette, i), 70), stopOpacity: .75 }} />
        <stop offset="1" style={{ stopColor: ink(palette, i), stopOpacity: 0 }} />
      </radialGradient>)}
      <radialGradient id={id + '-drop'} cx="58%" cy="62%" r="60%">
        <stop offset="0" style={{ stopColor: mix(ink(palette, 1), 45), stopOpacity: .6 }} />
        <stop offset=".7" style={{ stopColor: mix(ink(palette, 0), 60, 'var(--color-artwork-shade)'), stopOpacity: .25 }} />
        <stop offset="1" style={{ stopColor: mix(ink(palette, 0), 70), stopOpacity: .7 }} />
      </radialGradient>
      <linearGradient id={id + '-trail'} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: ink(palette, 1), stopOpacity: 0 }} />
        <stop offset="1" style={{ stopColor: mix(ink(palette, 1), 40), stopOpacity: .6 }} />
      </linearGradient>
      <linearGradient id={id + '-mist'} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: mix(ink(palette, 2), 50), stopOpacity: 0 }} />
        <stop offset=".5" style={{ stopColor: mix(ink(palette, 2), 50), stopOpacity: .22 }} />
        <stop offset="1" style={{ stopColor: mix(ink(palette, 2), 50), stopOpacity: 0 }} />
      </linearGradient>
      <filter id={id + '-blur'} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7" /></filter>
    </defs>
    <rect width={w} height={h} fill={'url(#' + id + '-night)'} />
    <g filter={'url(#' + id + '-blur)'}>
      {weather.bokeh.map((b) => <circle key={b.c} className="ab-motion" cx={b.x} cy={b.y} r={b.r} fill={'url(#' + id + '-bokeh' + (b.c % 3) + ')'}
        style={anim('ab-rain-bokeh', 16 + (b.c % 5) * 4, b.c * 3.3)} />)}
    </g>
    <rect className="ab-motion" x={-w * .05} y={h * .45} width={w * 1.1} height={h * .35} fill={'url(#' + id + '-mist)'} style={anim('ab-rain-mist', 34, 11)} />
    {weather.layers.map((l, i) => {
      const L = DEPTHS[i]!;
      const fall = { ['--ab-rain-dx' as string]: r1(l.dx) + 'px', ['--ab-rain-dy' as string]: r1(l.dy) + 'px', ...anim('ab-rain-fall', L.dur, i * 5.7, { animationDirection: 'normal', animationTimingFunction: 'linear' }) } as CSSProperties;
      return <g key={i} className="ab-motion" style={fall} fill="none" strokeLinecap="round">
        <path d={l.d} strokeWidth={L.width} opacity={L.alpha} style={{ stroke: mix(ink(palette, i), 40) }} />
        <path d={l.d} strokeWidth={L.width * 1.25} opacity={Math.min(1, L.alpha + .35)} strokeDasharray={'0 ' + r1(l.gap) + ' ' + r1(l.head) + ' 999'} style={{ stroke: mix(ink(palette, i + 1), 20) }} />
      </g>;
    })}
    {weather.drops.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={'url(#' + id + '-drop)'} strokeWidth=".7" style={{ stroke: mix(ink(palette, 0), 60, 'var(--color-artwork-shade)'), strokeOpacity: .35 }} />)}
    <path d={weather.glintSmall} strokeLinecap="round" strokeWidth="1.2" opacity=".85" style={{ stroke: mix(ink(palette, 1), 15) }} />
    <path d={weather.glintLarge} strokeLinecap="round" strokeWidth="2.6" opacity=".9" style={{ stroke: mix(ink(palette, 1), 12) }} />
    {weather.sliders.map((s, i) => <g key={'s' + i} className="ab-motion"
      style={{ ['--ab-rain-dy' as string]: r1(h + s.trail + 40) + 'px', ...anim('ab-rain-slide', s.dur, s.phase * s.dur, { animationDirection: 'normal', animationTimingFunction: 'cubic-bezier(.5,.1,.6,.9)' }) } as CSSProperties}>
      <rect x={s.x - s.r * .35} y={-s.trail - 20} width={s.r * .7} height={s.trail} rx={s.r * .35} fill={'url(#' + id + '-trail)'} />
      <circle cx={s.x} cy={-20 + s.r * .2} r={s.r} fill={'url(#' + id + '-drop)'} strokeWidth=".8" style={{ stroke: mix(ink(palette, 0), 60, 'var(--color-artwork-shade)'), strokeOpacity: .4 }} />
      <circle cx={s.x - s.r * .35} cy={-20 - s.r * .2} r={s.r * .28} style={{ fill: mix(ink(palette, 1), 12) }} />
    </g>)}
  </>;
}

export function AnimatedBackgroundRain(props: AnimatedBackgroundSvgProps) {
  return <AnimatedBackgroundSvg {...props} name="rain" scene={RainScene} />;
}
