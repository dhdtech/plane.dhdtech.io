import { useMemo, type CSSProperties } from 'react';
import { AnimatedBackgroundSvg, ambientTime, ink, type AnimatedBackgroundSvgProps, type SceneProps } from './AnimatedBackgroundSvg';

const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mix = (a: string, pct: number, b: string) => 'color-mix(in oklab, ' + a + ' ' + Math.round(pct) + '%, ' + b + ')';
const KEYFRAMES = '@keyframes ab-mosaic-quarter{0%,32%{transform:rotate(0deg)}68%,100%{transform:rotate(90deg)}}'
  + '@keyframes ab-mosaic-half{0%,32%{transform:rotate(0deg)}68%,100%{transform:rotate(180deg)}}'
  + '@keyframes ab-mosaic-pulse{0%,28%{transform:scale(.58)}72%,100%{transform:scale(1)}}'
  + '@keyframes ab-mosaic-fade{0%,40%{opacity:0}60%,100%{opacity:1}}';

/** Motifs drawn in a unit cell centred on 0,0 with half-size a. */
function motif(kind: number, a: number): string {
  const b = 2 * a;
  switch (kind) {
    case 0: return `M${-a} ${-a}H${a}A${b} ${b} 0 0 1 ${-a} ${a}Z`;
    case 1: return `M${-a} ${a}A${a} ${a} 0 0 1 ${a} ${a}Z`;
    case 2: return `M${-a} ${-a}H${a}L${-a} ${a}Z`;
    case 3: return [0, 1, 2, 3].map((j) => `M${-a} ${-a + j * b / 4}h${b}v${b / 8}h${-b}Z`).join('');
    case 4: return `M${-a} ${a}A${b} ${b} 0 0 1 ${a} ${-a}A${b} ${b} 0 0 1 ${-a} ${a}Z`;
    case 5: return `M${-a} ${-a}h${a}A${a} ${a} 0 0 1 ${-a} 0Z M${a} ${a}h${-a}A${a} ${a} 0 0 1 ${a} 0Z`;
    case 6: return `M${-a} 0A${a} ${a} 0 0 1 ${a} 0Z`;
    default: return `M${-a * 0.7} 0A${a * 0.7} ${a * 0.7} 0 1 0 ${a * 0.7} 0A${a * 0.7} ${a * 0.7} 0 1 0 ${-a * 0.7} 0Z`;
  }
}

interface Tile { x: number; y: number; s: number; bg: number; fg: number; acc: number; kind: number; rot: number; hue: number; anim: string | null; dur: number; delay: number; inner: boolean }

function MosaicScene({ w, h, id, palette }: SceneProps) {
  const tiles = useMemo(() => {
    const rand = rng(1919);
    const s = Math.min(320, Math.max(58, Math.sqrt((w * h) / 132)));
    const cols = Math.ceil(w / s), rows = Math.ceil(h / s);
    const x0 = (w - cols * s) / 2, y0 = (h - rows * s) / 2;
    const taken = new Set<number>();
    const out: Tile[] = [];
    const pick = (x: number, y: number, size: number, big: boolean) => {
      const hue = Math.floor(((x / w) * 1.25 + (y / h) * 0.75 + Math.sin(x / w * 5 + y / h * 3) * 0.18 + 2) * 1.6);
      const bg = Math.floor(rand() * 5);
      let fg = Math.floor(rand() * 5); if (fg === bg) fg = (fg + 2) % 5;
      let acc = Math.floor(rand() * 5); if (acc === fg || acc === bg) acc = (acc + 1) % 5; if (acc === fg || acc === bg) acc = (acc + 1) % 5;
      const kind = big ? [0, 1, 4, 6][Math.floor(rand() * 4)] ?? 0 : Math.floor(rand() * 8);
      const r = rand();
      const anim = r < 0.3 ? (kind === 7 ? 'ab-mosaic-pulse' : kind === 1 || kind === 6 ? 'ab-mosaic-half' : 'ab-mosaic-quarter') : r < 0.38 ? 'ab-mosaic-fade' : null;
      out.push({ x: x + size / 2, y: y + size / 2, s: size, bg, fg, acc, kind, rot: Math.floor(rand() * 4) * 90, hue, anim, dur: 16 + rand() * 18, delay: 0, inner: kind === 7 || (kind === 0 && rand() < 0.5) });
    };
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
      if (rand() < 0.07 && ![r * cols + c, r * cols + c + 1, (r + 1) * cols + c, (r + 1) * cols + c + 1].some((k) => taken.has(k))) {
        [r * cols + c, r * cols + c + 1, (r + 1) * cols + c, (r + 1) * cols + c + 1].forEach((k) => taken.add(k));
        pick(x0 + c * s, y0 + r * s, s * 2, true);
      }
    }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!taken.has(r * cols + c)) pick(x0 + c * s, y0 + r * s, s, false);
    out.forEach((t) => { const hold = [0.05, 0.25, 0.8, 1.0, 1.2, 1.8, 1.95][Math.floor(rand() * 7)] ?? 0; t.delay = -t.dur * hold; });
    return out;
  }, [w, h]);

  const tones = (hue: number) => {
    const p = ink(palette, hue), q = ink(palette, hue + 1);
    return [mix(ink(palette, 0), 7, 'var(--color-artwork-tint)'), mix(p, 32, 'var(--color-artwork-tint)'), p, mix(p, 58, 'var(--color-artwork-shade)'), palette.length > 1 ? q : mix(p, 70, 'var(--color-artwork-tint)')];
  };
  const anim = (t: Tile): CSSProperties => ({ animationName: t.anim ?? undefined, animationDuration: ambientTime(t.dur), animationDelay: ambientTime(t.delay), transformBox: 'view-box', transformOrigin: '0 0' });
  return <>
    <defs><style>{KEYFRAMES}</style></defs>
    <rect width={w} height={h} style={{ fill: mix(ink(palette, 0), 7, 'var(--color-artwork-tint)') }} />
    {tiles.map((t, i) => {
      const tone = tones(t.hue), a = t.s / 2;
      const body = <>
        <path d={motif(t.kind, a)} style={{ fill: tone[t.fg] }} transform={`rotate(${t.rot})`} />
        {t.inner && <path d={motif(t.kind === 7 ? 7 : 0, t.kind === 7 ? a * 0.45 : a * 0.5)} style={{ fill: tone[t.acc] }} transform={`rotate(${t.rot})${t.kind === 7 ? '' : ` translate(${-a * 0.5} ${-a * 0.5})`}`} />}
      </>;
      return <g key={i} transform={`translate(${t.x.toFixed(1)} ${t.y.toFixed(1)})`}>
        {t.bg !== 0 && <rect x={-a} y={-a} width={t.s} height={t.s} style={{ fill: tone[t.bg] }} />}
        {t.anim ? <g className="ab-motion" style={anim(t)}>{body}</g> : body}
      </g>;
    })}
    <g fill="none" style={{ stroke: mix(ink(palette, 0), 7, 'var(--color-artwork-tint)') }} strokeWidth="1.5">
      <path d={tiles.map((t) => `M${(t.x - t.s / 2).toFixed(1)} ${(t.y - t.s / 2).toFixed(1)}h${t.s}v${t.s}h${-t.s}Z`).join('')} />
    </g>
  </>;
}
export function AnimatedBackgroundMosaic(props: AnimatedBackgroundSvgProps) {
  return <AnimatedBackgroundSvg {...props} name="mosaic" scene={MosaicScene} />;
}
