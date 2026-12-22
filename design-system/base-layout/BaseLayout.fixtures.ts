/** Story data for BaseLayout. */
import type { LayoutGroup } from './BaseLayout';

export const GROUPS: LayoutGroup[] = [
  {
    id: 'backlog', label: 'Backlog', items: [
      { id: 'i1', label: 'Fix login redirect', description: 'Auth flow', meta: 'High' },
      { id: 'i2', label: 'Add dark mode toggle', description: null, meta: 'Medium' },
    ],
  },
  {
    id: 'started', label: 'Started', items: [
      { id: 'i3', label: 'Migrate billing tables', description: null, meta: 'High' },
    ],
  },
  {
    id: 'done', label: 'Completed', items: [
      { id: 'i4', label: 'Ship Q4 roadmap', description: null, meta: null },
    ], hasMore: true,
  },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    id: 'base-default', groups: GROUPS, layout: 'board', collapsedGroups: [], dragEnabled: true,
    dragAllowed: true, disabledGroups: [], groupDropTargets: true, autoScroll: true,
    selectedItemId: null, hasMore: false, loadingMore: false, loading: false, error: null,
  },
  collapsed: { id: 'base-collapsed', collapsedGroups: ['done'] },
  selected: { id: 'base-selected', selectedItemId: 'i1' },
  loading: { id: 'base-loading', loading: true },
  empty: { id: 'base-empty', groups: [] },
  error: { id: 'base-error', error: 'Could not load groups.' },
  disabled: { id: 'base-disabled', dragEnabled: false },
  'drop-target': { id: 'base-drop', groupDropTargets: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
