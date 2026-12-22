/** Story data for EntityCard; the generated stories read these exports only. */
import type { RowAction } from '../types';
import type { EntityCardMeta, EntityCardProps } from './EntityCard';

export const activations: Array<string> = [];
export const quickActions: Array<{ id: string; action: string }> = [];
export const reset = () => {
  activations.length = 0;
  quickActions.length = 0;
};

export const METADATA: Array<EntityCardMeta> = [
  { label: 'Owner', value: 'Ada Lovelace' },
  { label: 'Due', value: 'Mar 30' },
  { label: 'Issues', value: '12 open' },
];

export const QUICK_ACTIONS: Array<RowAction> = [
  { id: 'open', label: 'Open' },
  { id: 'archive', label: 'Archive' },
];

export const onActivate = (id: string) => {
  activations.push(id);
};
export const onQuickAction = (event: { id: string; action: string }) => {
  quickActions.push(event);
};

const base: Record<string, unknown> = {
  id: 'prj-1',
  variant: 'project',
  title: 'Website Redesign',
  identifier: 'PRJ-1',
  description: 'Marketing site refresh across web and mobile.',
  logo: 'https://example.com/logo.svg',
  metadata: METADATA,
  progress: 64,
  quickActions: QUICK_ACTIONS,
  onActivate,
  onQuickAction,
} satisfies Partial<EntityCardProps>;

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  selected: { selected: true },
  disabled: { disabled: true },
  loading: { loading: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': {
    ...base,
    title: 'A very long project card title that must wrap without overflowing its container',
    description: 'A long description that also needs to wrap cleanly at narrow widths and stay readable.',
  },
};
