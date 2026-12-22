/** Story data for PropertyDropdown; generated stories read these exports only. */
import type { Option } from '../types';

export const OPTIONS: Option[] = [
  { value: 'backlog', label: 'Backlog' },
  { value: 'todo', label: 'Todo' },
  { value: 'in-progress', label: 'In progress' },
  { value: 'done', label: 'Done' },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    property: 'state',
    variant: 'border',
    withText: true,
    showIcon: true,
    options: OPTIONS,
    value: 'todo',
    createPermission: true,
    label: 'State',
  },
  disabled: { disabled: true },
  loading: { loading: true },
  error: { error: 'Could not load the state options.' },
  selected: { selected: true },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { label: 'Work item state in this project', options: [{ value: 'long', label: 'A very long state option name that truncates in the panel' }] },
  emoji: { label: '🎯 State', options: [{ value: 'done', label: '✅ Done' }] },
  diacritics: { label: 'Situação', options: [{ value: 'acao', label: 'Em ação' }] },
  rtl: { label: 'الحالة', options: [{ value: 'todo', label: 'قيد الانتظار' }] },
};

export const apiBase = '/api';
