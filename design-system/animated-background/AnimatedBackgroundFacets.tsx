import { useMemo, type CSSProperties } from 'react';
import { AnimatedBackgroundSvg, ambientTime, ink, type AnimatedBackgroundSvgProps, type SceneProps } from './AnimatedBackgroundSvg';

const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mix = (a: string, pct: number, b: string) => 'color-mix(in oklab, ' + a + ' ' + Math.round(pct) + '%, ' + b + ')';
const KEYFRAMES = '@keyframes ab-facets-glint{0%,62%,100%{opacity:0}78%{opacity:.75}}'
  + '@keyframes ab-facets-light{0%{transform:translate(-22%,-14%) scale(.9)}100%{transform:translate(24%,16%) scale(1.15)}}'
  + '@keyframes ab-facets-shade{0%{transform:translate(18%,12%)}100%{transform:translate(-20%,-10%)}}'
  + '@keyframes ab-facets-tilt{0%{opacity:0}100%{opacity:1}}';

/** Smooth height field: a few seeded sine waves give the mesh a believable relief. */
function heightAt(x: number, y: number, waves: readonly number[][]) {
  return waves.reduce((sum, [fx, fy, ph, amp]) => sum + Math.sin(x * fx + y * fy + ph) * amp, 0);
}

function FacetsScene({ w, h, id, palette }: SceneProps) {
  const mesh = useMemo(() => {
    const rand = rng(1979);
    const s = Math.max(58, Math.sqrt((w * h) / 110));
    const cols = Math.ceil(w / s) + 3, rows = Math.ceil(h / (s * 0.866)) + 3;
    const dx = w / (cols - 3), dy = h / (rows - 3);
    const waves = [[2.1, 1.3, 0.4, 0.55], [-1.2, 2.6, 1.9, 0.35], [3.7, -2.2, 0.8, 0.18]];
    const pts: { x: number; y: number; z: number }[][] = [];
    for (let r = 0; r < rows; r++) {
      const row: { x: number; y: number; z: number }[] = [];
      for (let c = 0; c < cols; c++) {
        const x = (c - 1 + (r % 2 ? 0.5 : 0) + (rand() - 0.5) * 0.62) * dx;
        const y = (r - 1 + (rand() - 0.5) * 0.62) * dy;
        row.push({ x, y, z: heightAt(x / Math.max(w, h) * 3, y / Math.max(w, h) * 3, waves) * s * 1.6 + (rand() - 0.5) * s * 0.35 });
      }
      pts.push(row);
    }
    const light = [-0.45, -0.6, 0.66], lightB = [0.55, -0.2, 0.81];
    const tris: { d: string; b: number; b2: number; f: number; cx: number; cy: number }[] = [];
    const shade = (a: { x: number; y: number; z: number }, b: typeof a, c: typeof a) => {
      const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const len = Math.hypot(nx, ny, nz) || 1;
      const dot = (l: number[]) => Math.max(0, (nx * (l[0] ?? 0) + ny * (l[1] ?? 0) + nz * (l[2] ?? 0)) / len);
      const cx = (a.x + b.x + c.x) / 3, cy = (a.y + b.y + c.y) / 3;
      tris.push({ d: 'M' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) + 'L' + b.x.toFixed(1) + ' ' + b.y.toFixed(1) + 'L' + c.x.toFixed(1) + ' ' + c.y.toFixed(1) + 'Z', b: dot(light), b2: dot(lightB), f: Math.min(0.999, Math.max(0, cx / w * 0.62 + cy / h * 0.38)), cx, cy });
    };
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
      const p = pts[r]?.[c], q = pts[r]?.[c + 1], u = pts[r + 1]?.[c], v = pts[r + 1]?.[c + 1];
      if (!p || !q || !u || !v) continue;
      if (r % 2) { shade(p, q, v); shade(p, v, u); } else { shade(p, q, u); shade(q, v, u); }
    }
    const glints = tris.map((t, i) => ({ ...t, i })).filter(() => rand() < 0.09).map((t) => ({ d: t.d, delay: -rand() * 22, dur: 16 + rand() * 12 }));
    return { tris, glints };
  }, [w, h]);

  const n = palette.length;
  const base = (f: number) => {
    if (n < 2) return ink(palette, 0);
    const pos = f * (n - 1), k = Math.floor(pos);
    return mix(ink(palette, k), (1 - (pos - k)) * 100, ink(palette, k + 1));
  };
  const tone = (color: string, b: number) => b > 0.62 ? mix(color, 100 - (b - 0.62) / 0.38 * 62, 'var(--color-artwork-tint)') : mix(color, 100 - (0.62 - b) / 0.62 * 52, 'var(--color-artwork-shade)');
  const anim = (name: string, dur: number, delay: number, extra: CSSProperties = {}): CSSProperties => ({ animationName: name, animationDuration: ambientTime(dur), animationDelay: ambientTime(delay), ...extra });
  const R = Math.max(w, h);
  return <>
    <defs>
      <style>{KEYFRAMES}</style>
      <radialGradient id={id + '-light'}>
        <stop offset="0" style={{ stopColor: mix(ink(palette, 0), 12, 'var(--color-artwork-tint)') }} stopOpacity=".55" />
        <stop offset=".5" style={{ stopColor: mix(ink(palette, 0), 25, 'var(--color-artwork-tint)') }} stopOpacity=".18" />
        <stop offset="1" style={{ stopColor: mix(ink(palette, 0), 25, 'var(--color-artwork-tint)') }} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={id + '-shade'}>
        <stop offset="0" style={{ stopColor: mix(ink(palette, n > 1 ? n - 1 : 0), 45, 'var(--color-artwork-shade)') }} stopOpacity=".42" />
        <stop offset="1" style={{ stopColor: mix(ink(palette, 0), 45, 'var(--color-artwork-shade)') }} stopOpacity="0" />
      </radialGradient>
      <linearGradient id={id + '-vignette'} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: mix(ink(palette, 0), 30, 'var(--color-artwork-tint)') }} stopOpacity=".22" />
        <stop offset=".55" style={{ stopColor: mix(ink(palette, 0), 30, 'var(--color-artwork-tint)') }} stopOpacity="0" />
        <stop offset="1" style={{ stopColor: mix(ink(palette, 0), 40, 'var(--color-artwork-shade)') }} stopOpacity=".28" />
      </linearGradient>
    </defs>
    <g strokeLinejoin="round" strokeWidth="1">
      {mesh.tris.map((t, i) => { const c = tone(base(t.f), 0.18 + t.b * 0.82); return <path key={i} d={t.d} style={{ fill: c, stroke: c }} />; })}
    </g>
    <g className="ab-motion" style={anim('ab-facets-tilt', 26, -9)} strokeLinejoin="round" strokeWidth="1">
      {mesh.tris.filter((_, i) => i % 4 === 0).map((t, i) => { const c = tone(base(t.f), 0.12 + t.b2 * 0.88); return <path key={i} d={t.d} style={{ fill: c, stroke: c }} opacity=".55" />; })}
    </g>
    <g fill="none" style={{ stroke: mix(ink(palette, 0), 18, 'var(--color-artwork-tint)') }} strokeWidth=".6" opacity=".35">
      {mesh.glints.map((g, i) => <path key={i} d={g.d} />)}
    </g>
    <g style={{ fill: mix(ink(palette, 0), 22, 'var(--color-artwork-tint)') }}>
      {mesh.glints.map((g, i) => <path key={i} d={g.d} className="ab-motion" style={anim('ab-facets-glint', g.dur, g.delay, { animationDirection: 'normal', animationTimingFunction: 'linear' })} />)}
    </g>
    <ellipse cx={w * 0.38} cy={h * 0.32} rx={R * 0.55} ry={R * 0.4} fill={'url(#' + id + '-light)'} className="ab-motion" style={anim('ab-facets-light', 34, -12, { transformBox: 'fill-box' })} />
    <ellipse cx={w * 0.7} cy={h * 0.78} rx={R * 0.5} ry={R * 0.38} fill={'url(#' + id + '-shade)'} className="ab-motion" style={anim('ab-facets-shade', 38, -20, { transformBox: 'fill-box' })} />
    <rect width={w} height={h} fill={'url(#' + id + '-vignette)'} />
  </>;
}
export function AnimatedBackgroundFacets(props: AnimatedBackgroundSvgProps) {
  return <AnimatedBackgroundSvg {...props} name="facets" scene={FacetsScene} />;
}
