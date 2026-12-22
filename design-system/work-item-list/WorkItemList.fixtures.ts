/** Story data for WorkItemList. */
import type { WorkItemGroup, WorkItemRow } from './WorkItemList';

export const ROWS: WorkItemRow[] = [
  { id: 'w1', label: 'Fix login redirect', parentId: null, meta: 'High' },
  { id: 'w2', label: 'Handle expired session', parentId: 'w1', meta: null },
  { id: 'w3', label: 'Add dark mode toggle', parentId: null, meta: 'Medium' },
  { id: 'w4', label: 'Migrate billing tables', parentId: null, meta: 'High' },
];

export const EXISTING: WorkItemRow[] = [
  { id: 'e1', label: 'Existing: audit logging', parentId: null, meta: null },
  { id: 'e2', label: 'Existing: rate limits', parentId: null, meta: null },
];

export const GROUPS: WorkItemGroup[] = [
  { id: 'backlog', label: 'Backlog', items: ROWS.slice(0, 3) },
  { id: 'started', label: 'Started', items: ROWS.slice(3), hasMore: true },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    id: 'list-default', groups: GROUPS, maxDepth: 2, quickAdd: true, addExisting: true,
    existingItems: EXISTING, hoverActions: true, lazyRows: 0, hasMore: false,
    loadingMore: false, loadMoreError: null, loading: false, error: null, readOnly: false,
    selectedIds: [],
  },
  selected: { id: 'list-selected', selectedIds: ['w1'] },
  loading: { id: 'list-loading', loading: true },
  empty: { id: 'list-empty', groups: [] },
  error: { id: 'list-error', error: 'Could not load work items.' },
  'read-only': { id: 'list-read-only', readOnly: true },
  'loading-more': { id: 'list-loading-more', loadingMore: true },
  'drop-target': { id: 'list-drop' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
