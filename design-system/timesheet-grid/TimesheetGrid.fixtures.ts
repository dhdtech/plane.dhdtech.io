/**
 * Story data for TimesheetGrid -- the model fills it.
 * The generated stories read these exports and nothing else.
 */
import type { Column, TimesheetCell } from '../types';

/** Every cell the grid committed, in order; every submit and every reopen it asked for. */
export const cells: Array<TimesheetCell> = [];
export const submits: Array<number> = [];
export const reopens: Array<number> = [];
/** The shared store is process-wide, so a draft a previous story left behind would restore into the
 *  next one and make the resting frame dirty. Every play resets first, which drops the drafts too.  *
 *  next one and make the resting frame dirty. Every play resets first, which drops the drafts too.
 * @returns Nothing.
 */
export const reset = () => {
  cells.length = 0;
  submits.length = 0;
  reopens.length = 0;
  if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
    for (const state of Object.values(stateArgs)) {
      window.localStorage.removeItem(`ui:timesheet:draft:${String(state.id)}`);
    }
  }
};

/** Monday to Friday of one week: the column key IS the day, which is what the cell carries back. */
export const columns: Array<Column> = [
  { key: '2026-03-02', header: 'Monday', aggregate: { op: 'sum' } },
  { key: '2026-03-03', header: 'Tuesday', aggregate: { op: 'sum' } },
  { key: '2026-03-04', header: 'Wednesday', aggregate: { op: 'sum' } },
  { key: '2026-03-05', header: 'Thursday', aggregate: { op: 'sum' } },
  { key: '2026-03-06', header: 'Friday', aggregate: { op: 'sum' } },
];

/** Four people: one blank row, so `null` unrecorded is exercised beside a real zero-free week. */
export const rows: Array<Record<string, unknown>> = [
  { id: 'p1', name: 'Ana Ribeiro', hours: { '2026-03-02': 8, '2026-03-03': 8, '2026-03-04': 7.5, '2026-03-05': 8, '2026-03-06': null } },
  { id: 'p2', name: 'Bruno Salgado', hours: { '2026-03-02': 6, '2026-03-03': 6, '2026-03-04': 6, '2026-03-05': 6, '2026-03-06': 6 } },
  { id: 'p3', name: 'Carla Nunes', hours: { '2026-03-02': 4, '2026-03-03': 4, '2026-03-04': 4, '2026-03-05': 4, '2026-03-06': 4 } },
  { id: 'p4', name: 'Diego Matos', hours: { '2026-03-02': null, '2026-03-03': null, '2026-03-04': null, '2026-03-05': null, '2026-03-06': null } },
];

/**
 * Returns a promise that never settles, for the saving state.
 *
 * @returns A never-settling promise.
 */
const never = () => new Promise<void>(() => {});
/**
 * Returns a rejected promise, for the error state.
 *
 * @returns A rejected promise.
 */
const refuses = () => Promise.reject(new Error('The server refused the timesheet.'));

const base = {
  id: 'ts-default',
  rows,
  columns,
  status: 'draft',
  editable: true,
  onChange: (cell: TimesheetCell) => cells.push(cell),
  onSubmit: () => {
    submits.push(1);
    return Promise.resolve();
  },
  // Reopen is its own act, reported on its own event -- never counted as a submit.
  onReopen: () => {
    reopens.push(1);
    return Promise.resolve();
  },
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  // `draft` is the resting, editable week: the freeze is what every other status adds.
  draft: { ...base, id: 'ts-draft' },
  pending: { ...base, id: 'ts-pending', status: 'pending' },
  approved: { ...base, id: 'ts-approved', status: 'approved' },
  rejected: { ...base, id: 'ts-rejected', status: 'rejected' },
  // `disabled` is the page forbidding the edit; `read-only` is the record's own freeze.
  'read-only': { ...base, id: 'ts-readonly', editable: false },
  disabled: { ...base, id: 'ts-disabled', editable: false, status: 'pending' },
  // The four the play drives from the resting args.
  dirty: { ...base, id: 'ts-dirty' },
  invalid: { ...base, id: 'ts-invalid' },
  saving: { ...base, id: 'ts-saving', onSubmit: never },
  // Loading is the page's own read, stated as the prop, not a pending save.
  loading: { ...base, id: 'ts-loading', loading: true },
  error: { ...base, id: 'ts-error', onSubmit: refuses },
  empty: { ...base, id: 'ts-empty', rows: [] },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  rows: { ...base, id: 'ts-one-row', rows: rows.slice(0, 1) },
  columns: { ...base, id: 'ts-one-column', columns: columns.slice(0, 1) },
  'long-text': { ...base, id: 'ts-long', rows: rows.map((r) => ({ ...r, name: `${r.name} — and a considerably longer name that has to give way` })) },
  emoji: { ...base, id: 'ts-emoji', rows: rows.map((r) => ({ ...r, name: `✅ ${r.name}` })) },
  diacritics: { ...base, id: 'ts-diacritics', rows: rows.map((r) => ({ ...r, name: `Ação ${r.name}` })) },
  rtl: { ...base, id: 'ts-rtl', rows: rows.map((r) => ({ ...r, name: `${r.name} — اتجاه` })) },
  'huge-number': {
    ...base,
    id: 'ts-huge',
    rows: rows.map((r) => ({ ...r, hours: { ...(r.hours as Record<string, number | null>), '2026-03-02': 1000000 } })),
  },
};
