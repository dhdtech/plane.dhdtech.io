/** Story data for ParentIssuePicker; generated stories read these exports only. */
import type { ParentIssue } from './ParentIssuePicker';

export const ISSUES: ParentIssue[] = [
  { id: 'current', identifier: 'PLANE-1', title: 'Current issue', state: 'In progress', stateColor: '#f59e0b', parentId: null, url: 'https://plane.example/issues/PLANE-1' },
  { id: 'epic', identifier: 'PLANE-2', title: 'Design system gap closure', state: 'Backlog', stateColor: '#64748b', parentId: null, url: 'https://plane.example/issues/PLANE-2' },
  { id: 'child', identifier: 'PLANE-3', title: 'Child issue of the epic', state: 'Done', stateColor: '#16a34a', parentId: 'epic', url: 'https://plane.example/issues/PLANE-3' },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { results: ISSUES, currentIssueId: 'current', excludedIds: [], context: 'project', mode: 'select', debounceMs: 500 },
  open: { open: true },
  disabled: { disabled: true },
  loading: { loading: true },
  error: { error: 'Could not search parent issues.' },
  empty: { empty: true },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { results: [{ id: 'long', identifier: 'PLANE-9999', title: 'A very long issue title that must truncate in the result row without breaking the layout', state: 'In progress', url: 'https://plane.example/issues/PLANE-9999' }] },
  emoji: { results: [{ id: 'emoji', identifier: 'PLANE-4', title: '✅ Done issue', state: 'Done', url: 'https://plane.example/issues/PLANE-4' }] },
  diacritics: { results: [{ id: 'diacritics', identifier: 'PLANE-5', title: 'Ação de design', state: 'Backlog', url: 'https://plane.example/issues/PLANE-5' }] },
  rtl: { results: [{ id: 'rtl', identifier: 'PLANE-6', title: 'مهمة التصميم', state: 'Backlog', url: 'https://plane.example/issues/PLANE-6' }] },
};

export const apiBase = '/api';
