/** AnimatedCounter: count-up value that renders its final value immediately under reduced motion. */
import { forwardRef, useEffect, useRef, useState, type HTMLAttributes } from 'react';
import { translatorFor } from '../messages';

export interface AnimatedCounterProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'prefix'> {
  value: number;
  from?: number;
  duration?: number;
  prefix?: string | null;
  suffix?: string | null;
  locale?: string | null;
  label?: string | null;
}

const prefersReduced = (): boolean => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

export const AnimatedCounter = forwardRef<HTMLSpanElement, AnimatedCounterProps>(function AnimatedCounter(
  { value, from = 0, duration = 800, prefix = null, suffix = null, locale = null, label, className, ...rest },
  ref,
) {
  const t = translatorFor('animated-counter');
  const [reduced] = useState<boolean>(prefersReduced);
  const [shown, setShown] = useState<number>(reduced ? value : from);
  const frame = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (reduced) {
      setShown(value);
      return undefined;
    }
    const start = Date.now();
    const run = () => {
      const elapsed = Date.now() - start;
      const progress = duration <= 0 ? 1 : Math.min(1, elapsed / duration);
      setShown(from + (value - from) * progress);
      if (progress < 1) {
        if (typeof requestAnimationFrame === 'function') frame.current = requestAnimationFrame(run);
        else timer.current = setTimeout(run, 16);
      } else {
        setShown(value);
      }
    };
    if (typeof requestAnimationFrame === 'function') frame.current = requestAnimationFrame(run);
    else timer.current = setTimeout(run, 0);
    return () => {
      if (frame.current !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame.current);
      if (timer.current !== null) clearTimeout(timer.current);
    };
  }, [value, from, duration, reduced]);

  const format = (n: number): string => {
    try {
      return new Intl.NumberFormat(locale ?? undefined, { maximumFractionDigits: 2 }).format(n);
    } catch {
      return String(n);
    }
  };
  const display = reduced ? value : shown;

  return (
    <span
      {...rest}
      ref={ref}
      role="status"
      aria-label={label ?? t('label')}
      data-ui="animated-counter"
      data-part="root"
      data-reduced-motion={reduced ? 'true' : 'false'}
      className={['inline-flex items-baseline tabular-nums', className].filter(Boolean).join(' ')}
    >
      <span data-part="value" data-value={value} className="whitespace-nowrap">
        {prefix}{format(display)}{suffix}
      </span>
    </span>
  );
});
