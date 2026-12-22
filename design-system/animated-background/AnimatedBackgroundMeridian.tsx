import { useMemo } from 'react';
import { AnimatedBackgroundSvg, ambientTime, ink, type AnimatedBackgroundSvgProps, type SceneProps } from './AnimatedBackgroundSvg';

const r1 = (n: number) => Math.round(n * 10) / 10;
const mix = (c: string, p: number, to: string) => 'color-mix(in oklab, ' + c + ' ' + p + '%, ' + to + ')';

const CSS = `
@keyframes ab-meridian-spin { from { transform: scaleX(1); } to { transform: scaleX(-1); } }
@keyframes ab-meridian-sway { from { transform: rotate(-3.5deg) translate(-1.6%, 1%); } to { transform: rotate(3.5deg) translate(1.6%, -1%); } }
@keyframes ab-meridian-glint { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -1000; } }
@keyframes ab-meridian-pulse { from { opacity: .6; transform: scale(.97); } to { opacity: 1; transform: scale(1.03); } }
`;

function MeridianScene({ w, h, id, palette }: SceneProps) {
  const g = useMemo(() => {
    const cx = w * .54, cy = h * .5;
    const R = Math.min(Math.max(Math.sqrt(w * h) * .36, Math.min(w, h) * .42), Math.min(w, h) * .5);
    const tilt = w >= h ? -17 : -62;
    const along = Math.hypot(w, h) * .62;
    const M = Math.max(14, Math.min(46, Math.round(along / R * 9)));
    const field: { d: string; t: number; side: number }[] = [];
    for (const side of [1, -1]) for (let j = 1; j <= M; j++) {
      const t = j / M;
      const k = R * (1 + (along / R - .7) * Math.pow(t, 1.45)) / .75;
      const e = R * (.02 + .9 * t * t);
      field.push({ side, t, d: 'M' + r1(cx) + ' ' + r1(cy - R) + 'C' + r1(cx + side * k) + ' ' + r1(cy - R - e) + ' ' + r1(cx + side * k) + ' ' + r1(cy + R + e) + ' ' + r1(cx) + ' ' + r1(cy + R) });
    }
    return { cx, cy, R, tilt, field, M };
  }, [w, h]);
  const { cx, cy, R, tilt, field, M } = g;
  const N = 26, spin = 36;
  const u = (s: string) => 'url(#' + id + '-' + s + ')';
  const lats = [-70, -52, -34, -17, 0, 17, 34, 52, 70];
  const glints = field.filter((_, i) => i % Math.max(3, Math.round(M / 4)) === 2);
  return <>
    <style>{CSS}</style>
    <defs>
      <radialGradient id={id + '-ground'} gradientUnits="userSpaceOnUse" cx={cx} cy={cy} r={Math.hypot(w, h) * .62}>
        <stop offset="0" stopOpacity=".3" style={{ stopColor: mix(ink(palette, 0), 70, 'var(--color-artwork-tint)') }} />
        <stop offset=".35" stopOpacity=".12" style={{ stopColor: ink(palette, 1) }} />
        <stop offset="1" stopOpacity=".02" style={{ stopColor: mix(ink(palette, 2), 60, 'var(--color-artwork-shade)') }} />
      </radialGradient>
      <radialGradient id={id + '-body'} gradientUnits="userSpaceOnUse" cx={cx - R * .35} cy={cy - R * .4} r={R * 1.45}>
        <stop offset="0" stopOpacity=".34" style={{ stopColor: mix(ink(palette, 0), 45, 'var(--color-artwork-tint)') }} />
        <stop offset=".55" stopOpacity=".08" style={{ stopColor: ink(palette, 0) }} />
        <stop offset=".72" stopOpacity=".26" style={{ stopColor: mix(ink(palette, 2), 70, 'var(--color-artwork-shade)') }} />
      </radialGradient>
      <linearGradient id={id + '-thread'} gradientUnits="userSpaceOnUse" x1="0" y1={cy - R} x2="0" y2={cy + R}>
        <stop offset="0" stopOpacity=".05" style={{ stopColor: ink(palette, 0) }} />
        <stop offset=".3" stopOpacity=".7" style={{ stopColor: mix(ink(palette, 0), 55, 'var(--color-artwork-tint)') }} />
        <stop offset=".55" stopOpacity="1" style={{ stopColor: mix(ink(palette, 1), 75, 'var(--color-artwork-tint)') }} />
        <stop offset="1" stopOpacity=".05" style={{ stopColor: ink(palette, 2) }} />
      </linearGradient>
      <linearGradient id={id + '-field'} gradientUnits="userSpaceOnUse" x1="0" y1={cy - R * 2} x2="0" y2={cy + R * 2}>
        <stop offset="0" stopOpacity="0" style={{ stopColor: ink(palette, 1) }} />
        <stop offset=".3" stopOpacity=".75" style={{ stopColor: ink(palette, 1) }} />
        <stop offset=".5" stopOpacity=".9" style={{ stopColor: mix(ink(palette, 0), 70, 'var(--color-artwork-tint)') }} />
        <stop offset=".7" stopOpacity=".75" style={{ stopColor: ink(palette, 2) }} />
        <stop offset="1" stopOpacity="0" style={{ stopColor: ink(palette, 2) }} />
      </linearGradient>
      <filter id={id + '-glow'} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={r1(Math.max(2, R * .012))} /></filter>
    </defs>
    <rect width={w} height={h} fill={u('ground')} />
    <g transform={'rotate(' + tilt + ' ' + r1(cx) + ' ' + r1(cy) + ')'}>
      <g className="ab-motion" style={{ animationName: 'ab-meridian-sway', animationDuration: ambientTime(32), animationDelay: ambientTime(-9) }}>
        <g fill="none" stroke={u('field')} strokeLinecap="round">
          {field.map((f, i) => <path key={i} d={f.d} strokeWidth={i % 5 === 0 ? 1.4 : .85} opacity={r1((.85 - f.t * .35) * 100) / 100} />)}
        </g>
        <circle cx={cx} cy={cy} r={R} fill={u('body')} />
        <g fill="none" strokeWidth=".6" opacity=".3" style={{ stroke: mix(ink(palette, 0), 40, 'var(--color-artwork-tint)') }}>
          {lats.map((a) => { const c = Math.cos(a * Math.PI / 180); return <ellipse key={a} cx={cx} cy={r1(cy + R * Math.sin(a * Math.PI / 180))} rx={r1(R * c)} ry={r1(R * c * .07)} />; })}
        </g>
        <g fill="none" stroke={u('thread')}>
          {Array.from({ length: N }, (_, i) => <ellipse key={i} className="ab-motion" cx={cx} cy={cy} rx={R} ry={R} vectorEffect="non-scaling-stroke" strokeWidth={i % 4 === 0 ? 1.4 : .75} opacity={i % 4 === 0 ? .9 : .6} style={{ animationName: 'ab-meridian-spin', animationDuration: ambientTime(spin), animationDelay: ambientTime(-i / N * spin * 2) }} />)}
        </g>
        <g filter={u('glow')}>
          <circle className="ab-motion" cx={cx} cy={cy} r={R} fill="none" strokeWidth={R * .02} opacity=".7" style={{ stroke: mix(ink(palette, 0), 55, 'var(--color-artwork-tint)'), animationName: 'ab-meridian-pulse', animationDuration: ambientTime(18), animationDelay: ambientTime(-5) }} />
        </g>
        {glints.map((f, i) => <path key={i} className="ab-motion" d={f.d} pathLength={1000} fill="none" strokeWidth="6" strokeLinecap="round" strokeDasharray="40 960" opacity=".35" style={{ stroke: mix(ink(palette, i), 40, 'var(--color-artwork-tint)'), animationName: 'ab-meridian-glint', animationDuration: ambientTime(20 + i % 4 * 4), animationDelay: ambientTime(-i * 5.3), animationTimingFunction: 'linear', animationDirection: 'normal' }} />)}
        <circle cx={cx} cy={cy} r={R} fill="none" strokeWidth="1.4" opacity=".8" style={{ stroke: mix(ink(palette, 0), 45, 'var(--color-artwork-tint)') }} />
        {glints.map((f, i) => <path key={i} className="ab-motion" d={f.d} pathLength={1000} fill="none" strokeWidth="1.4" strokeLinecap="round" strokeDasharray="40 960" style={{ stroke: mix(ink(palette, i), 15, 'var(--color-artwork-tint)'), animationName: 'ab-meridian-glint', animationDuration: ambientTime(20 + i % 4 * 4), animationDelay: ambientTime(-i * 5.3), animationTimingFunction: 'linear', animationDirection: 'normal' }} />)}
      </g>
    </g>
  </>;
}
export function AnimatedBackgroundMeridian(props: AnimatedBackgroundSvgProps) {
  return <AnimatedBackgroundSvg {...props} name="meridian" scene={MeridianScene} />;
}
