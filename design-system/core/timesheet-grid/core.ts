/** Timesheet-grid core: editable-grid variant with totals, submit gate and freeze. */
import { CONTRACT_VERSION, hostStates, step, storageKey, type Core, type Emit, type Env, type PartAttrs, type Step } from '../_kit/core';
import { controlAttrs } from '../_shared/field/core';
import { parseLocalizedNumber } from '../_shared/locale/core';
import { gridInit, gridReduce, moveCell, valueOf, type EGAction, type EGProps, type EGState } from '../editable-grid/core';
import { phoneFrame, type Column } from '../paginated-table/core';

const MESSAGES = {"pending": "Pending", "approved": "Approved", "rejected": "Rejected", "submit": "Submit", "reopen": "Reopen", "total": "Total", "saveError": "Could not save the hours.", "retry": "Retry", "invalid": "Enter hours between 0 and 24", "empty": "No entries", "draft": "Draft", "person": "Person", "hours": "Hours", "changes": "{count} to submit", "saved": "Saved"} as const;

type Row = Readonly<Record<string, unknown>>;
export type Status = 'draft' | 'pending' | 'approved' | 'rejected';
export interface TSProps {
  id: string; rows: readonly Row[]; columns: readonly Column[]; status?: Status; editable?: boolean; force_locale?: string | null;
  /** Passed by the binding: the person id field (default 'id'), the resolved locale, host states (loading, disabled), the phone frame inputs. */
  rowKey?: string; locale: string; hostStatus?: readonly string[]; viewportWidth?: number; breakpointPx?: number;
}
export interface TSState extends EGState { submitting: boolean; saveError: string | null; justSaved: boolean }
export type TSAction = Extract<EGAction, { type: 'focusCell' | 'activate' | 'beginEdit' | 'edit' | 'blur' | 'discardCell' | 'closeSheet' }>
  | { type: 'submit' } | { type: 'submitted' } | { type: 'submitFailed'; error: string };

const DECLARED = ['draft', 'pending', 'approved', 'rejected', 'read-only', 'dirty', 'saving', 'error', 'invalid', 'loading', 'empty', 'disabled'] as const;
const KEY = 'ui:timesheet:draft:<instance id>';

/** Resolve the active locale for formatting and parsing.
 *
 * @param p - Sheet props.
 * @returns Locale tag.
 */
export const localeOf = (p: TSProps): string => p.force_locale || p.locale;
/** Resolve the person row-key field name.
 *
 * @param p - Sheet props.
 * @returns Row key field name.
 */
const keyOf = (p: TSProps): string => p.rowKey ?? 'id';
/** Resolve a row's person identifier.
 *
 * @param p - Sheet props.
 * @param r - Row data.
 * @returns Person identifier string.
 */
const idOf = (p: TSProps, r: Row): string => String(r[keyOf(p)]);
/** Frozen: no cell edit is accepted.
 *
 * @param p - Sheet props.
 * @returns Whether editing is frozen.
 */
export const frozen = (p: TSProps): boolean =>
  (p.status ?? 'draft') !== 'draft' || p.editable === false || (p.hostStatus ?? []).includes('disabled');

/** Hours from a number or the typed text; '' and null are 0; anything non-numeric or outside 0..24 is null.
 *
 * @param v - Raw cell value.
 * @param locale - Locale tag for parsing.
 * @returns Hours value or null when invalid.
 */
export function hoursOf(v: unknown, locale: string): number | null {
  const n = typeof v === 'number' ? v : v === null || v === undefined || (typeof v === 'string' && !v.trim()) ? 0
    : typeof v === 'string' && /^[\d\s.,  ]+$/.test(v.trim()) ? parseLocalizedNumber(v, locale, 2) : null;
  return n !== null && Number.isFinite(n) && n >= 0 && n <= 24 ? n : null;
}
/** Round a number to two decimals.
 *
 * @param n - Number to round.
 * @returns Rounded value.
 */
const round2 = (n: number): number => Math.round(n * 100) / 100;
/** Row and column totals are the sums of the hours shown (an invalid entry counts 0).
 *
 * @param rows - Sheet rows.
 * @param columns - Day columns.
 * @param hours - Hours accessor per row and column key.
 * @param rowKey - Person id field.
 * @returns Totals per row, per column, and overall.
 */
export function timesheetTotals(rows: readonly Row[], columns: readonly Column[], hours: (row: Row, key: string) => number, rowKey = 'id'):
  { rows: Record<string, number>; columns: Record<string, number>; total: number } {
  const out = { rows: {} as Record<string, number>, columns: Object.fromEntries(columns.map((c) => [c.key, 0])) as Record<string, number>, total: 0 };
  for (const r of rows) {
    const id = String(r[rowKey]);
    out.rows[id] = 0;
    for (const c of columns) {
      const h = hours(r, c.key);
      out.rows[id] = round2(out.rows[id]! + h); out.columns[c.key] = round2(out.columns[c.key]! + h); out.total = round2(out.total + h);
    }
  }
  return out;
}
/** Format an hours value for the locale.
 *
 * @param h - Hours value.
 * @param locale - Locale tag.
 * @returns Formatted hours string.
 */
export const formatHours = (h: number, locale: string): string => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(h);
/** "Mon 12" / pt-BR "seg. 12" for an ISO-date column key; the column header otherwise.
 *
 * @param c - Column definition.
 * @param locale - Locale tag.
 * @returns Header label.
 */
export function dayHeader(c: Column, locale: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(c.key)) return c.header;
  const parts = new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', timeZone: 'UTC' }).formatToParts(new Date(`${c.key}T00:00:00Z`));
  return `${parts.find((x) => x.type === 'weekday')?.value ?? ''} ${parts.find((x) => x.type === 'day')?.value ?? ''}`.trim();
}

/** The editable-grid props this sheet runs on: every day column editable while not frozen, always-editable rows,
 *  per-row policy (nothing commits a row; submit sends the drafts). The validator returns the message KEY 'invalid'.
 *
 * @param p - Sheet props.
 * @returns Editable-grid props.
 */
export function gridProps(p: TSProps): EGProps {
  const locale = localeOf(p);
  return {
    id: p.id, columns: p.columns, rowKey: keyOf(p), locale, viewportWidth: p.viewportWidth, breakpointPx: p.breakpointPx, narrow: { layout: 'card' },
    editableColumns: frozen(p) ? [] : p.columns.map((c) => c.key), rowEditMode: 'always', commitPolicy: 'per-row',
    validateCell: (_row, _col, v) => (hoursOf(v, locale) === null ? 'invalid' : null),
  };
}
/** Sync state rows with the latest props rows.
 *
 * @param s - Current state.
 * @param p - Sheet props.
 * @returns State with current rows.
 */
const withRows = (s: TSState, p: TSProps): TSState => (s.rows === p.rows ? s : { ...s, rows: p.rows });
/** Build the per-cell hours accessor for the current state.
 *
 * @param s - Current state.
 * @param p - Sheet props.
 * @returns Hours accessor by row and column key.
 */
export const hours = (s: TSState, p: TSProps): ((row: Row, key: string) => number) =>
  (row, key) => hoursOf(valueOf(s, gridProps(p), idOf(p, row), key), localeOf(p)) ?? 0;
/** Compute totals for the current state.
 *
 * @param s - Current state.
 * @param p - Sheet props.
 * @returns The totals for the current state.
 */
export const totalsOf = (s: TSState, p: TSProps) => timesheetTotals(p.rows, p.columns, hours(s, p), keyOf(p));
/** Footer totals only for the columns that carry aggregate {op:'sum'}.
 *
 * @param s - Current state.
 * @param p - Sheet props.
 * @returns Footer total entries.
 */
export const footerTotals = (s: TSState, p: TSProps): { key: string; value: string }[] => {
  const t = totalsOf(s, p);
  return p.columns.filter((c) => c.aggregate?.op === 'sum').map((c) => ({ key: c.key, value: formatHours(t.columns[c.key]!, localeOf(p)) }));
};

/** Build the initial sheet state from props.
 *
 * @param p - Sheet props.
 * @returns Initial state.
 */
export function sheetInit(p: TSProps): TSState {
  return { ...gridInit(gridProps(p)), rows: p.rows, submitting: false, saveError: null, justSaved: false };
}

/** Reduce one timesheet action into the next state.
 *
 * @param s0 - Current state.
 * @param a - Action to apply.
 * @param p - Sheet props.
 * @returns Next state step.
 */
export function sheetReduce(s0: TSState, a: TSAction, p: TSProps): Step<TSState> {
  const s = withRows(s0, p);
  switch (a.type) {
    case 'submit': {
      // A second submit is blocked while saving.
      if (frozen(p) || s.submitting || Object.keys(s.errors).length) return step(s);
      return step({ ...s, submitting: true, saveError: null, justSaved: false }, { name: 'onSubmit', payload: { drafts: s.drafts, totals: totalsOf(s, p) } });
    }
    case 'submitted': return s.submitting ? step({ ...s, submitting: false, justSaved: true, saved: Object.fromEntries([...new Set([...Object.keys(s.saved), ...Object.keys(s.drafts)])].map((k) => [k, { ...s.saved[k], ...s.drafts[k] }])), drafts: {} }) : step(s);
    // Every edit is kept on failure.
    case 'submitFailed': return s.submitting ? step({ ...s, submitting: false, saveError: a.error }) : step(s);
    default: {
      // Refused while frozen or saving, not silently applied.
      if (a.type === 'edit' && (frozen(p) || s.submitting)) return step(s);
      const gp = gridProps(p);
      const before = s.cell ? valueOf(s, gp, s.cell.row, s.cell.col) : undefined;
      const r = gridReduce(s, a, gp);
      const emit: Emit[] = r.emit.flatMap((e): Emit[] =>
        e.name === 'onCellChange' ? [{ name: 'onChange', payload: e.payload }]
          : e.name === 'onRowDiscard' && s.cell ? [{ name: 'onChange', payload: { rowKey: s.cell.row, column: s.cell.col, value: valueOf(r.state, gp, s.cell.row, s.cell.col), previous: before } }]
            : []);
      return step({ ...s, ...r.state, justSaved: a.type === 'edit' ? false : s.justSaved }, ...emit);
    }
  }
}

/** Derive the state vocabulary for the sheet.
 *
 * @param s - Current state.
 * @param p - Sheet props.
 * @returns Active state tokens.
 */
export function sheetStates(s: TSState, p: TSProps): string[] {
  const out = new Set<string>([p.status ?? 'draft']);
  if (frozen(p)) out.add('read-only');
  if (Object.keys(s.drafts).length) out.add('dirty');
  if (s.submitting) out.add('saving');
  if (s.saveError) out.add('error');
  if (Object.keys(s.errors).length) out.add('invalid');
  if (!p.rows.length) out.add('empty');
  for (const h of hostStates({ status: p.hostStatus }, DECLARED)) out.add(h);
  return [...out];
}

/** Text per part: the toolbar status word or Submit, the save error + Retry, the focused cell's error, empty, headers.
 *
 * @param s - Current state.
 * @param p - Sheet props.
 * @param env - Core environment helpers.
 * @returns Message text keyed by part.
 */
export function texts(s: TSState, p: TSProps, env: Env): Readonly<Record<string, string>> {
  const status = p.status ?? 'draft';
  const c = s.cell;
  const days = p.columns.map((col) => dayHeader(col, localeOf(p)));
  return {
    // Sheet names itself with what it is and the period; toolbar states the status.
    caption: days.length ? `${env.t('hours')} — ${days[0]}${days.length > 1 ? ` – ${days[days.length - 1]}` : ''}` : env.t('hours'),
    person: env.t('person'),
    toolbar: env.t(status),
    total: env.t('total'),
    ...(s.saveError ? { 'save-error': env.t('saveError'), retry: env.t('retry') } : {}),
    ...(s.justSaved ? { saved: env.t('saved') } : {}),
    ...(c && s.errors[c.row]?.[c.col] ? { 'error': env.t('invalid') } : {}),
    ...(p.rows.length ? {} : { empty: env.t('empty') }),
    ...Object.fromEntries(p.columns.map((col) => [`column-header:${col.key}`, dayHeader(col, localeOf(p))])),
  };
}

/** List person ids in row order.
 *
 * @param p - Sheet props.
 * @returns Person identifiers.
 */
const ids = (p: TSProps): string[] => p.rows.map((r) => idOf(p, r));
/** List day column keys.
 *
 * @param p - Sheet props.
 * @returns Column keys.
 */
const cols = (p: TSProps): string[] => p.columns.map((c) => c.key);
/** Resolve the arrow navigation action for a cell move.
 *
 * @param s - Current state.
 * @param p - Sheet props.
 * @param dr - Row delta.
 * @param dc - Column delta.
 * @returns Focus action or null.
 */
const go = (s: TSState, p: TSProps, dr: number, dc: number): TSAction | null => {
  const c = s.editing ? null : moveCell(ids(p), cols(p), s.cell, dr, dc);
  return c ? { type: 'focusCell', cell: c } : null;
};

export const core: Core<TSProps, TSState, TSAction> = {
  id: 'timesheet-grid', contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: sheetInit,
  reduce: sheetReduce,
  states: sheetStates,
  keyboard: {
    ArrowUp: (s, p) => go(s, p, -1, 0),
    ArrowDown: (s, p) => go(s, p, 1, 0),
    ArrowLeft: (s, p) => go(s, p, 0, -1),
    ArrowRight: (s, p) => go(s, p, 0, 1),
    Enter: (s, p) => (!s.cell || frozen(p) ? null : s.editing ? { type: 'blur' } : { type: 'beginEdit' }),
    Escape: (s) => (s.cell && (s.drafts[s.cell.row]?.[s.cell.col] !== undefined || s.errors[s.cell.row]?.[s.cell.col]) ? { type: 'discardCell' }
      : s.sheet ? { type: 'closeSheet' } : null),
  },
  attrs(s, p, env): PartAttrs {
    const st = sheetStates(s, p);
    const c = s.cell;
    const err = c ? s.errors[c.row]?.[c.col] : undefined;
    const last = cols(p)[cols(p).length - 1];
    const cid = c ? `${env.baseId}-${c.row}-${c.col}` : '';
    const phone = phoneFrame(gridProps(p));
    return {
      root: { role: phone ? undefined : 'grid', 'data-state': st.join(' '), 'data-frame': phone ? 'card' : 'grid', 'aria-readonly': frozen(p) ? 'true' : undefined },
      toolbar: { role: 'toolbar', 'data-status': p.status ?? 'draft', 'aria-busy': s.submitting ? 'true' : 'false' },
      summary: { role: 'status', 'aria-live': 'polite' },
      ...(s.saveError ? { 'save-error': { role: 'alert' } } : {}),
      ...(p.rows.length ? {} : { empty: { role: 'status' } }),
      ...(phone && s.sheet ? { row: { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': `${env.baseId}-${s.sheet}-title`, 'data-sheet': 'bottom' } } : {}),
      ...(c ? { cell: frozen(p) ? { id: cid, 'aria-readonly': 'true' } : {
        ...controlAttrs('input-money', 2), id: cid, enterkeyhint: c.col === last ? 'done' : 'next',
        'aria-invalid': err ? 'true' : 'false', 'aria-describedby': err ? `${cid}-error` : undefined, disabled: s.submitting ? true : undefined,
      } } : {}),
      ...(err ? { 'error': { id: `${cid}-error`, role: 'alert' } } : {}),
    };
  },
  persistKeys: (p) => [storageKey(KEY, p.id)],
  persist: {
    save: (s, p) => ({ [storageKey(KEY, p.id)]: s.drafts }),
    /** Validated against the current rows / columns: an unknown person or day is dropped; a payload that is not
     *  { person: { day: string | number } } is discarded entirely. Restored values are re-validated. */
    restore(s, p, stored) {
      const v = stored[storageKey(KEY, p.id)];
      const obj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
      if (!obj(v) || !Object.values(v).every((r) => obj(r) && Object.values(r).every((x) => typeof x === 'string' || typeof x === 'number'))) return s;
      const people = new Set(ids(p)); const days = new Set(cols(p));
      const drafts: Record<string, Record<string, unknown>> = {}; const errors: Record<string, Record<string, string>> = {};
      for (const [person, row] of Object.entries(v)) {
        if (!people.has(person) || !obj(row)) continue;
        for (const [day, val] of Object.entries(row)) {
          if (!days.has(day)) continue;
          (drafts[person] ??= {})[day] = val;
          if (hoursOf(val, localeOf(p)) === null) (errors[person] ??= {})[day] = 'invalid';
        }
      }
      return { ...s, drafts, errors };
    },
  },
};
