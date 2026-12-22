/**
 * Chart card rendering line, bar, flow, pie, radial and data-table views.
 */
import { forwardRef, useEffect, useId, useMemo, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  Treemap,
  XAxis,
  YAxis,
  ZAxis,
  type DotItemDotProps,
  type TooltipContentProps,
  type TreemapNode,
} from 'recharts';
import { translatorFor } from '../messages';
import { Button } from '../button/Button';
import { Legend } from '../legend/Legend';
import { tokenPx } from '../core/_kit/react';
import type { LegendItem } from '../types';

export type ChartType = 'line' | 'bar' | 'flow' | 'pie' | 'radial' | 'data' | 'area' | 'radar' | 'scatter' | 'treemap';

/** The payload a custom tooltip renderer receives for the active or pinned point. */
export interface ChartTooltip {
  label: string;
  series: string;
  value: number | null;
}

/** Axis labels and grid contract shared by the cartesian chart types. */
export interface ChartAxes {
  x?: string;
  y?: string;
  grid?: boolean;
}

/** The plot margin contract, in pixels. */
export interface ChartMargin {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}

/** Series property overrides aligned to areas, bars, lines, points and radars. */
export interface ChartProperties {
  areaOpacity?: number;
  barRadius?: number;
  lineWidth?: number;
  pointRadius?: number;
  radarOpacity?: number;
}

export interface ChartNarrow {
  maxSeries?: number;
  legend?: 'toggle' | 'name';
  ticks?: number;
  touch?: boolean;
}

export interface ChartProps extends Omit<HTMLAttributes<HTMLDivElement>, 'data'> {
  type?: ChartType;
  data?: Array<Record<string, unknown>>;
  summary?: string;
  force_locale?: string;
  narrow?: ChartNarrow;
  loading?: boolean;
  error?: string;
  /** The error frame's recovery control. With it, the error part renders the library's Button. */
  onRetry?: () => void;
  /** Custom tooltip content for the active point or the pinned series. */
  renderTooltip?: (payload: ChartTooltip) => ReactNode | null;
  /** Axis labels and grid switch shared by line, bar, flow, area and scatter charts. */
  axes?: ChartAxes | null;
  /** Plot margin in pixels, forwarded to the chart layout and recorded on the root. */
  margin?: ChartMargin | null;
  /** Explicit series keys, replacing inference from the dataset shape. */
  seriesKeys?: Array<string> | null;
  /** Stack bars and areas in one stack. */
  stacked?: boolean;
  /** Series properties aligned to areas, bars, lines, points and radars. */
  properties?: ChartProperties | null;
  /** Render the series table as a non-visual alternative beside the plot. */
  accessibleTable?: boolean;
}

type Row = Record<string, unknown>;

/** The one empty dataset every non-plot frame passes: a stable identity, so a spinner does not re-lay the chart. */
const NO_ROWS: Array<Row> = [];
/** The palette's length: the six colourblind-safe series tokens the drawing and the key both read. */
const SERIES_SLOTS = 6;
/** contract.json chart.target.minW/minH -- the hit target the pin must offer. */
const TARGET_MIN = 44;
/**
 * Names the colourblind-safe series custom property for an index.
 *
 * @param index - Series index.
 * @returns Custom property name for the series colour.
 */
const seriesToken = (index: number) => `--color-chart-series-${(index % SERIES_SLOTS) + 1}`;
/**
 * Resolves a series colour to a var() reference for recharts marks.
 *
 * @param index - Series index.
 * @returns CSS var() reference for the series colour.
 */
const seriesColor = (index: number) => `var(${seriesToken(index)})`;

/**
 * The tooltip surface, from the theme's own tokens. Left to itself recharts paints its DefaultTooltipContent
 * box -- `backgroundColor: '#fff'`, `border: '1px solid #ccc'`, item `color: '#000'`
 * (node_modules/recharts/es6/component/DefaultTooltipContent.js:34-43) -- a white box on every dark surface.
 */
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

/**
 * Derives the category and numeric series keys from the dataset shape.
 *
 * @param rows - Dataset rows.
 * @returns Category key and series keys.
 */
function shapeOf(rows: Array<Row>, seriesKeys?: Array<string> | null): { category: string | null; series: Array<string> } {
  const first = rows.find((row) => row && typeof row === 'object');
  if (!first) return { category: null, series: [] };
  const keys = Object.keys(first);
  const category = keys.find((key) => rows.some((row) => typeof row[key] === 'string')) ?? keys[0] ?? null;
  const inferred = keys.filter((key) => key !== category && rows.some((row) => typeof row[key] === 'number'));
  const declared = Array.isArray(seriesKeys) ? seriesKeys.filter((key) => typeof key === 'string' && key !== category) : [];
  return { category, series: declared.length ? declared : inferred };
}

/**
 * Tracks whether the viewport is at or below the narrow breakpoint.
 *
 * @returns True while the viewport matches the narrow media query.
 */
function useNarrow(): boolean {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const declared = getComputedStyle(document.documentElement).getPropertyValue('--breakpoint-sm').trim();
    const mql = window.matchMedia(`(max-width: ${declared || '640px'})`);
    const sync = () => setNarrow(mql.matches);
    sync();
    mql.addEventListener('change', sync);
    return () => mql.removeEventListener('change', sync);
  }, []);
  return narrow;
}

/**
 * The chart's numeric tokens, resolved from the document the way `useNarrow` reads `--breakpoint-sm`:
 * recharts takes numbers, the library keeps its lengths in CSS. `--component-chart-series-stroke-width`
 * and `--component-chart-area-opacity` are not yet in tokens.css, so the shipped value stands until they
 * land (the fallback is the value this component already drew, never a new number).
 *
 * @returns Resolved tick font size, stroke width and area opacity.
 */
function useChartMetrics(): { tickFontSize: number; strokeWidth: number; areaOpacity: number } {
  const [metrics, setMetrics] = useState({ tickFontSize: 12, strokeWidth: 2, areaOpacity: 0.25 });
  useEffect(() => {
    const el = document.documentElement;
    setMetrics({
      tickFontSize: tokenPx(el, 'component-chart-label-size', 12),
      strokeWidth: tokenPx(el, 'component-chart-series-stroke-width', 2),
      areaOpacity: tokenPx(el, 'component-chart-area-opacity', 0.25),
    });
  }, []);
  return metrics;
}

/**
 * The plot is recharts, out of the box: LineChart / BarChart / AreaChart / PieChart / RadialBarChart own the
 * scales, the axes, the grid, the marks and the tooltip. This file styles them through the props recharts
 * declares and through Tailwind classes — it computes no coordinate and draws no path of its own. The key is
 * the library's own Legend (§23), the tooltip and the axis metrics read this library's tokens, and the card,
 * the plot frame, the loading / empty / error states, the pinned readout and the summary are this component's
 * own chrome.
 */
export const Chart = forwardRef<HTMLDivElement, ChartProps>(function Chart(
  {
    type = 'line', data, summary, force_locale, narrow, loading = false, error, onRetry,
    renderTooltip, axes, margin, seriesKeys, stacked = false, properties, accessibleTable = false,
    className, style, ...rest
  },
  ref,
) {
  const t = translatorFor('chart');
  const isNarrow = useNarrow();
  const metrics = useChartMetrics();
  const rows = useMemo(() => (Array.isArray(data) ? data.filter((row) => row && typeof row === 'object') : []), [data]);
  const shape = useMemo(() => shapeOf(rows, seriesKeys), [rows, seriesKeys]);
  const [pinned, setPinned] = useState<{ series: string; row: number } | null>(null);
  const summaryId = useId();

  const tickBudget = isNarrow ? narrow?.ticks ?? 3 : 6;
  const canPin = !isNarrow || narrow?.touch !== false;

  const locale = force_locale || undefined;
  const numberFormat = useMemo(() => new Intl.NumberFormat(locale ?? 'en-US', { maximumFractionDigits: 2 }), [locale]);
  const shortFormat = useMemo(() => new Intl.NumberFormat(locale ?? 'en-US', { notation: 'compact', maximumFractionDigits: 1 }), [locale]);

  const empty = rows.length === 0 || shape.series.length === 0;
  const showPlot = !loading && !error && !empty;
  const showEmpty = !loading && !error && empty;
  const showError = !loading && Boolean(error);
  // Pie and gauge have no cartesian axes; cartesian types share the toggling key.
  const cartesian = type === 'line' || type === 'bar' || type === 'flow' || type === 'area';

  const categories = rows.map((row) => String(shape.category ? row[shape.category] : ''));

  /** The series the frame can key: the palette is six tokens, so a seventh would repeat series-1's colour. */
  const keyedSeries = useMemo(() => shape.series.slice(0, SERIES_SLOTS), [shape.series]);

  // narrow.maxSeries caps drawn series; the key keeps all and toggles back.
  const cap = isNarrow ? Math.max(1, narrow?.maxSeries ?? 2) : SERIES_SLOTS;
  const defaultKeys = useMemo(() => keyedSeries.slice(0, cap), [keyedSeries, cap]);
  const [extraKeys, setExtraKeys] = useState<Array<string>>([]);
  const [droppedKeys, setDroppedKeys] = useState<Array<string>>([]);

  const drawnSeries = useMemo(
    () => keyedSeries.filter((key) => (defaultKeys.includes(key) && !droppedKeys.includes(key)) || extraKeys.includes(key)),
    [keyedSeries, defaultKeys, droppedKeys, extraKeys],
  );

  const extent = useMemo(
    () => rows.flatMap((row) => drawnSeries.map((key) => Number(row[key])).filter((n) => Number.isFinite(n))),
    [rows, drawnSeries],
  );

  // The radial gauge's scale, and the value it points at.
  const radialMax = Math.max(100, ...extent);
  const centerValue = type === 'radial' ? Number(rows[0]?.[shape.series[0]] ?? 0) : null;

  const accessibleName = summary ?? (shape.series.length ? shape.series.join(', ') : t('empty'));
  const pinnedValue = pinned ? Number(rows[pinned.row]?.[pinned.series]) : null;

  /** A tap on a mark pins its series in the readout. Recharts hands an adapted mark the datum and its index
   *  and the curve only the raw event, so the index is read where it is present and the last row stands in. */
  const onMark = (key: string) => (...args: Array<unknown>) => {
    if (!canPin) return;
    const index = args.find((arg): arg is number => typeof arg === 'number' && Number.isInteger(arg) && arg >= 0 && arg < rows.length);
    setPinned((prev) => (prev?.series === key ? null : { series: key, row: index ?? rows.length - 1 }));
  };

  /** The key's own toggle: it adds the series back or drops it, so no series is ever unreachable. */
  const onLegendToggle = ({ index, hidden }: { index: number; hidden: boolean }) => {
    const key = keyedSeries[index];
    if (!key) return;
    if (hidden) {
      setExtraKeys((keys) => keys.filter((k) => k !== key));
      if (defaultKeys.includes(key)) setDroppedKeys((keys) => (keys.includes(key) ? keys : [...keys, key]));
      setPinned((prev) => (prev?.series === key ? null : prev));
    } else {
      setDroppedKeys((keys) => keys.filter((k) => k !== key));
      if (!defaultKeys.includes(key)) setExtraKeys((keys) => (keys.includes(key) ? keys : [...keys, key]));
    }
  };

  /** The keyboard twin of the tap: a tabstop on the plot, arrow keys select a series, Enter/Space toggles the
   *  pin, Escape releases it. The pinned value is announced through the readout live region. */
  const onPlotKey = (event: { key: string; preventDefault: () => void }) => {
    if (!drawnSeries.length) return;
    const at = pinned ? drawnSeries.indexOf(pinned.series) : -1;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      setPinned({ series: drawnSeries[(at + 1) % drawnSeries.length], row: pinned?.row ?? 0 });
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      setPinned({ series: drawnSeries[(at - 1 + drawnSeries.length) % drawnSeries.length], row: pinned?.row ?? 0 });
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setPinned((prev) => (prev ? null : { series: drawnSeries[0], row: 0 }));
    } else if (event.key === 'Escape' && pinned) {
      event.preventDefault();
      setPinned(null);
    }
  };

  // narrow.ticks thins the x axis on narrow frames only.
  const xInterval = isNarrow ? Math.max(0, Math.ceil(categories.length / Math.max(2, tickBudget)) - 1) : undefined;
  const tooltipFormat = (value: unknown) => (typeof value === 'number' ? numberFormat.format(value) : String(value ?? ''));

  const strokeWidth = properties?.lineWidth ?? metrics.strokeWidth;
  const areaOpacity = properties?.areaOpacity ?? metrics.areaOpacity;
  const barRadius = properties?.barRadius ?? 0;
  const pointRadius = properties?.pointRadius ?? 3;
  const radarOpacity = properties?.radarOpacity ?? areaOpacity;

  const propertyVars = properties
    ? ({
        '--chart-line-width': String(strokeWidth),
        '--chart-area-opacity': String(areaOpacity),
        '--chart-bar-radius': String(barRadius),
        '--chart-point-radius': String(pointRadius),
        '--chart-radar-opacity': String(radarOpacity),
      } as CSSProperties)
    : undefined;

  const axisProps = {
    stroke: 'var(--color-text-body)',
    tick: { fill: 'var(--color-text-body)', fontSize: metrics.tickFontSize },
    tickLine: false,
  } as const;

  const customTooltip = renderTooltip
    ? (props: TooltipContentProps) => {
        const entry = props.payload?.[0];
        const rawValue = entry?.value;
        const numeric = Array.isArray(rawValue) ? Number(rawValue[0]) : typeof rawValue === 'number' ? rawValue : Number(rawValue);
        const value = rawValue == null || !Number.isFinite(numeric) ? null : numeric;
        const label = props.label == null ? '' : String(props.label);
        return renderTooltip({ label, series: String(entry?.name ?? ''), value }) ?? null;
      }
    : undefined;

  const tooltipNode = customTooltip ? (
    <Tooltip content={customTooltip} {...TOOLTIP} />
  ) : (
    <Tooltip formatter={tooltipFormat} {...TOOLTIP} />
  );

  /** The dot recharts draws, plus the 44 px target the contract requires: a transparent circle over the mark,
   *  so the visible stroke keeps its line and the pointer gets a real hit area. */
  const dotFor = (colour: string, pin: (...args: Array<unknown>) => void) => (dot: DotItemDotProps) =>
    typeof dot.cx === 'number' && typeof dot.cy === 'number' ? (
      <g key={`dot-${dot.index}`}>
        <circle className="recharts-dot recharts-line-dot" cx={dot.cx} cy={dot.cy} r={pointRadius} fill="var(--color-surface-raised)" stroke={colour} />
        <circle cx={dot.cx} cy={dot.cy} r={TARGET_MIN / 2} fill="transparent" pointerEvents="all" onClick={() => pin(dot.index)} />
      </g>
    ) : null;

  const stackId = stacked ? 'stack' : undefined;
  const chartMargin = margin ?? undefined;

  const cartesianChart =
    type === 'bar' ? (
      <BarChart data={rows} margin={chartMargin}>
        <CartesianGrid stroke="var(--color-border-default)" />
        <XAxis dataKey={shape.category ?? undefined} interval={xInterval} {...axisProps} />
        <YAxis tickFormatter={shortFormat.format} {...axisProps} />
        {tooltipNode}
        {drawnSeries.map((key) => (
          <Bar
            key={key}
            dataKey={key}
            stackId={stackId}
            radius={barRadius ? [barRadius, barRadius, 0, 0] : undefined}
            fill={seriesColor(shape.series.indexOf(key))}
            isAnimationActive
            onClick={onMark(key)}
          />
        ))}
      </BarChart>
    ) : type === 'flow' || type === 'area' ? (
      <AreaChart data={rows} margin={chartMargin}>
        <CartesianGrid stroke="var(--color-border-default)" />
        <XAxis dataKey={shape.category ?? undefined} interval={xInterval} {...axisProps} />
        <YAxis tickFormatter={shortFormat.format} {...axisProps} />
        {tooltipNode}
        {drawnSeries.map((key) => {
          const colour = seriesColor(shape.series.indexOf(key));
          return (
            <Area
              key={key}
              dataKey={key}
              stackId={stackId}
              stroke={colour}
              strokeWidth={strokeWidth}
              fill={colour}
              fillOpacity={areaOpacity}
              isAnimationActive
              onClick={onMark(key)}
            />
          );
        })}
      </AreaChart>
    ) : (
      <LineChart data={rows} margin={chartMargin}>
        <CartesianGrid stroke="var(--color-border-default)" />
        <XAxis dataKey={shape.category ?? undefined} interval={xInterval} {...axisProps} />
        <YAxis tickFormatter={shortFormat.format} {...axisProps} />
        {tooltipNode}
        {drawnSeries.map((key) => (
          <Line
            key={key}
            dataKey={key}
            stroke={seriesColor(shape.series.indexOf(key))}
            strokeWidth={strokeWidth}
            dot={dotFor(seriesColor(shape.series.indexOf(key)), onMark(key))}
            isAnimationActive
            onClick={onMark(key)}
          />
        ))}
      </LineChart>
    );

  // Pie uses dataset rows as slices; legend entries are one per row.
  const pieChart = (
    <PieChart>
      {tooltipNode}
      <Pie data={rows} dataKey={shape.series[0]} nameKey={shape.category ?? undefined}>
        {rows.map((row, index) => (
          <Cell key={categories[index] || index} fill={seriesColor(index)} />
        ))}
      </Pie>
    </PieChart>
  );

  // Gauge reads a fixed scale; no axis ticks, inner radius keeps contrast.
  const radialChart = (
    <RadialBarChart data={rows} innerRadius="60%">
      <PolarAngleAxis type="number" domain={[0, radialMax]} tick={false} axisLine={false} />
      <RadialBar dataKey={shape.series[0]} fill={seriesColor(0)} background={{ fill: 'var(--color-surface-mask)' }} isAnimationActive />
    </RadialBarChart>
  );

  // Radar: one polar series per numeric key, each distinguishable by the legend key and series token.
  const radarChart = (
    <RadarChart data={rows}>
      <PolarGrid stroke="var(--color-border-default)" />
      <PolarAngleAxis
        dataKey={shape.category ?? undefined}
        tick={{ fill: 'var(--color-text-body)', fontSize: metrics.tickFontSize }}
      />
      <PolarRadiusAxis tick={{ fill: 'var(--color-text-body)', fontSize: metrics.tickFontSize }} axisLine={false} />
      {tooltipNode}
      {drawnSeries.map((key) => {
        const colour = seriesColor(shape.series.indexOf(key));
        return (
          <Radar
            key={key}
            name={key}
            dataKey={key}
            stroke={colour}
            fill={colour}
            fillOpacity={radarOpacity}
            isAnimationActive
            onClick={onMark(key)}
          />
        );
      })}
    </RadarChart>
  );

  // Scatter: rows plotted by index on x and each series value on y; one scatter layer per series.
  const scatterPoints = (key: string) =>
    rows
      .map((row, index) => ({ x: index, y: Number(row[key]), name: categories[index] ?? String(index) }))
      .filter((point) => Number.isFinite(point.y));
  const scatterChart = (
    <ScatterChart margin={chartMargin}>
      <CartesianGrid stroke="var(--color-border-default)" />
      <XAxis
        type="number"
        dataKey="x"
        domain={[-0.5, Math.max(0.5, rows.length - 0.5)]}
        allowDecimals={false}
        tickFormatter={(value: number) => categories[Math.round(value)] ?? String(value)}
        {...axisProps}
      />
      <YAxis type="number" dataKey="y" tickFormatter={shortFormat.format} {...axisProps} />
      <ZAxis range={[Math.max(4, pointRadius * pointRadius * 4), Math.max(4, pointRadius * pointRadius * 4)]} />
      {tooltipNode}
      {drawnSeries.map((key) => (
        <Scatter
          key={key}
          name={key}
          data={scatterPoints(key)}
          fill={seriesColor(shape.series.indexOf(key))}
          isAnimationActive={false}
          onClick={onMark(key)}
        />
      ))}
    </ScatterChart>
  );

  // Treemap: one tile per category row, sized by the first numeric series and painted from the series token.
  const treemapData = rows.map((row, index) => ({
    name: String(shape.category ? row[shape.category] : index),
    size: Math.max(0, Number(row[shape.series[0]]) || 0),
    fill: seriesColor(index),
  }));
  const renderTreemapNode = (node: TreemapNode) => {
    const x = Number(node.x ?? 0);
    const y = Number(node.y ?? 0);
    const width = Math.max(0, Number(node.width ?? 0));
    const height = Math.max(0, Number(node.height ?? 0));
    const fill = typeof node.fill === 'string' ? node.fill : seriesColor(Number(node.index ?? 0));
    return (
      <g>
        <rect x={x} y={y} width={width} height={height} fill={fill} stroke="var(--color-border-default)" />
        {width > 48 && height > 20 ? (
          <text x={x + 6} y={y + 16} fill="var(--color-text-inverse)" fontSize={metrics.tickFontSize}>
            {String(node.name ?? '')}
          </text>
        ) : null}
      </g>
    );
  };
  const treemapChart = (
    <Treemap data={treemapData} dataKey="size" nameKey="name" content={renderTreemapNode} isAnimationActive />
  );

  const dataTable = (
    <table data-part="series" className="w-full border-separate border-spacing-0 text-caption text-text-body">
      <thead>
        <tr>
          {[shape.category, ...shape.series].filter((key): key is string => Boolean(key)).map((key) => (
            <th key={key} scope="col" data-part="column-header" className="border-b-[length:var(--border-width-hairline)] border-border-default px-2 py-1 text-start whitespace-nowrap">
              {key}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr key={index}>
            {[shape.category, ...shape.series].filter((key): key is string => Boolean(key)).map((key) => (
              <td key={key} data-part="cell" className="border-b-[length:var(--border-width-hairline)] border-border-default px-2 py-1 whitespace-nowrap">
                {typeof row[key] === 'number' ? numberFormat.format(row[key] as number) : String(row[key] ?? '')}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );

  /**
   * §23 — one entry per thing the drawing keys: a series for the cartesian frames and the gauge, a row (a
   * slice) for the pie. Only the cartesian key can be toggled — the cap it exists to lift is the series cap.
   */
  const legendItems: Array<LegendItem> = useMemo(() => {
    if (type === 'data') return [];
    if (type === 'pie' || type === 'treemap') {
      return rows.map((row, index) => ({ label: String(shape.category ? row[shape.category] : index), color: seriesToken(index) }));
    }
    if (type === 'radial') return shape.series[0] ? [{ label: shape.series[0], color: seriesToken(0) }] : [];
    return keyedSeries.map((key) => ({ label: key, color: seriesToken(shape.series.indexOf(key)) }));
  }, [type, rows, shape, keyedSeries]);

  const legendToggleable = cartesian && narrow?.legend !== 'name';
  const hiddenIndices = cartesian ? keyedSeries.map((_, index) => index).filter((index) => !drawnSeries.includes(keyedSeries[index])) : [];

  const states = [loading ? 'loading' : null, showEmpty ? 'empty' : null, showError ? 'error' : null, pinned ? 'pinned' : null]
    .filter(Boolean)
    .join(' ');

  const pinnedTooltip =
    pinned && renderTooltip
      ? renderTooltip({
          label: categories[pinned.row] ?? '',
          series: pinned.series,
          value: pinnedValue !== null && Number.isFinite(pinnedValue) ? pinnedValue : null,
        })
      : null;

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="chart"
      data-part="root"
      data-state={states || undefined}
      data-stacked={stacked ? 'true' : undefined}
      data-margin={margin ? JSON.stringify(margin) : undefined}
      aria-busy={loading || undefined}
      style={{ ...propertyVars, ...style }}
      className={`motion-safe:active:animate-[ds-save-pop_var(--duration-slow)_var(--easing-standard)] flex w-full flex-col gap-2 text-text-body ${className ?? ''}`}
    >
      {/* Card surface shared by plot and key; Legend sits below the frame. */}
      <div className="ds-card-enter relative flex w-full flex-col gap-2 overflow-hidden rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2">
        <div data-part="body" className="relative w-full" style={{ height: 'var(--component-chart-height)' }}>
          {showPlot && type === 'data' ? (
            // Data drawing replaces the plot and scrolls sideways rather than clipping.
            <div className="h-full overflow-x-auto">{dataTable}</div>
          ) : null}
          {showPlot && type !== 'data' && accessibleTable ? (
            // Non-visual alternative: the same rows, readable by assistive tech beside the plot.
            <div className="sr-only">{dataTable}</div>
          ) : null}
          {showPlot && type !== 'data' ? (
            // The plot carries the role; readout and error siblings stay outside.
            <div
              className="h-full w-full focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring"
              role={type === 'radial' ? 'progressbar' : 'img'}
              aria-labelledby={summaryId}
              tabIndex={canPin ? 0 : undefined}
              onKeyDown={onPlotKey}
              {...(type === 'radial'
                ? {
                    'aria-valuenow': Math.round(Math.max(0, Math.min(radialMax, centerValue!))),
                    'aria-valuemin': 0,
                    'aria-valuemax': Math.round(radialMax),
                  }
                : {})}
            >
              <ResponsiveContainer width="100%" height="100%">
                {type === 'pie'
                  ? pieChart
                  : type === 'radial'
                    ? radialChart
                    : type === 'radar'
                      ? radarChart
                      : type === 'scatter'
                        ? scatterChart
                        : type === 'treemap'
                          ? treemapChart
                          : cartesianChart}
              </ResponsiveContainer>
            </div>
          ) : null}
          {showPlot && axes?.x ? (
            <span
              data-part="axis-label"
              className="pointer-events-none absolute bottom-0 end-1 whitespace-nowrap bg-surface-raised px-1 text-caption text-text-muted"
            >
              {axes.x}
            </span>
          ) : null}
          {showPlot && axes?.y ? (
            <span
              data-part="axis-label"
              className="pointer-events-none absolute start-0 top-0 whitespace-nowrap bg-surface-raised px-1 text-caption text-text-muted"
            >
              {axes.y}
            </span>
          ) : null}
          {showPlot && renderTooltip ? (
            <div
              data-part="tooltip"
              hidden={!pinnedTooltip}
              className="absolute start-1 top-6 z-10 max-w-full whitespace-normal break-words rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-[var(--component-tooltip-bg)] px-2 py-1 text-caption text-[var(--component-tooltip-fg)]"
            >
              {pinnedTooltip}
            </div>
          ) : null}
          <div data-part="indicator" hidden={!loading} className="absolute inset-0 flex items-center justify-center bg-surface-raised">
            <span aria-hidden="true" className="size-6 rounded-full border-[length:var(--border-width-thin)] border-border-strong border-t-transparent ds-spin" />
          </div>
          <span
            data-part="center-value"
            hidden={type !== 'radial'}
            className="absolute inset-0 flex items-center justify-center whitespace-nowrap text-heading font-semibold text-text-heading"
          >
            {centerValue === null ? '' : numberFormat.format(centerValue)}
          </span>
          <span
            data-part="readout"
            hidden={!pinned}
            aria-live="polite"
            data-series={pinned?.series}
            data-value={pinned && Number.isFinite(pinnedValue) ? numberFormat.format(pinnedValue as number) : undefined}
            className="absolute inset-x-0 top-0 whitespace-nowrap bg-surface-raised px-2 py-1 text-caption text-text-body"
          >
            {pinned ? `${pinned.series}: ${Number.isFinite(pinnedValue) ? numberFormat.format(pinnedValue as number) : ''}` : ''}
          </span>
          <div data-part="empty" role={showEmpty ? 'status' : undefined} hidden={!showEmpty} className="absolute inset-0 flex items-center justify-center">
            <p className="whitespace-normal break-words text-caption text-text-body">{t('empty')}</p>
          </div>
          <div data-part="error" role={showError ? 'alert' : undefined} hidden={!showError} className="absolute inset-0 flex flex-col items-center justify-center gap-2">
            <p className="whitespace-normal break-words text-caption text-error [overflow-wrap:anywhere]">{error ?? t('error')}</p>
            {onRetry ? (
              <Button variant="outline" size="sm" onActivate={onRetry}>
                {t('retry')}
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      {showPlot && legendItems.length ? (
        <Legend items={legendItems} hidden={hiddenIndices} onToggle={legendToggleable ? onLegendToggle : undefined} />
      ) : null}

      <p data-part="summary" id={summaryId} className="whitespace-normal break-words text-caption text-text-body">
        {accessibleName}
      </p>
    </div>
  );
});
