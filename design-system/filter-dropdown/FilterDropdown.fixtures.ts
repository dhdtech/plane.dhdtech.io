/** Story data for FilterDropdown; the generated stories read these exports only. */
import type { FilterDropdownOption } from './FilterDropdown';

export const OPTIONS: Array<FilterDropdownOption> = [
  {
    id: 'urgent',
    label: 'Urgent',
    group: 'Active',
    icon: 'flag',
    color: 'var(--color-error)',
  },
  {
    id: 'high',
    label: 'High',
    group: 'Active',
    icon: 'flag',
    color: 'var(--color-warning)',
  },
  {
    id: 'medium',
    label: 'Medium',
    group: 'Active',
    icon: 'flag',
    color: 'var(--color-info)',
  },
  {
    id: 'low',
    label: 'Low',
    group: 'Backlog',
    icon: 'flag',
    color: 'var(--color-text-muted)',
  },
  {
    id: 'none',
    label: 'No priority',
    group: 'Backlog',
    icon: 'flag',
    children: [{ id: 'none-default', label: 'Default (no priority)', disabled: false }],
  },
];

const base = {
  entity: 'priority',
  options: OPTIONS,
  value: [] as Array<string>,
  title: null,
  icon: 'flag',
  miniIcon: 'flag',
  placement: 'bottom',
  open: true,
  disabled: false,
  applied: false,
  variant: 'dropdown',
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  open: { ...base, placement: 'top' },
  disabled: { ...base, disabled: true },
  applied: { ...base, applied: true, value: ['high'] },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
