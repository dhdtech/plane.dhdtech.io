import { Fragment, useMemo, type CSSProperties } from 'react';
import { AnimatedBackgroundSvg, ambientTime, ink, type AnimatedBackgroundSvgProps, type SceneProps } from './AnimatedBackgroundSvg';

const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const mix = (color: string, amount: number, toward = 'var(--color-artwork-tint)') => 'color-mix(in oklab, ' + color + ' ' + amount + '%, ' + toward + ')';
const anim = (name: string, duration: number, delay: number, extra: CSSProperties = {}): CSSProperties => ({ animationName: 'ab-ripple-' + name, animationDuration: ambientTime(duration), animationDelay: ambientTime(delay), ...extra });
const r1 = (v: number) => Math.round(v * 10) / 10;
const KEYFRAMES = `
@keyframes ab-ripple-expand { 0% { transform: scale(.03); opacity: 0; } 7% { opacity: .95; } 70% { opacity: .55; } 100% { transform: scale(1); opacity: 0; } }
@keyframes ab-ripple-caustic { from { transform: translate(-24px, 14px); } to { transform: translate(24px, -14px); } }
@keyframes ab-ripple-shimmer { from { opacity: .2; } to { opacity: .85; } }
@keyframes ab-ripple-splash { 0%, 100% { opacity: .25; transform: scale(.6); } 8% { opacity: 1; transform: scale(1.3); } 30% { opacity: .5; transform: scale(1); } }
`;
const RINGS = 4, CAUSTIC_SETS = 3;

interface Pond { drops: { x: number; y: number; r: number; dur: number; phase: number }[]; caustics: string[] }

function buildPond(w: number, h: number): Pond {
  const rand = seeded(2741);
  const count = Math.max(3, Math.min(22, Math.round((w * h) / 300000)));
  const cols = Math.max(1, Math.round(Math.sqrt(count * w / h))), rows = Math.max(1, Math.ceil(count / cols));
  const reach = Math.sqrt((w * h) / count);
  const drops: Pond['drops'] = [];
  for (let i = 0; i < cols * rows; i++) {
    drops.push({
      x: (i % cols + .2 + rand() * .6) * w / cols, y: (Math.floor(i / cols) + .2 + rand() * .6) * h / rows,
      r: reach * (.62 + rand() * .3), dur: 18 + rand() * 10, phase: rand(),
    });
  }
  const s = Math.max(78, Math.sqrt(w * h) / 30), rowH = s * .866;
  const nx = Math.ceil(w / s) + 3, ny = Math.ceil(h / rowH) + 3;
  const pt = (i: number, j: number): [number, number] => {
    const jx = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453, jy = Math.sin(i * 39.346 + j * 11.135) * 24634.6345;
    return [(i - 1) * s + (j % 2) * s / 2 + (jx - Math.floor(jx) - .5) * s * .55, (j - 1) * rowH + (jy - Math.floor(jy) - .5) * s * .55];
  };
  const caustics = Array.from({ length: CAUSTIC_SETS }, () => '');
  const edge = (a: [number, number], b: [number, number]) => {
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], bow = (rand() - .5) * .55;
    caustics[Math.floor(rand() * CAUSTIC_SETS)] += 'M' + r1(a[0]) + ' ' + r1(a[1]) + 'Q' + r1(mx - dy * bow) + ' ' + r1(my + dx * bow) + ' ' + r1(b[0]) + ' ' + r1(b[1]);
  };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const p = pt(i, j);
    if (i + 1 < nx) edge(p, pt(i + 1, j));
    if (j + 1 < ny) { edge(p, pt(i + (j % 2), j + 1)); if (i + (j % 2) - 1 >= 0) edge(p, pt(i + (j % 2) - 1, j + 1)); }
  }
  return { drops, caustics };
}

function RippleScene({ w, h, id, palette }: SceneProps) {
  const pond = useMemo(() => buildPond(w, h), [w, h]);
  return <>
    <style>{KEYFRAMES}</style>
    <defs>
      <radialGradient id={id + '-depth'} cx="50%" cy="40%" r="80%">
        <stop offset="0" style={{ stopColor: mix(ink(palette, 1), 70), stopOpacity: .55 }} />
        <stop offset=".5" style={{ stopColor: ink(palette, 0), stopOpacity: .5 }} />
        <stop offset="1" style={{ stopColor: mix(ink(palette, 0), 55, 'var(--color-artwork-shade)'), stopOpacity: .7 }} />
      </radialGradient>
      <filter id={id + '-soft'} x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="2.5" /></filter>
      {pond.caustics.map((d, i) => <path key={i} id={id + '-c' + i} d={d} />)}
    </defs>
    <rect width={w} height={h} fill={'url(#' + id + '-depth)'} />
    <g filter={'url(#' + id + '-soft)'} fill="none" strokeLinecap="round" strokeWidth="4" opacity=".4">
      {pond.caustics.map((_, i) => <use key={i} href={'#' + id + '-c' + i} style={{ stroke: mix(ink(palette, i + 1), 35) }} />)}
    </g>
    <g className="ab-motion" fill="none" strokeLinecap="round" style={anim('caustic', 28, -7)}>
      {pond.caustics.map((_, i) => <use key={i} href={'#' + id + '-c' + i} className="ab-motion" strokeWidth={1.3 - i * .25}
        style={{ stroke: mix(ink(palette, i + 1), 15), ...anim('shimmer', 17 + i * 4, -i * 6.5 - 3) }} />)}
    </g>
    {pond.drops.map((p, i) => <g key={i} fill="none">
      {Array.from({ length: RINGS }, (_, j) => {
        const delay = -((p.phase + j / RINGS) % 1) * p.dur;
        const still = { transform: 'scale(' + r1((j + 1) / (RINGS + .5)) + ')', opacity: .7 - j * .08 };
        const motion = anim('expand', p.dur, delay, { animationDirection: 'normal', animationTimingFunction: 'cubic-bezier(.3,.45,.5,1)' });
        return <Fragment key={j}>
          <circle className="ab-motion" cx={p.x} cy={p.y} r={p.r} vectorEffect="non-scaling-stroke" strokeWidth="4"
            style={{ ...still, stroke: mix(ink(palette, i), 45, 'var(--color-artwork-shade)'), strokeOpacity: .4, ...motion }} />
          <circle className="ab-motion" cx={p.x} cy={p.y} r={p.r - 4} vectorEffect="non-scaling-stroke" strokeWidth="1.6"
            style={{ ...still, stroke: mix(ink(palette, i + 1), 12), ...motion }} />
          <circle className="ab-motion" cx={p.x} cy={p.y} r={p.r * .93} vectorEffect="non-scaling-stroke" strokeWidth=".9"
            style={{ ...still, stroke: mix(ink(palette, i + 1), 30), strokeOpacity: .6, ...motion }} />
        </Fragment>;
      })}
      <circle className="ab-motion" cx={p.x} cy={p.y} r="3" style={{ fill: mix(ink(palette, i), 25), ...anim('splash', p.dur, -p.phase * p.dur, { animationDirection: 'normal' }) }} />
    </g>)}
  </>;
}

export function AnimatedBackgroundRipple(props: AnimatedBackgroundSvgProps) {
  return <AnimatedBackgroundSvg {...props} name="ripple" scene={RippleScene} />;
}
