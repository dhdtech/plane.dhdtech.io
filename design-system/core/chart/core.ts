/**
 * Chart options builder only: the binding maps ChartOptions onto the chart library or its own SVG.
 * Phone first: at or below breakpoint.sm at most narrow.maxSeries series and narrow.ticks x labels;
 * a tap pins a value in the readout.
 */
import { CONTRACT_VERSION, hostStates, step, type Attrs, type Core, type Env, type Host } from '../_kit/core';
import { FALLBACK_LOCALE, formatNumber } from '../_shared/locale/core';
import { isPhone } from '../_shared/phone-sheet/core';

export type ChartType = 'line' | 'bar' | 'flow' | 'pie' | 'radial' | 'data';
export interface ChartNarrow { maxSeries?: number; legend?: 'toggle' | 'name'; ticks?: number; touch?: boolean }
export interface ChartProps extends Host {
  type: ChartType; data: readonly Record<string, unknown>[]; summary?: string | null;
  force_locale?: string | null; narrow?: ChartNarrow | null;
  /** Passed by the binding: the resolved locale (messages-provider), the viewport width and breakpoint.sm in px. */
  locale?: string; viewportWidth?: number; breakpointPx?: number;
  seriesKeys: readonly string[]; xKey: string; precision?: number;
}
export interface ChartOptions {
  type: ChartType; series: readonly string[]; x: readonly string[]; values: Readonly<Record<string, readonly (number | null)[]>>;
  xTicks: number | null; pinOnTap: boolean; valueNow: number | null; legend: 'toggle' | 'name' | null; locale: string;
}
export interface ChartState { pinned: { series: string; index: number } | null }
export type ChartAction = { type: 'pin'; series: string; index: number } | { type: 'unpin' };

const MESSAGES = {"empty": "No data", "error": "Could not load the chart.", "showTable": "Show as table"} as const;
const STATES = ['loading', 'empty', 'error', 'pinned'] as const;

/**
 * Whether the chart renders in its phone layout.
 *
 * @param p - Chart props carrying viewport width and breakpoint.
 * @returns True when the viewport is at or below the breakpoint.
 */
const phoneOf = (p: ChartProps) => p.viewportWidth !== undefined && p.breakpointPx !== undefined && isPhone(p.viewportWidth, p.breakpointPx);
/**
 * Resolve the chart locale: force_locale first, then prop locale, then fallback.
 *
 * @param p - Chart props.
 * @returns The resolved locale identifier.
 */
export const localeOfChart = (p: ChartProps): string => p.force_locale ?? p.locale ?? FALLBACK_LOCALE;
/**
 * Axis ticks, tooltips and the readout: the chart's locale, force_locale first.
 *
 * @param v - Numeric value to format.
 * @param p - Chart props carrying precision and locale.
 * @returns The formatted value string.
 */
export const formatValue = (v: number, p: ChartProps): string => formatNumber(v, localeOfChart(p), p.precision ?? 0);
/**
 * Return a finite number or null.
 *
 * @param v - Value to check.
 * @returns The finite number, or null when not finite.
 */
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/**
 * Build the chart options for the current props and viewport.
 *
 * @param p - Chart props.
 * @returns Chart options consumed by the rendering binding.
 */
export function buildOptions(p: ChartProps): ChartOptions {
  const phone = phoneOf(p);
  const max = phone ? Math.max(1, p.narrow?.maxSeries ?? 2) : Infinity;
  const series = p.seriesKeys.slice(0, max);
  const first = p.data[0]?.[p.seriesKeys[0] ?? ''];
  return {
    type: p.type, series, x: p.data.map((r) => String(r[p.xKey] ?? '')),
    values: Object.fromEntries(series.map((k) => [k, p.data.map((r) => num(r[k]))])),
    xTicks: phone ? p.narrow?.ticks ?? null : null,
    pinOnTap: phone && p.narrow?.touch !== false,
    valueNow: p.type === 'radial' ? num(first) : null,
    legend: phone ? p.narrow?.legend ?? null : null,
    locale: localeOfChart(p),
  };
}
/**
 * The pinned value, formatted, or null.
 *
 * @param s - Chart state with pinned series and index.
 * @param p - Chart props carrying data and locale.
 * @returns Pinned series, x value and formatted value, or null.
 */
export function readout(s: ChartState, p: ChartProps): { series: string; x: string; value: string } | null {
  if (!s.pinned) return null;
  const v = num(p.data[s.pinned.index]?.[s.pinned.series]);
  return { series: s.pinned.series, x: String(p.data[s.pinned.index]?.[p.xKey] ?? ''), value: v === null ? '' : formatValue(v, p) };
}

export const core: Core<ChartProps, ChartState, ChartAction> = {
  id: 'chart', contractVersion: CONTRACT_VERSION, messages: MESSAGES,
  init: () => ({ pinned: null }),
  reduce: (s, a, p) => {
    if (a.type === 'unpin') return s.pinned ? step({ pinned: null }) : step(s);
    const o = buildOptions(p);
    if (!o.pinOnTap || !o.series.includes(a.series) || !p.data[a.index]) return step(s);
    return step({ pinned: { series: a.series, index: a.index } });
  },
  states: (s, p) => {
    const out: string[] = [...hostStates(p, STATES)];
    if (p.data.length === 0) out.push('empty');
    if (s.pinned) out.push('pinned');
    return [...new Set(out)];
  },
  keyboard: {},
  attrs: (s, p, env: Env) => {
    const o = buildOptions(p);
    const summaryId = `${env.baseId}-summary`;
    const root: Record<string, string | undefined> = { 'data-type': p.type, 'aria-describedby': p.summary ? summaryId : undefined };
    if (p.type === 'radial') { root.role = 'progressbar'; root['aria-valuenow'] = o.valueNow === null ? undefined : String(o.valueNow); root['aria-valuetext'] = o.valueNow === null ? undefined : formatValue(o.valueNow, p); }
    const out: Record<string, Attrs> = { root };
    if (p.summary) out.summary = { id: summaryId };
    const st = hostStates(p, STATES);
    if (st.includes('error')) out.error = { role: 'alert' };
    else if (p.data.length === 0 && !st.includes('loading')) out.empty = { role: 'status' };
    const r = readout(s, p);
    if (o.pinOnTap) out.readout = { 'aria-live': 'polite', 'data-series': r?.series, 'data-x': r?.x, 'data-value': r?.value };
    return out;
  },
  persistKeys: () => [],
};
