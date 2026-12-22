/** Date field core shared by the date, datetime and date-range inputs. */
import { CONTRACT_VERSION, step, type Attrs, type Core, type Emit, type Env, type Step } from '../_kit/core';
import {
  calendarReduce, dateLocale, dayOf, draftCancel, draftCommit, draftEdit, draftOpen, formatDay, inBounds, maskOf, maskTyped,
  monthGrid, pickerStates, rangeInvalid, rangePick, rangeSet, timeOf, typedStatus, withTime, BOUND_PARTS,
  type Bounds, type CalendarState, type Draft, type IsoDay, type Range,
} from '../_shared/date/core';
import { fieldAttrs, fieldStates, helperText, type FieldProps, type FieldState } from '../_shared/field/core';
import { isInvalid, requiredError } from '../_shared/required/core';
import { firstDayOfWeek, type Country } from '../_shared/locale/core';
import { interpolate } from '../messages-provider/core';

const MESSAGES = {"required": "This field is required", "saved": "Saved!", "openCalendar": "Open calendar", "previousMonth": "Previous month", "nextMonth": "Next month", "outOfRange": "Pick a date between {min} and {max}", "invalidDate": "Enter a valid date", "incompleteDate": "Enter the full date"} as const;

export type DateValue = Date | string | null;
export interface DateProps extends FieldProps {
  value?: DateValue | readonly DateValue[]; min?: DateValue; max?: DateValue;
  force_locale?: string | null; country?: Country | null; stored?: string | null; browser?: string | null;
  today: IsoDay; viewportWidth?: number; breakpointPx?: number;
  /** Minutes east of UTC for a datetime wire value; unset = the runtime's offset at that instant. */
  offsetMin?: number;
}
/** range: two bounds (control + end-control); time: HH:MM per bound; explicit: confirm/apply commits the draft. */
export interface DateMode { readonly range: boolean; readonly time: boolean; readonly explicit: boolean }
export type Times = readonly [string | null, string | null];
export interface Selection { readonly days: Range; readonly times: Times }
export interface DateState {
  /** bound: the part that opened the panel; focus returns to it. */
  mode: DateMode; sel: Draft<Selection>; text: readonly [string, string]; bound: 0 | 1; cal: CalendarState;
  touched: boolean; submitted: boolean; focused: boolean; validation: string | null;
}
export type DateAction =
  | { type: 'type'; text: string; bound?: 0 | 1 } | { type: 'time'; hhmm: string; bound?: 0 | 1 }
  | { type: 'open'; bound?: 0 | 1 } | { type: 'close' } | { type: 'cancel' } | { type: 'apply' }
  | { type: 'move'; days: number } | { type: 'month'; by: number } | { type: 'pick'; commit?: boolean }
  | { type: 'focus' } | { type: 'blur' } | { type: 'submit' };
export type Wire = string | null | readonly (string | null)[];

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
/**
 * Resolve the bounds from the date props.
 *
 * @param p - Date field props.
 * @returns Minimum and maximum days.
 */
const boundsOf = (p: DateProps): Bounds => ({ min: dayOf(p.min), max: dayOf(p.max) });
/**
 * Normalise the incoming value into a list of values.
 *
 * @param v - Raw value prop.
 * @returns A list with at most the range pair.
 */
const listOf = (v: DateProps['value']): readonly DateValue[] => (Array.isArray(v) ? v : [v ?? null]) as readonly DateValue[];
/**
 * Replace one side of a value pair.
 *
 * @param pair - Current pair.
 * @param i - Pair index to replace.
 * @param v - Replacement value.
 * @returns The updated pair.
 */
const put = <T>(pair: readonly [T, T], i: 0 | 1, v: T): readonly [T, T] => (i === 0 ? [v, pair[1]] : [pair[0], v]);
/**
 * Format the day pair as display text in the given locale.
 *
 * @param days - Selected day pair.
 * @param loc - Display locale.
 * @returns Text for each bound.
 */
const textsOf = (days: Range, loc: string): readonly [string, string] =>
  [days[0] ? formatDay(days[0], loc) : '', days[1] ? formatDay(days[1], loc) : ''];

/**
 * Build the wire value from the selection and mode.
 * ISO day for date, ISO 8601 with offset for datetime, [from, to] pair for range.
 *
 * @param sel - Current selection.
 * @param m - Date mode flags.
 * @param p - Date field props.
 * @returns The wire value, or null for an unset bound.
 */
export function wireOf(sel: Selection, m: DateMode, p: DateProps): Wire {
  const one = (i: 0 | 1): string | null => {
    const d = sel.days[i];
    return d && m.time ? withTime(d, sel.times[i] ?? '00:00', p.offsetMin) : d;
  };
  return m.range ? [one(0), one(1)] : one(0);
}
/**
 * Return the 6x7 month grid of the open view, starting on the locale week start.
 *
 * @param s - Date field state.
 * @param p - Date field props.
 * @returns The month grid of iso days.
 */
export const gridOf = (s: DateState, p: DateProps): IsoDay[][] => monthGrid(s.cal.view, firstDayOfWeek(dateLocale(p)));
/**
 * Return the message key the range status part shows, naming which bound is next.
 *
 * @param s - Date field state.
 * @returns The message key for the next bound.
 */
export const statusKey = (s: DateState): 'startDate' | 'endDate' => (s.sel.draft.days[0] && !s.sel.draft.days[1] ? 'endDate' : 'startDate');

/** The built-in strings the date machine shows in the helper line. */
export interface DateMessages { required: string; invalidDate: string; incompleteDate: string; outOfRange: string }
/**
 * Return the fault of a typed bound, if any.
 *
 * @param s - Date field state.
 * @param p - Date field props.
 * @returns Fault key, or null when valid.
 */
export function formatFault(s: DateState, p: DateProps): 'invalidDate' | 'incompleteDate' | 'outOfRange' | null {
  const loc = dateLocale(p), b = boundsOf(p), shown = s.touched || s.submitted;
  for (const t of s.text.slice(0, s.mode.range ? 2 : 1)) {
    const { status, day } = typedStatus(t, loc);
    if (status === 'impossible') return 'invalidDate';
    if (status === 'incomplete' && shown) return 'incompleteDate';
    if (day !== null && !inBounds(day, b.min, b.max)) return 'outOfRange';
  }
  return null;
}
/**
 * Return whether a typed bound is invalid: a fault, or a reversed range.
 *
 * @param s - Date field state.
 * @param p - Date field props.
 * @returns True when the bound is invalid.
 */
export const formatInvalid = (s: DateState, p: DateProps): boolean =>
  formatFault(s, p) !== null || (s.mode.range && rangeInvalid(s.sel.saved.days, boundsOf(p)));
/**
 * Return the message for the current fault, naming bounds in the display locale.
 *
 * @param s - Date field state.
 * @param p - Date field props.
 * @param m - Message catalogue.
 * @returns The fault message, or null when valid.
 */
function faultText(s: DateState, p: DateProps, m: DateMessages): string | null {
  const f = formatFault(s, p), b = boundsOf(p), loc = dateLocale(p);
  if (f !== 'outOfRange') return f && m[f];
  return interpolate(m.outOfRange, { min: b.min ? formatDay(b.min, loc) : '', max: b.max ? formatDay(b.max, loc) : '' });
}
/**
 * Project the date state into the shared field state.
 *
 * @param s - Date field state.
 * @returns The shared field state.
 */
const fieldOf = (s: DateState): FieldState<Range> =>
  ({ value: s.sel.saved.days, text: s.text[0], touched: s.touched, submitted: s.submitted, focused: s.focused, validation: s.validation });

/**
 * Return the helper line the helper part shows.
 *
 * @param s - Date field state.
 * @param p - Date field props.
 * @returns The helper text, or null.
 */
export const helperOf = (s: DateState, p: DateProps): string | null => helperText(fieldOf(s), p);

/**
 * Initialise the date field state.
 *
 * @param p - Date field props.
 * @param mode - Date mode flags.
 * @returns The initial date field state.
 */
export function dateFieldInit(p: DateProps, mode: DateMode): DateState {
  const v = listOf(p.value);
  const days: Range = [dayOf(v[0]), mode.range ? dayOf(v[1]) : null];
  const times: Times = [mode.time ? timeOf(v[0]) : null, mode.time && mode.range ? timeOf(v[1]) : null];
  const at = days[0] ?? p.today;
  return { mode, sel: draftOpen({ days, times }), text: textsOf(days, dateLocale(p)), bound: 0,
    cal: { open: false, view: at, focus: at, anchor: null }, touched: false, submitted: false, focused: false, validation: null };
}

/**
 * Reduce a date field action into the next state and emits.
 *
 * @param s - Current date field state.
 * @param a - Action to apply.
 * @param p - Date field props.
 * @param msg - Message catalogue.
 * @returns The next state and emits.
 */
export function dateFieldReduce(s: DateState, a: DateAction, p: DateProps, msg: DateMessages): Step<DateState> {
  if (p.disabled) return step(s);
  const b = boundsOf(p), loc = dateLocale(p), m = s.mode;
  const settle = (n: DateState): DateState =>
    ({ ...n, validation: faultText(n, p, msg) ?? requiredError(Boolean(p.required), m.range ? n.sel.saved.days : n.sel.saved.days[0], n, msg.required) });
  // Commit `saved`; onChange fires only when the wire value moved.
  const commit = (n: DateState, saved: Selection, ...more: Emit[]): Step<DateState> => {
    const was = wireOf(s.sel.saved, m, p), now = wireOf(saved, m, p);
    const change = JSON.stringify(was) === JSON.stringify(now) ? [] : [{ name: 'onChange', payload: now }];
    return step(settle({ ...n, sel: { saved, draft: saved } }), ...change, ...more);
  };
  const closeTo = (n: DateState): DateState => ({ ...n, cal: calendarReduce(n.cal, { type: 'close' }, b) });
  const focusBack: Emit = { name: '$focus', payload: BOUND_PARTS[s.bound] };
  switch (a.type) {
    case 'type': {
      const i = m.range ? a.bound ?? 0 : 0, text = maskTyped(a.text, loc), { day } = typedStatus(text, loc);
      const saved = { ...s.sel.saved, days: rangeSet(s.sel.saved.days, i, day && inBounds(day, b.min, b.max) ? day : null) };
      return commit({ ...s, text: put(s.text, i, text) }, saved);
    }
    case 'time': {
      if (!m.time || !HHMM.test(a.hhmm)) return step(s);
      const i = m.range ? a.bound ?? s.bound : 0, d = s.cal.open ? s.sel.draft : s.sel.saved;
      const next = { ...d, times: put(d.times, i, a.hhmm) };
      return s.cal.open ? step({ ...s, sel: draftEdit(s.sel, next) }) : commit(s, next);
    }
    case 'open': {
      const i = m.range ? a.bound ?? 0 : 0, at = s.sel.saved.days[i] ?? s.sel.saved.days[0] ?? p.today;
      return step({ ...s, bound: i, sel: draftOpen(s.sel.saved), cal: calendarReduce(s.cal, { type: 'open', at }, b) });
    }
    case 'close': case 'cancel':
      return s.cal.open ? step(closeTo({ ...s, sel: draftCancel(s.sel) }), focusBack) : step(s);
    case 'move': return step({ ...s, cal: calendarReduce(s.cal, { type: 'move', days: a.days }, b) });
    case 'month': return step({ ...s, cal: calendarReduce(s.cal, { type: 'month', by: a.by }, b) });
    case 'pick': {
      if (!s.cal.open) return step(s);
      const day = s.cal.focus, d = s.sel.draft;
      const { range, complete } = m.range ? rangePick(d.days, day) : { range: [day, null] as Range, complete: true };
      const picked: DateState = { ...s, sel: draftEdit(s.sel, { ...d, days: range }),
        cal: calendarReduce(s.cal, { type: 'pick' }, b) };
      if (a.commit) return dateFieldReduce(picked, { type: 'apply' }, p, msg);
      if (m.explicit || !complete) return step(picked);
      return commit(closeTo({ ...picked, text: textsOf(range, loc) }), picked.sel.draft, focusBack);
    }
    case 'apply': {
      const d = s.sel.draft;
      if (!s.cal.open || !d.days[0] || (m.range && !d.days[1])) return step(s);
      return commit(closeTo({ ...s, text: textsOf(d.days, loc) }), draftCommit(s.sel).saved, { name: '$focus', payload: 'control' });
    }
    case 'focus': return step({ ...s, focused: true });
    case 'blur': return step(settle({ ...s, focused: false, touched: true }));
    case 'submit': {
      const n = settle({ ...s, submitted: true });
      return step(n, { name: isInvalid({ error: p.error, validation: n.validation }) || formatInvalid(n, p) ? '$submitBlocked' : '$submit' });
    }
  }
}

/**
 * Return the active state tokens for the date field.
 *
 * @param s - Date field state.
 * @param p - Date field props.
 * @returns The list of state tokens.
 */
export function dateFieldStates(s: DateState, p: DateProps): string[] {
  const out = [...pickerStates(s.cal.open, p.viewportWidth ?? Infinity, p.breakpointPx ?? Number.NaN), ...fieldStates(fieldOf(s), p)];
  if (!out.includes('invalid') && formatInvalid(s, p)) out.push('invalid');
  return out;
}

/**
 * Build the part attributes for the date field, including range parts.
 *
 * @param s - Date field state.
 * @param p - Date field props.
 * @param env - Host environment.
 * @returns Attribute map per part name.
 */
export function dateFieldAttrs(s: DateState, p: DateProps, env: Env): Record<string, Attrs> {
  const f = fieldAttrs(fieldOf(s), p, env, { type: 'text', inputmode: 'numeric', placeholder: maskOf(dateLocale(p)).pattern });
  const state = dateFieldStates(s, p).join(' ');
  const loc = dateLocale(p), b = boundsOf(p), shown = s.touched || s.submitted;
  const formInvalid = isInvalid({ error: p.error, validation: s.validation });
  // A bound's own typed/bounds fault: impossible, incomplete or out of range.
  const boundInvalid = (i: 0 | 1): boolean => {
    const { status, day } = typedStatus(s.text[i] ?? '', loc);
    return status === 'impossible' || (status === 'incomplete' && shown) || (day !== null && !inBounds(day, b.min, b.max));
  };
  // End before start is a fault of the pair, so both bounds carry it.
  const pairOrderInvalid = s.mode.range && s.sel.saved.days[0] !== null && s.sel.saved.days[1] !== null && s.sel.saved.days[1] < s.sel.saved.days[0];
  const panel = `${env.baseId}-panel`;
  const control: Attrs = { ...f.control, 'data-state': state, 'aria-invalid': (boundInvalid(0) || pairOrderInvalid || formInvalid) ? 'true' : undefined };
  const out: Record<string, Attrs> = {
    root: { 'data-state': state }, label: f.label, control,
    trigger: { type: 'button', 'aria-label': env.t('openCalendar'), 'aria-haspopup': 'dialog', 'aria-expanded': String(s.cal.open),
      'aria-controls': panel, disabled: p.disabled ? true : undefined },
    icon: { 'aria-hidden': 'true' },
    panel: { id: panel, role: 'dialog', 'aria-labelledby': `${env.baseId}-label`, 'data-state': s.cal.open ? 'open' : 'closed', hidden: s.cal.open ? undefined : true },
    helper: f.helper,
  };
  if (s.mode.range) {
    out['end-label'] = { for: `${env.baseId}-end-control`, id: `${env.baseId}-end-label` };
    out['end-control'] = { ...control, id: `${env.baseId}-end-control`, 'aria-invalid': (boundInvalid(1) || pairOrderInvalid || formInvalid) ? 'true' : undefined };
    out.status = { 'aria-live': 'polite' };
  }
  return out;
}

const MODE: DateMode = { range: false, time: false, explicit: false };
export const core: Core<DateProps, DateState, DateAction> = {
  id: 'input-date', contractVersion: CONTRACT_VERSION, messages: MESSAGES,
  init: (p) => dateFieldInit(p, MODE),
  reduce: (s, a, p) => dateFieldReduce(s, a, p, MESSAGES),
  states: dateFieldStates,
  keyboard: {
    Enter: (s) => (s.cal.open ? { type: 'pick' } : { type: 'open' }),
    Escape: (s) => (s.cal.open ? { type: 'close' } : null),
    ArrowLeft: (s) => (s.cal.open ? { type: 'move', days: -1 } : null), ArrowRight: (s) => (s.cal.open ? { type: 'move', days: 1 } : null),
    ArrowUp: (s) => (s.cal.open ? { type: 'move', days: -7 } : null), ArrowDown: (s) => (s.cal.open ? { type: 'move', days: 7 } : null),
  },
  attrs: dateFieldAttrs,
  persistKeys: () => [],
};
