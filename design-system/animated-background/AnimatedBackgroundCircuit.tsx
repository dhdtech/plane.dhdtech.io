import { useMemo, type CSSProperties } from 'react';
import { AnimatedBackgroundSvg, ambientTime, ink, type AnimatedBackgroundSvgProps, type SceneProps } from './AnimatedBackgroundSvg';

const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mix = (a: string, pct: number, b: string) => 'color-mix(in oklab, ' + a + ' ' + Math.round(pct) + '%, ' + b + ')';
const f = (n: number) => n.toFixed(1);
const KEYFRAMES = '@keyframes ab-circuit-pulse{from{stroke-dashoffset:0}to{stroke-dashoffset:-200}}'
  + '@keyframes ab-circuit-led{0%,45%{opacity:.15}55%,100%{opacity:1}}';
const G = 12;
type Pt = { x: number; y: number };

/** Mitered parallel offset of a polyline — keeps bus traces evenly spaced through 45° bends. */
function offset(pts: Pt[], d: number): Pt[] {
  const nrm = (a: Pt, b: Pt) => { const l = Math.hypot(b.x - a.x, b.y - a.y) || 1; return { x: -(b.y - a.y) / l, y: (b.x - a.x) / l }; };
  return pts.map((p, i) => {
    const a = pts[i - 1], b = pts[i + 1];
    const n1 = a ? nrm(a, p) : null, n2 = b ? nrm(p, b) : null;
    const n = n1 && n2 ? { x: n1.x + n2.x, y: n1.y + n2.y } : (n1 ?? n2 ?? { x: 0, y: 0 });
    const l = Math.hypot(n.x, n.y) || 1, u = { x: n.x / l, y: n.y / l };
    const ref = n1 ?? n2 ?? u;
    const m = d / Math.max(0.5, u.x * ref.x + u.y * ref.y);
    return { x: p.x + u.x * m, y: p.y + u.y * m };
  });
}
const ring = (p: Pt, r: number) => `M${f(p.x - r)} ${f(p.y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

function CircuitScene({ w, h, id, palette }: SceneProps) {
  const board = useMemo(() => {
    const rand = rng(1947);
    const area = w * h;
    const snap = (v: number) => Math.round(v / G) * G;
    const scale = Math.min(2.6, Math.max(1, Math.sqrt(area) / 1100));
    const chips = Array.from({ length: Math.round(Math.min(16, Math.max(2, area / 380000))) }, (_, i) => {
      const cw = Math.round((6 + rand() * 7) * scale) * G, ch = Math.round((5 + rand() * 5) * scale) * G;
      return { i, x: snap(rand() * (w - cw * 0.5) - cw * 0.25), y: snap(rand() * (h - ch * 0.5) - ch * 0.25), w: cw, h: ch, pulse: 14 + rand() * 10, delay: -rand() * 30 };
    });
    const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    const buses = Array.from({ length: Math.round(Math.min(96, Math.max(12, area / 30000))) }, (_, i) => {
      const n = 2 + Math.floor(rand() * (4 + scale * 1.5));
      const chip = i < chips.length * 3 ? chips[i % chips.length] : undefined;
      let di = Math.floor(rand() * 4), x: number, y: number;
      if (chip) {
        const [ddx, ddy] = dirs[di] ?? [1, 0];
        x = chip.x + chip.w / 2 + (ddx * (chip.w / 2 + G)); y = chip.y + chip.h / 2 + (ddy * (chip.h / 2 + G));
        y = ddx ? snap(chip.y + chip.h / 2) + G / 2 * (n % 2 ? 0 : 1) : y; x = ddy ? snap(chip.x + chip.w / 2) + G / 2 * (n % 2 ? 0 : 1) : x;
      } else { x = snap(rand() * w); y = snap(rand() * h); }
      const pts: Pt[] = [{ x, y }];
      let ang = di * 90;
      const legs = 3 + Math.floor(rand() * 3);
      for (let k = 0; k < legs; k++) {
        const diag = k % 2 === 1;
        const len = Math.round((diag ? 2 + rand() * 6 : 5 + rand() * 16) * scale) * G * (diag ? Math.SQRT2 : 1);
        const rad = ang * Math.PI / 180;
        x += Math.cos(rad) * len; y += Math.sin(rad) * len;
        pts.push({ x, y });
        ang += (rand() < 0.5 ? -45 : 45);
        if (!diag && k > 0 && rand() < 0.3) ang = Math.round(ang / 90) * 90;
      }
      const traces = Array.from({ length: n }, (_, k) => offset(pts, (k - (n - 1) / 2) * G));
      return {
        i, traces, wide: rand() < 0.2,
        d: traces.map((t) => 'M' + t.map((p) => f(p.x) + ' ' + f(p.y)).join('L')).join(''),
        vias: traces.map((t) => t[t.length - 1]).filter((p): p is Pt => !!p),
        pads: chip ? [] : traces.map((t) => t[0]).filter((p): p is Pt => !!p),
        pulses: traces.map((t, k) => ({ k, d: 'M' + t.map((p) => f(p.x) + ' ' + f(p.y)).join('L'), dur: 14 + rand() * 14, delay: -rand() * 40 })).filter(() => rand() < 0.42),
      };
    });
    const pours = Array.from({ length: Math.round(Math.min(6, Math.max(2, area / 1100000))) }, () => {
      const pw = snap((0.12 + rand() * 0.18) * Math.max(w, 700)), ph = snap((0.18 + rand() * 0.25) * Math.max(h, 600));
      return { x: snap(rand() * w - pw / 2), y: snap(rand() * h - ph / 2), w: pw, h: ph, c: snap(Math.min(pw, ph) * 0.25) };
    });
    return { chips, buses, pours };
  }, [w, h]);

  const p0 = ink(palette, 0);
  const anim = (name: string, dur: number, delay: number, extra: CSSProperties = {}): CSSProperties => ({ animationName: name, animationDuration: ambientTime(dur), animationDelay: ambientTime(delay), ...extra });
  return <>
    <defs>
      <style>{KEYFRAMES}</style>
      <radialGradient id={id + '-glow'} cx=".5" cy=".42" r=".7">
        <stop offset="0" style={{ stopColor: mix(p0, 34, 'var(--color-artwork-shade)') }} />
        <stop offset="1" style={{ stopColor: mix(p0, 10, 'var(--color-artwork-shade)') }} />
      </radialGradient>
      <pattern id={id + '-dots'} width={G * 2} height={G * 2} patternUnits="userSpaceOnUse">
        <circle cx={G} cy={G} r=".9" style={{ fill: mix(p0, 42, 'var(--color-artwork-shade)') }} />
      </pattern>
      <filter id={id + '-bloom'} x="-10%" y="-10%" width="120%" height="120%">
        <feGaussianBlur stdDeviation="3" result="b" />
        <feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
    </defs>
    <rect width={w} height={h} fill={'url(#' + id + '-glow)'} />
    <rect width={w} height={h} fill={'url(#' + id + '-dots)'} />
    <g style={{ fill: mix(p0, 22, 'var(--color-artwork-shade)'), stroke: mix(p0, 36, 'var(--color-artwork-shade)') }} strokeWidth="1">
      {board.pours.map((p, i) => <path key={i} d={`M${p.x + p.c} ${p.y}H${p.x + p.w}V${p.y + p.h - p.c}L${p.x + p.w - p.c} ${p.y + p.h}H${p.x}V${p.y + p.c}Z`} />)}
    </g>
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      {board.buses.map((b) => <path key={b.i} d={b.d} style={{ stroke: mix(ink(palette, b.i), 58, 'var(--color-artwork-shade)') }} strokeWidth={b.wide ? 3.4 : 2} />)}
    </g>
    {board.buses.map((b) => {
      const k = ink(palette, b.i);
      return <g key={b.i}>
        <path d={b.vias.map((p) => ring(p, 3.6)).join('')} style={{ fill: mix(p0, 12, 'var(--color-artwork-shade)'), stroke: mix(k, 66, 'var(--color-artwork-shade)') }} strokeWidth="1.8" />
        {b.pads.length > 0 && <path d={b.pads.map((p) => `M${f(p.x - 3.5)} ${f(p.y - 3.5)}h7v7h-7Z`).join('')} style={{ fill: mix(k, 56, 'var(--color-artwork-shade)') }} />}
      </g>;
    })}
    <g filter={'url(#' + id + '-bloom)'} fill="none" strokeLinecap="round">
      {board.buses.flatMap((b) => b.pulses.map((p) => <path key={b.i + '-' + p.k} d={p.d} pathLength={100} strokeDasharray="9 191" strokeWidth={b.wide ? 3 : 2.2} className="ab-motion" style={{ stroke: mix(ink(palette, b.i), 55, 'var(--color-artwork-tint)'), ...anim('ab-circuit-pulse', p.dur, p.delay, { animationDirection: 'normal', animationTimingFunction: 'linear' }) }} />))}
    </g>
    {board.chips.map((c) => {
      const k = ink(palette, c.i);
      const pins: string[] = [];
      for (let x = c.x + G; x < c.x + c.w - 1; x += G) pins.push(`M${x} ${c.y - 6}v6M${x} ${c.y + c.h}v6`);
      for (let y = c.y + G; y < c.y + c.h - 1; y += G) pins.push(`M${c.x - 6} ${y}h6M${c.x + c.w} ${y}h6`);
      return <g key={c.i}>
        <path d={pins.join('')} style={{ stroke: mix(k, 40, 'var(--color-artwork-tint)') }} strokeWidth="2.4" opacity=".75" />
        <rect x={c.x} y={c.y} width={c.w} height={c.h} rx="4" style={{ fill: mix(k, 16, 'var(--color-artwork-shade)'), stroke: mix(k, 45, 'var(--color-artwork-shade)') }} strokeWidth="1.4" />
        <path d={`M${c.x + 12} ${c.y + c.h - 18}h${c.w * 0.45}M${c.x + 12} ${c.y + c.h - 11}h${c.w * 0.28}`} style={{ stroke: mix(k, 40, 'var(--color-artwork-shade)') }} strokeWidth="2.2" strokeLinecap="round" />
        <circle cx={c.x + c.w - 14} cy={c.y + 14} r="4" className="ab-motion" style={{ fill: mix(k, 50, 'var(--color-artwork-tint)'), ...anim('ab-circuit-led', c.pulse, c.delay) }} />
      </g>;
    })}
  </>;
}
export function AnimatedBackgroundCircuit(props: AnimatedBackgroundSvgProps) {
  return <AnimatedBackgroundSvg {...props} name="circuit" scene={CircuitScene} />;
}
