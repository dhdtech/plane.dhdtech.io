/** Story data for CyclesView. */
import type { CycleIssue, CycleItem } from './CyclesView';

export const CYCLES: CycleItem[] = [
  { id: 'c1', name: 'Sprint 12', startDate: '2026-02-10', endDate: '2026-02-20', description: 'Billing migration', progress: 40, total: 10, completed: 4 },
  { id: 'c2', name: 'Sprint 13', startDate: '2026-02-24', endDate: '2026-03-07', description: 'Onboarding', progress: 0, total: 8, completed: 0 },
  { id: 'c3', name: 'Sprint 11', startDate: '2026-01-20', endDate: '2026-02-02', description: 'Settings', progress: 100, total: 6, completed: 6 },
];

export const ARCHIVED: CycleItem[] = [
  { id: 'a1', name: 'Sprint 10', startDate: '2026-01-05', endDate: '2026-01-17', description: null, progress: 100, total: 5, completed: 5 },
];

export const ISSUES: CycleIssue[] = [
  { id: 'i1', label: 'Fix login redirect', cycleId: 'c1' },
  { id: 'i2', label: 'Migrate billing tables', cycleId: 'c1' },
  { id: 'i3', label: 'Add dark mode toggle', cycleId: null },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    id: 'cycles-default', cycles: CYCLES, archivedCycles: ARCHIVED, referenceDate: '2026-02-16',
    issues: ISSUES, statusFilter: 'all', loading: false, error: null, saving: false,
    failed: false, success: false, conflict: false, hasMore: false, loadingMore: false,
  },
  selected: { id: 'cycles-selected', selectedCycleId: 'c1' },
  filtered: { id: 'cycles-filtered', statusFilter: 'completed' },
  loading: { id: 'cycles-loading', loading: true },
  empty: { id: 'cycles-empty', cycles: [], archivedCycles: [] },
  error: { id: 'cycles-error', error: 'Could not load cycles.' },
  saving: { id: 'cycles-saving', saving: true },
  failed: { id: 'cycles-failed', failed: true },
  success: { id: 'cycles-success', success: true },
  conflicted: { id: 'cycles-conflicted', conflict: true },
  'loading-more': { id: 'cycles-loading-more', loadingMore: true, hasMore: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
