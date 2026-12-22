/** Story data for SavedViews. */
import type { SavedView, ViewFilterField, ViewOption } from './SavedViews';

export const VIEWS: SavedView[] = [
  { id: 'v1', name: 'My open issues', layout: 'board', access: 'public', visibility: 'public', published: true, icon: 'star', emoji: null, orderBy: 'priority' },
  { id: 'v2', name: 'Overdue by priority', layout: 'list', access: 'private', visibility: 'private', published: false, icon: null, emoji: '🚀', orderBy: 'due' },
];

export const WORK_ITEM_FILTERS: ViewFilterField[] = [
  { id: 'state', label: 'State', type: 'select', value: 'Started', options: ['Backlog', 'Started', 'Completed'] },
  { id: 'assignee', label: 'Assignee', type: 'text', value: '' },
];

export const DISPLAY_FILTERS: ViewFilterField[] = [
  { id: 'due', label: 'Due date', type: 'date', value: '' },
];

export const ICONS: ViewOption[] = [
  { value: 'star', label: '★' },
  { value: 'flag', label: '⚑' },
  { value: 'rocket', label: '🚀' },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    id: 'views-default', views: VIEWS, activeViewId: null, workItemFilters: WORK_ITEM_FILTERS,
    displayFilters: DISPLAY_FILTERS, iconOptions: ICONS, unsaved: false, saving: false,
    failed: false, success: false, conflict: false, loading: false, error: null,
  },
  selected: { id: 'views-selected', activeViewId: 'v1' },
  loading: { id: 'views-loading', loading: true },
  empty: { id: 'views-empty', views: [] },
  error: { id: 'views-error', error: 'Could not load saved views.' },
  saving: { id: 'views-saving', saving: true },
  dirty: { id: 'views-dirty', unsaved: true },
  failed: { id: 'views-failed', failed: true },
  success: { id: 'views-success', success: true },
  conflicted: { id: 'views-conflicted', conflict: true },
  invalid: { id: 'views-invalid' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
