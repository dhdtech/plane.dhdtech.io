/** Story data for CardGrid; the generated stories read these exports only. */
import type { EntityCardItem, CardGridProps } from './CardGrid';

export const activations: Array<string> = [];
export const quickActions: Array<{ id: string; action: string }> = [];
export const loadMores: Array<number> = [];
export const reset = () => {
  activations.length = 0;
  quickActions.length = 0;
  loadMores.length = 0;
};

export const ITEMS: Array<EntityCardItem> = [
  {
    id: 'prj-1',
    variant: 'project',
    title: 'Website Redesign',
    identifier: 'PRJ-1',
    description: 'Marketing site refresh',
    metadata: [{ label: 'Owner', value: 'Ada' }],
    progress: 60,
    quickActions: [{ id: 'open', label: 'Open' }],
    actor: 'Ada Lovelace',
    timestamp: '2026-01-12T09:00:00Z',
  },
  {
    id: 'cyc-2',
    variant: 'cycle',
    title: 'Cycle 4',
    identifier: 'CYC-4',
    description: 'Sprint cycle',
    metadata: [{ label: 'Issues', value: '18' }],
    progress: 35,
    quickActions: [{ id: 'open', label: 'Open' }],
    actor: 'Grace Hopper',
    timestamp: '2026-01-11T14:00:00Z',
  },
  {
    id: 'mod-3',
    variant: 'module',
    title: 'Billing',
    identifier: 'MOD-2',
    description: 'Invoicing module',
    metadata: [{ label: 'Owner', value: 'Alan' }],
    progress: 80,
    quickActions: [],
    actor: 'Alan Turing',
    timestamp: '2026-01-10T10:00:00Z',
  },
];

export const onItemActivate = (id: string) => {
  activations.push(id);
};
export const onQuickAction = (event: { id: string; action: string }) => {
  quickActions.push(event);
};
export const onLoadMore = () => {
  loadMores.push(1);
};

const base: Record<string, unknown> = {
  layout: 'infinite',
  items: ITEMS,
  columns: 3,
  maxItems: 2,
  label: 'Projects',
  onItemActivate,
  onQuickAction,
  onLoadMore,
} satisfies Partial<CardGridProps>;

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  loading: { loading: true },
  empty: { items: [] },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { ...base, items: ITEMS.map((item) => ({ ...item, title: `${item.title} with an extended title that wraps` })) },
};
