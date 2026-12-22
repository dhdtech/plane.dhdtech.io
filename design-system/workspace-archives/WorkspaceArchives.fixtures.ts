/** Story data for WorkspaceArchives. */
import type { ArchivedItem } from './WorkspaceArchives';

export const ACTIVE_CYCLES: ArchivedItem[] = [
  { id: 'ac1', label: 'Sprint 12', date: '2026-02-10 – 2026-02-20' },
];

export const ARCHIVED_CYCLES: ArchivedItem[] = [
  { id: 'c1', label: 'Sprint 10', date: '2026-01-05 – 2026-01-17' },
  { id: 'c2', label: 'Sprint 9', date: '2025-12-15 – 2026-01-02' },
];

export const ARCHIVED_MODULES: ArchivedItem[] = [
  { id: 'm1', label: 'Settings sidebar', date: '2026-01-10', meta: 'Completed' },
];

export const ACTIVE_MODULES: ArchivedItem[] = [
  { id: 'm2', label: 'Billing migration', meta: 'In progress' },
];

export const ARCHIVED_WORK: ArchivedItem[] = [
  { id: 'w1', label: 'Fix login redirect', meta: 'Cancelled' },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    id: 'archives-default', activeTab: 'cycles', activeCycles: ACTIVE_CYCLES,
    archivedCycles: ARCHIVED_CYCLES, archivedModules: ARCHIVED_MODULES, activeModules: ACTIVE_MODULES,
    archivedWorkItems: ARCHIVED_WORK, selectedId: null, loading: false, error: null, failed: false,
    success: false, loadingMore: false, hasMore: false,
  },
  selected: { id: 'archives-selected', selectedId: 'c1' },
  loading: { id: 'archives-loading', loading: true },
  empty: { id: 'archives-empty', activeCycles: [], archivedCycles: [], archivedModules: [], archivedWorkItems: [] },
  error: { id: 'archives-error', error: 'Could not load archives.' },
  failed: { id: 'archives-failed', failed: true },
  success: { id: 'archives-success', success: true },
  'loading-more': { id: 'archives-loading-more', loadingMore: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
