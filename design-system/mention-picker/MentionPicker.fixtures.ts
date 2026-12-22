/** Story data for MentionPicker. */
import type { MentionOption } from '../editor-shell/model';

export const ITEMS: Array<MentionOption> = [
  { id: 'u1', title: 'Ana Ribeiro', subtitle: 'ana.ribeiro@example.com', kind: 'user', avatar: null, icon: null },
  { id: 'u2', title: 'Diogo Dias', subtitle: 'diogo@example.com', kind: 'user', avatar: null, icon: null },
  { id: 'e1', title: 'Northwind', subtitle: 'Customer entity', kind: 'entity', avatar: null, icon: 'building' },
  { id: 'w1', title: 'PLANE-4 Rich text editors', subtitle: 'Work item · In progress', kind: 'work-item', avatar: null, icon: 'list' },
];

const base = {
  items: ITEMS,
  query: '',
  open: true,
  loading: false,
  error: null,
  empty: false,
  lockScroll: false,
  activeIndex: 0,
  ariaLabel: 'Mention suggestions',
  placeholder: 'Search people or work items…',
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  open: { ...base, open: true },
  loading: { ...base, loading: true },
  empty: { ...base, empty: true, items: [] },
  error: { ...base, error: 'Mention search is unavailable.' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { ...base, items: [{ ...ITEMS[0]!, title: 'Ana Ribeiro with a considerably longer display name that wraps or truncates', subtitle: 'A very long subtitle describing the organisation and role' }] },
  emoji: { ...base, items: [{ ...ITEMS[0]!, title: '\u{1F680} Ana' }] },
  diacritics: { ...base, items: [{ ...ITEMS[0]!, title: 'Ação Configuração' }] },
};

export const apiBase = '/api';
