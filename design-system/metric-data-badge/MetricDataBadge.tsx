/** MetricDataBadge: a single KPI value with tone, trend and delta. */
import { forwardRef, useEffect, useRef, useState, type HTMLAttributes, type SVGProps } from 'react';
import { Icon } from '../icon/Icon';
import { translatorFor } from '../messages';
import { useLocaleChain } from '../input-text/useField';
import { currencyOf, countryOfLocale, formatMoney, localeOf, resolveLocale, type Country } from '../core/_shared/locale/core';

/** §22 — a KPI databadge for a single number, used inside KPI cards. */
export type MetricDataBadgeTone = 'neutral' | 'success' | 'warning' | 'error' | 'info';

export interface MetricDataBadgeProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  label?: string;
  value?: number;
  formatting?: 'money' | 'percentage' | 'number';
  trend?: 'up' | 'down';
  delta?: number;
  icon?: string;
  /** The KPI's own valence. Unset, `trend` decides it: up is success, down is error. */
  tone?: MetricDataBadgeTone;
  /** The currency the money form is drawn in; unset, it is the country's own. */
  currency?: string | null;
  /** The country the money form answers to; unset, the active locale's region decides. */
  country?: Country | null;
  /** An explicit locale that wins over the stored choice and the browser's, mirroring every other field. */
  force_locale?: string | null;
}

/** The plain-number shape (`number` and the percent suffix both ride it). */
const PLAIN: Intl.NumberFormatOptions = { maximumFractionDigits: 2 };

/**
 * `formatting` decides the SHAPE of the number, and the number stays a number until it is rendered:
 * money answers with the locale's currency form, percentage with the percent suffix, anything else plain.
 * The locale is the runtime's own, passed in from the resolved chain — never a module-level default.
 * @param value - Numeric value to format.
 * @param formatting - Output shape: money, percentage or number.
 * @param locale - Resolved locale.
 * @param currency - Currency code for money.
 * @returns Formatted display string.
 */
function formatValue(value: number, formatting: MetricDataBadgeProps['formatting'], locale: string, currency: string): string {
  if (formatting === 'money') return formatMoney(value, locale, currency);
  if (formatting === 'percentage') return `${new Intl.NumberFormat(locale, PLAIN).format(value)}%`;
  return new Intl.NumberFormat(locale, PLAIN).format(value);
}

/**
 * `delta` keeps its sign, so the direction is readable without the colour.
 * @param delta - Signed delta value.
 * @param formatting - Output shape: money, percentage or number.
 * @param locale - Resolved locale.
 * @param currency - Currency code for money.
 * @returns Formatted signed string.
 */
function formatDelta(delta: number, formatting: MetricDataBadgeProps['formatting'], locale: string, currency: string): string {
  const magnitude = formatValue(Math.abs(delta), formatting, locale, currency);
  return delta < 0 ? `-${magnitude}` : `+${magnitude}`;
}

const ROOT =
  // sizing: min/max widget size, narrow fill; the row wraps, never slices values.
  'inline-flex w-full min-w-[var(--size-widget-min)] max-w-[var(--size-widget-max)] flex-wrap items-center gap-2 ' +
  'rounded-[var(--component-panel-radius)] border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised px-3 py-2 shadow-sm ' +
  // The root is a region, not a control; press kick belongs to controls.
  'ds-suspends motion-safe:transition-[translate,opacity,scale] motion-safe:duration-aggressive';

// The badge is focusable only when its label is cut, then it owes the standard ring.
const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';

const ICON = 'shrink-0 text-text-muted';

// text: single -- one line; the label gives way but never below 8ch.
const LABEL =
  'min-w-[8ch] flex-1 truncate text-caption [font-weight:var(--type-caption-weight)] ' +
  '[letter-spacing:var(--type-caption-letter-spacing)] text-text-muted';

// text: whole -- the value never truncates or wraps; it steps down at narrow widths.
const VALUE =
  'shrink-0 whitespace-nowrap font-display font-semibold tabular-nums text-text-heading ' +
  'text-metric-value max-sm:text-metric-value-narrow';

const INDICATOR = 'inline-flex shrink-0 items-center whitespace-nowrap';
const DELTA =
  'shrink-0 whitespace-nowrap text-caption tabular-nums [font-weight:var(--type-caption-weight)] ' +
  '[letter-spacing:var(--type-caption-letter-spacing)]';

const TREND_TONE = { up: 'text-success', down: 'text-error' } as const;
const TONE_CLASS: Record<MetricDataBadgeTone, string> = {
  success: 'text-success',
  error: 'text-error',
  warning: 'text-warning',
  info: 'text-info',
  neutral: 'text-text-muted',
};

export const MetricDataBadge = forwardRef<HTMLDivElement, MetricDataBadgeProps>(function MetricDataBadge(
  { label, value, formatting, trend, delta, icon, tone, currency, country, force_locale, className, ...rest },
  ref,
) {
  const t = translatorFor('metric-data-badge');
  // Locale comes from the field chain; the currency is the country's own unless named.
  const chain = useLocaleChain();
  // force_locale wins, then country, then the field chain; country pins currency.
  const locale = force_locale
    ? resolveLocale({ prop: force_locale })
    : country
      ? localeOf(country)
      : resolveLocale({ stored: chain.stored, browser: chain.browser });
  const ccy = currency ?? currencyOf(country ?? countryOfLocale(locale) ?? 'US');
  const TrendGlyph = trend === 'up' ? 'arrow-up-right' : trend === 'down' ? 'arrow-down-right' : undefined;
  // tone wins when set (falling churn is good news); else the trend direction.
  const ink = tone ? TONE_CLASS[tone] : trend ? TREND_TONE[trend] : '';

  // The row wraps; only the label gives way, and its cut makes the badge focusable.
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [labelCut, setLabelCut] = useState(false);
  // The root enters on translate so the transform loop keeps breathing independently.
  const [entered, setEntered] = useState(false);
  useEffect(() => setEntered(true), []);

  useEffect(() => {
    const el = innerRef.current!;
    const measure = () => {
      const labelEl = el.querySelector<HTMLElement>('[data-part="label"]');
      setLabelCut(!!labelEl && !labelEl.hasAttribute('hidden') && labelEl.scrollWidth > labelEl.clientWidth + 0.5);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [label, value, formatting, trend, delta, locale, ccy]);

  return (
    <div
      {...rest}
      ref={(node: HTMLDivElement | null) => {
        innerRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
      }}
      className={[ROOT, labelCut ? FOCUS_RING : '', entered ? 'translate-x-0 opacity-100' : 'motion-safe:translate-x-4 motion-safe:opacity-0', className]
        .filter(Boolean)
        .join(' ')}
      data-ui="metric-data-badge"
      data-part="root"
      role="group"
      aria-label={label}
      tabIndex={labelCut ? 0 : undefined}
    >
      {/* Every part is a node in every frame; an empty part is hidden. */}
      <Icon
        name={icon ?? ''}
        size="md"
        {...({ 'data-part': 'icon', 'aria-hidden': true, hidden: !icon ? true : undefined, className: ICON } as SVGProps<SVGSVGElement>)}
      />

      <span data-part="label" className={LABEL} hidden={label != null && label !== '' ? undefined : true}>
        {label}
      </span>

      <span
        key={value ?? 'empty'}
        data-part="value"
        className={[VALUE, value == null ? '' : 'ds-digit-roll'].filter(Boolean).join(' ')}
      >
        {value == null ? '' : formatValue(value, formatting, locale, ccy)}
      </span>

      {/* Direction is never colour alone: a glyph and word carry it. */}
      <span
        key={`trend-${trend ?? 'none'}`}
        data-part="indicator"
        className={[INDICATOR, ink, TrendGlyph ? 'ds-total-roll' : ''].filter(Boolean).join(' ')}
        hidden={TrendGlyph ? undefined : true}
      >
        {TrendGlyph ? <Icon name={TrendGlyph} size="sm" aria-hidden className="shrink-0" /> : null}
        <span className="sr-only">{trend ? t(trend) : ''}</span>
      </span>

      <span
        key={`delta-${delta ?? 'none'}`}
        data-part="delta"
        className={[DELTA, ink, delta == null ? '' : 'ds-flag-pop'].filter(Boolean).join(' ')}
        hidden={delta == null ? true : undefined}
      >
        {delta == null ? null : formatDelta(delta, formatting, locale, ccy)}
      </span>
    </div>
  );
});
