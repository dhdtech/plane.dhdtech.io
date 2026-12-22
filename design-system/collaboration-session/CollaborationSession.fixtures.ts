/** Story data for CollaborationSession; generated stories read these exports only. */
import type { Actor } from '../types';
import type { PersistedSession, SessionInstance } from './CollaborationSession';

const ANA: Actor = { id: 'ana', name: 'Ana Lima', avatar: null };

const INSTANCES: Array<SessionInstance> = [
  { id: 'instance-a', label: 'Instance A', active: true, lastSeenAt: '2026-03-04T09:15:00.000Z' },
  { id: 'instance-b', label: 'Instance B', active: false, lastSeenAt: null },
];

const PERSISTED: PersistedSession = {
  documentId: 'doc-1',
  connection: 'connected',
  health: 'ready',
  instanceId: 'instance-a',
  updatedAt: '2026-03-04T09:15:00.000Z',
};

const base: Record<string, unknown> = {
  documentId: 'doc-1',
  title: 'Quarterly planning',
  actor: ANA,
  authorized: true,
  access: 'authenticated',
  permission: 'edit',
  connection: 'connected',
  health: 'ready',
  instances: INSTANCES,
  canForceClose: true,
  children: 'Draft content for the quarterly planning document.',
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  connecting: { connection: 'connecting' },
  connected: { connection: 'connected' },
  reconnecting: { connection: 'reconnecting' },
  offline: { connection: 'offline' },
  closed: { connection: 'closed', forceCloseReason: 'Your administrator closed this session.' },
  denied: { access: 'unauthenticated', actor: null },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': {
    ...base,
    title: 'Quarterly planning across every regional portfolio, including auditor remarks and renewal commitments',
    documentId: 'doc-quarterly-planning-2026-03-04-revision-9',
  },
  emoji: { ...base, title: '🚀 Quarterly planning' },
  diacritics: { ...base, title: 'Planejamento trimestral — ação e revisão' },
  rtl: { ...base, title: 'تخطيط الربع السنوي' },
  restored: { ...base, persistedState: PERSISTED },
};
