/**
 * §PLANE-CHART-5 — project insights: a radar chart of project metric values, a summary legend list
 * joined to project details, active-project rows with avatar, name and last activity, a lazy-loaded
 * chart state and a responsive five-column insights grid.
 */
import { forwardRef, useId, type CSSProperties, type HTMLAttributes } from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { translatorFor } from '../messages';
import { Legend } from '../legend/Legend';
import { Skeleton } from '../skeleton/Skeleton';
import type { LegendItem } from '../types';

/** One project insight value, joined to a project by `projectId`. */
export interface ProjectInsight {
  projectId: string;
  label: string;
  value: number;
  max?: number;
}

/** One active project row: avatar, name and last activity timestamp. */
export interface ActiveProject {
  id: string;
  name: string;
  avatarSrc?: string | null;
  lastActivity?: string | null;
}

export interface ProjectInsightsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: string;
  insights?: Array<ProjectInsight>;
  projects?: Array<ActiveProject>;
  summary?: string;
  /** Number of grid tracks at the wide frame (five columns by default). */
  columns?: number;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  force_locale?: string | null;
}

const SERIES_SLOTS = 6;
const seriesToken = (index: number) => `--color-chart-series-${(index % SERIES_SLOTS) + 1}`;
const TOOLTIP = {
  contentStyle: {
    backgroundColor: 'var(--component-tooltip-bg)',
    color: 'var(--component-tooltip-fg)',
    border: 'var(--border-width-hairline) solid var(--color-border-default)',
    borderRadius: 'var(--radius-md)',
  },
  labelStyle: { color: 'var(--component-tooltip-fg)' },
  itemStyle: { color: 'var(--component-tooltip-fg)' },
} as const;

const ROOT = 'flex w-full min-w-0 flex-col gap-3 text-text-body';
const HEADER = 'flex w-full min-w-0 flex-col gap-1';
const TITLE = 'break-words text-heading font-semibold text-text-heading';
const GRID =
  'grid w-full min-w-0 grid-cols-1 gap-3 md:grid-cols-3 lg:[grid-template-columns:repeat(var(--pi-columns,5),minmax(0,1fr))]';
const CARD = 'flex min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3';
const RADAR = 'flex min-w-0 flex-col';
const PLOT = 'h-[var(--component-chart-height)] w-full focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring';
const LIST = 'm-0 flex min-w-0 list-none flex-col gap-2 p-0';
const ROW = 'flex min-w-0 items-center gap-2';
const AVATAR = 'inline-flex size-[var(--icon-size-lg)] shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-inverse text-caption font-medium text-text-inverse';
const ROW_BODY = 'flex min-w-0 flex-1 flex-col';
const LABEL = 'min-w-0 truncate text-body text-text-body';
const TIMESTAMP = 'whitespace-normal break-words text-caption text-text-muted';
const SUMMARY = 'whitespace-normal break-words text-caption text-text-body';
const EMPTY = 'flex w-full items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-4 text-body text-text-muted';
const ERROR = 'flex w-full flex-col items-start gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-4';
const ERROR_TEXT = 'whitespace-normal break-words text-body text-error [overflow-wrap:anywhere]';
const INDICATOR = 'w-full';
const BUTTON =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 text-body text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring';

export const ProjectInsights = forwardRef<HTMLDivElement, ProjectInsightsProps>(function ProjectInsights(
  {
    title, insights, projects, summary, columns = 5, loading = false, error, onRetry, force_locale,
    className, ...rest
  },
  ref,
) {
  const t = translatorFor('project-insights');
  const locale = force_locale || undefined;
  const numberFormat = new Intl.NumberFormat(locale ?? 'en-US', { maximumFractionDigits: 2 });
  const dateFormat = new Intl.DateTimeFormat(locale ?? 'en-US', { dateStyle: 'medium' });
  const summaryId = useId();
  const insightList = insights ?? [];
  const projectList = projects ?? [];
  const projectName = new Map(projectList.map((project) => [project.id, project.name]));
  const joined = insightList.map((insight) => ({
    label: projectName.get(insight.projectId) ?? insight.label,
    value: insight.value,
  }));
  const legendItems: Array<LegendItem> = joined.map((entry, index) => ({
    label: entry.label,
    color: seriesToken(index),
    value: entry.value,
  }));
  const states = [loading ? 'loading' : null, error ? 'error' : null].filter(Boolean).join(' ');
  const empty = !loading && !error && insightList.length === 0 && projectList.length === 0;
  const gridStyle = { '--pi-columns': String(Math.max(1, columns)) } as CSSProperties;
  const summaryText =
    summary ?? (joined.length ? `${t('radarSummary')} ${joined.map((entry) => `${entry.label}: ${numberFormat.format(entry.value)}`).join(', ')}.` : t('empty'));
  const formatDate = (value: string | null | undefined) => {
    if (!value) return '';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : dateFormat.format(date);
  };
  const initialsOf = (name: string) => {
    const words = name.trim().split(/\s+/).filter(Boolean);
    if (!words.length) return '';
    if (words.length === 1) return words[0].slice(0, 2).toLocaleUpperCase();
    return `${words[0][0]}${words[words.length - 1][0]}`.toLocaleUpperCase();
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="project-insights"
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
      </header>

      <div data-part="indicator" hidden={!loading} role="status" className={INDICATOR}>
        <Skeleton variant="kpi" />
      </div>

      <div data-part="error" hidden={!error} role={error ? 'alert' : undefined} className={ERROR}>
        <p className={ERROR_TEXT}>{error ?? t('error')}</p>
        {onRetry ? (
          <button type="button" className={BUTTON} onClick={onRetry}>
            {t('retry')}
          </button>
        ) : null}
      </div>

      <div data-part="grid" data-columns={columns} style={gridStyle} hidden={Boolean(error)} className={GRID}>
        <div data-part="radar" className={[CARD, RADAR].join(' ')}>
          <div role="img" aria-labelledby={summaryId} className={PLOT} tabIndex={0}>
            {!loading && joined.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={joined}>
                  <PolarGrid stroke="var(--color-border-default)" />
                  <PolarAngleAxis dataKey="label" tick={{ fill: 'var(--color-text-body)', fontSize: 12 }} />
                  <PolarRadiusAxis tick={{ fill: 'var(--color-text-body)', fontSize: 12 }} axisLine={false} />
                  <Tooltip {...TOOLTIP} />
                  <Radar
                    name={t('value')}
                    dataKey="value"
                    stroke="var(--color-chart-series-1)"
                    fill="var(--color-chart-series-1)"
                    fillOpacity={0.25}
                    isAnimationActive
                  />
                </RadarChart>
              </ResponsiveContainer>
            ) : null}
          </div>
          {legendItems.length ? (
            <Legend items={legendItems} />
          ) : null}
        </div>

        <div className={CARD}>
          <ul data-part="list" className={LIST}>
            {projectList.map((project) => {
              const activity = formatDate(project.lastActivity);
              return (
                <li key={project.id} data-part="row" className={ROW}>
                  <span data-part="avatar" role="img" aria-label={project.name} className={AVATAR}>
                    {project.avatarSrc ? (
                      <img src={project.avatarSrc} alt="" aria-hidden="true" className="size-full object-cover" />
                    ) : (
                      <span aria-hidden="true">{initialsOf(project.name)}</span>
                    )}
                  </span>
                  <span className={ROW_BODY}>
                    <span data-part="label" className={LABEL}>
                      {project.name}
                    </span>
                    <span data-part="timestamp" hidden={!activity} className={TIMESTAMP}>
                      {activity ? t('lastActivity', { date: activity }) : ''}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div data-part="empty" hidden={!empty} role={empty ? 'status' : undefined} className={EMPTY}>
        {t('empty')}
      </div>

      <p data-part="summary" id={summaryId} className={SUMMARY}>
        {summaryText}
      </p>
    </div>
  );
});
