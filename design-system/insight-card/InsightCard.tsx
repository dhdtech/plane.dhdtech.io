/**
 * §PLANE-CHART-3 — insight card and trend piece: trend variants simple, outlined and tinted; sizes
 * xs through lg; on-track, off-track and at-risk status with icon, text and colour; total-insights grid
 * layout; and an analytics data-source loading card.
 */
import { forwardRef, type HTMLAttributes } from 'react';
import { Icon } from '../icon/Icon';
import { translatorFor } from '../messages';

export type InsightCardSize = 'xs' | 'sm' | 'md' | 'lg';
export type InsightTrendVariant = 'simple' | 'outlined' | 'tinted';
export type InsightStatus = 'on-track' | 'off-track' | 'at-risk';
export type InsightLayout = 'card' | 'grid';

export interface InsightCardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  label?: string;
  value?: number;
  formatting?: 'number' | 'percentage';
  size?: InsightCardSize;
  /** Signed trend percentage. */
  trend?: number;
  trendVariant?: InsightTrendVariant;
  trendIconVisible?: boolean;
  status?: InsightStatus;
  layout?: InsightLayout;
  force_locale?: string | null;
  loading?: boolean;
}

const STATUS_META: Record<InsightStatus, { icon: string; tone: string; key: string }> = {
  'on-track': { icon: 'circle-check', tone: 'text-success', key: 'onTrack' },
  'off-track': { icon: 'triangle-alert', tone: 'text-warning', key: 'offTrack' },
  'at-risk': { icon: 'circle-alert', tone: 'text-error', key: 'atRisk' },
};

const SIZE: Record<InsightCardSize, { root: string; value: string }> = {
  xs: { root: 'gap-1 p-2', value: 'text-caption' },
  sm: { root: 'gap-1 p-3', value: 'text-body' },
  md: { root: 'gap-2 p-4', value: 'text-subheading' },
  lg: { root: 'gap-2 p-5', value: 'text-heading' },
};

const ROOT = 'min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised text-text-body';
const CARD_LAYOUT = 'flex w-full flex-col';
const GRID_LAYOUT = 'grid w-full grid-cols-1 items-start gap-1';
const LABEL = 'min-w-0 whitespace-normal break-words text-caption text-text-muted';
const VALUE = 'min-w-0 whitespace-nowrap font-display font-semibold tabular-nums text-text-heading';
const TREND_BASE = 'inline-flex w-fit items-center gap-1 whitespace-nowrap text-caption tabular-nums';
const TREND_VARIANT: Record<InsightTrendVariant, string> = {
  simple: 'text-text-muted',
  outlined: 'rounded-sm border-[length:var(--border-width-hairline)] border-border-default px-2 text-text-body',
  tinted: 'rounded-sm bg-surface-sunken px-2 text-text-body',
};
const STATUS_ROW = 'inline-flex items-center gap-1 whitespace-nowrap text-caption';
const ICON_SLOT = 'inline-flex size-[var(--icon-size-sm)] shrink-0 items-center justify-center';
const SKELETON_ROW = 'flex w-full flex-col gap-2';
const SKELETON_BAR = 'h-[var(--size-2)] w-full rounded-sm bg-surface-sunken motion-safe:animate-pulse';
const SKELETON_VALUE = 'h-[var(--size-6)] w-1/3 rounded-sm bg-surface-sunken motion-safe:animate-pulse';

export const InsightCard = forwardRef<HTMLDivElement, InsightCardProps>(function InsightCard(
  {
    label, value, formatting = 'number', size = 'md', trend, trendVariant = 'simple', trendIconVisible = true,
    status, layout = 'card', force_locale, loading = false, className, ...rest
  },
  ref,
) {
  const t = translatorFor('insight-card');
  const locale = force_locale || undefined;
  const numberFormat = new Intl.NumberFormat(locale ?? 'en-US', { maximumFractionDigits: 2 });
  const formattedValue =
    value == null
      ? ''
      : formatting === 'percentage'
        ? `${numberFormat.format(value)}%`
        : numberFormat.format(value);
  const trendText =
    trend == null
      ? ''
      : `${trend > 0 ? '+' : ''}${numberFormat.format(trend)}%`;
  const meta = status ? STATUS_META[status] : null;
  const statusKey = meta?.key ?? '';
  const statusLabel = statusKey ? t(statusKey) : '';
  const dimension = SIZE[size] ?? SIZE.md;
  const rootState = loading ? 'loading' : undefined;

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="insight-card"
      data-part="root"
      data-state={rootState}
      data-size={size}
      data-variant={trendVariant}
      data-status={status}
      data-layout={layout}
      role="group"
      aria-busy={loading || undefined}
      className={[ROOT, layout === 'grid' ? GRID_LAYOUT : CARD_LAYOUT, dimension.root, className].filter(Boolean).join(' ')}
    >
      <div data-part="skeleton" hidden={!loading} aria-hidden="true" className={SKELETON_ROW}>
        <span className={SKELETON_BAR} />
        <span className={SKELETON_VALUE} />
      </div>

      <span data-part="label" hidden={!label} className={LABEL}>
        {label}
      </span>

      <span data-part="value" hidden={loading || value == null} className={[VALUE, dimension.value].join(' ')}>
        {formattedValue}
      </span>

      <span
        data-part="trend"
        hidden={loading || trend == null}
        data-variant={trendVariant}
        className={[TREND_BASE, TREND_VARIANT[trendVariant] ?? TREND_VARIANT.simple].join(' ')}
      >
        {trendIconVisible && trend != null ? (
          <span aria-hidden="true">{trend >= 0 ? '↑' : '↓'}</span>
        ) : null}
        {trendText}
      </span>

      <span
        data-part="status"
        hidden={loading || !status}
        className={[STATUS_ROW, meta?.tone ?? 'text-text-muted'].join(' ')}
      >
        {statusLabel}
      </span>

      <span className={ICON_SLOT} hidden={loading || !status}>
        <Icon
          data-part="icon"
          name={meta?.icon ?? 'minus'}
          size="sm"
          aria-hidden="true"
          className={meta?.tone ?? 'text-text-muted'}
        />
      </span>
    </div>
  );
});
