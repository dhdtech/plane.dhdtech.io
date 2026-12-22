/** Story data for DocumentSync; generated stories read these exports only. */
import type { Actor } from '../types';
import type { SyncCollaborator, SyncEvent } from './DocumentSync';

const ANA: Actor = { id: 'ana', name: 'Ana Lima', avatar: null };

const COLLABORATORS: Array<SyncCollaborator> = [
  { id: 'ana', name: 'Ana Lima', avatar: null, color: 'brand' },
  { id: 'bruno', name: 'Bruno Costa', avatar: null, color: 'series-2' },
];

const EVENTS: Array<SyncEvent> = [
  { id: 'evt-1', kind: 'update', documentId: 'doc-1', scope: 'project', message: 'Heading updated by Ana.', at: '2026-03-04T09:15:00.000Z' },
  { id: 'evt-2', kind: 'message', documentId: 'doc-1', scope: 'project', message: 'Bruno joined the document.', at: '2026-03-04T09:16:00.000Z' },
  { id: 'evt-other', kind: 'error', documentId: 'doc-other', scope: 'project', message: 'This event belongs to another document.', at: null },
];

const base: Record<string, unknown> = {
  documentId: 'doc-1',
  title: 'Quarterly planning',
  pageType: 'project',
  actor: ANA,
  readOnly: false,
  syncStatus: 'synced',
  loading: false,
  empty: false,
  error: null,
  closed: false,
  collaborators: COLLABORATORS,
  events: EVENTS,
  broadcastMode: 'stateful',
  content: 'Draft content for the quarterly planning document.',
  cachedContent: 'Last saved content for the quarterly planning document.',
  locale: 'en-US',
  canForceClose: true,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  connecting: { syncStatus: 'connecting' },
  'awaiting-sync': { syncStatus: 'awaiting-sync' },
  synced: { syncStatus: 'synced' },
  reconnecting: { syncStatus: 'reconnecting' },
  disconnected: { syncStatus: 'disconnected' },
  offline: { syncStatus: 'offline' },
  loading: { loading: true, syncStatus: 'connecting' },
  empty: { empty: true },
  error: { error: 'The document session ended unexpectedly.' },
  'read-only': { readOnly: true },
  closed: { closed: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': {
    ...base,
    title: 'Quarterly planning across every regional portfolio, including auditor remarks and renewal commitments',
    content: 'Long document content '.repeat(40),
  },
  emoji: { ...base, title: '🚀 Quarterly planning' },
  diacritics: { ...base, title: 'Planejamento trimestral — ação e revisão' },
  rtl: { ...base, title: 'تخطيط الربع السنوي' },
  stateless: { ...base, broadcastMode: 'stateless' },
  core: { ...base, pageType: 'core', documentId: 'core-doc-1' },
};

export const apiBase = '/api';
