/** Story data for CollabDocumentEditor. */
import type { CollabPeer } from '../editor-shell/model';

const PEERS: Array<CollabPeer> = [
  { id: 'ana', name: 'Ana Ribeiro', color: 'var(--color-surface-brand)', cursor: 'Paragraph 2' },
  { id: 'diogo', name: 'Diogo Dias', color: 'var(--color-state-escalated)', cursor: null },
];

const CONTENT = ['# Shared release notes', '', 'Local edits are preserved while offline.', '', '- Sync states', '- Presence cursors'].join('\n');

const base = {
  defaultValue: CONTENT,
  syncState: 'synced' as const,
  peers: PEERS,
  conflicted: false,
  pendingSave: false,
  remoteUpdate: null,
  readOnly: false,
  cachedContent: 'Cached offline copy of the document.',
  fallbackContent: 'Fallback document content.',
  ariaLabel: 'Collaborative document',
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  connecting: { ...base, syncState: 'connecting' },
  'awaiting-sync': { ...base, syncState: 'awaiting-sync' },
  synced: { ...base, syncState: 'synced' },
  reconnecting: { ...base, syncState: 'reconnecting' },
  disconnected: { ...base, syncState: 'disconnected' },
  conflicted: { ...base, conflicted: true, pendingSave: true, remoteUpdate: 'Remote revision: title updated.' },
  'read-only': { ...base, readOnly: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  cached: { ...base, defaultValue: '', syncState: 'disconnected' },
  fallback: { ...base, defaultValue: '', cachedContent: undefined, syncState: 'connecting' },
  'long-text': { ...base, defaultValue: `${CONTENT}\n\n${'A long collaborative paragraph. '.repeat(20)}` },
  emoji: { ...base, defaultValue: '\u{1F680} Ship it together' },
  diacritics: { ...base, defaultValue: 'Ação e configuração colaborativa' },
};
