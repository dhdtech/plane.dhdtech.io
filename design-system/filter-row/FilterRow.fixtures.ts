/** Story data for FilterRow; the generated stories read these exports only. */
import type { FilterCondition, FilterPropertyOption } from './FilterRow';

export const PROPERTIES: Array<FilterPropertyOption> = [
  {
    id: 'priority',
    label: 'Priority',
    icon: 'flag',
    color: 'var(--color-warning)',
    operators: [
      { id: 'is', label: 'is' },
      { id: 'is-not', label: 'is not' },
    ],
    values: [
      { id: 'urgent', label: 'Urgent' },
      { id: 'high', label: 'High' },
      { id: 'medium', label: 'Medium' },
      { id: 'low', label: 'Low' },
    ],
  },
  {
    id: 'state',
    label: 'State',
    icon: 'circle',
    color: 'var(--color-info)',
    operators: [
      { id: 'is', label: 'is' },
      { id: 'contains', label: 'contains' },
    ],
    values: [
      { id: 'backlog', label: 'Backlog' },
      { id: 'in-progress', label: 'In Progress' },
      { id: 'done', label: 'Done' },
    ],
  },
  {
    id: 'label',
    label: 'Label',
    icon: 'tag',
    color: 'var(--color-success)',
    operators: [{ id: 'is', label: 'is' }],
    values: [
      { id: 'bug', label: 'Bug' },
      { id: 'feature', label: 'Feature' },
    ],
  },
];

const valid: Array<FilterCondition> = [
  { id: 'condition-1', propertyId: 'priority', operatorId: 'is', value: 'high' },
];

const incomplete: Array<FilterCondition> = [
  { id: 'condition-incomplete', propertyId: 'priority', operatorId: 'is', value: null },
  { id: 'condition-2', propertyId: 'state', operatorId: 'is', value: 'in-progress' },
];

const base = {
  conditions: valid,
  defaultConditions: [] as Array<FilterCondition>,
  properties: PROPERTIES,
  variant: 'header',
  loading: false,
  disabled: false,
  invalid: false,
  dirty: false,
  error: null,
  label: 'Filters',
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  loading: { ...base, loading: true },
  disabled: { ...base, disabled: true },
  invalid: { ...base, invalid: true, conditions: incomplete },
  dirty: { ...base, dirty: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
