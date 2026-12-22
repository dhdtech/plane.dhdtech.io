/** Story data for DataTable; the generated stories read these exports only. */
import type { RowAction } from '../types';
import type { DataTableColumn, DataTableProps } from './DataTable';

/** Every callback the table emits, in order, so plays can assert real behaviour. */
export const sorts: Array<unknown> = [];
export const selections: Array<unknown> = [];
export const rowActions: Array<{ action: string; rowId: string }> = [];
export const retries: Array<number> = [];

/** Clear recorded interactions between plays. */
export const reset = () => {
  sorts.length = 0;
  selections.length = 0;
  rowActions.length = 0;
  retries.length = 0;
};

export const COLUMNS: Array<DataTableColumn> = [
  { key: 'name', header: 'Project', sortable: true, filterable: true },
  { key: 'owner', header: 'Owner', sortable: true },
  { key: 'issues', header: 'Open issues', sortable: true, align: 'right' },
  { key: 'state', header: 'State', hiddenByDefault: true },
];

export const ROWS: Array<Record<string, unknown>> = [
  { id: 'prj-1', name: 'Website Redesign', owner: 'Ada Lovelace', issues: 12, state: 'Active' },
  { id: 'prj-2', name: 'Mobile App', owner: 'Grace Hopper', issues: 4, state: 'Paused' },
  { id: 'prj-3', name: 'Data Platform', owner: 'Alan Turing', issues: 27, state: 'Active' },
];

export const ACTIONS: Array<RowAction> = [
  { id: 'archive', label: 'Archive' },
  { id: 'duplicate', label: 'Duplicate' },
];

export const onSortChange = (sort: unknown) => {
  sorts.push(sort);
};
export const onSelectionChange = (ids: unknown) => {
  selections.push(ids);
};
export const onRowAction = (event: { action: string; rowId: string }) => {
  rowActions.push(event);
};
export const onRetry = () => {
  retries.push(1);
};

const base: Record<string, unknown> = {
  caption: 'Projects',
  columns: COLUMNS,
  rows: ROWS,
  rowKey: 'id',
  searchable: true,
  columnVisibility: true,
  selectable: true,
  actions: ACTIONS,
  onSortChange,
  onSelectionChange,
  onRowAction,
  onRetry,
} satisfies Partial<DataTableProps>;

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  loading: { loading: true },
  empty: { rows: [] },
  error: { error: 'Could not load the rows.' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  many: { ...base, rows: Array.from({ length: 25 }, (_, i) => ({ id: `row-${i}`, name: `Project ${i + 1}`, owner: 'Owner', issues: i })) },
  'long-text': { ...base, rows: [{ id: 'long', name: 'A very long project name that must wrap without breaking the table layout', owner: 'Someone With A Long Name', issues: 999 }] },
};
