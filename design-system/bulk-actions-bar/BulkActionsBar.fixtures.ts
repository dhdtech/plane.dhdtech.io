/** Story data for BulkActionsBar. */
export const ACTIONS = [
  { id: 'move', label: 'Move' },
  { id: 'archive', label: 'Archive' },
  { id: 'delete', label: 'Delete', tone: 'danger' },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { selectedCount: 3, totalCount: 5, actions: ACTIONS, partial: false },
  loading: { loading: true },
  disabled: { disabled: true },
  'read-only': { readOnly: true },
  partial: { partial: true, selectedCount: 3, totalCount: 5 },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
