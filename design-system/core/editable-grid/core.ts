/**
 * Editable-grid core (§49): a paginated-table variant; every base action goes to tableReduce.
 * Adds per-cell drafts, validation, per-row commit/rollback and frozen columns; fetched rows
 * are never mutated. Phone: a card opens the row's bottom sheet, sized with sheetGeometry.
 */
import { CONTRACT_VERSION, hostStates, step, storageKey, type Core, type Env, type PartAttrs, type Step } from '../_kit/core';
import { controlAttrs } from '../_shared/field/core';
import type { SheetForm } from '../_shared/phone-sheet/core';
import { core as table, phoneFrame, rowIdOf, tableInit, tableReduce, tableStates, type Column, type PTAction, type PTProps, type PTState } from '../paginated-table/core';

const MESSAGES = {"range": "Displaying {from}–{to} of {total} rows", "pageIndicator": "Page {page} of {pages}", "rowsPerPage": "Rows per page", "goTo": "Go to page", "previous": "Previous", "next": "Next", "columns": "Columns", "save": "Save", "saving": "Saving…", "saved": "Saved", "retry": "Retry", "discard": "Discard", "edit": "Edit", "exportPdf": "Export PDF", "exportCsv": "Export CSV"} as const;

/** M8: every editable control renders at a font size of at least this many px (below it iOS zooms the page on focus). */
export const CONTROL_MIN_FONT_PX = 16;

type Row = Readonly<Record<string, unknown>>;
type ByRow<T> = Readonly<Record<string, Readonly<Record<string, T>>>>;
export interface Cell { row: string; col: string }
export interface EGProps extends PTProps {
  editableColumns: readonly string[];
  validateCell?: ((row: Row, columnKey: string, value: unknown) => string | null) | null;
  rowEditMode?: 'on-edit' | 'always';
  commitPolicy?: 'per-row' | 'per-cell';
  frozenColumns?: number;
}
export interface EGState extends PTState {
  cell: Cell | null; editing: boolean; active: string | null; sheet: string | null;
  drafts: ByRow<unknown>; saved: ByRow<unknown>; errors: ByRow<string>;
  saving: readonly string[]; failed: Readonly<Record<string, string>>; frozen: readonly string[];
}
export type EGAction = PTAction
  | { type: 'focusCell'; cell: Cell } | { type: 'activate'; row: string } | { type: 'beginEdit' }
  | { type: 'edit'; row: string; col: string; value: unknown } | { type: 'blur' }
  | { type: 'commit'; row: string } | { type: 'committed'; row: string } | { type: 'commitFailed'; row: string; error: string }
  | { type: 'discard'; row: string } | { type: 'discardCell' } | { type: 'freeze'; count: number } | { type: 'closeSheet' };

const DECLARED = ['dirty', 'invalid', 'saving', 'committed', 'failed', 'read-only', 'loading', 'empty'] as const;
const KEY = 'ui:grid:frozen:<grid id>';
const DECIMAL = ['money', 'moneyRange', 'number', 'numberRange', 'percentage', 'percentageRange'];

/**
 * Remove one key from a record without mutating the source.
 *
 * @param o - Source record.
 * @param k - Key to remove.
 * @returns Copy of the record without key k.
 */
function omit<T>(o: Readonly<Record<string, T>>, k: string): Record<string, T> { const { [k]: _, ...rest } = o; return rest; }
/**
 * Set one row's map; an empty map removes the row.
 *
 * @param o - Map of row key to cell map.
 * @param row - Row key to update.
 * @param m - Cell values for the row.
 * @returns Updated row map.
 */
function setRow<T>(o: ByRow<T>, row: string, m: Readonly<Record<string, T>>): ByRow<T> {
  return Object.keys(m).length ? { ...o, [row]: m } : omit(o, row);
}
/**
 * Return whether a row's cell map has an own property for the column.
 *
 * @param o - Map of row key to cell map.
 * @param row - Row key.
 * @param col - Column key.
 * @returns True when the column is present for the row.
 */
const has = (o: ByRow<unknown>, row: string, col: string): boolean => Object.prototype.hasOwnProperty.call(o[row] ?? {}, col);

/**
 * Return whether a column is editable.
 *
 * @param p - Grid props.
 * @param col - Column key.
 * @returns True when the column appears in editableColumns.
 */
export const isEditable = (p: EGProps, col: string): boolean => p.editableColumns.includes(col);
/**
 * Find a row by its id.
 *
 * @param s - Table state.
 * @param p - Table props.
 * @param id - Row key.
 * @returns The matching row, or undefined.
 */
export const rowOf = (s: PTState, p: PTProps, id: string): Row | undefined => s.rows.find((r) => rowIdOf(p, r) === id);
/**
 * Return the committed value: this session's save, else the fetched row.
 *
 * @param s - Grid state.
 * @param p - Grid props.
 * @param id - Row key.
 * @param col - Column key.
 * @returns The committed cell value.
 */
export const committedValue = (s: EGState, p: EGProps, id: string, col: string): unknown =>
  has(s.saved, id, col) ? s.saved[id]?.[col] : rowOf(s, p, id)?.[col];
/**
 * Return what the cell shows: draft when present, else committed.
 *
 * @param s - Grid state.
 * @param p - Grid props.
 * @param id - Row key.
 * @param col - Column key.
 * @returns The displayed cell value.
 */
export const valueOf = (s: EGState, p: EGProps, id: string, col: string): unknown =>
  has(s.drafts, id, col) ? s.drafts[id]?.[col] : committedValue(s, p, id, col);
/**
 * Return the fetched row overlaid with saved values and drafts.
 *
 * @param s - Grid state.
 * @param p - Grid props.
 * @param id - Row key.
 * @returns The merged row.
 */
export const mergedRow = (s: EGState, p: EGProps, id: string): Row => ({ ...rowOf(s, p, id), ...s.saved[id], ...s.drafts[id] });

/**
 * Return the cell mode: read-only text, plain value, or the editable control.
 * On phone the grid never holds a control; `inSheet` marks the row's edit sheet.
 *
 * @param s - Grid state.
 * @param p - Grid props.
 * @param id - Row key.
 * @param col - Column key.
 * @param inSheet - Whether the cell renders inside the phone sheet.
 * @returns The mode for the cell.
 */
export function cellMode(s: EGState, p: EGProps, id: string, col: string, inSheet = false): 'read-only' | 'value' | 'control' {
  if (!isEditable(p, col)) return 'read-only';
  if (phoneFrame(p)) return inSheet && s.sheet === id ? 'control' : 'value';
  return (p.rowEditMode ?? 'on-edit') === 'always' || s.active === id ? 'control' : 'value';
}
/**
 * List the frozen columns; the phone has no frozen columns.
 *
 * @param s - Grid state.
 * @param p - Grid props.
 * @returns Frozen visible column keys.
 */
export const frozenKeys = (s: EGState, p: EGProps): string[] => (phoneFrame(p) ? [] : s.frozen.filter((k) => s.visible.includes(k)));
/**
 * Describe the row open in the phone sheet.
 *
 * @param s - Grid state.
 * @param p - Grid props.
 * @returns Sheet open flag, row key, and form position.
 */
export const editSheet = (s: EGState, p: EGProps): { open: boolean; row: string | null; form: SheetForm } =>
  ({ open: phoneFrame(p) && s.sheet !== null, row: phoneFrame(p) ? s.sheet : null, form: 'bottom' });

/**
 * Return the next cell in a grid of ids x cols; null at an edge, first cell when none focused.
 *
 * @param ids - Row keys.
 * @param cols - Column keys.
 * @param cell - Currently focused cell.
 * @param dRow - Row delta.
 * @param dCol - Column delta.
 * @returns The next cell, or null.
 */
export function moveCell(ids: readonly string[], cols: readonly string[], cell: Cell | null, dRow: number, dCol: number): Cell | null {
  if (!cell) { const row = ids[0]; const col = cols[0]; return row !== undefined && col !== undefined ? { row, col } : null; }
  const row = ids[ids.indexOf(cell.row) + dRow];
  const col = dCol ? cols[cols.indexOf(cell.col) + dCol] : cell.col;
  return row !== undefined && col !== undefined ? { row, col } : null;
}

/**
 * Commit one row's drafts; skips when clean, invalid, or saving.
 *
 * @param s - Grid state.
 * @param p - Grid props.
 * @param id - Row key.
 * @returns State step with the row commit event.
 */
function commitRow(s: EGState, p: EGProps, id: string): Step<EGState> {
  if (!s.drafts[id] || s.errors[id] || s.saving.includes(id)) return step(s);
  return step({ ...s, editing: false, saving: [...s.saving, id], failed: omit(s.failed, id) },
    { name: 'onRowCommit', payload: { rowKey: id, row: mergedRow(s, p, id), changes: s.drafts[id] } });
}
/**
 * Discard the given columns of a row's drafts and errors.
 *
 * @param s - Grid state.
 * @param id - Row key.
 * @param cols - Columns to discard.
 * @returns State step with the row discard event.
 */
function discardRow(s: EGState, id: string, cols: readonly string[]): Step<EGState> {
  const drafts = cols.reduce((d, c) => omit(d, c), { ...s.drafts[id] });
  const errors = cols.reduce((e, c) => omit(e, c), { ...s.errors[id] });
  const next = { ...s, drafts: setRow(s.drafts, id, drafts), errors: setRow(s.errors, id, errors), editing: false };
  return cols.length ? step(next, { name: 'onRowDiscard', payload: { rowKey: id, columns: [...cols] } }) : step(next);
}
/**
 * List the columns of a row that have drafts or errors.
 *
 * @param s - Grid state.
 * @param id - Row key.
 * @returns Column keys with pending changes.
 */
const dirtyCols = (s: EGState, id: string): string[] => [...new Set([...Object.keys(s.drafts[id] ?? {}), ...Object.keys(s.errors[id] ?? {})])];

/**
 * Initialize the editable grid state from props.
 *
 * @param p - Grid props.
 * @returns Initial grid state.
 */
export function gridInit(p: EGProps): EGState {
  const t = tableInit(p);
  return { ...t, cell: null, editing: false, active: null, sheet: null, drafts: {}, saved: {}, errors: {}, saving: [], failed: {},
    frozen: t.visible.slice(0, Math.max(0, Math.trunc(p.frozenColumns ?? 0))) };
}

/**
 * Reduce one editable-grid action into the next state.
 *
 * @param s - Grid state.
 * @param a - Action to apply.
 * @param p - Grid props.
 * @returns State step with optional emitted event.
 */
export function gridReduce(s: EGState, a: EGAction, p: EGProps): Step<EGState> {
  switch (a.type) {
    case 'focusCell': return step({ ...s, cell: a.cell, editing: false });
    case 'activate': {
      if (!rowOf(s, p, a.row)) return step(s);
      const first = s.visible.find((k) => isEditable(p, k));   // first editable cell
      return step({ ...s, active: a.row, sheet: phoneFrame(p) ? a.row : s.sheet, cell: first ? { row: a.row, col: first } : s.cell });
    }
    case 'beginEdit': {
      const c = s.cell;
      if (!c || !isEditable(p, c.col) || s.saving.includes(c.row)) return step(s);
      return step({ ...s, active: c.row, sheet: phoneFrame(p) ? c.row : s.sheet, editing: true });
    }
    case 'edit': {
      if (!rowOf(s, p, a.row) || cellMode(s, p, a.row, a.col) !== 'control' || s.saving.includes(a.row)) return step(s);
      const row = { ...mergedRow(s, p, a.row), [a.col]: a.value };
      const msg = p.validateCell?.(row, a.col, a.value) ?? null;
      const d = Object.is(a.value, committedValue(s, p, a.row, a.col)) ? omit({ ...s.drafts[a.row] }, a.col) : { ...s.drafts[a.row], [a.col]: a.value };
      const e = msg ? { ...s.errors[a.row], [a.col]: msg } : omit({ ...s.errors[a.row] }, a.col);
      return step({ ...s, drafts: setRow(s.drafts, a.row, d), errors: setRow(s.errors, a.row, e), cell: { row: a.row, col: a.col }, editing: true },
        { name: 'onCellChange', payload: { rowKey: a.row, column: a.col, value: a.value } });
    }
    case 'blur':
      return p.commitPolicy === 'per-cell' && s.cell ? commitRow({ ...s, editing: false }, p, s.cell.row) : step({ ...s, editing: false });
    case 'commit': return commitRow(s, p, a.row);
    case 'committed': {
      if (!s.saving.includes(a.row)) return step(s);
      const on = (p.rowEditMode ?? 'on-edit') === 'on-edit';
      return step({ ...s, saved: setRow(s.saved, a.row, { ...s.saved[a.row], ...s.drafts[a.row] }), drafts: omit(s.drafts, a.row),
        saving: s.saving.filter((x) => x !== a.row), active: on && s.active === a.row ? null : s.active, sheet: s.sheet === a.row ? null : s.sheet, editing: false });
    }
    case 'commitFailed':   // every draft is kept; the row can be saved again
      return s.saving.includes(a.row) ? step({ ...s, saving: s.saving.filter((x) => x !== a.row), failed: { ...s.failed, [a.row]: a.error } }) : step(s);
    case 'discard': {
      if (s.saving.includes(a.row)) return step(s);
      const r = discardRow(s, a.row, dirtyCols(s, a.row));
      return step({ ...r.state, active: s.active === a.row ? null : s.active, sheet: s.sheet === a.row ? null : s.sheet }, ...r.emit);
    }
    case 'discardCell': {
      const c = s.cell;
      if (!c || s.saving.includes(c.row)) return step(s);
      return discardRow(s, c.row, has(s.drafts, c.row, c.col) || has(s.errors, c.row, c.col) ? [c.col] : []);
    }
    case 'freeze': return step({ ...s, frozen: s.visible.slice(0, Math.max(0, Math.min(s.visible.length, Math.trunc(a.count)))) });
    // Drafts are kept.
    case 'closeSheet': return step({ ...s, sheet: null, active: (p.rowEditMode ?? 'on-edit') === 'on-edit' ? null : s.active, editing: false });
    default: { const r = tableReduce(s, a, p); return step({ ...s, ...r.state }, ...r.emit); }
  }
}

/**
 * List the grid states, including base table states and edit states.
 *
 * @param s - Grid state.
 * @param p - Grid props.
 * @returns State tokens for the root.
 */
export function gridStates(s: EGState, p: EGProps): string[] {
  // Keep sorted/filtered base states; dropping them hid sorted columns from styles.
  const out = new Set<string>(tableStates(s, p));
  if (Object.keys(s.drafts).length) out.add('dirty');
  if (Object.keys(s.errors).length) out.add('invalid');
  if (s.saving.length) out.add('saving');
  if (Object.keys(s.saved).length) out.add('committed');
  if (Object.keys(s.failed).length) out.add('failed');
  if (!s.visible.some((k) => isEditable(p, k))) out.add('read-only');
  for (const h of hostStates(p, DECLARED)) out.add(h);
  return [...out];
}

/**
 * Find a column definition by key.
 *
 * @param p - Grid props.
 * @param key - Column key.
 * @returns The column, or undefined.
 */
const colOf = (p: EGProps, key: string): Column | undefined => p.columns.find((c) => c.key === key);
/**
 * Build the part attributes of one cell: cell, control, error, and field label.
 *
 * @param s - Grid state.
 * @param p - Grid props.
 * @param env - Render environment.
 * @param id - Row key.
 * @param col - Column key.
 * @param inSheet - Whether the cell renders inside the phone sheet.
 * @returns Part attributes for the cell.
 */
export function cellAttrs(s: EGState, p: EGProps, env: Env, id: string, col: string, inSheet = false): PartAttrs {
  const mode = cellMode(s, p, id, col, inSheet);
  const err = s.errors[id]?.[col];
  const cid = `${env.baseId}-${id}-${col}`;
  const editable = s.visible.filter((k) => isEditable(p, k));
  const st = [has(s.drafts, id, col) && 'dirty', err && 'invalid', has(s.saved, id, col) && 'committed', mode === 'read-only' && 'read-only'].filter(Boolean).join(' ');
  return {
    cell: { role: phoneFrame(p) ? undefined : 'gridcell', 'data-state': st || undefined, 'data-frozen': frozenKeys(s, p).includes(col) ? 'true' : undefined,
      'aria-readonly': mode === 'read-only' ? 'true' : undefined },
    ...(mode === 'control' ? { control: {
      ...controlAttrs(DECIMAL.includes(colOf(p, col)?.filterType ?? 'text') ? 'input-money' : 'input-text'),
      id: cid, enterkeyhint: editable[editable.length - 1] === col ? 'done' : 'next',
      'aria-invalid': err ? 'true' : 'false', 'aria-describedby': err ? `${cid}-error` : undefined, disabled: s.saving.includes(id) ? true : undefined,
    } } : {}),
    ...(err ? { error: { id: `${cid}-error`, role: 'alert' } } : {}),
    ...(phoneFrame(p) ? { 'field-label': { for: mode === 'control' ? cid : undefined } } : {}),
  };
}
/**
 * List Save and Discard actions for a row; per-cell commits on blur and has no Save.
 * Save stays disabled while a cell is invalid; a phone card with a closed sheet shows Edit.
 *
 * @param s - Grid state.
 * @param p - Grid props.
 * @param env - Render environment.
 * @param id - Row key.
 * @returns Row action descriptors.
 */
export function rowActions(s: EGState, p: EGProps, env: Env, id: string): { action: 'edit' | 'save' | 'discard'; label: string; disabled: boolean }[] {
  const busy = s.saving.includes(id);
  if (phoneFrame(p) && s.sheet !== id) return [{ action: 'edit', label: env.t('edit'), disabled: busy }];
  if (!s.drafts[id] && !s.errors[id]) return [];
  return [
    ...(p.commitPolicy === 'per-cell' ? [] : [{ action: 'save' as const, label: env.t('save'), disabled: busy || !!s.errors[id] }]),
    { action: 'discard' as const, label: env.t('discard'), disabled: busy },
  ];
}

export const core: Core<EGProps, EGState, EGAction> = {
  id: 'editable-grid', contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: gridInit,
  reduce: gridReduce,
  states: gridStates,
  keyboard: {
    ArrowUp: (s, p) => { const c = s.editing ? null : moveCell(s.rows.map((r) => rowIdOf(p, r)), s.visible, s.cell, -1, 0); return c ? { type: 'focusCell', cell: c } : null; },
    ArrowDown: (s, p) => { const c = s.editing ? null : moveCell(s.rows.map((r) => rowIdOf(p, r)), s.visible, s.cell, 1, 0); return c ? { type: 'focusCell', cell: c } : null; },
    ArrowLeft: (s, p) => { const c = s.editing ? null : moveCell(s.rows.map((r) => rowIdOf(p, r)), s.visible.filter((k) => isEditable(p, k)), s.cell, 0, -1); return c ? { type: 'focusCell', cell: c } : null; },
    ArrowRight: (s, p) => { const c = s.editing ? null : moveCell(s.rows.map((r) => rowIdOf(p, r)), s.visible.filter((k) => isEditable(p, k)), s.cell, 0, 1); return c ? { type: 'focusCell', cell: c } : null; },
    Enter: (s, p) => (!s.cell ? null : !s.editing ? { type: 'beginEdit' } : p.commitPolicy === 'per-cell' ? { type: 'commit', row: s.cell.row } : null),
    Escape: (s, p) => {
      const base = table.keyboard.Escape?.(s, p) ?? null;
      if (base) return base;
      const c = s.cell;
      if (c && (has(s.drafts, c.row, c.col) || has(s.errors, c.row, c.col))) return { type: 'discardCell' };
      return s.sheet ? { type: 'closeSheet' } : null;
    },
    // Tab commits the focused cell and moves to the next editable cell; null at edges.
    Tab: (s, p) => {
      if (!s.cell) return null;
      const c = moveCell(s.rows.map((r) => rowIdOf(p, r)), s.visible.filter((k) => isEditable(p, k)), s.cell, 0, 1);
      return c ? { type: 'focusCell', cell: c } : null;
    },
  },
  attrs(s, p, env): PartAttrs {
    const phone = phoneFrame(p);
    const c = s.cell;
    const sheet = editSheet(s, p);
    return {
      root: { role: phone ? undefined : 'grid', 'data-state': gridStates(s, p).join(' '), 'data-frame': phone ? (p.narrow?.layout ?? 'card') : 'grid' },
      body: { 'aria-busy': s.fetch.loading ? 'true' : 'false' },
      ...(c ? cellAttrs(s, p, env, c.row, c.col, phone) : {}),
      ...(sheet.row ? { row: { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': `${env.baseId}-${sheet.row}-title`, 'data-sheet': sheet.form } } : {}),
      ...(c && (s.drafts[c.row] || s.errors[c.row]) ? { toolbar: { role: 'toolbar', 'aria-busy': s.saving.includes(c.row) ? 'true' : 'false' } } : {}),
    };
  },
  persistKeys: (p) => [storageKey(KEY, p.id)],
  // Also saves/restores the base table's column selection and page size keys.
  persist: {
    save: (s, p) => ({ ...table.persist?.save(s, p), [storageKey(KEY, p.id)]: [...s.frozen] }),
    restore(s, p, stored) {
      const b = { ...s, ...table.persist?.restore(s, p, stored) };
      const v = stored[storageKey(KEY, p.id)];
      // Not a legal payload: discarded entirely.
      if (!Array.isArray(v) || !v.every((k): k is string => typeof k === 'string')) return b;
      return { ...b, frozen: v.filter((k, i) => b.visible.includes(k) && v.indexOf(k) === i) };
    },
  },
};
