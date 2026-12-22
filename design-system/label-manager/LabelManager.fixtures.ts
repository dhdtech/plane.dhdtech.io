/** Story data for LabelManager. */
import type { Option } from '../types';
import type { LabelItem } from './LabelManager';

export const COLORS: Option[] = [
  { value: 'color.state.queued', label: 'Queued' },
  { value: 'color.state.running', label: 'Running' },
  { value: 'color.state.resolved', label: 'Resolved' },
  { value: 'color.state.pending', label: 'Pending' },
  { value: 'color.state.failed', label: 'Failed' },
];

export const LABELS: LabelItem[] = [
  { id: 'l1', name: 'Bug', color: 'color.state.failed', sortOrder: 0 },
  { id: 'l2', name: 'Feature', color: 'color.state.running', sortOrder: 1 },
  { id: 'l3', name: 'Documentation', color: 'color.state.queued', sortOrder: 2 },
];

export const CHIPS: LabelItem[] = LABELS.slice(0, 2);

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    id: 'labels-default', labels: LABELS, colorOptions: COLORS, chips: CHIPS, readOnly: false,
    loading: false, error: null, saving: false, failed: false, success: false, conflict: false,
  },
  'read-only': { id: 'labels-read-only', readOnly: true },
  loading: { id: 'labels-loading', loading: true },
  empty: { id: 'labels-empty', labels: [], chips: [] },
  error: { id: 'labels-error', error: 'Could not load labels.' },
  saving: { id: 'labels-saving', saving: true },
  failed: { id: 'labels-failed', failed: true },
  success: { id: 'labels-success', success: true },
  conflicted: { id: 'labels-conflicted', conflict: true },
  'drop-target': { id: 'labels-drop' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
