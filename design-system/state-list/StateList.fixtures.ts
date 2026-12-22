/** Story data for StateList. */
import type { Option } from '../types';
import type { ProjectStateItem } from './StateList';

export const COLORS: Option[] = [
  { value: 'color.state.queued', label: 'Queued' },
  { value: 'color.state.running', label: 'Running' },
  { value: 'color.state.resolved', label: 'Resolved' },
  { value: 'color.state.pending', label: 'Pending' },
  { value: 'color.state.failed', label: 'Failed' },
];

export const STATES: ProjectStateItem[] = [
  { id: 's1', name: 'Backlog', group: 'backlog', color: 'color.state.queued', isDefault: false, sequence: 0 },
  { id: 's2', name: 'Todo', group: 'unstarted', color: 'color.state.pending', isDefault: false, sequence: 0 },
  { id: 's3', name: 'In Progress', group: 'started', color: 'color.state.running', isDefault: true, sequence: 0 },
  { id: 's4', name: 'Done', group: 'completed', color: 'color.state.resolved', isDefault: false, sequence: 0 },
  { id: 's5', name: 'Canceled', group: 'canceled', color: 'color.state.failed', isDefault: false, sequence: 0 },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    id: 'states-default', states: STATES, colorOptions: COLORS, readOnly: false,
    loading: false, error: null, saving: false, failed: false, success: false, conflict: false,
  },
  'read-only': { id: 'states-read-only', readOnly: true },
  loading: { id: 'states-loading', loading: true },
  empty: { id: 'states-empty', states: [] },
  error: { id: 'states-error', error: 'Could not load project states.' },
  saving: { id: 'states-saving', saving: true },
  failed: { id: 'states-failed', failed: true },
  success: { id: 'states-success', success: true },
  conflicted: { id: 'states-conflicted', conflict: true },
  selected: { id: 'states-selected' },
  'drop-target': { id: 'states-drop' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
