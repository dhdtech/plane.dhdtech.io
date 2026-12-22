/** Story data for DisplayOptions; the generated stories read these exports only. */
import type { DisplayOrderOption, DisplayProperty, DisplayToggle } from './DisplayOptions';

export const PROPERTIES: Array<DisplayProperty> = [
  { id: 'priority', label: 'Priority', visible: true },
  { id: 'state', label: 'State', visible: true },
  { id: 'assignee', label: 'Assignee', visible: false },
  { id: 'labels', label: 'Labels', visible: true },
  { id: 'due-date', label: 'Due date', visible: false, disabled: true },
];

export const GROUP_OPTIONS: Array<DisplayOrderOption> = [
  { id: 'none', label: 'No grouping' },
  { id: 'state', label: 'State' },
  { id: 'priority', label: 'Priority' },
];

export const SUB_GROUP_OPTIONS: Array<DisplayOrderOption> = [
  { id: 'none', label: 'None' },
  { id: 'priority', label: 'Priority' },
  { id: 'assignee', label: 'Assignee' },
];

export const ORDER_FIELDS: Array<DisplayOrderOption> = [
  { id: 'priority', label: 'Priority' },
  { id: 'state', label: 'State' },
  { id: 'due-date', label: 'Due date' },
];

export const EXTRAS: Array<DisplayToggle> = [
  { id: 'estimates', label: 'Show estimates', value: false },
  { id: 'weekends', label: 'Show weekends', value: true },
];

const base = {
  layout: 'kanban',
  properties: PROPERTIES,
  groupOptions: GROUP_OPTIONS,
  subGroupOptions: SUB_GROUP_OPTIONS,
  groupBy: 'state',
  subGroupBy: 'priority',
  orderFields: ORDER_FIELDS,
  orderBy: ['priority'],
  showEmptyGroups: true,
  showSubIssues: true,
  extras: EXTRAS,
  title: null,
  label: null,
  disabled: false,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  disabled: { ...base, disabled: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
