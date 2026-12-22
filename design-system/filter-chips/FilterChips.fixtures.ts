/** Story data for FilterChips; the generated stories read these exports only. */
import type { FilterChipItem, FilterPropertyMeta } from './FilterChips';

export const PROPERTIES: Array<FilterPropertyMeta> = [
  { id: 'priority', label: 'Priority', color: 'var(--color-warning)', icon: 'flag' },
  { id: 'state', label: 'State', color: 'var(--color-info)', icon: 'circle' },
  { id: 'label', label: 'Label', color: 'var(--color-success)', icon: 'tag' },
];

export const FILTERS: Array<FilterChipItem> = [
  {
    id: 'f-priority',
    propertyId: 'priority',
    value: 'High',
    children: [
      { id: 'f-priority-nested', propertyId: 'priority', value: 'P1', propertyLabel: 'Priority' },
      { id: 'f-priority-nested-state', propertyId: 'state', value: 'In Progress' },
    ],
  },
  { id: 'f-state', propertyId: 'state', value: 'In Progress' },
  { id: 'f-label', propertyId: 'label', value: 'Bug' },
  { id: 'f-priority-low', propertyId: 'priority', value: 'Low' },
  { id: 'f-state-done', propertyId: 'state', value: 'Done' },
  { id: 'f-label-feature', propertyId: 'label', value: 'Feature' },
];

const base = {
  filters: FILTERS,
  properties: PROPERTIES,
  editable: true,
  disabled: false,
  limit: 4,
  label: 'Applied filters',
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  disabled: { ...base, disabled: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
