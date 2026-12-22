/** Page transition component with curtain, iris, train, dive and randomized patterns. */
import {
  forwardRef,
  isValidElement,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';

/** The four patterns, plus `randomize`. A pattern is chosen at NAVIGATION time, never at build time. */
export type PageTransitionPattern = 'curtain' | 'iris' | 'train' | 'dive' | 'randomize';
export type PageTransitionStep = 'pre' | 'cover' | 'reveal';

export interface PageTransitionProps extends HTMLAttributes<HTMLDivElement> {
  pattern: PageTransitionPattern;
  duration?: number;
  children?: ReactNode;
}

const PATTERNS = ['curtain', 'iris', 'train', 'dive'] as const;
type ResolvedPattern = (typeof PATTERNS)[number];
/**
 * Narrow a value to a resolved transition pattern.
 *
 * @param v - Candidate pattern value.
 * @returns True when the value is a concrete pattern.
 */
const isPattern = (v: unknown): v is ResolvedPattern => (PATTERNS as readonly unknown[]).includes(v);

/** contract.json: duration is clamped to 1200-2000 ms, never rejected. */
const MIN_MS = 1200;
const MAX_MS = 2000;
/**
 * Clamp the requested duration into the contract range, defaulting to 1600 ms.
 *
 * @param value - Requested duration in milliseconds.
 * @returns The clamped duration in milliseconds.
 */
const clampDuration = (value: number | undefined): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(MAX_MS, Math.max(MIN_MS, value)) : 1600;

/** `randomize` is seeded, so a run is reproducible: two consecutive navigations never play the same pattern. */
const SEED = 0x5f3a91c7;
let rng = SEED;
/**
 * Advance the seeded generator and return the next unit value.
 *
 * @returns A pseudo-random number in [0, 1).
 */
const nextUnit = (): number => {
  rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
  return rng / 4294967296;
};
/**
 * Pick the next pattern, never repeating the previous one.
 *
 * @param previous - Previously played pattern or null.
 * @returns The chosen pattern.
 */
const pickPattern = (previous: ResolvedPattern | null): ResolvedPattern => {
  const pool = previous === null ? PATTERNS : PATTERNS.filter((p) => p !== previous);
  const at = Math.min(pool.length - 1, Math.floor(nextUnit() * pool.length));
  return pool[at] as ResolvedPattern;
};

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * Reduced motion, read from the platform and re-read on every change — never a prop.
 *
 * @returns True when the platform requests reduced motion.
 */
function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const mql = matchMedia(REDUCED_QUERY);
    setReduced(mql.matches);
    const onChange = () => setReduced(matchMedia(REDUCED_QUERY).matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

/**
 * A navigation signal. The wrapped content's route key is its React `key`; a platform navigation
 * (back/forward, a hash route) is the second, keyless form of the same signal. The library registers
 * no route and owns no router — it only observes what the consumer's router has already changed.
 *
 * @returns A monotonically increasing navigation sequence number.
 */
function useNavigationSeq(): number {
  const [seq, setSeq] = useState(0);
  useEffect(() => {
    const bump = () => setSeq((n) => n + 1);
    window.addEventListener('popstate', bump);
    window.addEventListener('hashchange', bump);
    return () => {
      window.removeEventListener('popstate', bump);
      window.removeEventListener('hashchange', bump);
    };
  }, []);
  return seq;
}

/**
 * Read the route key from the wrapped child element.
 *
 * @param children - Wrapped route content.
 * @returns The child's React key as a string, or an empty string.
 */
const routeKeyOf = (children: ReactNode): string =>
  isValidElement(children) && children.key !== null && children.key !== undefined ? String(children.key) : '';

interface Play {
  step: PageTransitionStep;
  outgoing: ReactNode;
  pattern: ResolvedPattern;
  origin: { x: number; y: number };
}

const ROOT =
  'group relative isolate block w-full min-h-[var(--page-transition-stage-min-h,60svh)] overflow-hidden rounded-md border-[length:var(--border-width-hairline)] border-border-default ' +
  'bg-surface-default [perspective:var(--page-transition-perspective,1200px)]';

const PAGE = 'motion-safe:transition-[transform,opacity] motion-safe:duration-[var(--pt-half)] motion-safe:ease-[var(--easing-standard)] motion-reduce:transition-none';

/**
 * The pages travel; every other pattern stacks them in one cell and moves the overlay instead.
 *
 * @param p - Resolved pattern.
 * @returns True when pages travel along the track.
 */
const travels = (p: ResolvedPattern): boolean => p === 'train';

export const PageTransition = forwardRef<HTMLDivElement, PageTransitionProps>(function PageTransition(
  { pattern, duration, children, className, onPointerDown, ...rest },
  ref,
) {
  const reduced = useReducedMotion();
  const nav = useNavigationSeq();
  const total = clampDuration(duration);
  const stamp = `${routeKeyOf(children)}|${nav}`;

  const [play, setPlay] = useState<Play | null>(null);
  const last = useRef<{ stamp: string; node: ReactNode }>({ stamp, node: children });
  const lastPattern = useRef<ResolvedPattern | null>(null);
  const origin = useRef({ x: 0.5, y: 0.5 });

  // Navigation is detected after render; the outgoing node is the one rendered last.
  useLayoutEffect(() => {
    if (last.current.stamp === stamp) {
      last.current.node = children;
      return;
    }
    const outgoing = last.current.node;
    last.current = { stamp, node: children };
    if (reduced || outgoing === null || outgoing === undefined) return; // instant
    const chosen = pattern === 'randomize' ? pickPattern(lastPattern.current) : isPattern(pattern) ? pattern : 'curtain';
    lastPattern.current = chosen;
    setPlay({ step: 'pre', outgoing, pattern: chosen, origin: origin.current });
  }, [stamp, children, reduced, pattern]);

  // `pre` lasts two frames so the incoming page mounts and paints before reveal.
  useEffect(() => {
    if (!play) return;
    const half = Math.max(1, Math.round(total / 2));
    let a = 0;
    let b = 0;
    let t = 0;
    if (play.step === 'pre') {
      a = requestAnimationFrame(() => {
        b = requestAnimationFrame(() => setPlay((p) => (p && p.step === 'pre' ? { ...p, step: 'cover' } : p)));
      });
    } else if (play.step === 'cover') {
      t = window.setTimeout(() => setPlay((p) => (p && p.step === 'cover' ? { ...p, step: 'reveal' } : p)), half);
    } else {
      t = window.setTimeout(() => setPlay(null), half);
    }
    return () => {
      cancelAnimationFrame(a);
      cancelAnimationFrame(b);
      clearTimeout(t);
    };
  }, [play, total]);

  const step = play?.step;
  const running = play !== null;
  // Report the last played pattern so the attribute names what is on screen.
  const active = play?.pattern ?? lastPattern.current ?? (isPattern(pattern) ? pattern : null);
  const resolved = active ?? 'curtain';
  const travel = travels(resolved);
  const outgoing = play?.outgoing ?? null;
  const showOutgoing = running && (travel || step !== 'reveal');
  // Off-screen page is inert: outgoing always, incoming until reveal.
  const incomingInert = running && (travel ? step === 'pre' : step !== 'reveal');
  const originStyle = {
    '--pt-origin-x': `${((play?.origin.x ?? 0.5) * 100).toFixed(2)}%`,
    '--pt-origin-y': `${((play?.origin.y ?? 0.5) * 100).toFixed(2)}%`,
    '--pt-half': `${total / 2}ms`,
  } as React.CSSProperties;

  const tick = (e: ReactPointerEvent<HTMLDivElement>) => {
    onPointerDown?.(e);
    const box = e.currentTarget.getBoundingClientRect();
    if (box.width > 0 && box.height > 0) {
      origin.current = { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height };
    }
  };

  // Fine pointers only: idle overlay origin follows the pointer.
  const follow = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (typeof window === 'undefined' || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const box = e.currentTarget.getBoundingClientRect();
    if (box.width > 0 && box.height > 0) {
      origin.current = { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height };
    }
  };

  const incomingTone =
    resolved === 'curtain' || resolved === 'iris'
      ? // Hide incoming only while covered; unscoped opacity never clears later.
        'group-data-[step=cover]:opacity-0 group-data-[step=reveal]:opacity-100 motion-reduce:transition-none'
      : resolved === 'dive'
        ? 'group-data-[step=cover]:scale-[var(--page-transition-dive-scale,0.6)] group-data-[step=cover]:opacity-0 group-data-[step=reveal]:scale-100 group-data-[step=reveal]:opacity-100'
        : '';

  const outgoingTone =
    resolved === 'dive'
      ? 'group-data-[step=cover]:scale-[var(--page-transition-dive-scale,0.6)] group-data-[step=cover]:opacity-0 group-data-[step=reveal]:opacity-0'
      : '';

  return (
    <div
      {...rest}
      ref={ref}
      className={[ROOT, className].filter(Boolean).join(' ')}
      style={{ ...originStyle, ...rest.style }}
      data-ui="page-transition"
      data-part="root"
      data-state={running ? 'running' : undefined}
      data-pattern={active ?? undefined}
      data-step={step}
      onPointerDown={tick}
      onPointerMove={follow}
    >
      {travel ? (
        <div
          className={[
            'relative flex h-full w-[200%]',
            PAGE,
            'group-data-[step=cover]:-translate-x-1/2 group-data-[step=reveal]:-translate-x-1/2',
            // RTL mirrors the track and cover: both step states use the opposite sign.
            'rtl:group-data-[step=cover]:translate-x-1/2 rtl:group-data-[step=reveal]:translate-x-1/2',
          ].join(' ')}
          data-page-track
        >
          {showOutgoing ? (
            <div
              className="relative h-full w-1/2 shrink-0 overflow-hidden"
              data-page="outgoing"
              key="outgoing"
              aria-hidden="true"
              inert
            >
              {outgoing}
            </div>
          ) : null}
          <div
            className="relative h-full w-1/2 shrink-0 overflow-hidden"
            data-page="incoming"
            aria-hidden={incomingInert || undefined}
            inert={incomingInert || undefined}
          >
            {children}
          </div>
        </div>
      ) : (
        <>
          {showOutgoing ? (
            <div
              className={['absolute inset-0 z-[var(--layer-drawer)] overflow-hidden', PAGE, outgoingTone].join(' ')}
              data-page="outgoing"
              key="outgoing"
              aria-hidden="true"
              inert
            >
              {outgoing}
            </div>
          ) : null}
          <div
            className={['absolute inset-0 z-[var(--layer-sticky)] overflow-hidden', PAGE, incomingTone].join(' ')}
            data-page="incoming"
            aria-hidden={incomingInert || undefined}
            inert={incomingInert || undefined}
          >
            {children}
          </div>
        </>
      )}
      {/* multiplicity one: always rendered, hidden while nothing is transitioning. */}
      <div
        className="pointer-events-none absolute inset-0 z-[var(--layer-dialog)]"
        data-part="overlay"
        aria-hidden="true"
        hidden={!running}
      >
        {resolved === 'curtain' ? (
          <div className="absolute inset-0">
            {[0, 1, 2, 3].map((i) => (
              <div
                className="absolute inset-y-0 -translate-y-full bg-surface-default transition-transform duration-[var(--pt-half)] ease-[var(--easing-standard)] delay-[calc(var(--i)*var(--stagger-step))] group-data-[step=cover]:translate-y-0 group-data-[step=reveal]:translate-y-full motion-reduce:transition-none"
                style={{ left: `calc(${i} * var(--page-transition-curtain-band,25%))`, width: 'var(--page-transition-curtain-band,25%)', '--i': i } as React.CSSProperties}
                key={i}
              />
            ))}
          </div>
        ) : null}
        {resolved === 'iris' ? (
          <div className="absolute left-[var(--pt-origin-x)] top-[var(--pt-origin-y)] h-[var(--page-transition-iris-scale,150vmax)] w-[var(--page-transition-iris-scale,150vmax)] -translate-x-1/2 -translate-y-1/2 scale-0 rounded-full bg-surface-default transition-transform duration-[var(--pt-half)] ease-[var(--easing-standard)] group-data-[step=cover]:scale-100 group-data-[step=reveal]:scale-0 motion-reduce:transition-none" />
        ) : null}
        {resolved === 'train' || resolved === 'dive' ? (
          <div className="absolute inset-0 bg-scrim opacity-0 transition-opacity duration-[var(--pt-half)] ease-[var(--easing-standard)] group-data-[step=cover]:opacity-[var(--opacity-scrim)] group-data-[step=reveal]:opacity-0 motion-reduce:transition-none" />
        ) : null}
      </div>
    </div>
  );
});
