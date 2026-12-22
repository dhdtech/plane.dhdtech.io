import { useMemo, type CSSProperties } from 'react';
import { AnimatedBackgroundSvg, ambientTime, ink, type AnimatedBackgroundSvgProps, type SceneProps } from './AnimatedBackgroundSvg';

const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const mix = (color: string, amount: number, toward = 'var(--color-artwork-tint)') => 'color-mix(in oklab, ' + color + ' ' + amount + '%, ' + toward + ')';
const anim = (name: string, duration: number, delay: number, extra: CSSProperties = {}): CSSProperties => ({ animationName: 'ab-dunes-' + name, animationDuration: ambientTime(duration), animationDelay: ambientTime(delay), ...extra });
const r1 = (v: number) => Math.round(v * 10) / 10;
const KEYFRAMES = `
@keyframes ab-dunes-sweep { from { transform: translateX(calc(-1 * var(--ab-dunes-a))); } to { transform: translateX(var(--ab-dunes-a)); } }
@keyframes ab-dunes-sun { from { opacity: .7; transform: scale(.95); } to { opacity: 1; transform: scale(1.05); } }
@keyframes ab-dunes-ring { from { opacity: .15; transform: scale(.97); } to { opacity: .5; transform: scale(1.03); } }
@keyframes ab-dunes-glint { from { stroke-dashoffset: 0; } to { stroke-dashoffset: calc(-1 * var(--ab-dunes-len)); } }
@keyframes ab-dunes-haze { from { opacity: .3; transform: translateX(-4%); } to { opacity: .85; transform: translateX(4%); } }
`;
const LAYERS = 6;
const smooth = (t: number) => t * t * (3 - 2 * t);
/** Asymmetric dune profile: long windward rise, short steep slip face, sharp crest. */
const profile = (t: number) => { const u = t - Math.floor(t); return u < .7 ? Math.pow(u / .7, 1.5) : 1 - Math.pow((u - .7) / .3, .75); };
/** 0 on the windward rise, ramps up down the slip face, fades out past the trough. */
const lee = (t: number) => { const u = t - Math.floor(t); return u >= .7 ? (u - .7) / .3 : u < .22 ? 1 - smooth(u / .22) : 0; };

interface Layer { fill: string; crest: string; ripples: string; shadow: string; top: number; amp: number; len: number }

function buildDunes(w: number, h: number): Layer[] {
  const rand = seeded(4211);
  const out: Layer[] = [];
  for (let i = 0; i < LAYERS; i++) {
    const depth = i / (LAYERS - 1);
    const lambda = Math.max(220, Math.min(w * 1.1, h * (.5 + depth * .9)));
    const amp = Math.max(30, h * (.06 + depth * .07));
    const base = h * (.36 + depth * .5) + amp * .6;
    const sway = Math.max(30, w * .016 * (1 + depth * 3));
    const left = -sway * 2 - 40, right = w + sway * 2 + 40;
    const ph1 = rand(), ph2 = rand(), ph3 = rand() * 6.28;
    const y = (x: number) => base - amp * (.72 * profile(x / lambda + ph1) + .28 * profile(x / (lambda * .43) + ph2)) + amp * .12 * Math.sin(x / (lambda * 2.3) + ph3);
    const step = Math.max(6, lambda / 40);
    const xs: number[] = [];
    for (let x = left; x < right; x += step) xs.push(x);
    xs.push(right);
    let crest = '', len = 0, prev: [number, number] | null = null;
    for (const x of xs) {
      const p: [number, number] = [x, y(x)];
      crest += (prev ? 'L' : 'M') + r1(p[0]) + ' ' + r1(p[1]);
      if (prev) len += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
      prev = p;
    }
    let shadowTop = '', shadowBottom = '';
    xs.forEach((x, k) => { const s = y(x); shadowTop += (k ? 'L' : 'M') + r1(x) + ' ' + r1(s); shadowBottom = 'L' + r1(x) + ' ' + r1(s + amp * .8 * lee(x / lambda + ph1)) + shadowBottom; });
    const shadow = shadowTop + shadowBottom + 'Z';
    const fill = crest + 'L' + r1(right) + ' ' + (h + 60) + 'L' + r1(left) + ' ' + (h + 60) + 'Z';
    let ripples = '';
    const lines = 7 + Math.round(depth * 7), spacing = (h + 60 - base) / (lines + 2);
    for (let k = 1; k <= lines; k++) {
      const off = spacing * Math.pow(k / lines, 1.35) * lines * .9 + amp * .25;
      const wob = 1.5 + depth * 3.5, freq = 18 + depth * 30 + k * 3;
      let started = false;
      for (const x of xs) {
        const yy = y(x) + off + wob * Math.sin(x / freq + k * 1.7);
        ripples += (started ? 'L' : 'M') + r1(x) + ' ' + r1(yy);
        started = true;
      }
    }
    out.push({ fill, crest, ripples, shadow, top: base - amp * 1.1, amp: sway, len: Math.round(len) });
  }
  return out;
}

function DunesScene({ w, h, id, palette }: SceneProps) {
  const layers = useMemo(() => buildDunes(w, h), [w, h]);
  const m = Math.min(w, h), sunX = w * .7, sunY = h * .27, sunR = Math.max(26, m * .085);
  return <>
    <style>{KEYFRAMES}</style>
    <defs>
      <linearGradient id={id + '-sky'} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: ink(palette, 0), stopOpacity: .03 }} />
        <stop offset=".45" style={{ stopColor: ink(palette, 1), stopOpacity: .12 }} />
        <stop offset=".7" style={{ stopColor: mix(ink(palette, 1), 60), stopOpacity: .28 }} />
        <stop offset="1" style={{ stopColor: ink(palette, 0), stopOpacity: .2 }} />
      </linearGradient>
      <radialGradient id={id + '-glow'}>
        <stop offset="0" style={{ stopColor: mix(ink(palette, 1), 40), stopOpacity: .75 }} />
        <stop offset=".25" style={{ stopColor: mix(ink(palette, 1), 70), stopOpacity: .32 }} />
        <stop offset="1" style={{ stopColor: ink(palette, 1), stopOpacity: 0 }} />
      </radialGradient>
      <radialGradient id={id + '-disc'} cx="40%" cy="35%">
        <stop offset="0" style={{ stopColor: mix(ink(palette, 1), 20) }} />
        <stop offset="1" style={{ stopColor: mix(ink(palette, 1), 65) }} />
      </radialGradient>
      {layers.map((l, i) => <linearGradient key={i} id={id + '-dune' + i} gradientUnits="userSpaceOnUse" x1="0" y1={l.top} x2="0" y2={h}>
        <stop offset="0" style={{ stopColor: mix(ink(palette, i), 50 + i * 6) }} />
        <stop offset=".35" style={{ stopColor: ink(palette, i) }} />
        <stop offset="1" style={{ stopColor: mix(ink(palette, i), 82 - i * 4, 'var(--color-artwork-shade)') }} />
      </linearGradient>)}
      <linearGradient id={id + '-shade'} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={w} y2="0">
        <stop offset="0" style={{ stopColor: mix(ink(palette, 0), 50, 'var(--color-artwork-shade)'), stopOpacity: .35 }} />
        <stop offset=".7" style={{ stopColor: mix(ink(palette, 0), 50, 'var(--color-artwork-shade)'), stopOpacity: 0 }} />
      </linearGradient>
    </defs>
    <rect width={w} height={h} fill={'url(#' + id + '-sky)'} />
    <circle className="ab-motion" cx={sunX} cy={sunY} r={sunR * 7} fill={'url(#' + id + '-glow)'} style={anim('sun', 26, -8)} />
    {[1.6, 2.3, 3.2].map((k, i) => <circle key={i} className="ab-motion" cx={sunX} cy={sunY} r={sunR * k} fill="none"
      style={{ stroke: mix(ink(palette, 1), 55), ...anim('ring', 18 + i * 5, -i * 6) }} strokeWidth=".8" />)}
    <circle cx={sunX} cy={sunY} r={sunR} fill={'url(#' + id + '-disc)'} opacity=".9" />
    <rect className="ab-motion" x={-w * .05} y={h * .3} width={w * 1.1} height={h * .18} fill={'url(#' + id + '-glow)'} style={anim('haze', 30, -12)} />
    {layers.map((l, i) => <g key={i} className="ab-motion" opacity={.72 + i * .056}
      style={{ ['--ab-dunes-a' as string]: l.amp + 'px', ...anim('sweep', 40 - i * 4, -i * 7.3) } as CSSProperties}>
      <path d={l.fill} fill={'url(#' + id + '-dune' + i + ')'} />
      <path d={l.fill} fill={'url(#' + id + '-shade)'} />
      <path d={l.shadow} style={{ fill: mix(ink(palette, i), 45, 'var(--color-artwork-shade)') }} opacity={.22 + i * .03} />
      <path d={l.ripples} fill="none" style={{ stroke: mix(ink(palette, i + 2), 45) }} strokeWidth={.6 + i * .16} opacity={.3 + i * .06} strokeLinecap="round" />
      <path d={l.crest} fill="none" style={{ stroke: mix(ink(palette, i + 1), 35) }} strokeWidth={.8 + i * .3} opacity=".85" strokeLinejoin="round" />
      {i >= LAYERS - 3 && <path className="ab-motion" d={l.crest} fill="none" strokeLinecap="round"
        style={{ stroke: mix(ink(palette, 1), 20), ['--ab-dunes-len' as string]: (l.len + 160) + 'px', ...anim('glint', 22 + i * 3, -i * 5, { animationDirection: 'normal', animationTimingFunction: 'linear' }) } as CSSProperties}
        strokeWidth={1.6 + i * .3} strokeDasharray={'160 ' + l.len} opacity=".9" />}
    </g>)}
  </>;
}

export function AnimatedBackgroundDunes(props: AnimatedBackgroundSvgProps) {
  return <AnimatedBackgroundSvg {...props} name="dunes" scene={DunesScene} />;
}
