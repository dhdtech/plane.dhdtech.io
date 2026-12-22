/** Story data for LabelPicker; generated stories read these exports only. */
import type { LabelOption } from './LabelPicker';

export const LABELS: LabelOption[] = [
  { id: 'bug', name: 'Bug', color: '#dc2626' },
  { id: 'design', name: 'Design', color: '#2563eb' },
  { id: 'docs', name: 'Documentation', color: '#16a34a' },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { labels: LABELS, value: ['design'], creating: true, createPermission: true, allowCreate: true },
  disabled: { disabled: true },
  loading: { loading: true },
  error: { error: 'Could not save the label.' },
  empty: { empty: true, labels: [] },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { labels: [{ id: 'long', name: 'A very long label name that must stay readable in the list and chip', color: '#7c3aed' }], value: ['long'] },
  emoji: { labels: [{ id: 'emoji', name: '✅ Ready', color: '#16a34a' }], value: ['emoji'] },
  diacritics: { labels: [{ id: 'acao', name: 'Ação', color: '#0891b2' }], value: ['acao'] },
  rtl: { labels: [{ id: 'rtl', name: 'تصميم', color: '#db2777' }], value: ['rtl'] },
};
