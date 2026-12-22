/**
 * Story data for RecordHeader: argument maps consumed by the generated stories.
 */
import type { Actor, RecordAttribute, RecordRef, SlaSpec, Transition } from '../types';

const HOUR = 3_600_000;
/**
 * Build an ISO instant offset from now.
 *
 * @param hours - Offset in hours from now.
 * @returns The ISO-8601 instant.
 */
const at = (hours: number): string => new Date(Date.now() + hours * HOUR).toISOString();

export const OWNER: Actor = { id: 'u-42', name: 'Marina Alcantara', avatar: null };

/** Who the record may be handed to. Two people, and NOT the owner -- a list whose only row is the
 *  person already on the record is a read, and the assign control would say nothing with it. */
export const ASSIGNEES: Actor[] = [
  { id: 'u-7', name: 'Idris Bekele', avatar: null },
  { id: 'u-19', name: 'Sofia Marchetti', avatar: null },
];

/** When the record last changed -- the `timestamp` part's own prop, which had none and so rendered
 *  `hidden` in every frame this component could reach. */
export const UPDATED: string = at(-3);

export const RECORD: RecordRef = {
  id: 'PLANE-142',
  kind: 'record',
  label: 'Fix login redirect after OAuth sign-in — PLANE-142',
  href: '/work-items/PLANE-142',
  actor: OWNER,
  deadline: null,
  state: 'pending',
  stale: false,
};

/** The commitment the record is comfortably inside: the deadline is a day out and nothing is at risk. */
export const DEADLINE: SlaSpec = {
  dueAt: at(30),
  atRiskAt: at(26),
  breachedAt: null,
  policy: 'Resolve before the end of Cycle 12 — Sprint 4',
  startedAt: at(-6),
  metAt: null,
  held: false,
};

/** The at-risk band: the marker has passed the at-risk threshold and not the deadline. */
export const DEADLINE_AT_RISK: SlaSpec = {
  ...DEADLINE,
  dueAt: at(2),
  atRiskAt: at(-1),
  breachedAt: at(6),
};

/** Past the deadline and past the breach marker: the overdue frame. */
export const DEADLINE_BREACHED: SlaSpec = {
  ...DEADLINE,
  dueAt: at(-2),
  atRiskAt: at(-6),
  breachedAt: at(-1),
};

/** One transition the state reaches for every state the contract declares. */
export const TRANSITIONS: Transition[] = [
  { from: 'draft', to: 'pending', label: 'Submit work item for review' },
  { from: 'pending', to: 'approved', label: 'Approve the fix' },
  { from: 'pending', to: 'rejected', label: 'Reject the fix' },
  { from: 'pending', to: 'on-hold', label: 'Put on hold', allowed: false, blockedReason: 'A QA verification must be attached first' },
  { from: 'on-hold', to: 'pending', label: 'Resume work item' },
  { from: 'at-risk', to: 'escalated', label: 'Escalate to the product lead' },
  { from: 'overdue', to: 'escalated', label: 'Escalate to the product lead' },
  { from: 'escalated', to: 'resolved', label: 'Mark completed' },
  { from: 'approved', to: 'resolved', label: 'Mark completed' },
];

/** One attribute of every declared type, plus one the page hides -- which must not reach the DOM. */
export const ATTRIBUTES: RecordAttribute[] = [
  { key: 'reference', label: 'Reference', type: 'text', current: 'PLANE-142' },
  { key: 'amount', label: 'Estimate', type: 'number', current: 8 },
  { key: 'segment', label: 'Priority', type: 'select', current: 'high', options: [{ value: 'urgent', label: 'Urgent' }, { value: 'high', label: 'High' }] },
  { key: 'renewal', label: 'Target date', type: 'date', current: at(24 * 30) },
  { key: 'internal', label: 'Internal identifier', type: 'text', current: 'SEED-ONLY', visible: false },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  // The resting frame: a pending record with owner, commitment and reachable moves.
  default: {
    record: RECORD,
    state: 'pending',
    transitions: TRANSITIONS,
    owner: OWNER,
    assignees: ASSIGNEES,
    updatedAt: UPDATED,
    deadline: DEADLINE,
    attributes: ATTRIBUTES,
    dirty: false,
  },
  'draft': { state: 'draft' },
  'pending': { state: 'pending' },
  'approved': { state: 'approved' },
  'rejected': { state: 'rejected' },
  'escalated': { state: 'escalated' },
  'on-hold': { state: 'on-hold' },
  'resolved': { state: 'resolved' },
  'at-risk': { state: 'at-risk', deadline: DEADLINE_AT_RISK },
  'overdue': { state: 'overdue', deadline: DEADLINE_BREACHED },
  'loading': { loading: true },
};

/**
 * The frames the generated set cannot carry, driven by `RecordHeader.more.stories.ts`. Every one of
 * these is a declared axis of this component, and every one of them was unreachable from the sidebar:
 * an unassigned record, an unsaved one, a read-only one, and one with no summary attributes at all.
 */
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  owner: { with: { owner: OWNER }, without: { owner: null } },
  attributes: { with: { attributes: ATTRIBUTES }, without: { attributes: [] } },
  indicator: { with: { dirty: true }, without: { dirty: false } },
  toolbar: { with: { transitions: TRANSITIONS }, without: { transitions: [] } },
};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

/**
 * The stress frames, keyed PROP -> KIND -> the arg that replaces that prop. The generated sweep reads
 * this map as `stressArgs[prop][kind]` (`record-header.spec.ts`, the `STRESS` loop), so a map keyed by
 * KIND instead renders an empty list for every prop and the four declared stress axes run nothing --
 * which is what this file did, and why the long, RTL and 150 %-font frames had no coverage at all.
 */
export const stressArgs: Record<string, Record<string, unknown>> = {
  record: {
    'long-text': { ...RECORD, label: 'Northwind renewal — Q3 amendment with the extended indemnity schedule and the appended schedule of works for the second site' },
    emoji: { ...RECORD, label: '🚚 Northwind renewal — Q3 amendment' },
    diacritics: { ...RECORD, label: 'Renovação Contratual — Emenda do terceiro trimestre' },
    rtl: { ...RECORD, label: 'تجديد نورثويند — تعديل الربع الثالث' },
  },
  transitions: {
    empty: [],
    one: [TRANSITIONS[0]!],
    many: TRANSITIONS,
    'long-text': [...TRANSITIONS, { from: 'pending', to: 'escalated', label: 'Escalate to the regional desk for the second review of the amended indemnity schedule' }],
    emoji: [{ from: 'pending', to: 'approved', label: '✅ Approve' }],
    diacritics: [{ from: 'pending', to: 'approved', label: 'Aprovar a emenda' }],
    rtl: [{ from: 'pending', to: 'approved', label: 'موافقة' }],
  },
  owner: {
    'long-text': { id: 'u-42', name: 'Marina Alcantara de la Cruz e Silva', avatar: null },
    emoji: { id: 'u-42', name: 'Marina ✅ Alcantara', avatar: null },
    diacritics: { id: 'u-42', name: 'Ação Çedilha Öztürk', avatar: null },
    rtl: { id: 'u-42', name: 'محمد عبد الرحمن', avatar: null },
  },
  attributes: {
    empty: [],
    one: [ATTRIBUTES[0]!],
    many: [
      ...ATTRIBUTES,
      { key: 'region', label: 'Region', type: 'text', current: 'EMEA' },
      { key: 'channel', label: 'Channel', type: 'text', current: 'Direct' },
      { key: 'term', label: 'Term', type: 'number', current: 24 },
      { key: 'reviewer', label: 'Reviewer', type: 'text', current: 'Legal' },
      { key: 'cost-centre', label: 'Cost centre', type: 'text', current: 'EMEA-OPS-114' },
      { key: 'currency', label: 'Currency', type: 'select', current: 'eur', options: [{ value: 'eur', label: 'Euro' }, { value: 'usd', label: 'US dollar' }] },
    ],
    'long-text': [{ key: 'reference', label: 'Reference', type: 'text', current: 'NW-2026-0918-EXTENDED-INDEMNITY-AMENDMENT-003' }],
    emoji: [{ key: 'segment', label: 'Segment', type: 'text', current: '🚚 Enterprise' }],
    diacritics: [{ key: 'segment', label: 'Segmento', type: 'text', current: 'Ação · São Paulo' }],
    rtl: [{ key: 'segment', label: 'القسم', type: 'text', current: 'المؤسسة' }],
  },
};
