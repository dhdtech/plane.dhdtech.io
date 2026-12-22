import { useMemo, type CSSProperties } from 'react';
import { AnimatedBackgroundSvg, ambientTime, ink, type AnimatedBackgroundSvgProps, type SceneProps } from './AnimatedBackgroundSvg';

const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mix = (a: string, pct: number, b: string) => 'color-mix(in oklab, ' + a + ' ' + Math.round(pct) + '%, ' + b + ')';
const f = (n: number) => n.toFixed(1);
const KEYFRAMES = '@keyframes ab-orbit-spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}'
  + '@keyframes ab-orbit-twinkle{0%{opacity:.15}100%{opacity:.9}}'
  + '@keyframes ab-orbit-neb-a{from{transform:translate(-30%,-22%) scale(1)}to{transform:translate(32%,24%) scale(1.22)}}'
  + '@keyframes ab-orbit-neb-b{from{transform:translate(28%,20%) scale(1.2)}to{transform:translate(-28%,-20%) scale(.92)}}'
  + '@keyframes ab-orbit-neb-c{from{transform:translate(-26%,28%) scale(.92)}to{transform:translate(26%,-28%) scale(1.2)}}';
/** Isometric foreshortening shared by every orbital plane. */
const K = 0.42;

function OrbitScene({ w, h, id, palette }: SceneProps) {
  const sky = useMemo(() => {
    const rand = rng(1957);
    const C = Math.min(840, Math.max(250, Math.sqrt((w * h) / 11)));
    const rowH = C * 0.8, cols = Math.ceil(w / C) + 1, rows = Math.ceil(h / rowH) + 1;
    const ox = (w - (cols - 1) * C) / 2, oy = (h - (rows - 1) * rowH) / 2;
    const systems: { x: number; y: number; R: number; i: number; tracks: { rx: number; tilt: number; dur: number; delay: number; sat: number }[]; ringDur: number; ringDelay: number }[] = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = ox + (c + (r % 2 ? 0.5 : 0) - 0.25) * C + (rand() - 0.5) * C * 0.3, y = oy + r * rowH + (rand() - 0.5) * rowH * 0.3;
      const R = C * (0.3 + rand() * 0.17);
      if (x < -R * 1.4 || x > w + R * 1.4 || y < -R * 1.4 || y > h + R * 1.4) { rand(); continue; }
      const m = 2 + (rand() < 0.22 ? 1 : 0), base = -22 + (rand() - 0.5) * 16;
      systems.push({
        x, y, R, i: systems.length, ringDur: 18 + rand() * 4, ringDelay: -rand() * 40,
        tracks: Array.from({ length: m }, (_, j) => ({ rx: R * (0.62 + j * 0.34), tilt: base + (j % 2 ? 38 : 0) + (rand() - 0.5) * 10, dur: 8 + j * 4 + rand() * 4, delay: -rand() * 40, sat: Math.min(6.5, Math.max(2.8, R * (0.035 + rand() * 0.02))) })),
      });
    }
    const dots = (n: number) => Array.from({ length: n }, () => `M${f(rand() * w)} ${f(rand() * h)}h.01`).join('');
    const count = Math.round(Math.min(650, Math.max(70, (w * h) / 9000)));
    const veils = [
      { cx: w * 0.28, cy: h * 0.34, rx: w * 0.52, ry: h * 0.58, dur: 12, delay: 0 },
      { cx: w * 0.76, cy: h * 0.66, rx: w * 0.5, ry: h * 0.54, dur: 14, delay: -4 },
      { cx: w * 0.55, cy: h * 0.16, rx: w * 0.46, ry: h * 0.48, dur: 12.5, delay: -8 },
      { cx: w * 0.48, cy: h * 0.84, rx: w * 0.48, ry: h * 0.52, dur: 15, delay: -2 },
      { cx: w * 0.15, cy: h * 0.7, rx: w * 0.42, ry: h * 0.46, dur: 13, delay: -6 },
    ];
    return { systems, stars: dots(count), twinkle: dots(Math.round(count / 4)), veils };
  }, [w, h]);

  const n = Math.min(palette.length, 4);
  const p0 = ink(palette, 0);
  const spin = (dur: number, delay: number, reverse = false): CSSProperties => ({ animationName: 'ab-orbit-spin', animationDuration: ambientTime(dur), animationDelay: ambientTime(delay), animationDirection: reverse ? 'reverse' : 'normal', animationTimingFunction: 'linear', transformBox: 'view-box', transformOrigin: '0 0' });
  const neb = (name: string, dur: number, delay: number): CSSProperties => ({ animationName: name, animationDuration: ambientTime(dur), animationDelay: ambientTime(delay), animationTimingFunction: 'ease-in-out', transformBox: 'fill-box', transformOrigin: 'center' });
  return <>
    <defs>
      <style>{KEYFRAMES}</style>
      <radialGradient id={id + '-ground'} cx=".5" cy=".45" r=".75">
        <stop offset="0" style={{ stopColor: mix(p0, 30, 'var(--color-artwork-shade)') }} />
        <stop offset="1" style={{ stopColor: mix(p0, 8, 'var(--color-artwork-shade)') }} />
      </radialGradient>
      {sky.veils.map((v, k) => <radialGradient key={'v' + k} id={id + '-veil' + k}>
        <stop offset="0" style={{ stopColor: mix(ink(palette, k), 58, 'var(--color-artwork-tint)') }} stopOpacity=".72" />
        <stop offset=".42" style={{ stopColor: mix(ink(palette, k), 16, 'var(--color-artwork-tint)') }} stopOpacity=".42" />
        <stop offset="1" style={{ stopColor: mix(ink(palette, k), 16, 'var(--color-artwork-tint)') }} stopOpacity="0" />
      </radialGradient>)}
      {Array.from({ length: n }, (_, k) => <radialGradient key={'h' + k} id={id + '-halo' + k}>
        <stop offset="0" style={{ stopColor: mix(ink(palette, k), 60, 'var(--color-artwork-tint)') }} stopOpacity=".55" />
        <stop offset=".35" style={{ stopColor: ink(palette, k) }} stopOpacity=".2" />
        <stop offset="1" style={{ stopColor: ink(palette, k) }} stopOpacity="0" />
      </radialGradient>)}
      {Array.from({ length: n }, (_, k) => <linearGradient key={'t' + k} id={id + '-trail' + k} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" style={{ stopColor: ink(palette, k) }} stopOpacity="0" />
        <stop offset="1" style={{ stopColor: mix(ink(palette, k), 55, 'var(--color-artwork-tint)') }} stopOpacity=".95" />
      </linearGradient>)}
    </defs>
    <rect width={w} height={h} fill={'url(#' + id + '-ground)'} />
    {sky.veils.map((v, k) => <ellipse key={'v' + k} cx={f(v.cx)} cy={f(v.cy)} rx={f(v.rx)} ry={f(v.ry)} fill={'url(#' + id + '-veil' + k + ')'} className="ab-motion" style={neb('ab-orbit-neb-' + ['a', 'b', 'c'][k % 3], v.dur, v.delay)} />)}
    <path d={sky.stars} fill="none" style={{ stroke: mix(p0, 30, 'var(--color-artwork-tint)') }} strokeWidth="1.6" strokeLinecap="round" opacity=".6" />
    <path d={sky.twinkle} fill="none" style={{ stroke: mix(p0, 15, 'var(--color-artwork-tint)'), animationName: 'ab-orbit-twinkle', animationDuration: ambientTime(18), animationDelay: ambientTime(-7) }} className="ab-motion" strokeWidth="2.2" strokeLinecap="round" />
    {sky.systems.map((s) => {
      const k = s.i % n, c = ink(palette, s.i);
      return <g key={s.i} transform={`translate(${f(s.x)} ${f(s.y)})`}>
        <circle r={s.R * 0.9} fill={'url(#' + id + '-halo' + k + ')'} />
        <circle r={s.R * 1.32} fill="none" style={{ stroke: mix(c, 55, 'var(--color-artwork-tint)'), ...spin(s.ringDur, s.ringDelay) }} className="ab-motion" strokeWidth="1" strokeDasharray="2 7" opacity=".6" />
        <circle r={s.R * 1.55} fill="none" style={{ stroke: c, ...spin(s.ringDur + 3, s.ringDelay, true) }} className="ab-motion" strokeWidth="1.4" strokeDasharray={f(s.R * 0.5) + ' ' + f(s.R * 0.16)} opacity=".32" />
        {s.tracks.map((t, j) => <ellipse key={'e' + j} rx={t.rx} ry={t.rx * K} transform={`rotate(${f(t.tilt)})`} style={{ stroke: mix(c, 70, 'var(--color-artwork-tint)'), fill: 'none' }} strokeWidth="1.1" strokeOpacity=".55" />)}
        <circle r={s.R * 0.17} fill="none" style={{ stroke: mix(c, 40, 'var(--color-artwork-tint)') }} strokeWidth="1.2" opacity=".6" />
        <circle r={s.R * 0.085} style={{ fill: mix(c, 45, 'var(--color-artwork-tint)') }} />
        {s.tracks.map((t, j) => <g key={'s' + j} transform={`rotate(${f(t.tilt)}) scale(1 ${K})`}>
          <g className="ab-motion" style={spin(t.dur, t.delay)}>
            <path d={`M${f(t.rx * Math.cos(-0.95))} ${f(t.rx * Math.sin(-0.95))}A${f(t.rx)} ${f(t.rx)} 0 0 1 ${f(t.rx)} 0`} fill="none" stroke={'url(#' + id + '-trail' + ((s.i + j) % n) + ')'} strokeWidth="2.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            <g transform={`translate(${f(t.rx)} 0)`}>
              <g className="ab-motion" style={spin(t.dur, t.delay, true)}>
                <circle r={t.sat} transform={`scale(1 ${f(1 / K)})`} style={{ fill: mix(ink(palette, s.i + j + 1), 35, 'var(--color-artwork-tint)') }} />
              </g>
            </g>
          </g>
        </g>)}
      </g>;
    })}
  </>;
}
export function AnimatedBackgroundOrbit(props: AnimatedBackgroundSvgProps) {
  return <AnimatedBackgroundSvg {...props} name="orbit" scene={OrbitScene} />;
}
