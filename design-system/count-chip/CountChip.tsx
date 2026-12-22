/** Compact number count chip with locale-aware formatting and an exact accessible name. */
import { forwardRef, useMemo, type HTMLAttributes } from 'react';
import { translatorFor } from '../messages';

export interface CountChipProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  count: number;
  compact?: boolean;
  locale?: string | null;
  label?: string | null;
}

const ROOT =
  'inline-flex min-w-[var(--size-6)] items-center justify-center rounded-[var(--component-badge-radius)] bg-surface-sunken px-2 py-0.5 text-caption tabular-nums text-text-body';
const LABEL = 'whitespace-nowrap';

/**
 * Formats a number as a compact or grouped locale string.
 *
 * @param count - Numeric count.
 * @param compact - Whether to use compact notation.
 * @param locale - Optional BCP-47 locale.
 * @returns Formatted string.
 */
function formatCount(count: number, compact: boolean, locale: string | null): string {
  const safe = Number.isFinite(count) ? Math.trunc(count) : 0;
  try {
    return new Intl.NumberFormat(locale ?? undefined, compact ? { notation: 'compact', maximumFractionDigits: 1 } : undefined).format(safe);
  } catch {
    return String(safe);
  }
}

export const CountChip = forwardRef<HTMLSpanElement, CountChipProps>(function CountChip(
  { count, compact = true, locale = null, label = null, className, ...rest },
  ref,
) {
  const t = useMemo(() => translatorFor('count-chip'), []);
  const safe = Number.isFinite(count) ? Math.trunc(count) : 0;
  const exact = formatCount(safe, false, locale);
  const shown = formatCount(safe, compact, locale);
  const accessible = label ?? t('countAria', { count: exact });

  return (
    <span
      {...rest}
      ref={ref}
      data-ui="count-chip"
      data-part="root"
      data-compact={compact ? 'true' : undefined}
      role="status"
      aria-label={accessible}
      title={exact}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <span data-part="label" className={LABEL} aria-hidden="true">
        {shown}
      </span>
    </span>
  );
});
