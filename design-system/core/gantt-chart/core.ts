/** Pure state core for the Gantt chart: zoom, lanes, bar moves, selection and persistence. */
import { CONTRACT_VERSION, hostStates, step, storageKey, type Core, type Emit, type Host } from '../_kit/core';
import { isPhone } from '../_shared/phone-sheet/core';

export type Zoom = 'hour' | 'day' | 'week' | 'month';
export const UNIT_MS: Readonly<Record<Zoom, number>> = { hour: 3_600_000, day: 86_400_000, week: 604_800_000, month: 2_592_000_000 };
export type Time = string | number;
export interface GRow { id: string; start: Time; end: Time; laneId?: string | null; [k: string]: unknown }
export interface GLane { id: string; name: string; [k: string]: unknown }
export interface GWindow { start: Time; end: Time }
export interface GCProps extends Host {
  id: string; rows: readonly GRow[]; lanes: readonly GLane[]; window: GWindow;
  zoom?: Zoom; dependencyField?: string; todayMarker?: boolean;
  /** Now in ms; the binding passes it so the core stays pure. */
  now: number;
  /** The binding passes the container width and `breakpoint.sm` in px; the phone shape follows isPhone(). */
  viewportWidth?: number; breakpointPx?: number;
}
/** A bar picked up for a move. A touch drag starts only from a long-press lift; the keyboard lifts too. */
export interface GLift { id: string; via: 'keyboard' | 'pointer' | 'longpress'; deltaMs: number }
export interface GCState { focus: string | null; selected: string | null; lift: GLift | null; zoom: Zoom; collapsed: readonly string[]; lane: string | null }
export type GCAction =
  | { type: 'focus'; id: string } | { type: 'focusStep'; by: 1 | -1 } | { type: 'select'; id: string } | { type: 'deselect' }
  | { type: 'lift'; id: string; via: GLift['via'] } | { type: 'nudge'; units: number }
  /** Total pointer offset since the lift, in ms; snapped to the zoom unit. Ignored without a lift. */
  | { type: 'drag'; ms: number }
  | { type: 'drop' } | { type: 'cancel' }
  | { type: 'resize'; id: string; edge: 'start' | 'end'; units: number }
  /** "Move to…" and the inspector's date fields: the non-drag alternative. `end` omitted keeps the duration. */
  | { type: 'moveTo'; id: string; start: Time; end?: Time }
  | { type: 'zoom'; zoom: Zoom } | { type: 'toggleLane'; laneId: string } | { type: 'showLane'; laneId: string };

const ZOOMS: readonly Zoom[] = ['hour', 'day', 'week', 'month'];
/** Type guard for a supported zoom level.
 *
 * @param v - Candidate zoom value.
 * @returns Whether the value is a known zoom.
 */
const isZoom = (v: unknown): v is Zoom => typeof v === 'string' && (ZOOMS as readonly string[]).includes(v);

/** Convert a time value to milliseconds.
 *
 * @param v - Time as ISO string or epoch ms.
 * @returns Epoch milliseconds.
 */
export const toMs = (v: Time): number => (typeof v === 'number' ? v : Date.parse(v));
/** Keeps the input's type: a number stays ms, a string becomes an ISO string.
 *
 * @param ms - Epoch milliseconds.
 * @param like - Shape to preserve.
 * @returns Time in the input's shape.
 */
export const fromMs = (ms: number, like: Time): Time => (typeof like === 'number' ? ms : new Date(ms).toISOString());
/** Snap a time to the zoom unit boundary.
 *
 * @param ms - Epoch milliseconds.
 * @param zoom - Current zoom level.
 * @returns Snapped milliseconds.
 */
export const snap = (ms: number, zoom: Zoom): number => Math.round(ms / UNIT_MS[zoom]) * UNIT_MS[zoom];
/** Build a linear time-to-pixel scale for a window.
 *
 * @param w - Visible time window.
 * @param widthPx - Track width in pixels.
 * @returns Pixels per millisecond and an x mapping function.
 */
export function scale(w: GWindow, widthPx: number): { pxPerMs: number; x(ms: number): number } {
  const s = toMs(w.start), pxPerMs = widthPx / Math.max(1, toMs(w.end) - s);
  return { pxPerMs, x: (ms) => (ms - s) * pxPerMs };
}
/** Axis ticks: one per zoom unit across the window, so a finer zoom is a denser axis for the same window.
 *
 * @param w - Visible time window.
 * @param zoom - Current zoom level.
 * @returns Tick timestamps in milliseconds.
 */
export function ticks(w: GWindow, zoom: Zoom): number[] {
  const u = UNIT_MS[zoom], end = toMs(w.end), out: number[] = [];
  for (let t = Math.ceil(toMs(w.start) / u) * u; t <= end; t += u) out.push(t);
  return out;
}
/** Resolve dependency edges between known rows.
 *
 * @param rows - Gantt rows.
 * @param field - Dependency field name.
 * @returns Directed dependency edges.
 */
export function dependenciesOf(rows: readonly Record<string, unknown>[], field: string): { from: string; to: string }[] {
  const ids = new Set(rows.map((r) => String(r.id)));
  return rows.flatMap((r) => (Array.isArray(r[field]) ? (r[field] as unknown[]) : [])
    .filter((x): x is string => typeof x === 'string' && ids.has(x)).map((from) => ({ from, to: String(r.id) })));
}
/** Every lane, with its rows; a lane with no rows is kept (it renders empty, never omitted).
 *
 * @param p - Chart props.
 * @returns Lanes paired with their rows.
 */
export const byLane = (p: GCProps): { lane: GLane; rows: GRow[] }[] =>
  p.lanes.map((lane) => ({ lane, rows: p.rows.filter((r) => r.laneId === lane.id) }));
/** Whether a row's planned end is before now.
 *
 * @param r - Gantt row.
 * @param now - Current time in ms.
 * @returns True when overdue.
 */
export const isOverdue = (r: GRow, now: number): boolean => toMs(r.end) < now;
/** The overdue tail, measured from the bar's own planned end.
 *
 * @param r - Gantt row.
 * @param now - Current time in ms.
 * @returns Overdue milliseconds.
 */
export const overrunMs = (r: GRow, now: number): number => Math.max(0, now - toMs(r.end));
/** Summarise a lane's row count and overdue count.
 *
 * @param p - Chart props.
 * @param laneId - Lane identifier.
 * @returns Counts for the lane.
 */
export function laneSummary(p: GCProps, laneId: string): { count: number; overdue: number } {
  const rows = p.rows.filter((r) => r.laneId === laneId);
  return { count: rows.length, overdue: rows.filter((r) => isOverdue(r, p.now)).length };
}

const MESSAGES = { collapsedLane: '{count} records, {overdue} overdue', after: 'after: {predecessor}', lane: 'Lane', empty: 'No records' } as const;
const DECLARED = ['selected', 'expanded', 'collapsed', 'collapsed-lane', 'overdue', 'loading', 'empty'] as const;
/** Resolve the effective zoom level.
 *
 * @param p - Chart props.
 * @returns Zoom level.
 */
const zoomOf = (p: GCProps): Zoom => p.zoom ?? 'day';
/** Resolve the dependency field name.
 *
 * @param p - Chart props.
 * @returns Field name.
 */
const field = (p: GCProps): string => p.dependencyField ?? 'dependsOn';
/** Find a row by id.
 *
 * @param p - Chart props.
 * @param id - Row identifier or null.
 * @returns Matching row or null.
 */
const row = (p: GCProps, id: string | null): GRow | null => p.rows.find((r) => r.id === id) ?? null;
/** Build the zoom storage key.
 *
 * @param p - Chart props.
 * @returns The zoom storage key.
 */
const zoomKey = (p: GCProps) => storageKey('ui:gantt:zoom:<chart id>', p.id);
/** Build the collapsed lanes storage key.
 *
 * @param p - Chart props.
 * @returns The collapsed lanes storage key.
 */
const laneKey = (p: GCProps) => storageKey('ui:gantt:collapsed:<chart id>', p.id);

/** The only way a bar changes: emitted, never applied — `rows` are never rewritten here.
 *
 * @param r - Gantt row being changed.
 * @param startMs - New start in ms.
 * @param endMs - New end in ms.
 * @returns Bar change emit.
 */
const change = (r: GRow, startMs: number, endMs: number): Emit =>
  ({ name: 'onBarChange', payload: { id: r.id, start: fromMs(startMs, r.start), end: fromMs(endMs, r.end) } });
/** Build a record reference payload for a row.
 *
 * @param p - Chart props.
 * @param r - Gantt row.
 * @returns The record reference payload.
 */
const recordRef = (p: GCProps, r: GRow) => ({
  id: r.id, kind: 'record', label: typeof r.label === 'string' ? r.label : r.id,
  href: typeof r.href === 'string' ? r.href : null, actor: p.lanes.find((l) => l.id === r.laneId) ?? null,
  deadline: null, state: typeof r.state === 'string' ? r.state : null, stale: false,
});
/** Resolve the active bar id: selected, else focused.
 *
 * @param s - Chart state.
 * @returns Active row id or null.
 */
const target = (s: GCState): string | null => s.selected ?? s.focus;

/** Reduce one Gantt action into the next state.
 *
 * @param s - Current state.
 * @param a - Action to apply.
 * @param p - Chart props.
 * @returns Next state step.
 */
function reduce(s: GCState, a: GCAction, p: GCProps) {
  switch (a.type) {
    case 'focus': return row(p, a.id) ? step({ ...s, focus: a.id }) : step(s);
    case 'focusStep': {
      if (p.rows.length === 0) return step(s);
      const i = p.rows.findIndex((r) => r.id === s.focus);
      const next = p.rows[Math.min(p.rows.length - 1, Math.max(0, i < 0 ? 0 : i + a.by))];
      return step({ ...s, focus: next?.id ?? null });
    }
    case 'select': {
      const r = row(p, a.id);
      return r ? step({ ...s, selected: r.id, focus: r.id }, { name: 'onBarSelect', payload: recordRef(p, r) }) : step(s);
    }
    case 'deselect': return step({ ...s, selected: null, focus: s.selected ?? s.focus });
    case 'lift': return row(p, a.id) ? step({ ...s, focus: a.id, lift: { id: a.id, via: a.via, deltaMs: 0 } }) : step(s);
    case 'nudge': return s.lift ? step({ ...s, lift: { ...s.lift, deltaMs: s.lift.deltaMs + a.units * UNIT_MS[s.zoom] } }) : step(s);
    case 'drag': return s.lift ? step({ ...s, lift: { ...s.lift, deltaMs: snap(a.ms, s.zoom) } }) : step(s);
    case 'drop': {
      const l = s.lift, r = row(p, l?.id ?? null);
      const next = { ...s, lift: null };
      return l && r && l.deltaMs !== 0 ? step(next, change(r, toMs(r.start) + l.deltaMs, toMs(r.end) + l.deltaMs)) : step(next);
    }
    case 'cancel': return step({ ...s, lift: null });
    case 'resize': {
      const r = row(p, a.id);
      if (!r) return step(s);
      const u = UNIT_MS[s.zoom], st = toMs(r.start), en = toMs(r.end);
      const ns = a.edge === 'start' ? Math.min(st + a.units * u, en - u) : st;
      const ne = a.edge === 'end' ? Math.max(en + a.units * u, st + u) : en;
      return ns === st && ne === en ? step(s) : step(s, change(r, ns, ne));
    }
    case 'moveTo': {
      const r = row(p, a.id), ns = toMs(a.start);
      if (!r || !Number.isFinite(ns)) return step(s);
      const ne = a.end === undefined ? ns + (toMs(r.end) - toMs(r.start)) : toMs(a.end);
      return Number.isFinite(ne) && ne > ns ? step(s, change(r, ns, ne)) : step(s);
    }
    case 'zoom': return a.zoom === s.zoom ? step(s) : step({ ...s, zoom: a.zoom });
    case 'toggleLane': {
      if (!p.lanes.some((l) => l.id === a.laneId)) return step(s);
      const on = s.collapsed.includes(a.laneId);
      return step({ ...s, collapsed: on ? s.collapsed.filter((x) => x !== a.laneId) : [...s.collapsed, a.laneId] });
    }
    case 'showLane': return p.lanes.some((l) => l.id === a.laneId) ? step({ ...s, lane: a.laneId }) : step(s);
  }
}

export const core: Core<GCProps, GCState, GCAction> = {
  id: 'gantt-chart', contractVersion: CONTRACT_VERSION, messages: MESSAGES,
  init: (p) => ({ focus: null, selected: null, lift: null, zoom: zoomOf(p), collapsed: [], lane: p.lanes[0]?.id ?? null }),
  reduce,
  states: (s, p) => {
    const out: string[] = [];
    if (s.selected) out.push('selected');
    if (p.lanes.length > s.collapsed.length) out.push('expanded');
    if (s.collapsed.length) out.push('collapsed', 'collapsed-lane');
    if (p.rows.some((r) => isOverdue(r, p.now))) out.push('overdue');
    if (p.rows.length === 0) out.push('empty');
    return [...out, ...hostStates(p, DECLARED)];
  },
  keyboard: {
    // Lift moves one zoom unit; inspector moves selected bar; else move focus.
    ArrowLeft: (s, p) => arrow(s, p, -1),
    ArrowRight: (s, p) => arrow(s, p, 1),
    'Shift+ArrowLeft': (s) => { const id = target(s); return id ? { type: 'resize', id, edge: 'start', units: -1 } : null; },
    'Shift+ArrowRight': (s) => { const id = target(s); return id ? { type: 'resize', id, edge: 'end', units: 1 } : null; },
    Enter: (s) => (s.lift ? { type: 'drop' } : s.focus ? { type: 'select', id: s.focus } : null),
    Escape: (s) => (s.lift ? { type: 'cancel' } : s.selected ? { type: 'deselect' } : null),
  },
  attrs: (s, p, env) => {
    const loading = (p.status ?? []).includes('loading');
    const bar = row(p, s.focus);
    const out: Record<string, Record<string, string | undefined>> = {
      root: { role: 'grid', 'aria-busy': loading ? 'true' : undefined, 'data-zoom': s.zoom },
      grid: { role: 'rowgroup' },
    };
    if (bar) out['schedule-bar'] = {
      id: `${env.baseId}-bar-${bar.id}`, role: 'gridcell', tabindex: '0', 'aria-haspopup': 'dialog',
      'aria-selected': s.selected === bar.id ? 'true' : 'false',
      'data-state': s.lift?.id === bar.id ? 'lifted' : s.selected === bar.id ? 'selected' : undefined,
    };
    if (p.todayMarker ?? true) out.marker = { 'aria-hidden': 'true' };
    if (s.selected) out.inspector = { id: `${env.baseId}-inspector`, role: 'dialog', 'aria-modal': 'true' };
    if (p.rows.length === 0 && !loading) out.empty = { role: 'status' };
    if (loading) out.skeleton = { 'aria-hidden': 'true' };
    const phone = p.viewportWidth !== undefined && p.breakpointPx !== undefined && isPhone(p.viewportWidth, p.breakpointPx);
    if (phone) out['narrow-select'] = { 'aria-haspopup': 'listbox', 'aria-label': env.t('lane') };
    // Phone states each dependency as text ("after: …"); wide draws it as an edge.
    const dep = dependenciesOf(p.rows, field(p)).find((d) => d.to === bar?.id);
    if (dep) out[phone ? 'predecessor' : 'edge'] = phone ? { 'aria-label': env.t('after', { predecessor: dep.from }) } : { 'aria-hidden': 'true' };
    const lane = s.collapsed[0];
    if (lane !== undefined) out['lane-summary'] = { tabindex: '0', 'aria-label': env.t('collapsedLane', laneSummary(p, lane)) };
    return out;
  },
  persistKeys: (p) => [zoomKey(p), laneKey(p)],
  persist: {
    save: (s, p) => ({ [zoomKey(p)]: s.zoom, [laneKey(p)]: [...s.collapsed] }),
    restore: (s, p, st) => {
      const z = st[zoomKey(p)], c = st[laneKey(p)];
      const ids = new Set(p.lanes.map((l) => l.id));
      return {
        ...s,
        zoom: isZoom(z) ? z : s.zoom,
        collapsed: Array.isArray(c) ? c.filter((x): x is string => typeof x === 'string' && ids.has(x)) : s.collapsed,
      };
    },
  },
};

/** Resolve the arrow key action for the current state.
 *
 * @param s - Current state.
 * @param p - Chart props.
 * @param by - Direction step.
 * @returns Action or null.
 */
function arrow(s: GCState, p: GCProps, by: 1 | -1): GCAction | null {
  if (s.lift) return { type: 'nudge', units: by };
  const r = row(p, s.selected);
  if (r) { const d = by * UNIT_MS[s.zoom]; return { type: 'moveTo', id: r.id, start: toMs(r.start) + d, end: toMs(r.end) + d }; }
  return { type: 'focusStep', by };
}
