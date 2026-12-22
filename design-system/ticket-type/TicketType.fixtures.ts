/** Story data for TicketType; generated stories read these exports only. */
import type { TicketTypeModel } from './TicketType';

export const TYPES: TicketTypeModel[] = [
  { id: 'task', name: 'Task', logoKind: 'emoji', emoji: '✅', active: true, parentId: null, hasChildren: true },
  { id: 'bug', name: 'Bug', logoKind: 'icon', icon: 'circle', active: true, parentId: 'task', hasChildren: false },
  { id: 'epic', name: 'Epic', logoKind: 'color', color: '#7c3aed', active: false, parentId: null, hasChildren: false },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { types: TYPES, value: 'task', display: 'badge', live: false, parentId: null, hasChildren: false },
  disabled: { disabled: true },
  loading: { loading: true },
  error: { error: 'Could not load the ticket types.' },
  empty: { empty: true, types: [] },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { types: [{ id: 'long', name: 'A very long ticket type name for the design system catalogue', logoKind: 'emoji', emoji: '✅', active: true }], value: 'long' },
  emoji: { types: [{ id: 'e', name: 'Done', logoKind: 'emoji', emoji: '🎉', active: true }], value: 'e' },
  diacritics: { types: [{ id: 'd', name: 'Ação', logoKind: 'color', color: '#0f766e', active: true }], value: 'd' },
  rtl: { types: [{ id: 'r', name: 'مهمة', logoKind: 'icon', icon: 'circle', active: true }], value: 'r' },
};
