import { useMemo, type CSSProperties } from 'react';
import { AnimatedBackgroundSvg, ambientTime, ink, type AnimatedBackgroundSvgProps, type SceneProps } from './AnimatedBackgroundSvg';

const mix = (c: string, p: number, o = 'var(--color-artwork-tint)') => 'color-mix(in oklab, ' + c + ' ' + p + '%, ' + o + ')';
const r1 = (n: number) => Math.round(n * 10) / 10;
function prng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const anim = (name: string, dur: number, delay: number, extra?: CSSProperties): CSSProperties => ({ animationName: name, animationDuration: ambientTime(dur), animationDelay: ambientTime(-delay), ...extra });

interface Planet { i: number; x: number; y: number; r: number; ux: number; uy: number; crescent: string; bloom: string; rays: string; rings: { k: number; dash: string; rot: number }[]; dur: number; delay: number; near: boolean }

/** Lit crescent: the part of circle C(r) outside the same circle shifted by e away from the light. */
function crescent(r: number, ux: number, uy: number, e: number) {
  const mx = -ux * e / 2, my = -uy * e / 2, hd = Math.sqrt(r * r - e * e / 4);
  const p1 = [mx - uy * hd, my + ux * hd], p2 = [mx + uy * hd, my - ux * hd];
  return 'M' + r1(p1[0]) + ' ' + r1(p1[1]) + 'A' + r1(r) + ' ' + r1(r) + ' 0 1 0 ' + r1(p2[0]) + ' ' + r1(p2[1]) + 'A' + r1(r) + ' ' + r1(r) + ' 0 0 1 ' + r1(p1[0]) + ' ' + r1(p1[1]) + 'Z';
}

function EclipseScene({ w, h, id, palette }: SceneProps) {
  const geo = useMemo(() => {
    const rand = prng(0xec1195);
    const long = Math.max(w, h), short = Math.min(w, h), landscape = w >= h;
    const n = Math.max(2, Math.min(7, Math.round(long / short * 1.35 + 1.6)));
    const hero = Math.floor(rand() * n);
    const sun = -2.3 + (rand() - 0.5) * 0.4;
    const planets: Planet[] = Array.from({ length: n }, (_, i) => {
      const t = (i + 0.5 + (rand() - 0.5) * 0.35) / n;
      const s = (i % 2 ? 0.7 : 0.3) + (rand() - 0.5) * 0.14;
      const r = short * (i === hero ? 0.3 : 0.11 + rand() * 0.11);
      const x = landscape ? t * w : s * w, y = landscape ? s * h : t * h;
      const a = sun + (rand() - 0.5) * 0.7, ux = Math.cos(a), uy = Math.sin(a);
      let rays = '';
      const nr = Math.round(70 + r * 0.25);
      for (let k = 0; k < nr; k++) {
        const ang = k / nr * Math.PI * 2 + rand() * 0.04, facing = Math.max(0, Math.cos(ang - a));
        const r0 = r * 1.03, r2 = r * (1.08 + rand() * 0.22 + facing * facing * 0.45);
        rays += 'M' + r1(Math.cos(ang) * r0) + ' ' + r1(Math.sin(ang) * r0) + 'L' + r1(Math.cos(ang) * r2) + ' ' + r1(Math.sin(ang) * r2);
      }
      const rings = Array.from({ length: i === hero ? 11 : 6 }, (_, k) => {
        const on = 18 + rand() * 50;
        return { k: 1.1 + k * (i === hero ? 0.075 : 0.1), dash: r1(on) + ' ' + r1(100 - on), rot: rand() * 360 };
      });
      return { i, x, y, r, ux, uy, crescent: crescent(r, ux, uy, r * 0.075), bloom: crescent(r * 1.04, ux, uy, r * 0.32), rays, rings, dur: 26 + rand() * 12, delay: rand() * 30, near: r > short * 0.17 };
    }).sort((a, b) => a.r - b.r);
    const stars = (count: number) => Array.from({ length: count }, () => 'M' + r1(rand() * w) + ' ' + r1(rand() * h) + 'h0').join('');
    const area = w * h;
    const big = planets[planets.length - 1];
    const orbits = Array.from({ length: 18 }, (_, k) => ({ rx: long * (0.42 + k * 0.022), ry: long * (0.42 + k * 0.022) * (0.2 + k * 0.004) }));
    return { planets, starsA: stars(Math.round(Math.min(900, area / 5000))), starsB: stars(Math.round(Math.min(260, area / 16000))), orbits, big, tilt: landscape ? -12 : -62 };
  }, [w, h]);

  const c0 = ink(palette, 0);
  const css = '@keyframes ab-eclipse-orbit-near{from{transform:translate(-56px,26px)}to{transform:translate(56px,-26px)}}'
    + '@keyframes ab-eclipse-orbit-far{from{transform:translate(26px,-13px)}to{transform:translate(-26px,13px)}}'
    + '@keyframes ab-eclipse-corona{from{transform:rotate(-14deg) scale(.97)}to{transform:rotate(14deg) scale(1.04)}}'
    + '@keyframes ab-eclipse-flare{from{opacity:.5}to{opacity:1}}'
    + '@keyframes ab-eclipse-glint{from{stroke-dashoffset:0}to{stroke-dashoffset:-100}}'
    + '@keyframes ab-eclipse-twinkle{from{opacity:.15}to{opacity:.85}}'
    + '@keyframes ab-eclipse-sweep{from{transform:rotate(-4deg)}to{transform:rotate(4deg)}}';
  const { planets, starsA, starsB, orbits, big, tilt } = geo;
  return <>
    <defs>
      <style>{css}</style>
      <radialGradient id={id + '-ground'} cx="32%" cy="22%" r="85%">
        <stop offset="0" style={{ stopColor: mix(c0, 24, 'var(--color-artwork-shade)') }} />
        <stop offset=".5" style={{ stopColor: mix(c0, 10, 'var(--color-artwork-shade)') }} />
        <stop offset="1" style={{ stopColor: mix(c0, 4, 'var(--color-artwork-shade)') }} />
      </radialGradient>
      {planets.map((p) => {
        const c = ink(palette, p.i);
        return [
          <radialGradient key={'h' + p.i} id={id + '-halo' + p.i} cx="50%" cy="50%" r="50%" fx={r1(50 + p.ux * 14) + '%'} fy={r1(50 + p.uy * 14) + '%'}>
            <stop offset=".44" stopOpacity={0} style={{ stopColor: c }} />
            <stop offset=".5" stopOpacity={0.55} style={{ stopColor: mix(c, 55) }} />
            <stop offset=".6" stopOpacity={0.22} style={{ stopColor: c }} />
            <stop offset="1" stopOpacity={0} style={{ stopColor: c }} />
          </radialGradient>,
          <radialGradient key={'d' + p.i} id={id + '-disk' + p.i} cx="50%" cy="50%" r="50%" fx={r1(50 + p.ux * 30) + '%'} fy={r1(50 + p.uy * 30) + '%'}>
            <stop offset="0" style={{ stopColor: mix(c, 26, 'var(--color-artwork-shade)') }} />
            <stop offset=".85" style={{ stopColor: mix(c, 9, 'var(--color-artwork-shade)') }} />
            <stop offset="1" style={{ stopColor: mix(c, 16, 'var(--color-artwork-shade)') }} />
          </radialGradient>,
          <linearGradient key={'c' + p.i} id={id + '-rim' + p.i} gradientUnits="userSpaceOnUse" x1={r1(-p.ux * p.r)} y1={r1(-p.uy * p.r)} x2={r1(p.ux * p.r)} y2={r1(p.uy * p.r)}>
            <stop offset=".1" stopOpacity={0} style={{ stopColor: c }} />
            <stop offset=".62" stopOpacity={0.55} style={{ stopColor: mix(c, 70) }} />
            <stop offset="1" stopOpacity={1} style={{ stopColor: mix(c, 12) }} />
          </linearGradient>,
        ];
      })}
      <radialGradient id={id + '-spark'}>
        <stop offset="0" stopOpacity={1} style={{ stopColor: mix(c0, 6) }} />
        <stop offset=".3" stopOpacity={0.45} style={{ stopColor: mix(c0, 45) }} />
        <stop offset="1" stopOpacity={0} style={{ stopColor: c0 }} />
      </radialGradient>
    </defs>
    <rect width={w} height={h} fill={'url(#' + id + '-ground)'} />
    <path d={starsA} strokeWidth={1.3} strokeLinecap="round" style={{ stroke: mix(c0, 25) }} strokeOpacity={0.45} />
    <path className="ab-motion" d={starsB} strokeWidth={2.1} strokeLinecap="round" style={{ stroke: mix(c0, 12), ...anim('ab-eclipse-twinkle', 16, 5) }} />
    <g transform={'translate(' + r1(big.x) + ' ' + r1(big.y) + ') rotate(' + tilt + ')'} fill="none">
      <g className="ab-motion" style={anim('ab-eclipse-sweep', 36, 11, { transformBox: 'view-box', transformOrigin: '0 0' })}>
        {orbits.map((o, k) => <ellipse key={k} rx={r1(o.rx)} ry={r1(o.ry)} strokeWidth={0.8} style={{ stroke: ink(palette, k) }} strokeOpacity={0.24 - k * 0.009} />)}
        <ellipse className="ab-motion" rx={r1(orbits[4].rx)} ry={r1(orbits[4].ry)} pathLength={100} strokeDasharray="5 95" strokeLinecap="round" strokeWidth={2} style={{ stroke: mix(c0, 20), ...anim('ab-eclipse-glint', 24, 3, { animationDirection: 'normal', animationTimingFunction: 'linear' }) }} />
      </g>
    </g>
    {planets.map((p) => {
      const c = ink(palette, p.i);
      return <g key={p.i} transform={'translate(' + r1(p.x) + ' ' + r1(p.y) + ')'}>
        <g className="ab-motion" style={anim(p.near ? 'ab-eclipse-orbit-near' : 'ab-eclipse-orbit-far', p.dur, p.delay)}>
          <circle r={r1(p.r * 2.1)} fill={'url(#' + id + '-halo' + p.i + ')'} />
          <g className="ab-motion" style={anim('ab-eclipse-corona', p.dur * 0.9, p.delay * 1.3, { transformBox: 'view-box', transformOrigin: '0 0' })}>
            <path d={p.rays} strokeWidth={0.8} strokeLinecap="round" style={{ stroke: mix(c, 55) }} strokeOpacity={0.4} />
            {p.rings.map((g, k) => <circle key={k} r={r1(p.r * g.k)} fill="none" pathLength={100} strokeDasharray={g.dash} transform={'rotate(' + r1(g.rot) + ')'} strokeWidth={0.9} style={{ stroke: ink(palette, p.i + k) }} strokeOpacity={0.42 - k * 0.03} />)}
          </g>
          <circle r={r1(p.r * 1.12)} fill="none" pathLength={100} strokeDasharray="4 96" strokeLinecap="round" strokeWidth={1.8} className="ab-motion" style={{ stroke: mix(c, 15), ...anim('ab-eclipse-glint', 18 + p.i * 3, p.delay, { animationDirection: 'normal', animationTimingFunction: 'linear' }) }} />
          <path className="ab-motion" d={p.bloom} fill={'url(#' + id + '-rim' + p.i + ')'} fillOpacity={0.35} style={anim('ab-eclipse-flare', 15 + p.i * 2, p.delay)} />
          <circle r={r1(p.r)} fill={'url(#' + id + '-disk' + p.i + ')'} />
          <circle r={r1(p.r * 0.985)} fill="none" strokeWidth={1} style={{ stroke: c }} strokeOpacity={0.25} />
          <path d={p.crescent} fill={'url(#' + id + '-rim' + p.i + ')'} />
          <circle cx={r1(p.ux * p.r * 1.005)} cy={r1(p.uy * p.r * 1.005)} r={r1(Math.max(6, p.r * 0.13))} fill={'url(#' + id + '-spark)'} />
        </g>
      </g>;
    })}
  </>;
}
export function AnimatedBackgroundEclipse(props: AnimatedBackgroundSvgProps) {
  return <AnimatedBackgroundSvg {...props} name="eclipse" scene={EclipseScene} />;
}
