/**
 * §PLANE-CHART-4 — created-versus-resolved area chart and customizable work-item chart builder:
 * metric and group-by controls for X axis, Y axis, group-by and date grouping, schema-key palette
 * generation, stacked-versus-basic model toggle, analytics data reshape, export and partial/offline states.
 */
import { forwardRef, useId, useState, type HTMLAttributes } from 'react';
import { translatorFor } from '../messages';
import { Chart } from '../chart/Chart';
import type { ExportPayload } from '../analytics-table/AnalyticsTable';

export type DateGrouping = 'day' | 'week' | 'month' | 'quarter' | 'year';
export type WorkItemModel = 'stacked' | 'basic';
export type WorkItemView = 'created-resolved' | 'customized';

export interface WorkItemChartsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  data?: Array<Record<string, unknown>>;
  title?: string;
  xAxis?: string;
  yAxis?: string;
  groupBy?: string;
  dateGrouping?: DateGrouping;
  model?: WorkItemModel;
  /** created-resolved renders the area chart; customized renders the bar chart from the builder. */
  view?: WorkItemView;
  /** Explicit schema keys for series ordering and palette generation. */
  seriesKeys?: Array<string> | null;
  summary?: string;
  force_locale?: string | null;
  loading?: boolean;
  error?: string;
  partial?: boolean;
  onRetry?: () => void;
  onXAxisChange?: (value: string) => void;
  onYAxisChange?: (value: string) => void;
  onGroupByChange?: (value: string) => void;
  onDateGroupingChange?: (value: string) => void;
  onModelChange?: (value: string) => void;
  onExport?: (payload: ExportPayload) => void;
}

const SERIES_SLOTS = 6;
const ROOT = 'flex w-full min-w-0 flex-col gap-3 text-text-body';
const HEADER = 'flex w-full min-w-0 flex-col gap-2';
const TITLE = 'break-words text-heading font-semibold text-text-heading';
const TOOLBAR = 'flex w-full min-w-0 flex-wrap items-end gap-3';
const FIELD = 'flex min-w-0 flex-1 basis-36 flex-col gap-1';
const FIELD_LABEL = 'whitespace-normal break-words text-caption text-text-muted';
const CONTROL =
  'min-h-[44px] w-full min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-control bg-surface-raised px-2 text-body text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring';
const OPTION_GROUP = 'flex items-end gap-1';
const OPTION =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border-[length:var(--border-width-hairline)] px-3 text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'aria-pressed:border-border-selected aria-pressed:bg-surface-selected aria-pressed:text-text-heading';
const OPTION_IDLE = 'border-border-default bg-surface-raised text-text-body';
const EXPORT =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 text-body text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'disabled:cursor-not-allowed disabled:[opacity:var(--opacity-disabled)]';
const NOTICE = 'whitespace-normal break-words rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-alert p-2 text-caption text-text-body';
const CONTENT = 'w-full min-w-0';
const STATUS = 'min-h-[1.25rem] text-caption text-text-muted';

/**
 * Bucket a date-like value into its grouping label; non-dates pass through unchanged.
 * @param value - Raw cell value.
 * @param grouping - Date grouping step.
 * @returns Stable grouping key.
 */
function bucketLabel(value: unknown, grouping: DateGrouping): string {
  const raw = value == null ? '' : String(value);
  if (!raw) return '';
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();
  const pad = (n: number) => String(n).padStart(2, '0');
  if (grouping === 'day') return `${year}-${pad(month)}-${pad(day)}`;
  if (grouping === 'week') {
    const start = new Date(Date.UTC(year, date.getUTCMonth(), date.getUTCDate()));
    const dayNum = start.getUTCDay() || 7;
    start.setUTCDate(start.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(start.getUTCFullYear(), 0, 1));
    const week = Math.ceil(((start.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
    return `${start.getUTCFullYear()}-W${pad(week)}`;
  }
  if (grouping === 'quarter') return `${year}-Q${Math.floor((month - 1) / 3) + 1}`;
  if (grouping === 'year') return String(year);
  return `${year}-${pad(month)}`;
}

/**
 * Quote one CSV cell when it contains a delimiter, quote or newline.
 * @param value - Cell value.
 * @returns CSV-safe cell.
 */
function csvCell(value: unknown): string {
  const text = value == null ? '' : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** The palette slot for a schema key, derived deterministically from the key when no index is known. */
function schemaSlot(key: string): number {
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) hash = (hash + key.charCodeAt(i)) % SERIES_SLOTS;
  return hash;
}

/**
 * Reshape analytics rows into chart rows plus the ordered schema series keys.
 * @param rows - Raw analytics rows.
 * @param options - Builder state.
 * @returns Chart rows, series keys and the resolved x key.
 */
function reshape(
  rows: Array<Record<string, unknown>>,
  options: { view: WorkItemView; xKey: string; yKey: string; groupKey: string; grouping: DateGrouping; seriesKeys?: Array<string> | null },
): { rows: Array<Record<string, unknown>>; series: Array<string>; xKey: string } {
  const { view, xKey, yKey, groupKey, grouping, seriesKeys } = options;
  const grouped = new Map<string, Array<Record<string, unknown>>>();
  for (const row of rows) {
    const label = bucketLabel(row[xKey], grouping) || String(row[xKey] ?? '');
    const bucket = grouped.get(label) ?? [];
    bucket.push(row);
    grouped.set(label, bucket);
  }
  if (view === 'created-resolved') {
    const available = new Set(rows.flatMap((row) => Object.keys(row)));
    const preferred = ['created', 'resolved'].filter((key) => available.has(key));
    const fallback = Object.keys(rows[0] ?? {}).filter((key) => key !== xKey && rows.some((row) => typeof row[key] === 'number'));
    const ordered = seriesKeys?.length ? seriesKeys : preferred.length ? preferred : fallback;
    const out: Array<Record<string, unknown>> = [];
    for (const [label, bucket] of grouped) {
      const record: Record<string, unknown> = { [xKey]: label };
      for (const key of ordered) {
        record[key] = bucket.reduce((sum, row) => sum + (Number.isFinite(Number(row[key])) ? Number(row[key]) : 0), 0);
      }
      out.push(record);
    }
    return { rows: out, series: ordered, xKey };
  }
  if (groupKey) {
    const groups = Array.from(new Set(rows.map((row) => String(row[groupKey] ?? '')))).filter(Boolean).sort();
    const ordered = seriesKeys?.length ? seriesKeys : groups;
    const out: Array<Record<string, unknown>> = [];
    for (const [label, bucket] of grouped) {
      const record: Record<string, unknown> = { [xKey]: label };
      for (const key of ordered) {
        record[key] = bucket
          .filter((row) => String(row[groupKey] ?? '') === key)
          .reduce((sum, row) => sum + (Number.isFinite(Number(row[yKey])) ? Number(row[yKey]) : 0), 0);
      }
      out.push(record);
    }
    return { rows: out, series: ordered, xKey };
  }
  const ordered = seriesKeys?.length ? seriesKeys : [yKey];
  const out: Array<Record<string, unknown>> = [];
  for (const [label, bucket] of grouped) {
    const record: Record<string, unknown> = { [xKey]: label };
    for (const key of ordered) {
      record[key] = bucket.reduce((sum, row) => sum + (Number.isFinite(Number(row[key])) ? Number(row[key]) : 0), 0);
    }
    out.push(record);
  }
  return { rows: out, series: ordered, xKey };
}

export const WorkItemCharts = forwardRef<HTMLDivElement, WorkItemChartsProps>(function WorkItemCharts(
  {
    data, title, xAxis, yAxis, groupBy, dateGrouping, model, view = 'created-resolved', seriesKeys,
    summary, force_locale, loading = false, error, partial = false, onRetry,
    onXAxisChange, onYAxisChange, onGroupByChange, onDateGroupingChange, onModelChange, onExport,
    className, ...rest
  },
  ref,
) {
  const t = translatorFor('work-item-charts');
  const baseId = useId();
  const [internal, setInternal] = useState<Record<string, string>>({});
  const [status, setStatus] = useState('');
  const rows = Array.isArray(data) ? data.filter((row) => row && typeof row === 'object') : [];
  const keys = rows.length ? Object.keys(rows[0]) : [];
  const stringKeys = keys.filter((key) => rows.some((row) => typeof row[key] === 'string'));
  const numericKeys = keys.filter((key) => rows.some((row) => typeof row[key] === 'number'));
  const xKey = xAxis ?? internal.xAxis ?? stringKeys[0] ?? keys[0] ?? 'period';
  const yKey = yAxis ?? internal.yAxis ?? (numericKeys.includes('created') ? 'created' : numericKeys[0] ?? 'value');
  const groupKey = groupBy ?? internal.groupBy ?? '';
  const grouping = (dateGrouping ?? internal.dateGrouping ?? 'month') as DateGrouping;
  const modelValue = (model ?? internal.model ?? 'basic') as WorkItemModel;
  const xOptions = stringKeys.length ? stringKeys : keys;
  const yOptions = numericKeys.length ? numericKeys : [yKey];
  const groupOptions = ['', ...stringKeys.filter((key) => key !== xKey)];
  const resolved = reshape(rows, { view, xKey, yKey, groupKey, grouping, seriesKeys });
  const series = resolved.series;
  const palette = new Map(series.map((key, index) => [key, `--color-chart-series-${(seriesKeys?.length ? index : (index + schemaSlot(key))) % SERIES_SLOTS + 1}`]));
  const states = [loading ? 'loading' : null, error ? 'error' : null, partial ? 'partial' : null].filter(Boolean).join(' ');
  const fieldId = (name: string) => `${baseId}-${name}`;
  const summaryText = summary ?? t('chartSummary', { count: resolved.rows.length });

  const pick = (field: string, value: string) => {
    setInternal((prev) => ({ ...prev, [field]: value }));
  };

  const doExport = () => {
    if (loading || error) return;
    const exportRows = resolved.rows;
    const headerRow = [xKey, ...series].map(csvCell).join(',');
    const bodyRows = exportRows.map((row) => [row[xKey], ...series.map((key) => row[key])].map(csvCell).join(','));
    const payload: ExportPayload = {
      csv: [headerRow, ...bodyRows].join('\n'),
      filename: t('filename'),
      rowCount: exportRows.length,
      columns: [xKey, ...series],
    };
    setStatus(exportRows.length === 0 ? t('exportedZero') : t('exported', { count: exportRows.length }));
    onExport?.(payload);
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="work-item-charts"
      data-part="root"
      data-state={states || undefined}
      aria-busy={loading || undefined}
      role="region"
      aria-label={title ?? t('title')}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <header data-part="header" className={HEADER}>
        <h2 data-part="title" className={TITLE}>
          {title ?? t('title')}
        </h2>
        <div data-part="toolbar" className={TOOLBAR}>
          <div className={FIELD}>
            <label data-part="field-label" htmlFor={fieldId('x')} className={FIELD_LABEL}>
              {t('xAxis')}
            </label>
            <select
              id={fieldId('x')}
              data-part="x-axis"
              value={xKey}
              onChange={(event) => {
                pick('xAxis', event.target.value);
                onXAxisChange?.(event.target.value);
              }}
              className={CONTROL}
            >
              {xOptions.map((key) => (
                <option key={key} value={key}>
                  {key}
                </option>
              ))}
            </select>
          </div>
          <div className={FIELD}>
            <label data-part="field-label" htmlFor={fieldId('y')} className={FIELD_LABEL}>
              {t('yAxis')}
            </label>
            <select
              id={fieldId('y')}
              data-part="y-axis"
              value={yKey}
              onChange={(event) => {
                pick('yAxis', event.target.value);
                onYAxisChange?.(event.target.value);
              }}
              className={CONTROL}
            >
              {yOptions.map((key) => (
                <option key={key} value={key}>
                  {key}
                </option>
              ))}
            </select>
          </div>
          <div className={FIELD}>
            <label data-part="field-label" htmlFor={fieldId('group')} className={FIELD_LABEL}>
              {t('groupBy')}
            </label>
            <select
              id={fieldId('group')}
              data-part="group-by"
              value={groupKey}
              onChange={(event) => {
                pick('groupBy', event.target.value);
                onGroupByChange?.(event.target.value);
              }}
              className={CONTROL}
            >
              {groupOptions.map((key) => (
                <option key={key || 'none'} value={key}>
                  {key || t('noGroup')}
                </option>
              ))}
            </select>
          </div>
          <div className={FIELD}>
            <label data-part="field-label" htmlFor={fieldId('date')} className={FIELD_LABEL}>
              {t('dateGrouping')}
            </label>
            <select
              id={fieldId('date')}
              data-part="date-grouping"
              value={grouping}
              onChange={(event) => {
                pick('dateGrouping', event.target.value);
                onDateGroupingChange?.(event.target.value);
              }}
              className={CONTROL}
            >
              {(['day', 'week', 'month', 'quarter', 'year'] as Array<DateGrouping>).map((step) => (
                <option key={step} value={step}>
                  {t(step)}
                </option>
              ))}
            </select>
          </div>
          <div className={OPTION_GROUP} role="group" aria-label={t('model')}>
            {(['stacked', 'basic'] as Array<WorkItemModel>).map((option) => (
              <button
                key={option}
                type="button"
                data-part="option"
                aria-pressed={modelValue === option}
                onClick={() => {
                  pick('model', option);
                  onModelChange?.(option);
                }}
                className={[OPTION, modelValue === option ? '' : OPTION_IDLE].join(' ')}
              >
                {t(option)}
              </button>
            ))}
          </div>
          <button
            type="button"
            data-part="export"
            disabled={loading || Boolean(error)}
            onClick={doExport}
            className={EXPORT}
          >
            {t('export')}
          </button>
        </div>
      </header>

      <div data-part="notice" hidden={!partial} role={partial ? 'status' : undefined} className={NOTICE}>
        {t('partial')}
      </div>

      <span data-part="status" aria-live="polite" className={STATUS}>
        {status}
      </span>

      <div data-part="content" className={CONTENT}>
        <Chart
          type={view === 'created-resolved' ? 'area' : 'bar'}
          data={resolved.rows}
          seriesKeys={series}
          stacked={modelValue === 'stacked'}
          summary={summaryText}
          force_locale={force_locale ?? undefined}
          loading={loading}
          error={error}
          onRetry={onRetry}
          axes={{ x: t(xKey), y: t(yKey) }}
          accessibleTable
          data-view={view}
          data-model={modelValue}
          data-palette={series.map((key) => palette.get(key)).join(',')}
        />
      </div>
    </div>
  );
});
