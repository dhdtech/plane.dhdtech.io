/** Story data for BulkSelection. */
export const ROWS = [
  { id: 'r1', label: 'Invoices overdue', group: 'Sprint 1' },
  { id: 'r2', label: 'Payment retries', group: 'Sprint 1' },
  { id: 'r3', label: 'Locked record', group: 'Sprint 1', readOnly: true },
  { id: 'r4', label: 'Refund review', group: 'Sprint 2' },
  { id: 'r5', label: 'Archived item', group: 'Sprint 2', disabled: true },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { rows: ROWS, selectedIds: ['r1'], persistent: false },
  disabled: { disabled: true },
  'read-only': { readOnly: true },
  partial: { selectedIds: ['r1', 'r2'] },
  empty: { rows: [], selectedIds: [] },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
