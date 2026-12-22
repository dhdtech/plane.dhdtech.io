/** Story data for ModulesView. */
import type { Option } from '../types';
import type { ModuleItem, ModuleTimelineBlock } from './ModulesView';

export const STATUS_OPTIONS: Option[] = [
  { value: 'planned', label: 'Planned' },
  { value: 'in-progress', label: 'In progress' },
  { value: 'paused', label: 'Paused' },
  { value: 'completed', label: 'Completed' },
];

export const LEAD_OPTIONS: Option[] = [
  { value: 'dana', label: 'Dana Alves' },
  { value: 'rui', label: 'Rui Pinto' },
];

export const MEMBER_OPTIONS: Option[] = [
  { value: 'dana', label: 'Dana Alves' },
  { value: 'rui', label: 'Rui Pinto' },
  { value: 'ines', label: 'Inês Costa' },
];

export const MODULES: ModuleItem[] = [
  {
    id: 'm1', name: 'Billing migration', description: 'Move billing tables to the new schema',
    status: 'in-progress', leadId: 'dana', memberIds: ['dana', 'rui'], startDate: '2026-02-02', endDate: '2026-03-01',
    total: 12, completed: 5, links: [{ id: 'l1', label: 'Spec', url: 'https://example.com/spec' }],
  },
  {
    id: 'm2', name: 'Onboarding', description: null, status: 'planned', leadId: 'rui', memberIds: [],
    startDate: '2026-03-02', endDate: '2026-03-20', total: 6, completed: 0, links: [],
  },
];

export const ARCHIVED: ModuleItem[] = [
  { id: 'm3', name: 'Settings sidebar', status: 'completed', leadId: 'dana', memberIds: ['dana'], total: 4, completed: 4, links: [] },
];

export const TIMELINE: ModuleTimelineBlock[] = [
  { id: 'b1', label: 'Schema draft', startDate: '2026-02-02', endDate: '2026-02-10', moduleId: 'm1' },
  { id: 'b2', label: 'Backfill', startDate: '2026-02-11', endDate: '2026-02-28', moduleId: 'm1' },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    id: 'modules-default', modules: MODULES, archivedModules: ARCHIVED, statusOptions: STATUS_OPTIONS,
    leadOptions: LEAD_OPTIONS, memberOptions: MEMBER_OPTIONS, timeline: TIMELINE, selectedModuleId: null,
    loading: false, error: null, saving: false, failed: false, success: false, conflict: false, readOnly: false,
  },
  selected: { id: 'modules-selected', selectedModuleId: 'm1' },
  loading: { id: 'modules-loading', loading: true },
  empty: { id: 'modules-empty', modules: [], archivedModules: [] },
  error: { id: 'modules-error', error: 'Could not load modules.' },
  saving: { id: 'modules-saving', saving: true },
  failed: { id: 'modules-failed', failed: true },
  success: { id: 'modules-success', success: true },
  conflicted: { id: 'modules-conflicted', conflict: true },
  'read-only': { id: 'modules-read-only', readOnly: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
