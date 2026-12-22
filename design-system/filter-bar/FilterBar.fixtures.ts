/** Story data for FilterBar; the generated stories read these exports only. */
import type { FilterBarItem } from './FilterBar';

export const ITEMS: Array<FilterBarItem> = [
  {
    id: 'filter-priority',
    propertyId: 'priority',
    label: 'Priority',
    value: 'High',
    color: 'var(--color-warning)',
    icon: 'flag',
  },
  {
    id: 'filter-state',
    propertyId: 'state',
    label: 'State',
    value: 'In Progress',
    color: 'var(--color-info)',
    icon: 'circle',
  },
];

const base = {
  context: 'project',
  layout: 'list',
  items: ITEMS,
  scopes: null,
  saveOpen: true,
  saveName: 'High priority triage',
  saveScope: 'project',
  saved: false,
  dirty: false,
  readOnly: false,
  canSave: true,
  disabled: false,
  loading: false,
  invalid: false,
  readiness: 'ready',
  saving: false,
  failed: false,
  success: false,
  conflicted: false,
  offline: false,
  saveDisabledReason: null,
  error: null,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  loading: { ...base, loading: true },
  disabled: { ...base, disabled: true },
  invalid: { ...base, invalid: true, items: [{ ...ITEMS[0], invalid: true }, ITEMS[1]] },
  dirty: { ...base, dirty: true },
  saving: { ...base, saving: true, readiness: 'saving' },
  failed: { ...base, failed: true, readiness: 'failed' },
  success: { ...base, success: true, readiness: 'saved' },
  conflicted: { ...base, conflicted: true },
  offline: { ...base, offline: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
