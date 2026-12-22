/** Story data for WidgetStack; the generated stories read these exports only. */
import type { WidgetItem, WidgetStackProps } from './WidgetStack';

export const collapses: Array<{ id: string; collapsed: boolean }> = [];
export const visibility: Array<Array<string>> = [];
export const resets: Array<number> = [];
export const addExistent: Array<number> = [];
export const created: Array<number> = [];
export const retried: Array<number> = [];
export const closed: Array<number> = [];
export const reset = () => {
  collapses.length = 0;
  visibility.length = 0;
  resets.length = 0;
  addExistent.length = 0;
  created.length = 0;
  retried.length = 0;
  closed.length = 0;
};

export const WIDGETS: Array<WidgetItem> = [
  { id: 'sub-issues', title: 'Sub-issues', count: 3, collapsed: false, serviceType: 'any' },
  { id: 'relations', title: 'Relations', count: 2, collapsed: false, serviceType: 'work-item' },
  { id: 'links', title: 'Links', count: 0, collapsed: false, serviceType: 'any' },
  { id: 'epic-children', title: 'Epic children', count: 4, collapsed: false, serviceType: 'epic' },
];

export const onCollapseChange = (event: { id: string; collapsed: boolean }) => {
  collapses.push(event);
};
export const onVisibilityChange = (ids: Array<string>) => {
  visibility.push(ids);
};
export const onReset = () => {
  resets.push(1);
};
export const onAddExisting = () => {
  addExistent.push(1);
};
export const onCreate = () => {
  created.push(1);
};
export const onRetry = () => {
  retried.push(1);
};
export const onModalClose = () => {
  closed.push(1);
};

const base: Record<string, unknown> = {
  label: 'Issue details',
  widgets: WIDGETS,
  serviceType: 'work-item',
  modalOpen: false,
  onCollapseChange,
  onVisibilityChange,
  onReset,
  onAddExisting,
  onCreate,
  onRetry,
  onModalClose,
} satisfies Partial<WidgetStackProps>;

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  collapsed: { widgets: WIDGETS.map((widget, index) => (index === 0 ? { ...widget, collapsed: true } : widget)) },
  loading: { loading: true },
  error: { error: 'Could not load widgets.' },
  empty: { widgets: [] },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': {
    ...base,
    widgets: WIDGETS.map((widget) => ({ ...widget, title: `${widget.title} with a significantly longer widget title` })),
  },
};
