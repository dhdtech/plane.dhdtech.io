/** Story data for ImportWizard; the generated stories read these exports only. */
import type { ImportColumn, ImportMapping, ImportSource, ValidateRequest, ValidateResult } from '../core/import-wizard/core';

export const apiBase = '/api';

export const SOURCE: ImportSource = {
  id: 'src-orders', name: 'supplier-orders-q1.csv', sizeBytes: 20480, mimeType: 'text/csv', sheet: null,
  url: `${apiBase}/imports/src-orders/records`,
};

/** The columns the page's server detected in the file -- the component never parses it. */
export const COLUMNS: ImportColumn[] = [
  { key: 'sku', label: 'SKU', type: 'text', required: true, sample: 'AX-1042' },
  { key: 'description', label: 'Description', type: 'text', required: false, sample: 'Steel bracket' },
  { key: 'qty', label: 'Quantity', type: 'number', required: true, sample: '12' },
  { key: 'unit_price', label: 'Unit price', type: 'money', required: false, sample: '18.40' },
  { key: 'ordered_at', label: 'Ordered at', type: 'date', required: false, sample: '2026-01-08' },
  { key: 'notes', label: 'Internal notes', type: 'text', required: false, sample: 'call first' },
];

export const TARGETS: ImportColumn[] = [
  { key: 'sku', label: 'SKU', type: 'text', required: true, sample: null },
  { key: 'name', label: 'Name', type: 'text', required: true, sample: null },
  { key: 'quantity', label: 'Quantity', type: 'number', required: true, sample: null },
  { key: 'price', label: 'Price', type: 'money', required: false, sample: null },
  { key: 'orderedOn', label: 'Ordered on', type: 'date', required: false, sample: null },
];

/** A clean binding: every required target mapped once, and one column deliberately left out. */
export const MAPPING: ImportMapping[] = [
  { source: 'sku', target: 'sku', transform: null, required: true },
  { source: 'description', target: 'name', transform: null, required: true },
  { source: 'qty', target: 'quantity', transform: null, required: true },
  { source: 'unit_price', target: 'price', transform: null, required: false },
  { source: 'ordered_at', target: 'orderedOn', transform: null, required: false },
  { source: 'notes', target: null, transform: null, required: false },
];

/** One target bound by two sources and a required one left empty: the contract's `invalid`, not `partial`. */
export const MAPPING_INVALID: ImportMapping[] = [
  { source: 'sku', target: 'sku', transform: null, required: true },
  { source: 'description', target: 'sku', transform: null, required: true },
  { source: 'qty', target: 'quantity', transform: null, required: true },
  { source: 'unit_price', target: 'price', transform: null, required: false },
  { source: 'ordered_at', target: null, transform: null, required: false },
  { source: 'notes', target: null, transform: null, required: false },
];

/** The target field keys, in the order every preview row carries its cells. */
const FIELDS = ['sku', 'name', 'quantity', 'price', 'orderedOn'];

/**
 * Build one synthetic preview row.
 *
 * @param i - The row index.
 * @param bad - Whether the row carries a validation error.
 * @returns The preview row's cells.
 */
const row = (i: number, bad: boolean): ValidateResult['rows'][number] =>
  FIELDS.map((key, j) => {
    const value = ['AX-1042', 'Steel bracket', '12', '18.40', '2026-01-08'][j]! + (i === 0 ? '' : `-${i}`);
    return bad && j === 2 ? { value: 'twelve', error: 'Not a number' } : { value, error: null };
  });

/**
 * The validator is the page's: it answers over the WHOLE file, and the component renders what it is given.
 *
 * @param request - The validation request.
 * @returns A clean validation result.
 */
const valid = (request: ValidateRequest): Promise<ValidateResult> => Promise.resolve({
  rows: Array.from({ length: Math.min(request.count, 10) }, (_, i) => row(i, false)),
  failing: 0,
  total: 1280,
});

/**
 * Validate a file where every third row fails.
 *
 * @param request - The validation request.
 * @returns A partial validation result.
 */
const partial = (request: ValidateRequest): Promise<ValidateResult> => Promise.resolve({
  rows: Array.from({ length: Math.min(request.count, 10) }, (_, i) => row(i, i % 3 === 0)),
  failing: 120,
  total: 1280,
});

/**
 * Validate a file with no rows.
 *
 * @param request - The validation request.
 * @returns An empty validation result.
 */
const nothing = (request: ValidateRequest): Promise<ValidateResult> =>
  Promise.resolve({ rows: [], failing: 0, total: 0 });

/**
 * Reject the validation request.
 *
 * @returns A rejected validation promise.
 */
const refuses = (): Promise<ValidateResult> => Promise.reject(new Error('The validator refused the file.'));

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    id: 'wiz-default', source: SOURCE, columns: COLUMNS, targetFields: TARGETS, mapping: MAPPING,
    previewRows: 10, validate: valid, allowPartial: false,
  },
  // `draft`: resting step before validation; no prop carries it.
  'draft': { id: 'wiz-draft' },
  // `dirty`: mapping changed and not re-validated; the play tells the change.
  'dirty': { id: 'wiz-dirty' },
  'loading': { id: 'wiz-loading', status: ['loading'] },
  'partial': { id: 'wiz-partial', validate: partial },
  'invalid': { id: 'wiz-invalid', mapping: MAPPING_INVALID },
  // `committed` is reached by committing: the story drives the whole path.
  'committed': { id: 'wiz-committed' },
  'empty': { id: 'wiz-empty', validate: nothing },
  'error': { id: 'wiz-error', validate: refuses },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

/** The component's own MSW handlers, one set per frame the stories register. Nothing here fetches: the
 *  validator is a prop, so every set is empty and no request is ever made. */
export const handlers: Record<string, unknown[]> = { data: [], loading: [], empty: [], error: [] };

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': {
    id: 'wiz-long', source: { ...SOURCE, name: 'consolidated-supplier-orders-with-corrections-2026-q1-final-v3.csv' },
    columns: [{ key: 'sku', label: 'Stock keeping unit as it appears in the supplier catalogue', type: 'text', required: true, sample: 'AX-1042' }],
    targetFields: TARGETS, mapping: MAPPING, previewRows: 10, validate: valid, allowPartial: false,
  },
  emoji: { id: 'wiz-emoji', source: { ...SOURCE, name: '🚀 orders.csv' }, columns: COLUMNS, targetFields: TARGETS, mapping: MAPPING, previewRows: 10, validate: valid, allowPartial: false },
  diacritics: { id: 'wiz-dia', source: { ...SOURCE, name: 'pedidos-ação.csv' }, columns: COLUMNS, targetFields: TARGETS, mapping: MAPPING, previewRows: 10, validate: valid, allowPartial: false },
  rtl: { id: 'wiz-rtl', source: { ...SOURCE, name: 'طلبات.csv' }, columns: COLUMNS, targetFields: TARGETS, mapping: MAPPING, previewRows: 10, validate: valid, allowPartial: false },
};
