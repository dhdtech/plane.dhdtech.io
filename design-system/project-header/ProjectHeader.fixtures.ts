/** Story data for ProjectHeader; the generated stories read these exports. */
import { createElement } from 'react';
import type { MenuItem } from '../types';
import type { ProjectTab } from './ProjectHeader';

/**
 * Build one project tab with every contract field set.
 *
 * @param id - Tab id.
 * @param label - Tab label.
 * @returns The complete project tab.
 */
const tab = (id: string, label: string): ProjectTab => ({
  id,
  label,
  icon: null,
  href: `#/${id}`,
  pinned: false,
  hidden: false,
  disabled: false,
  content: createElement('p', { className: 'text-body text-text-body' }, `${label} content`),
});

export const TABS: Array<ProjectTab> = [
  tab('overview', 'Overview'),
  tab('work-items', 'Work items'),
  tab('cycles', 'Cycles'),
  tab('modules', 'Modules'),
];

/**
 * Build one action menu item.
 *
 * @param id - Action id.
 * @param label - Action label.
 * @param icon - Icon name.
 * @returns The complete menu item.
 */
const action = (id: string, label: string, icon: string): MenuItem => ({
  id,
  label,
  icon,
  href: null,
  disabled: false,
  separator: false,
  submenu: [],
  checked: false,
});

export const ACTIONS: Array<MenuItem> = [
  action('settings', 'Project settings', 'settings'),
  action('archive', 'Archive project', 'folder'),
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    id: 'project',
    projectName: 'Website Redesign',
    projectKey: 'WEB',
    tabs: TABS,
    activeTab: 'overview',
    mode: 'tabs',
    actions: ACTIONS,
    loading: false,
    error: false,
    disabled: false,
  },
  loading: { id: 'project-loading', loading: true },
  error: { id: 'project-error', error: true },
  disabled: { id: 'project-disabled', disabled: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
