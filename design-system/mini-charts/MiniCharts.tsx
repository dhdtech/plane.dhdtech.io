/**
 * §PLANE-CHART-7 — mini charts: project, cycle, module and profile peek analytics context with
 * data-source switching, fullscreen and peek analytics modal, cycle burn-down and progress widget,
 * and profile workload, priority and state distribution.
 */
import { forwardRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import { translatorFor } from '../messages';
import { Chart } from '../chart/Chart';
import { Dialog } from '../dialog/Dialog';
import { Progress } from '../progress/Progress';

export type MiniChartContext = 'project' | 'cycle' | 'module' | 'profile';
export type MiniChartVariant = 'burndown' | 'progress' | 'workload' | 'priority' | 'state';
export type MiniChartSource = 'overview' | 'work-items' | 'priority' | 'workload' | 'state';
export type MiniChartDisplay = 'inline' | 'peek' | 'fullscreen';

export interface MiniChartsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  context?: MiniChartContext;
  variant?: MiniChartVariant;
  source?: MiniChartSource;
  display?: MiniChartDisplay;
  data?: Array<Record<string, unknown>>;
  /** The progress value for the progress variant, 0 to 100. */
  value?: number;
  title?: string;
  summary?: string;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  force_locale?: string | null;
  onSourceChange?: (value: string) => void;
  onDisplayChange?: (value: string) => void;
}

const SOURCES: Array<MiniChartSource> = ['overview', 'work-items', 'priority', 'workload', 'state'];

const ROOT = 'flex w-full min-w-0 flex-col gap-3 text-text-body';
const HEADER = 'flex w-full min-w-0 flex-wrap items-start justify-between gap-2';
const TITLE_GROUP = 'flex min-w-0 flex-1 flex-col gap-1';
const TITLE = 'break-words text-subheading font-semibold text-text-heading';
const CATEGORY = 'whitespace-normal break-words text-caption text-text-muted';
const CONTROLS = 'flex min-w-0 flex-wrap items-center gap-1';
const OPTION =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border-[length:var(--border-width-hairline)] px-2 text-caption ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'aria-pressed:border-border-selected aria-pressed:bg-surface-selected aria-pressed:text-text-heading';
const OPTION_IDLE = 'border-border-default bg-surface-raised text-text-body';
const TOGGLE =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 text-caption text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring';
const CONTENT = 'w-full min-w-0';
const PROGRESS = 'w-full min-w-0';
const SKELETON = 'flex min-h-11 w-full items-center justify-center gap-2 text-caption text-text-muted';
const SPINNER = 'size-[var(--icon-size-md)] shrink-0 rounded-full border-[length:var(--border-width-thin)] border-current border-t-transparent ds-spin';
const EMPTY = 'flex w-full items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3 text-body text-text-muted';
const ERROR = 'flex w-full flex-col items-start gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3';
const ERROR_TEXT = 'whitespace-normal break-words text-body text-error [overflow-wrap:anywhere]';
const SUMMARY = 'whitespace-normal break-words text-caption text-text-body';
const BUTTON =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 text-body text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring';

export const MiniCharts = forwardRef<HTMLDivElement, MiniChartsProps>(function MiniCharts(
  {
    context = 'project', variant = 'burndown', source, display, data, value, title, summary,
    loading = false, error, onRetry, force_locale, onSourceChange, onDisplayChange,
    className, ...rest
  },
  ref,
) {
  const t = translatorFor('mini-charts');
  const [internal, setInternal] = useState<Record<string, string>>({});
  const sourceValue = (source ?? internal.source ?? 'overview') as MiniChartSource;
  const displayValue = (display ?? internal.display ?? 'inline') as MiniChartDisplay;
  const rows = Array.isArray(data) ? data.filter((row) => row && typeof row === 'object') : [];
  const titleText = title ?? t(context);
  const summaryText = summary ?? t('summary', { context: t(context) });
  const states = [loading ? 'loading' : null, error ? 'error' : null].filter(Boolean).join(' ');
  const chartType = variant === 'burndown' ? 'line' : 'bar';

  const changeSource = (next: MiniChartSource) => {
    setInternal((prev) => ({ ...prev, source: next }));
    onSourceChange?.(next);
  };

  const changeDisplay = (next: MiniChartDisplay) => {
    setInternal((prev) => ({ ...prev, display: next }));
    onDisplayChange?.(next);
  };

  const progressPlot: ReactNode =
    loading ? null : error ? (
      <div data-part="error" role="alert" className={ERROR}>
        <p className={ERROR_TEXT}>{error}</p>
        {onRetry ? (
          <button type="button" className={BUTTON} onClick={onRetry}>
            {t('retry')}
          </button>
        ) : null}
      </div>
    ) : rows.length === 0 ? (
      <div data-part="empty" role="status" className={EMPTY}>
        {t('empty')}
      </div>
    ) : (
      <>
        <Progress value={value ?? 0} aria-label={summaryText} />
        <p data-part="summary" className={SUMMARY}>
          {summaryText}
        </p>
      </>
    );

  const plot: ReactNode =
    variant === 'progress' ? (
      null
    ) : (
      <Chart
        type={chartType}
        data={rows}
        summary={summaryText}
        force_locale={force_locale ?? undefined}
        loading={loading}
        error={error}
        onRetry={onRetry}
        accessibleTable
        data-variant={variant}
        data-context={context}
        data-source={sourceValue}
      />
    );

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="mini-charts"
      data-part="root"
      data-state={states || undefined}
      data-context={context}
      data-variant={variant}
      data-source={sourceValue}
      data-display={displayValue}
      aria-busy={loading || undefined}
      role="region"
      aria-label={titleText}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <header data-part="header" className={HEADER}>
        <div className={TITLE_GROUP}>
          <h3 data-part="title" className={TITLE}>
            {titleText}
          </h3>
          <span data-part="category" className={CATEGORY}>
            {t(context)}
          </span>
        </div>
        <div className={CONTROLS}>
          {SOURCES.map((option) => (
            <button
              key={option}
              type="button"
              data-part="option"
              aria-pressed={sourceValue === option}
              onClick={() => changeSource(option)}
              className={[OPTION, sourceValue === option ? '' : OPTION_IDLE].join(' ')}
            >
              {t(option)}
            </button>
          ))}
          <button
            type="button"
            data-part="fullscreen-toggle"
            aria-pressed={displayValue !== 'inline'}
            onClick={() => changeDisplay(displayValue === 'inline' ? 'fullscreen' : 'inline')}
            className={TOGGLE}
          >
            {displayValue === 'inline' ? t('fullscreen') : t('closeFullscreen')}
          </button>
        </div>
      </header>

      <div data-part="content" className={CONTENT}>
        {plot}
      </div>

      <div data-part="progress" hidden={variant !== 'progress'} className={PROGRESS}>
        {variant === 'progress' ? progressPlot : null}
      </div>

      <div data-part="skeleton" hidden={!loading} role="status" className={SKELETON}>
        <span aria-hidden="true" className={SPINNER} />
        <span>{t('loading')}</span>
      </div>

      {displayValue !== 'inline' ? (
        <Dialog
          open
          title={titleText}
          size={displayValue === 'fullscreen' ? 'lg' : 'sm'}
          content={<div>{variant === 'progress' ? progressPlot : plot}</div>}
          footer={<span className={SUMMARY}>{summaryText}</span>}
          onOpenChange={(open) => {
            if (!open) changeDisplay('inline');
          }}
        />
      ) : null}
    </div>
  );
});
