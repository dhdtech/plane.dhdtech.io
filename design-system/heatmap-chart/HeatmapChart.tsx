/** HeatmapChart renders a token-coloured heat matrix with keyboard navigation and table views. */
import { HeatmapRect, type RectCell } from '@visx/heatmap';
import { forwardRef, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type HTMLAttributes } from 'react';
import { Button } from '../button/Button';
import { breakpointValue, useMediaQuery } from '../core/_kit/use-core';
import { EmptyState } from '../empty-state/EmptyState';
import { ErrorState } from '../error-state/ErrorState';
import { Legend } from '../legend/Legend';
import { translatorFor } from '../messages';
import { Skeleton } from '../skeleton/Skeleton';
import type { HeatCell } from '../types';

export type HeatmapScale = 'sequential' | 'diverging';

export interface HeatmapChartProps extends Omit<HTMLAttributes<HTMLDivElement>, 'data' | 'onSelect'> {
  data: Array<HeatCell>;
  xLabels: Array<string>;
  yLabels: Array<string>;
  scale?: HeatmapScale;
  summary?: string;
  force_locale?: string;
  loading?: boolean;
  error?: string;
  onSelect?: (cell: HeatCell) => void;
}

/** The heat-cell's base size is the system's own token -- `--component-heat-cell-size`, read from the
 *  root -- never a literal here. A heat-cell is square, so one number drives binWidth, binHeight and both
 *  scale steps. */
const CELL_TOKEN = '--component-heat-cell-size';
/**
 * Read the heat-cell size token in pixels.
 *
 * @returns The resolved cell size, or 0 without a document.
 */
const readCellPx = (): number =>
  typeof document === 'undefined'
    ? 0
    : parseFloat(getComputedStyle(document.documentElement).getPropertyValue(CELL_TOKEN)) || 0;
const AXIS = { left: 96, top: 28, right: 12, bottom: 12 };
/** The 1 px inset a heat-cell keeps inside its slot. It is `@visx/heatmap`'s own `gap`: the library draws each
 *  rect `binWidth - gap` wide and shifts it `gap` down, and `x0` shifts it the same on x -- so one number
 *  insets all four sides and no coordinate is computed here. */
const GAP = 1;
/** The ramp's two ends are tokens, never literals: the low end is the mark colour, the high end the accent. */
const RAMP_LOW = 'var(--color-chart-series-1)';
const RAMP_HIGH = 'var(--color-chart-series-4)';
/** The ramp's top opacity is capped so the in-cell value label -- `--color-text-heading`, drawn ON the
 *  cell -- keeps >=4.5:1 against the fill it sits on. Measured at 0.5, the whole ramp clears AA in both
 *  themes: the worst cell is the dark-theme RAMP_HIGH at 4.72:1; light-theme RAMP_LOW is 7.19:1. */
const RAMP_MAX_OPACITY = 0.5;
const RAMP_STEP_SEQUENTIAL = RAMP_MAX_OPACITY - 0.16;
const RAMP_STEP_DIVERGING = RAMP_MAX_OPACITY - 0.2;

/**
 * Clamp a number into the 0 to 1 range.
 *
 * @param n - Number to clamp.
 * @returns The clamped value.
 */
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

// Matrix shape for @visx/heatmap: one datum per column carrying its bins.
interface HeatColumn {
  xLabel: string;
  bins: Array<HeatBin>;
}
interface HeatBin {
  yLabel: string;
  cell: HeatCell | null;
}

export const HeatmapChart = forwardRef<HTMLDivElement, HeatmapChartProps>(function HeatmapChart(
  { data, xLabels, yLabels, scale = 'sequential', summary, force_locale, loading = false, error, onSelect, className, ...rest },
  ref,
) {
  const t = translatorFor('heatmap-chart');
  const narrow = useMediaQuery(`(width < ${breakpointValue('md', '768px')})`);
  // heatmap-chart has no empty/error keys; use the chart catalogue's copies.
  const shared = translatorFor('chart');
  const summaryId = useId();
  const cellRefs = useRef(new Map<string, HTMLElement | SVGElement>());
  const [selected, setSelected] = useState<HeatCell | null>(null);
  const [asTable, setAsTable] = useState(false);
  // Keyboard cursor drives roving tabindex, focus ring and arrow walk.
  const [focus, setFocus] = useState<{ xi: number; yi: number }>({ xi: 0, yi: 0 });
  const [cellPx, setCellPx] = useState(readCellPx);
  useEffect(() => setCellPx(readCellPx()), []);
  const CELL = { w: cellPx, h: cellPx };

  const cells = useMemo(() => (Array.isArray(data) ? data.filter((cell) => cell && typeof cell === 'object') : []), [data]);
  const x = useMemo(() => (Array.isArray(xLabels) ? xLabels : []), [xLabels]);
  const y = useMemo(() => (Array.isArray(yLabels) ? yLabels : []), [yLabels]);

  const locale = force_locale || undefined;
  const numberFormat = useMemo(() => new Intl.NumberFormat(locale ?? 'en-US', { maximumFractionDigits: 2 }), [locale]);

  const values = cells.map((cell) => Number(cell.value)).filter((n) => Number.isFinite(n));
  const min = values.length ? Math.min(...values) : 0;
  const max = values.length ? Math.max(...values) : 1;
  const midpoint = (min + max) / 2;

  const empty = cells.length === 0 || x.length === 0 || y.length === 0;
  const showMatrix = !loading && !error && !empty;
  const showEmpty = !loading && !error && empty;
  const showError = !loading && Boolean(error);

  /** Both ramps are token colours with an opacity step, so no reading of a cell depends on its hue alone. */
  const fillOf = (value: number): { fill: string; opacity: number } => {
    if (scale === 'diverging') {
      const span = Math.max(Math.abs(max - midpoint), Math.abs(midpoint - min)) || 1;
      const distance = clamp01(Math.abs(value - midpoint) / span);
      return { fill: value >= midpoint ? RAMP_HIGH : RAMP_LOW, opacity: 0.2 + distance * RAMP_STEP_DIVERGING };
    }
    const span = max - min || 1;
    return { fill: RAMP_LOW, opacity: 0.16 + clamp01((value - min) / span) * RAMP_STEP_SEQUENTIAL };
  };

  // Legend stops are the ramp's ends, labelled by value.
  const stops = scale === 'diverging' ? [min, midpoint, max] : [min, (min + max) / 2, max];
  // Fold each stop's alpha into its token colour for the flat legend swatch.
  const legendItems = stops.map((stop) => {
    const { fill, opacity } = fillOf(stop);
    return { label: numberFormat.format(stop), color: `color-mix(in srgb, ${fill} ${Math.round(opacity * 100)}%, transparent)` };
  });
  const peaks = [...cells].sort((a, b) => Number(b.value) - Number(a.value)).slice(0, 3);
  const peakText = peaks.map((cell) => `${cell.y} / ${cell.x}: ${numberFormat.format(Number(cell.value))}`).join(', ');
  // Peak sentence only when the matrix drew; summary still names the group.
  const accessibleName = [summary, showMatrix ? t('peaks', { cells: peakText }) : null].filter(Boolean).join(' ');

  const width = AXIS.left + x.length * CELL.w + AXIS.right;
  const height = AXIS.top + y.length * CELL.h + AXIS.bottom;

  // Library coordinate scales reused for every drawn cell and label.
  const xScale = (column: number) => AXIS.left + column * CELL.w;
  const yScale = (row: number) => AXIS.top + row * CELL.h;

  const keyOf = (xi: number, yi: number) => `${xi}:${yi}`;
  const at = (xi: number, yi: number) => cells.find((cell) => cell.x === x[xi] && cell.y === y[yi]);

  // Grid for @visx/heatmap: columns of bins, each carrying its cell or null.
  const columns = useMemo<Array<HeatColumn>>(() => {
    const index = new Map(cells.map((cell) => [`${cell.y}\u0000${cell.x}`, cell]));
    return x.map((xLabel) => ({
      xLabel,
      bins: y.map((yLabel) => ({ yLabel, cell: index.get(`${yLabel}\u0000${xLabel}`) ?? null })),
    }));
  }, [cells, x, y]);

  /** Arrow keys walk the matrix, one heat-cell at a time; Enter and Space select the focused cell. */
  const onKeyDown = (event: React.KeyboardEvent, xi: number, yi: number) => {
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [xi - 1, yi],
      ArrowRight: [xi + 1, yi],
      ArrowUp: [xi, yi - 1],
      ArrowDown: [xi, yi + 1],
    };
    const next = moves[event.key];
    if (next) {
      event.preventDefault();
      const [nx, ny] = next;
      if (nx < 0 || ny < 0 || nx >= x.length || ny >= y.length) return;
      setFocus({ xi: nx, yi: ny });
      cellRefs.current.get(keyOf(nx, ny))?.focus();
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const cell = at(xi, yi);
      if (cell) setSelected(cell);
      if (cell) onSelect?.(cell);
    }
  };

  // First heat-cell takes focus when the matrix appears, including after loading.
  const focusEntered = useRef(false);
  useEffect(() => {
    if (!showMatrix || focusEntered.current) return;
    focusEntered.current = true;
    setFocus({ xi: 0, yi: 0 });
    cellRefs.current.get(keyOf(0, 0))?.focus({ preventScroll: true });
  }, [showMatrix]);

  const states = [loading ? 'loading' : null, showEmpty ? 'empty' : null, showError ? 'error' : null, selected ? 'selected' : null]
    .filter(Boolean)
    .join(' ');

  // Cell at library geometry; add name, focus and activation.
  const renderCell = (cell: RectCell<HeatColumn, HeatBin>) => {
    const source = cell.bin.cell;
    if (!source) return null;
    const isSelected = selected?.x === source.x && selected?.y === source.y;
    const isFocused = focus.xi === cell.column && focus.yi === cell.row;
    return (
      <rect
        key={`${source.x}-${source.y}`}
        ref={(node) => {
          if (node) cellRefs.current.set(keyOf(cell.column, cell.row), node);
          else cellRefs.current.delete(keyOf(cell.column, cell.row));
        }}
        data-part="heat-cell"
        // A rect needs a role for its accessible name; cell is a button.
        role="button"
        data-state={isSelected ? 'selected' : undefined}
        x={cell.x}
        y={cell.y}
        width={cell.width}
        height={cell.height}
        fill={isSelected ? 'var(--color-surface-selected)' : cell.color}
        fillOpacity={isSelected ? 1 : cell.opacity}
        // Ring marks the focused cell and follows the arrow keys.
        stroke={isSelected || isFocused ? 'var(--color-focus-ring)' : 'transparent'}
        // Constant 2 px stroke keeps box size; colour toggles the ring.
        strokeWidth={2}
        // Roving tabindex: one tab stop for the grid, arrows reach the rest.
        tabIndex={isFocused ? 0 : -1}
        aria-label={`${source.y}, ${source.x}: ${source.formatted ?? numberFormat.format(Number(source.value))}`}
        style={{ '--i': Math.min(cell.row * x.length + cell.column, 8) } as CSSProperties}
        className="ds-bucket-in cursor-pointer [rx:var(--radius-sm)] focus-visible:outline-none focus-visible:stroke-[var(--color-focus-ring)] [transform-box:fill-box] [transform-origin:center] motion-safe:transition-[scale] duration-fast ease-standard"
        onFocus={() => setFocus({ xi: cell.column, yi: cell.row })}
        onClick={() => {
          setSelected(source);
          onSelect?.(source);
        }}
        onKeyDown={(event) => onKeyDown(event, cell.column, cell.row)}
      />
    );
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="heatmap-chart"
      data-part="root"
      data-state={states || undefined}
      aria-busy={loading || undefined}
      className={`flex w-full flex-col gap-2 text-text-body ${className ?? ''}`}
    >
      <div
        data-part="body"
        // Named group, not img: img must not hold focusable controls.
        role="group"
        aria-labelledby={summaryId}
        className="ds-card-enter relative w-full overflow-hidden rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2"
      >
        {/* Never aria-hidden: the frame holds focusable heat-cells. */}
        {/* Fixed cells shrink to fit; maxWidth caps viewBox, h-auto keeps ratio. */}
        {narrow && showMatrix ? (
          asTable ? (
            <table data-part="series" className="w-full table-fixed border-separate border-spacing-0 text-caption text-text-body">
              <tbody data-part="body">
                {y.map((yLabel) => (
                  <tr key={yLabel} data-part="row" className="border-b-[length:var(--border-width-hairline)] border-border-default last:border-b-0">
                    <th scope="row" data-part="label" className="w-24 px-2 py-2 text-start align-top text-caption font-semibold text-text-heading whitespace-normal break-words">
                      {yLabel}
                    </th>
                    <td data-part="cell" className="px-2 py-2 align-top">
                      <div className="flex flex-wrap gap-1">
                        {x.map((xLabel) => {
                          const source = at(x.indexOf(xLabel), y.indexOf(yLabel));
                          if (!source) return null;
                          return (
                            <span key={xLabel} className="inline-flex min-h-[var(--component-heat-cell-size)] items-center gap-1 rounded-sm border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption">
                              <span data-part="label" className="text-caption text-text-muted">{xLabel}</span>
                              <span className="text-caption font-semibold tabular-nums text-text-heading">
                                {source.formatted ?? numberFormat.format(Number(source.value))}
                              </span>
                            </span>
                          );
                        })}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="flex w-full min-w-0 flex-col gap-2">
              {y.map((yLabel, yi) => (
                <div key={yLabel} data-part="row" className="min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-default p-2">
                  <div data-part="label" className="pb-1 text-caption font-semibold text-text-heading">{yLabel}</div>
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(72px,1fr))] gap-2">
                    {x.map((xLabel, xi) => {
                      const source = at(xi, yi);
                      if (!source) return null;
                      const isSelected = selected?.x === source.x && selected?.y === source.y;
                      const isFocused = focus.xi === xi && focus.yi === yi;
                      const { fill, opacity } = fillOf(Number(source.value));
                      return (
                        <button
                          key={`${source.x}-${source.y}`}
                          ref={(node) => {
                            if (node) cellRefs.current.set(keyOf(xi, yi), node);
                            else cellRefs.current.delete(keyOf(xi, yi));
                          }}
                          type="button"
                          data-part="heat-cell"
                          role="button"
                          data-state={isSelected ? 'selected' : undefined}
                          tabIndex={isFocused ? 0 : -1}
                          aria-label={`${source.y}, ${source.x}: ${source.formatted ?? numberFormat.format(Number(source.value))}`}
                          aria-pressed={isSelected}
                          style={{
                            backgroundColor: isSelected
                              ? 'var(--color-surface-selected)'
                              : `color-mix(in srgb, ${fill} ${Math.round(opacity * 100)}%, transparent)`,
                            '--i': Math.min(yi * x.length + xi, 8),
                          } as CSSProperties}
                          className="flex min-h-[var(--component-heat-cell-size)] min-w-[var(--component-heat-cell-size)] flex-col items-center justify-center gap-0.5 rounded-sm border-[length:var(--border-width-hairline)] border-border-default px-1 text-caption text-text-heading focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-inset motion-safe:transition-[scale] duration-fast ease-standard motion-safe:active:scale-[var(--motion-press-scale)]"
                          onFocus={() => setFocus({ xi, yi })}
                          onClick={() => {
                            setSelected(source);
                            onSelect?.(source);
                          }}
                          onKeyDown={(event) => onKeyDown(event, xi, yi)}
                        >
                          <span data-part="label" className="block text-caption text-text-muted">{xLabel}</span>
                          <span data-part="label" className="block text-caption font-semibold tabular-nums text-text-heading">
                            {source.formatted ?? numberFormat.format(Number(source.value))}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : null}

        {!narrow ? (
        <svg
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="xMinYMin meet"
          focusable="false"
          className={asTable ? 'hidden' : 'h-auto w-full'}
          style={asTable ? undefined : { maxWidth: width }}
        >
          {/* Grid is the heat-cell layer; present even without a matrix. */}
          <g data-part="grid">
            {showMatrix ? (
              <HeatmapRect<HeatColumn, HeatBin>
                data={columns}
                xScale={xScale}
                yScale={yScale}
                x0={GAP}
                gap={GAP}
                binWidth={CELL.w - GAP}
                binHeight={CELL.h - GAP}
                bins={(column) => column.bins}
                count={(bin) => Number(bin.cell?.value ?? 0)}
                colorScale={(value) => fillOf(Number(value)).fill}
                opacityScale={(value) => fillOf(Number(value)).opacity}
              >
                {(rects) => {
                  // Grid is column-major; render rows to match keyboard order.
                  const [first] = rects;
                  if (!first) return null;
                  return first.map((_, row) => rects.map((column) => renderCell(column[row])));
                }}
              </HeatmapRect>
            ) : null}
          </g>

          {showMatrix ? (
            <>
              <g data-part="axis">
                {y.map((label, yi) => (
                  <text
                    key={label}
                    data-part="label"
                    x={AXIS.left - 8}
                    y={yScale(yi) + CELL.h / 2 + 4}
                    textAnchor="end"
                    className="fill-[var(--color-text-body)] text-xs"
                  >
                    {label}
                  </text>
                ))}
              </g>
              <g data-part="axis">
                {x.map((label, xi) => (
                  <text
                    key={label}
                    data-part="label"
                    x={xScale(xi) + CELL.w / 2}
                    y={AXIS.top - 8}
                    textAnchor="middle"
                    className="fill-[var(--color-text-body)] text-xs"
                  >
                    {label}
                  </text>
                ))}
              </g>
              {/* Every cell carries number and accessible name, not hue alone. */}
              {cells.map((cell) => {
                const xi = x.indexOf(cell.x);
                const yi = y.indexOf(cell.y);
                if (xi < 0 || yi < 0) return null;
                return (
                  <text
                    key={`value-${cell.x}-${cell.y}`}
                    data-part="label"
                    x={xScale(xi) + CELL.w / 2}
                    y={yScale(yi) + CELL.h / 2 + 4}
                    textAnchor="middle"
                    pointerEvents="none"
                    className="fill-[var(--color-text-heading)] text-xs"
                  >
                    {cell.formatted ?? numberFormat.format(Number(cell.value))}
                  </text>
                );
              })}
            </>
          ) : null}

        </svg>
        ) : null}

        {!narrow && showMatrix && asTable ? (
          <table data-part="series" className="w-full border-separate border-spacing-0 text-caption text-text-body">
            {/* Tabular alternative needs column headers for screen readers. */}
            <thead>
              <tr data-part="row">
                <th scope="col" className="border-b-[length:var(--border-width-hairline)] border-border-default px-2 py-1" />
                {x.map((xLabel) => (
                  <th key={xLabel} scope="col" data-part="label" className="border-b-[length:var(--border-width-hairline)] border-border-default px-2 py-1 text-start whitespace-nowrap">
                    {xLabel}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody data-part="body">
              {y.map((yLabel) => (
                <tr key={yLabel} data-part="row">
                  <th scope="row" data-part="label" className="border-b-[length:var(--border-width-hairline)] border-border-default px-2 py-1 text-start whitespace-nowrap">
                    {yLabel}
                  </th>
                  {x.map((xLabel) => {
                    const cell = at(x.indexOf(xLabel), y.indexOf(yLabel));
                    return (
                      <td key={xLabel} data-part="cell" className="border-b-[length:var(--border-width-hairline)] border-border-default px-2 py-1 whitespace-nowrap">
                        {cell ? (cell.formatted ?? numberFormat.format(Number(cell.value))) : ''}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
        {/* Loading replaces the matrix; never previous results as a spinner. */}
        <div hidden={!loading} className="flex min-h-[var(--component-chart-height)] w-full items-center justify-center">
          <Skeleton variant="heatmap" />
        </div>
        <div hidden={!showEmpty} className="ds-field-enter flex min-h-[var(--component-chart-height)] w-full items-center justify-center">
          <EmptyState title={shared('empty')} />
        </div>
        <div hidden={!showError} className="flex min-h-[var(--component-chart-height)] w-full items-center justify-center">
          <ErrorState message={error ?? shared('error')} />
        </div>
      </div>

      {/* Legend composes the shared Legend component with numeric stops. */}
      {showMatrix ? <Legend items={legendItems} /> : null}

      <div className="flex items-start gap-2">
        <div data-part="summary" id={summaryId} className="min-w-0 flex-1 whitespace-normal break-words text-caption text-text-body">
          {accessibleName}
        </div>
        {/* Tabular alternative: the third reading beside number and summary. */}
        <div data-part="indicator" className="flex min-h-[var(--component-heat-cell-size)] min-w-[var(--component-heat-cell-size)] shrink-0 items-center">
          <Button
            variant="outline"
            size="sm"
            aria-pressed={asTable}
            aria-label={t('showTable')}
            className="border-border-default! bg-surface-raised! motion-safe:transition-transform duration-fast ease-standard motion-safe:active:scale-[var(--motion-press-scale)]"
            onActivate={() => setAsTable((prev) => !prev)}
          >
            {t('showTable')}
          </Button>
        </div>
      </div>

      {selected ? (
        <table data-part="series" className="w-full border-separate border-spacing-0 text-caption text-text-body">
          {/* Caption names the cell this headerless readout row reads. */}
          <caption className="sr-only">{selected.y}, {selected.x}</caption>
          <tbody>
            <tr data-part="row">
              <td data-part="cell" className={`border-b-[length:var(--border-width-hairline)] border-border-default px-2 py-1 ${narrow ? 'whitespace-normal break-words' : 'whitespace-nowrap'}`}>
                {selected.y}
              </td>
              <td data-part="cell" className={`border-b-[length:var(--border-width-hairline)] border-border-default px-2 py-1 ${narrow ? 'whitespace-normal break-words' : 'whitespace-nowrap'}`}>
                {selected.x}
              </td>
              <td data-part="cell" className={`border-b-[length:var(--border-width-hairline)] border-border-default px-2 py-1 ${narrow ? 'whitespace-normal break-words' : 'whitespace-nowrap'}`}>
                {selected.formatted ?? numberFormat.format(Number(selected.value))}
              </td>
            </tr>
          </tbody>
        </table>
      ) : null}
    </div>
  );
});
