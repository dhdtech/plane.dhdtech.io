/** Capacity-view core: load against capacity across a period, API figures only. */
import { CONTRACT_VERSION, hostStates, step, type Attrs, type Core, type Env, type Host, type PartAttrs } from '../_kit/core';
import { FALLBACK_LOCALE, formatNumber } from '../_shared/locale/core';
import { isPhone } from '../_shared/phone-sheet/core';
import { gridMove } from '../_shared/grid/core';

export interface AllocationBar { period: string; scheduled: number; capacity: number; commitment: 'proposed' | 'committed'; state: 'ok' | 'at-risk' | 'breached' }
export interface CapacityRow { id: string; label: string; role: string | null; unit: 'hours' | 'percent' | 'fte'; allocated: number; capacity: number; available: boolean; reason: string | null; allocations: readonly AllocationBar[] }
export interface Period { from: string; to: string; unit: 'day' | 'week' | 'month' }

export interface CVProps extends Host {
  rows: readonly CapacityRow[];
  period: Period;
  mode?: 'proposed' | 'committed';
  atRiskThreshold?: number;
  allowOverload?: boolean;
  locale?: string;
  /** The API's own period figures for the footer: a subtotal per period label and one total, already
   *  computed -- the core sums nothing, it prints what the page sent. */
  subtotals?: Readonly<Record<string, number | string>>;
  total?: number | string;
  viewportWidth?: number; breakpointPx?: number; // binding passes breakpoint.sm
}
export interface Pin { row: number; bar: number }
export interface CVState { focus: Pin; pinned: Pin | null }
export type CVAction =
  | { type: 'move'; by: { row: number; col: number } }
  | { type: 'tapBar'; row: number; bar: number } // pin, or dismiss the same bar
  | { type: 'togglePin' }
  | { type: 'select'; row: number }
  | { type: 'unit'; unit: Period['unit'] } // facet: the page fetches the new period
  | { type: 'commit' } | { type: 'retry' };

const MESSAGES = {"over": "+{delta} over", "atRisk": "At risk", "subtotal": "Subtotal", "total": "Total", "overSummary": "{count} over-allocated", "commit": "Save", "allocated": "Allocated", "delta": "Delta", "error": "Could not load capacity.", "retry": "Retry", "empty": "No capacity data"} as const;
const STATES = ['loading', 'empty', 'error', 'pending', 'at-risk', 'breached', 'committed'] as const;
/** Phone axis: the current period plus the two that follow (§64). */
export const PHONE_PERIODS = 3;

/**
 * Classify a row's load against its capacity.
 *
 * @param r - Capacity row.
 * @param atRiskThreshold - Ratio at or above which the row is at risk.
 * @returns The load state, or null when unavailable.
 */
export function load(r: CapacityRow, atRiskThreshold: number): 'breached' | 'at-risk' | 'pending' | null {
  if (!r.available || r.capacity <= 0) return null;
  const ratio = r.allocated / r.capacity;
  return ratio > 1 ? 'breached' : ratio >= atRiskThreshold ? 'at-risk' : 'pending';
}
/**
 * Return the at-risk threshold from props with its default.
 *
 * @param p - Capacity view props.
 * @returns The threshold ratio.
 */
const threshold = (p: CVProps) => p.atRiskThreshold ?? 0.9;
/**
 * Return the view mode from props with its default.
 *
 * @param p - Capacity view props.
 * @returns The mode, proposed or committed.
 */
const mode = (p: CVProps) => p.mode ?? 'proposed';
/**
 * Return whether the view renders its phone frame.
 *
 * @param p - Capacity view props.
 * @returns True when the viewport is a phone width.
 */
export const phoneFrame = (p: CVProps): boolean =>
  p.viewportWidth !== undefined && p.breakpointPx !== undefined && isPhone(p.viewportWidth, p.breakpointPx);
/**
 * Count breached rows.
 *
 * @param p - Capacity view props.
 * @returns Number of breached rows.
 */
export const overCount = (p: CVProps): number => p.rows.filter((r) => load(r, threshold(p)) === 'breached').length;
/**
 * Count at-risk rows.
 *
 * @param p - Capacity view props.
 * @returns Number of at-risk rows.
 */
const riskCount = (p: CVProps): number => p.rows.filter((r) => load(r, threshold(p)) === 'at-risk').length;
/**
 * Return whether the commit action is enabled.
 *
 * @param p - Capacity view props.
 * @returns True when a commit is allowed.
 */
export const canCommit = (p: CVProps): boolean =>
  mode(p) === 'proposed' && p.rows.length > 0 && (p.allowOverload === true || overCount(p) + riskCount(p) === 0);
/**
 * Return the bars a row draws, sliced to three periods on a phone.
 *
 * @param p - Capacity view props.
 * @param row - Row index.
 * @returns The visible allocation bars.
 */
export const barsOf = (p: CVProps, row: number): readonly AllocationBar[] =>
  (p.rows[row]?.allocations ?? []).slice(0, phoneFrame(p) ? PHONE_PERIODS : undefined);
/**
 * Return whether a pin targets an existing bar.
 *
 * @param p - Capacity view props.
 * @param at - Pin position.
 * @returns True when the bar exists.
 */
const pinnable = (p: CVProps, at: Pin) => barsOf(p, at.row)[at.bar] !== undefined;

/**
 * Return the row's allocated/capacity read-out, delta and badge.
 *
 * @param p - Capacity view props.
 * @param env - Host environment for translations.
 * @param row - Row index.
 * @returns The row texts, or null when missing.
 */
export function rowTexts(p: CVProps, env: Env, row: number) {
  const r = p.rows[row];
  if (!r) return null;
  const loc = p.locale ?? FALLBACK_LOCALE;
  const n = (v: number) => formatNumber(v, loc, Number.isInteger(v) ? 0 : 1);
  const d = r.allocated - r.capacity; // row values come from the API; label subtracts
  const st = load(r, threshold(p));
  return { value: `${n(r.allocated)} / ${n(r.capacity)}`, delta: d > 0 ? env.t('over', { delta: n(d) }) : n(d), badge: st === 'at-risk' ? env.t('atRisk') : null };
}
/**
 * Return the pinned bar's scheduled/capacity read-out.
 *
 * @param s - Capacity view state.
 * @param p - Capacity view props.
 * @returns The read-out object, or null when nothing is pinned.
 */
export function readout(s: CVState, p: CVProps): { row: string; period: string; value: string } | null {
  if (!s.pinned) return null;
  const b = barsOf(p, s.pinned.row)[s.pinned.bar];
  const r = p.rows[s.pinned.row];
  if (!b || !r) return null;
  const loc = p.locale ?? FALLBACK_LOCALE;
  return { row: r.id, period: b.period, value: `${formatNumber(b.scheduled, loc, 0)} / ${formatNumber(b.capacity, loc, 0)}` };
}
/**
 * Return the label element id for a row.
 *
 * @param env - Host environment with base id.
 * @param id - Row id.
 * @returns The label element id.
 */
export const rowLabelId = (env: Env, id: string): string => `${env.baseId}-row-${id}-label`;
/**
 * Return the value element id for a row.
 *
 * @param env - Host environment with base id.
 * @param id - Row id.
 * @returns The value element id.
 */
export const rowValueId = (env: Env, id: string): string => `${env.baseId}-row-${id}-value`;
/**
 * Return the delta element id for a row.
 *
 * @param env - Host environment with base id.
 * @param id - Row id.
 * @returns The delta element id.
 */
export const rowDeltaId = (env: Env, id: string): string => `${env.baseId}-row-${id}-delta`;

/**
 * Build the attributes for a grid row.
 *
 * @param s - Capacity view state.
 * @param p - Capacity view props.
 * @param row - Row index.
 * @returns The row attributes.
 */
export function rowAttrs(s: CVState, p: CVProps, row: number): Attrs {
  const r = p.rows[row];
  const st = r ? load(r, threshold(p)) : null;
  // The row is a row, never a button: it contains focusable bars (nested-interactive).
  return { role: 'row', tabindex: s.focus.row === row ? '0' : '-1', 'data-state': st === null ? 'empty' : mode(p) === 'committed' ? 'committed' : st };
}
/**
 * Build the attributes for one capacity bar.
 *
 * @param s - Capacity view state.
 * @param p - Capacity view props.
 * @param env - Host environment with base id.
 * @param row - Row index.
 * @param bar - Bar index inside the row.
 * @returns The bar attributes.
 */
export function barAttrs(s: CVState, p: CVProps, env: Env, row: number, bar: number): Attrs {
  const b = barsOf(p, row)[bar];
  const on = s.pinned?.row === row && s.pinned.bar === bar;
  return {
    role: 'button',
    'aria-pressed': on ? 'true' : 'false',
    'aria-describedby': on ? `${env.baseId}-readout` : undefined,
    'data-state': b?.state,
    'data-pattern': b?.state === 'at-risk' ? 'hatch' : b?.state === 'breached' ? 'cross' : undefined,
    'data-commitment': mode(p) === 'proposed' ? 'pending' : b?.commitment,
    'data-hit': '44',
  };
}
/**
 * Return the over-allocated summary text, or null when none are over.
 *
 * @param p - Capacity view props.
 * @param env - Host environment for translations.
 * @returns The summary text, or null.
 */
export const summaryText = (p: CVProps, env: Env): string | null => (overCount(p) ? env.t('overSummary', { count: overCount(p) }) : null);

/**
 * Format a footer figure as the API sent it, formatting numbers for the locale.
 *
 * @param p - Capacity view props.
 * @param v - Number or preformatted string.
 * @returns The formatted figure text.
 */
export const measureText = (p: CVProps, v: number | string): string =>
  typeof v === 'string' ? v : formatNumber(v, p.locale ?? FALLBACK_LOCALE, Number.isInteger(v) ? 0 : 1);

/**
 * Move the focus and pin by a row/column delta.
 *
 * @param s - Capacity view state.
 * @param p - Capacity view props.
 * @param by - Row and column movement delta.
 * @returns The next state and emits.
 */
function move(s: CVState, p: CVProps, by: { row: number; col: number }) {
  if (!p.rows.length) return step(s);
  const rows = p.rows.length;
  if (by.row) {
    const row = gridMove({ row: s.focus.row, col: 0 }, { row: by.row, col: 0 }, { rows, cols: 1 }).row;
    const cols = Math.max(1, barsOf(p, row).length);
    return step({ ...s, focus: { row, bar: Math.min(s.focus.bar, cols - 1) } });
  }
  const cols = barsOf(p, s.focus.row).length;
  if (!cols) return step(s);
  const bar = gridMove({ row: 0, col: s.focus.bar }, { row: 0, col: by.col }, { rows: 1, cols }).col;
  const at = { row: s.focus.row, bar };
  return step({ ...s, focus: at, pinned: at });
}

export const core: Core<CVProps, CVState, CVAction> = {
  id: 'capacity-view',
  contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: () => ({ focus: { row: 0, bar: 0 }, pinned: null }),
  reduce(s, a, p) {
    switch (a.type) {
      case 'move': return move(s, p, a.by);
      case 'tapBar': {
        const at = { row: a.row, bar: a.bar };
        if (!pinnable(p, at)) return step(s);
        const same = s.pinned?.row === a.row && s.pinned.bar === a.bar;
        return step({ ...s, focus: at, pinned: same ? null : at });
      }
      case 'togglePin': {
        if (s.pinned) return step({ ...s, pinned: null });
        return pinnable(p, s.focus) ? step({ ...s, pinned: s.focus }) : step(s);
      }
      case 'select': {
        const r = p.rows[a.row];
        return r ? step({ ...s, focus: { row: a.row, bar: 0 } }, { name: 'onRowSelect', payload: r.id }) : step(s);
      }
      case 'unit':
        return a.unit === p.period.unit ? step(s) : step(s, { name: 'onPeriodChange', payload: { ...p.period, unit: a.unit } });
      case 'commit':
        return canCommit(p) ? step(s, { name: 'onCommit', payload: { period: p.period, rows: p.rows.map((r) => r.id) } }) : step(s);
      case 'retry': return step(s, { name: 'onRetry' });
    }
  },
  states(_s, p) {
    const out = hostStates(p, STATES);
    if (!p.rows.length) out.push('empty');
    const loads = p.rows.map((r) => load(r, threshold(p)));
    if (loads.includes('breached')) out.push('breached');
    if (loads.includes('at-risk')) out.push('at-risk');
    out.push(mode(p) === 'committed' ? 'committed' : 'pending');
    return [...new Set(out)];
  },
  keyboard: {
    ArrowDown: () => ({ type: 'move', by: { row: 1, col: 0 } }),
    ArrowUp: () => ({ type: 'move', by: { row: -1, col: 0 } }),
    ArrowRight: () => ({ type: 'move', by: { row: 0, col: 1 } }),
    ArrowLeft: () => ({ type: 'move', by: { row: 0, col: -1 } }),
    Enter: () => ({ type: 'togglePin' }),
  },
  attrs(s, p, env) {
    const st = core.states(s, p);
    const flag = (on: boolean) => (on ? undefined : true);
    const r = readout(s, p);
    return {
      root: { role: 'region', 'aria-labelledby': `${env.baseId}-title`, 'data-state': st.join(' '), 'data-frame': phoneFrame(p) ? 'cards' : 'grid' },
      header: { id: `${env.baseId}-header` },
      facet: { 'aria-pressed': 'true', 'data-unit': p.period.unit },
      grid: { role: 'grid', 'aria-busy': st.includes('loading') ? 'true' : undefined },
      ...(p.rows.length ? { row: rowAttrs(s, p, s.focus.row), 'capacity-bar': barAttrs(s, p, env, s.focus.row, s.focus.bar) } : {}),
      value: r ? { id: `${env.baseId}-readout`, 'aria-live': 'polite', 'data-pinned': r.value } : {},
      summary: { id: `${env.baseId}-summary`, 'aria-live': 'polite', 'data-text': summaryText(p, env) ?? undefined },
      commit: { 'aria-disabled': canCommit(p) ? undefined : 'true', 'aria-describedby': overCount(p) ? `${env.baseId}-summary` : undefined },
      empty: { hidden: flag(!st.includes('empty')), role: 'status' },
      error: { hidden: flag(!st.includes('error')), role: 'alert' },
      retry: { hidden: flag(!st.includes('error')) },
      skeleton: { hidden: flag(!st.includes('loading')), 'aria-hidden': 'true' },
    } satisfies PartAttrs;
  },
  persistKeys: () => [],
};
