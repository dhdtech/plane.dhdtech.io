/** Date core: day arithmetic, locale masks, calendar state, range bounds and picker sheet states. */
import { dateOrder, isCountry, localeOf, resolveLocale, type Country } from '../locale/core';
import { isPhone } from '../phone-sheet/core';

export type IsoDay = string;
/**
 * Pad a number to a fixed width.
 *
 * @param n - The number.
 * @param w - The target width.
 * @returns The padded string.
 */
const pad = (n: number, w = 2): string => String(Math.abs(n)).padStart(w, '0');
const ISO = /^(\d{4})-(\d{2})-(\d{2})/;
const DAY_MS = 86_400_000;
/**
 * Days in a month.
 *
 * @param y - The year.
 * @param m - The month number.
 * @returns The number of days.
 */
const daysIn = (y: number, m: number): number => new Date(Date.UTC(y, m, 0)).getUTCDate();
/**
 * Whether a date is valid.
 *
 * @param y - The year.
 * @param m - The month number.
 * @param d - The day number.
 * @returns True when the date exists.
 */
const valid = (y: number, m: number, d: number): boolean => m >= 1 && m <= 12 && d >= 1 && d <= daysIn(y, m);
/**
 * Parse an ISO day into year, month and day numbers.
 *
 * @param d - The ISO day.
 * @returns The numeric parts.
 */
function ymd(d: IsoDay): [number, number, number] {
  const m = ISO.exec(d);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [NaN, NaN, NaN];
}
/**
 * Convert an ISO day to UTC milliseconds.
 *
 * @param d - The ISO day.
 * @returns UTC milliseconds.
 */
const toUtc = (d: IsoDay): number => { const [y, m, day] = ymd(d); return Date.UTC(y, m - 1, day); };
/**
 * Convert UTC milliseconds to an ISO day.
 *
 * @param ms - UTC milliseconds.
 * @returns The ISO day string.
 */
const fromUtc = (ms: number): IsoDay => {
  const x = new Date(ms);
  return `${pad(x.getUTCFullYear(), 4)}-${pad(x.getUTCMonth() + 1)}-${pad(x.getUTCDate())}`;
};

/**
 * The calendar day a value names: a string keeps its typed date part, a Date its local day.
 *
 * @param v - The date value.
 * @returns The ISO day, or null when invalid.
 */
export function dayOf(v: Date | string | null | undefined): IsoDay | null {
  if (v instanceof Date) return Number.isFinite(v.getTime()) ? `${pad(v.getFullYear(), 4)}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}` : null;
  if (typeof v !== 'string') return null;
  const [y, m, d] = ymd(v);
  return valid(y, m, d) ? v.slice(0, 10) : null;
}
/**
 * Add days to an ISO day.
 *
 * @param d - The ISO day.
 * @param n - The number of days to add.
 * @returns The shifted ISO day.
 */
export const addDays = (d: IsoDay, n: number): IsoDay => fromUtc(toUtc(d) + n * DAY_MS);
/**
 * Add months to an ISO day, clamping to the month length.
 *
 * @param d - The ISO day.
 * @param n - The number of months to add.
 * @returns The shifted ISO day.
 */
export function addMonths(d: IsoDay, n: number): IsoDay {
  const [y, m, day] = ymd(d);
  const first = new Date(Date.UTC(y, m - 1 + n, 1));
  const fy = first.getUTCFullYear(), fm = first.getUTCMonth() + 1;
  return fromUtc(Date.UTC(fy, fm - 1, Math.min(day, daysIn(fy, fm))));
}
/**
 * Compare two ISO days.
 *
 * @param a - The first day.
 * @param b - The second day.
 * @returns -1, 0 or 1.
 */
export const compareDay = (a: IsoDay, b: IsoDay): -1 | 0 | 1 => (a < b ? -1 : a > b ? 1 : 0);
/**
 * Clamp a day between optional bounds.
 *
 * @param d - The day to clamp.
 * @param min - The minimum bound, or null.
 * @param max - The maximum bound, or null.
 * @returns The clamped day.
 */
export const clampDay = (d: IsoDay, min: IsoDay | null, max: IsoDay | null): IsoDay =>
  min && d < min ? min : max && d > max ? max : d;
/**
 * Whether a day lies within bounds.
 *
 * @param d - The day to test.
 * @param min - The minimum bound, or null.
 * @param max - The maximum bound, or null.
 * @returns True when in bounds.
 */
export const inBounds = (d: IsoDay, min: IsoDay | null, max: IsoDay | null): boolean => clampDay(d, min, max) === d;
/**
 * 6 weeks x 7 days, the first column on `firstDay` (0 = Sunday … 6 = Saturday).
 *
 * @param anyDay - Any day in the month.
 * @param firstDay - The first weekday column.
 * @returns The grid rows.
 */
export function monthGrid(anyDay: IsoDay, firstDay: number): IsoDay[][] {
  const first = `${anyDay.slice(0, 7)}-01`;
  const lead = (new Date(toUtc(first)).getUTCDay() - firstDay + 7) % 7;
  const start = addDays(first, -lead);
  return Array.from({ length: 6 }, (_, r) => Array.from({ length: 7 }, (_, c) => addDays(start, r * 7 + c)));
}

/** The display locale: force_locale (a locale tag, or a Country code in any case — 'us', 'BR') wins over
 * country; with neither, the stored then browser locale. The wire value never depends on it.
 *
 * @param p - The locale inputs.
 * @returns The resolved locale.
 */
export function dateLocale(p: { force_locale?: string | null; country?: Country | null; stored?: string | null; browser?: string | null }): string {
  const forced = p.force_locale?.trim();
  if (forced) { const c = forced.toUpperCase(); return isCountry(c) ? localeOf(c) : resolveLocale({ prop: forced }); }
  return p.country ? localeOf(p.country) : resolveLocale({ stored: p.stored ?? null, browser: p.browser ?? null });
}

export type DateOrder = 'dmy' | 'mdy' | 'ymd';
export interface Mask { order: DateOrder; separator: string; widths: [number, number, number]; pattern: string }
/** Field order and separator from Intl: BR/FR/ES/AU DD/MM/YYYY, US MM/DD/YYYY, CA YYYY-MM-DD.
 *
 * @param locale - The locale tag.
 * @returns The mask definition.
 */
export function maskOf(locale: string): Mask {
  const order = dateOrder(locale);
  const parts = new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }).formatToParts(Date.UTC(2001, 10, 22));
  const separator = parts.find((p) => p.type === 'literal')?.value.trim() || '/';
  const keys = [...order] as ('d' | 'm' | 'y')[];
  const widths = keys.map((k) => (k === 'y' ? 4 : 2)) as [number, number, number];
  const pattern = keys.map((k) => (k === 'y' ? 'YYYY' : k === 'm' ? 'MM' : 'DD')).join(separator);
  return { order, separator, widths, pattern };
}
/**
 * Group digits in a formatted mask.
 *
 * @param digits - The digits to group.
 * @param separator - The separator string.
 * @param widths - The group widths.
 * @returns The grouped text.
 */
export function groupDigits(digits: string, separator: string, widths: readonly number[]): string {
  const out: string[] = []; let i = 0;
  for (const w of widths) { if (i >= digits.length) break; out.push(digits.slice(i, i + w)); i += w; }
  return out.join(separator);
}
/** Typed text -> the masked text (digits grouped in the locale's order, extra digits dropped).
 *
 * @param text - The typed text.
 * @param locale - The locale tag.
 * @returns The masked text.
 */
export function maskTyped(text: string, locale: string): string {
  const { separator, widths } = maskOf(locale);
  return groupDigits(text.replace(/\D/g, '').slice(0, widths[0] + widths[1] + widths[2]), separator, widths);
}
/** empty; incomplete (invalid only after blur); impossible, like 31/02 (invalid the moment it is complete); valid. */
export type TypedStatus = 'empty' | 'incomplete' | 'impossible' | 'valid';
/**
 * Classify typed date text.
 *
 * @param text - The typed text.
 * @param locale - The locale tag.
 * @returns The status and parsed day.
 */
export function typedStatus(text: string, locale: string): { status: TypedStatus; day: IsoDay | null } {
  const { order, widths } = maskOf(locale);
  const digits = text.replace(/\D/g, '');
  if (!digits) return { status: 'empty', day: null };
  if (digits.length < widths[0] + widths[1] + widths[2]) return { status: 'incomplete', day: null };
  const f: Record<string, number> = {}; let i = 0;
  [...order].forEach((k, n) => { const w = widths[n]!; f[k] = Number(digits.slice(i, i + w)); i += w; });
  const y = f.y!, m = f.m!, d = f.d!;
  return valid(y, m, d) ? { status: 'valid', day: `${pad(y, 4)}-${pad(m)}-${pad(d)}` } : { status: 'impossible', day: null };
}
/**
 * Parse typed date text into an ISO day.
 *
 * @param text - The typed text.
 * @param locale - The locale tag.
 * @returns The ISO day, or null.
 */
export const parseTyped = (text: string, locale: string): IsoDay | null => typedStatus(text, locale).day;
/**
 * Format an ISO day for display in a locale.
 *
 * @param d - The ISO day.
 * @param locale - The locale tag.
 * @returns The formatted date.
 */
export const formatDay = (d: IsoDay, locale: string): string => {
  const { separator, widths, order } = maskOf(locale);
  const [y, m, day] = ymd(d);
  const v: Record<string, number> = { y, m, d: day };
  return [...order].map((k, n) => pad(v[k]!, widths[n])).join(separator);
};

/**
 * Read the HH:MM time from a date value.
 *
 * @param v - The date value.
 * @returns The time string, or null.
 */
export function timeOf(v: Date | string | null | undefined): string | null {
  if (v instanceof Date) return Number.isFinite(v.getTime()) ? `${pad(v.getHours())}:${pad(v.getMinutes())}` : null;
  const m = typeof v === 'string' ? /T([01]\d|2[0-3]):([0-5]\d)/.exec(v) : null;
  return m ? `${m[1]}:${m[2]}` : null;
}
/** A day and HH:MM as ISO 8601 with offset. `offsetMin` is minutes east of UTC; unset = the runtime's
 * offset at that local instant (DST-correct).
 *
 * @param d - The ISO day.
 * @param hhmm - The time string.
 * @param offsetMin - Optional offset in minutes east of UTC.
 * @returns The ISO 8601 datetime.
 */
export function withTime(d: IsoDay, hhmm: string, offsetMin?: number): string {
  const [y, m, day] = ymd(d);
  const [hh, mm] = hhmm.split(':').map(Number) as [number, number];
  const off = offsetMin ?? -new Date(y, m - 1, day, hh, mm).getTimezoneOffset();
  return `${d}T${hhmm}${off < 0 ? '-' : '+'}${pad(Math.trunc(off / 60))}:${pad(off % 60)}`;
}

export interface CalendarState { open: boolean; view: IsoDay; focus: IsoDay; anchor: IsoDay | null }
export type CalendarAction = { type: 'open'; at: IsoDay } | { type: 'close' } | { type: 'move'; days: number } | { type: 'month'; by: number } | { type: 'pick' };
export interface Bounds { min: IsoDay | null; max: IsoDay | null }
/**
 * Apply a calendar action to the state.
 *
 * @param s - The calendar state.
 * @param a - The action.
 * @param b - The bounds.
 * @returns The next state.
 */
export function calendarReduce(s: CalendarState, a: CalendarAction, b: Bounds): CalendarState {
  switch (a.type) {
    case 'open': { const f = clampDay(a.at, b.min, b.max); return { ...s, open: true, focus: f, view: f }; }
    case 'close': return { ...s, open: false };
    case 'move': { const f = clampDay(addDays(s.focus, a.days), b.min, b.max); return { ...s, focus: f, view: f }; }
    case 'month': { const f = clampDay(addMonths(s.focus, a.by), b.min, b.max); return { ...s, focus: f, view: f }; }
    case 'pick': return { ...s, anchor: s.focus };
  }
}

/** A range's two bounds and the part each is typed in. */
export type Range = readonly [IsoDay | null, IsoDay | null];
export const BOUND_PARTS = ['control', 'end-control'] as const;
/** The first pick sets the start and keeps the panel open; the second sets the end (swapped when
 * before the start) and completes the range. A pick on a complete range starts a new one.
 *
 * @param r - The current range.
 * @param day - The picked day.
 * @returns The next range and completion flag.
 */
export function rangePick(r: Range, day: IsoDay): { range: Range; complete: boolean } {
  const [start, end] = r;
  if (!start || end) return { range: [day, null], complete: false };
  return { range: day < start ? [day, start] : [start, day], complete: true };
}
/** A bound typed in its own part (0 = control, 1 = end-control).
 *
 * @param r - The current range.
 * @param bound - The bound part index.
 * @param day - The typed day.
 * @returns The updated range.
 */
export const rangeSet = (r: Range, bound: 0 | 1, day: IsoDay | null): Range => (bound === 0 ? [day, r[1]] : [r[0], day]);
/**
 * Whether a range is invalid against bounds.
 *
 * @param r - The range to check.
 * @param b - The bounds.
 * @returns True when invalid.
 */
export const rangeInvalid = (r: Range, b: Bounds): boolean =>
  r.some((d) => d !== null && !inBounds(d, b.min, b.max)) || (r[0] !== null && r[1] !== null && r[1] < r[0]);

/** The value held while a picker is open: `confirm` (datetime) and `apply` (datetime-range) commit it;
 * `cancel` (datetime-range) and Escape restore the value held when the panel opened. */
export interface Draft<V> { readonly saved: V; readonly draft: V }
/**
 * Open a draft from a saved value.
 *
 * @param saved - The saved value.
 * @returns The new draft.
 */
export const draftOpen = <V>(saved: V): Draft<V> => ({ saved, draft: saved });
/**
 * Edit a draft value.
 *
 * @param d - The current draft.
 * @param draft - The edited value.
 * @returns The updated draft.
 */
export const draftEdit = <V>(d: Draft<V>, draft: V): Draft<V> => ({ saved: d.saved, draft });
/**
 * Commit a draft's edited value.
 *
 * @param d - The current draft.
 * @returns The committed draft.
 */
export const draftCommit = <V>(d: Draft<V>): Draft<V> => ({ saved: d.draft, draft: d.draft });
/**
 * Cancel a draft edit.
 *
 * @param d - The current draft.
 * @returns The reverted draft.
 */
export const draftCancel = <V>(d: Draft<V>): Draft<V> => ({ saved: d.saved, draft: d.saved });

/** open/closed, plus `sheet` while the panel is open at <= breakpoint.sm (the full-width phone sheet).
 *
 * @param open - Whether the picker is open.
 * @param viewportWidth - The viewport width in pixels.
 * @param breakpointSmPx - The small breakpoint in pixels.
 * @returns The state names.
 */
export const pickerStates = (open: boolean, viewportWidth: number, breakpointSmPx: number): string[] =>
  open ? (isPhone(viewportWidth, breakpointSmPx) ? ['open', 'sheet'] : ['open']) : ['closed'];
