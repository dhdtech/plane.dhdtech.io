import { useMemo, type CSSProperties } from 'react';
import { AnimatedBackgroundSvg, ambientTime, ink, type AnimatedBackgroundSvgProps, type SceneProps } from './AnimatedBackgroundSvg';

const mix = (c: string, p: number, o = 'var(--color-artwork-tint)') => 'color-mix(in oklab, ' + c + ' ' + p + '%, ' + o + ')';
const r1 = (n: number) => Math.round(n * 10) / 10;
function prng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const anim = (name: string, dur: number, delay: number, extra?: CSSProperties): CSSProperties => ({ animationName: name, animationDuration: ambientTime(dur), animationDelay: ambientTime(-delay), ...extra });

interface Bubble { i: number; x: number; y: number; r: number; layer: number; dur: number; delay: number; from: number; to: number; sway: number; swayDelay: number; tilt: number }

function BubblesScene({ w, h, id, palette }: SceneProps) {
  const nc = Math.min(palette.length, 3);
  const geo = useMemo(() => {
    const rand = prng(0xb0bb1e);
    const S = Math.max(0.55, Math.min(1.5, Math.min(w, h) / 900));
    const n = Math.max(30, Math.min(96, Math.round(w * h / 52000)));
    const share = [0.52, 0.32, 0.16], radius: [number, number][] = [[9, 20], [24, 50], [62, 120]], speed = [13, 24, 38];
    const bubbles: Bubble[] = [];
    let i = 0;
    share.forEach((f, layer) => {
      const count = Math.max(layer === 2 ? 3 : 5, Math.round(n * f));
      for (let k = 0; k < count; k++) {
        const r = (radius[layer][0] + rand() * (radius[layer][1] - radius[layer][0])) * S;
        const x = (k + 0.1 + rand() * 0.8) / count * w;
        const y = -r + rand() * (h + 2 * r);
        const travel = h + 2 * r;
        const dur = Math.max(16, Math.min(40, travel / (speed[layer] * S)));
        const from = h + r - y, to = -r - y;
        bubbles.push({ i: i++, x, y, r, layer, dur, delay: (from / travel) * dur, from, to, sway: 14 + rand() * 8, swayDelay: rand() * 20, tilt: rand() * 360 });
      }
    });
    const shafts = Array.from({ length: Math.max(4, Math.round(w / 420)) }, (_, k) => {
      const x = (k + 0.2 + rand() * 0.6) / Math.max(4, Math.round(w / 420)) * w;
      return { x, top: 30 + rand() * 90, bottom: 120 + rand() * 260, lean: (rand() - 0.5) * h * 0.35, delay: rand() * 30 };
    });
    const ripple = (y0: number, amp: number, len: number, ph: number) => {
      let d = 'M-20 ' + r1(y0);
      for (let x = 0; x <= w + 40; x += len / 2) d += 'Q' + r1(x + len / 4) + ' ' + r1(y0 + (Math.round(x / (len / 2)) % 2 ? -amp : amp) * Math.cos(ph)) + ' ' + r1(x + len / 2) + ' ' + r1(y0);
      return d;
    };
    const caustics = [0, 1].map((g) => Array.from({ length: 12 }, (_, k) => ripple(h * (0.02 + g * 0.045) + k * h * 0.012, 6 + k * 0.8, 160 + g * 70 + k * 6, k * 0.6 + g)).join(''));
    return { bubbles, shafts, caustics };
  }, [w, h]);

  const c0 = ink(palette, 0);
  const css = '@keyframes ab-bubbles-rise{from{transform:translateY(var(--ab-bubbles-from))}to{transform:translateY(var(--ab-bubbles-to))}}'
    + '@keyframes ab-bubbles-sway{from{transform:translateX(-26px) scale(1.04,.96)}to{transform:translateX(26px) scale(.96,1.04)}}'
    + '@keyframes ab-bubbles-shaft{from{opacity:.2;transform:skewX(-5deg)}to{opacity:.85;transform:skewX(5deg)}}'
    + '@keyframes ab-bubbles-caustic{from{transform:translateX(-52px)}to{transform:translateX(52px)}}'
    + '@keyframes ab-bubbles-glint{from{stroke-dashoffset:0}to{stroke-dashoffset:-100}}';
  const bubble = (b: Bubble) => {
    const g = b.i % nc, c = ink(palette, b.i);
    const riseStyle = { ...anim('ab-bubbles-rise', b.dur, b.delay, { animationDirection: 'normal', animationTimingFunction: 'linear' }), '--ab-bubbles-from': r1(b.from) + 'px', '--ab-bubbles-to': r1(b.to) + 'px' } as CSSProperties;
    const body = <>
      <circle r={r1(b.r)} fill={'url(#' + id + '-body' + g + ')'} />
      {b.layer > 0 && <circle r={r1(b.r * 0.96)} fill="none" pathLength={100} strokeDasharray="34 66" strokeLinecap="round" strokeWidth={r1(Math.max(1, b.r * 0.06))} stroke={'url(#' + id + '-iri)'} strokeOpacity={0.75} transform={'rotate(' + r1(b.tilt) + ')'} />}
      <ellipse cx={r1(-b.r * 0.36)} cy={r1(-b.r * 0.4)} rx={r1(b.r * 0.26)} ry={r1(b.r * 0.13)} transform={'rotate(-38 ' + r1(-b.r * 0.36) + ' ' + r1(-b.r * 0.4) + ')'} fill={'url(#' + id + '-spec)'} />
      {b.layer === 2 && <circle cx={r1(b.r * 0.44)} cy={r1(b.r * 0.46)} r={r1(b.r * 0.07)} style={{ fill: mix(c, 30) }} fillOpacity={0.55} />}
      {b.layer === 2 && <circle className="ab-motion" r={r1(b.r * 0.995)} fill="none" pathLength={100} strokeDasharray="7 93" strokeLinecap="round" strokeWidth={1.4} style={{ stroke: mix(c, 20), ...anim('ab-bubbles-glint', 14 + b.i % 4 * 3, b.swayDelay, { animationDirection: 'normal', animationTimingFunction: 'linear' }) }} />}
    </>;
    return <g key={b.i} transform={'translate(' + r1(b.x) + ' ' + r1(b.y) + ')'}>
      <g className="ab-motion" style={riseStyle}>
        {b.layer === 0 ? body : <g className="ab-motion" style={anim('ab-bubbles-sway', 14 + b.sway * 0.4, b.swayDelay)}>{body}</g>}
      </g>
    </g>;
  };
  const { bubbles, shafts, caustics } = geo;
  return <>
    <defs>
      <style>{css}</style>
      <linearGradient id={id + '-ground'} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: mix(c0, 34, 'var(--color-artwork-shade)') }} />
        <stop offset=".55" style={{ stopColor: mix(c0, 16, 'var(--color-artwork-shade)') }} />
        <stop offset="1" style={{ stopColor: mix(c0, 7, 'var(--color-artwork-shade)') }} />
      </linearGradient>
      <radialGradient id={id + '-glow'} cx="50%" cy="0%" r="70%">
        <stop offset="0" stopOpacity={0.45} style={{ stopColor: mix(c0, 60) }} />
        <stop offset="1" stopOpacity={0} style={{ stopColor: c0 }} />
      </radialGradient>
      {Array.from({ length: nc }, (_, g) => {
        const c = ink(palette, g);
        return <radialGradient key={g} id={id + '-body' + g} cx="50%" cy="50%" r="50%" fx="40%" fy="34%">
          <stop offset="0" stopOpacity={0.03} style={{ stopColor: mix(c, 30) }} />
          <stop offset=".62" stopOpacity={0.07} style={{ stopColor: c }} />
          <stop offset=".86" stopOpacity={0.26} style={{ stopColor: mix(c, 70) }} />
          <stop offset=".97" stopOpacity={0.62} style={{ stopColor: mix(c, 55) }} />
          <stop offset="1" stopOpacity={0.18} style={{ stopColor: c }} />
        </radialGradient>;
      })}
      <linearGradient id={id + '-iri'} x1="0" y1="0" x2="1" y2="1">
        {[mix(ink(palette, 0), 45), ink(palette, 1), mix(ink(palette, 2), 70), mix(ink(palette, 0), 60, 'var(--color-artwork-shade)'), mix(ink(palette, 1), 40)].map((c, k) => <stop key={k} offset={k / 4} style={{ stopColor: c }} />)}
      </linearGradient>
      <radialGradient id={id + '-spec'}>
        <stop offset="0" stopOpacity={0.95} style={{ stopColor: mix(c0, 8) }} />
        <stop offset="1" stopOpacity={0} style={{ stopColor: mix(c0, 30) }} />
      </radialGradient>
      <linearGradient id={id + '-shaft'} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopOpacity={0.3} style={{ stopColor: mix(c0, 45) }} />
        <stop offset="1" stopOpacity={0} style={{ stopColor: c0 }} />
      </linearGradient>
      <filter id={id + '-far'} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.8" /></filter>
    </defs>
    <rect width={w} height={h} fill={'url(#' + id + '-ground)'} />
    <rect width={w} height={h} fill={'url(#' + id + '-glow)'} />
    {shafts.map((s, k) => <g key={k} transform={'translate(' + r1(s.x) + ' 0)'}>
      <path className="ab-motion" d={'M' + r1(-s.top / 2) + ' -10H' + r1(s.top / 2) + 'L' + r1(s.lean + s.bottom / 2) + ' ' + r1(h) + 'H' + r1(s.lean - s.bottom / 2) + 'Z'} fill={'url(#' + id + '-shaft)'} style={anim('ab-bubbles-shaft', 20 + k % 4 * 4, s.delay, { transformOrigin: 'top', transformBox: 'fill-box' })} />
    </g>)}
    {caustics.map((d, k) => <path key={k} className="ab-motion" d={d} fill="none" strokeWidth={0.9} style={{ stroke: mix(ink(palette, k + 1), 55), ...anim('ab-bubbles-caustic', 22 + k * 6, k * 9) }} strokeOpacity={0.22} />)}
    <g filter={'url(#' + id + '-far)'} opacity={0.5}>{bubbles.filter((b) => b.layer === 0).map(bubble)}</g>
    <g opacity={0.8}>{bubbles.filter((b) => b.layer === 1).map(bubble)}</g>
    <g>{bubbles.filter((b) => b.layer === 2).map(bubble)}</g>
  </>;
}
export function AnimatedBackgroundBubbles(props: AnimatedBackgroundSvgProps) {
  return <AnimatedBackgroundSvg {...props} name="bubbles" scene={BubblesScene} />;
}
