/**
 * Story data for ApproverList: argument maps consumed by the generated stories.
 *
 * Uses the core's `Actor` type rather than the loose one in `types`, because the two
 * differ on whether `avatar` is required.
 */
import type { Actor } from '../core/record-header/core';
import type { Approver } from '../core/approver-list/core';

const HOUR = 3_600_000;
/**
 * Build an ISO instant offset from now.
 *
 * @param hours - Offset in hours from now.
 * @returns The ISO-8601 instant.
 */
const at = (hours: number): string => new Date(Date.now() + hours * HOUR).toISOString();

/** `now` is injectable, so the overdue frame is deterministic rather than clock-dependent. */
export const NOW = Date.now();

export const HELENA: Actor = { id: 'u-3', name: 'Helena Duarte', avatar: null };
export const TOMAS: Actor = { id: 'u-8', name: 'Tomas Bergstrom', avatar: null };
export const PRIYA: Actor = { id: 'u-9', name: 'Priya Raghunathan', avatar: null };

/** Three approvers: one decided, one pending and blocking, one pending behind it. */
export const APPROVERS: Approver[] = [
  { actor: HELENA, verdict: { state: 'approved', at: at(-8), dueAt: at(-12) } },
  { actor: TOMAS, verdict: { state: 'pending', blocking: true, dueAt: at(20) } },
  { actor: PRIYA, verdict: { state: 'pending', dueAt: at(30) } },
];

export const ALL_APPROVED: Approver[] = APPROVERS.map((a) => ({ actor: a.actor, verdict: { ...a.verdict, state: 'approved', at: at(-2) } }));
export const WITH_REJECTED: Approver[] = [
  { actor: HELENA, verdict: { state: 'rejected', at: at(-5), dueAt: at(-12) } },
  { actor: TOMAS, verdict: { state: 'pending', blocking: true, dueAt: at(20) } },
];
export const WITH_ESCALATED: Approver[] = [
  { actor: HELENA, verdict: { state: 'escalated', at: at(-4), dueAt: at(-12) } },
  { actor: TOMAS, verdict: { state: 'pending', dueAt: at(20) } },
];
export const WITH_ONHOLD: Approver[] = [
  { actor: HELENA, verdict: { state: 'on-hold', at: at(-3), dueAt: at(-12) } },
  { actor: TOMAS, verdict: { state: 'pending', blocking: true, dueAt: at(20) } },
];
/** A pending approver past the commitment: the row reads overdue with the elapsed time in words. */
export const WITH_OVERDUE: Approver[] = [
  { actor: HELENA, verdict: { state: 'approved', at: at(-9), dueAt: at(-12) } },
  { actor: TOMAS, verdict: { state: 'pending', blocking: true, dueAt: at(-30) } },
  { actor: PRIYA, verdict: { state: 'pending', dueAt: at(30) } },
];

/**
 * What the frame's own controls reported. A nudge and a row select have no picture of their own, so the
 * call is the observable consequence a play asserts -- reset before the press it is about.
 */
export const CALLS: { select: string[]; nudge: string[] } = { select: [], nudge: [] };
/** Clear recorded select and nudge callback payloads. */
export const resetCalls = (): void => { CALLS.select.length = 0; CALLS.nudge.length = 0; };
/**
 * Record a row selection callback payload.
 *
 * @param actor - The selected approver actor.
 */
const onSelect = (actor: Actor): void => { CALLS.select.push(actor.id); };
/**
 * Record a nudge callback payload.
 *
 * @param actor - The nudged approver actor.
 */
const onNudgeFn = (actor: Actor): void => { CALLS.nudge.push(actor.id); };

export const stateArgs: Record<string, Record<string, unknown>> = {
  // The resting frame: one row per approver, the blocker named in the summary.
  default: { approvers: APPROVERS, onNudge: onNudgeFn, onApproverSelect: onSelect, now: NOW },
  'loading': { status: ['loading'] },
  'empty': { approvers: [] },
  'error': { status: ['error'] },
  'pending': {},
  'approved': { approvers: ALL_APPROVED },
  'rejected': { approvers: WITH_REJECTED },
  'escalated': { approvers: WITH_ESCALATED },
  'on-hold': { approvers: WITH_ONHOLD },
  'current': { currentApproverId: TOMAS.id },
  'disabled': { order: 'sequential', currentApproverId: PRIYA.id },
  'overdue': { approvers: WITH_OVERDUE },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  // Nudge exists only where it can be sent: unset, the part is absent, not inert.
  control: { with: { onNudge: onNudgeFn }, without: {} },
  // The summary sentence: the header keeps its title either way.
  summary: { with: { summary: true }, without: { summary: false } },
  // Sequential puts a step-marker on every row; parallel renders none.
  'step-marker': { with: { order: 'sequential' }, without: { order: 'parallel' } },
  // The blocker: a blocking row carries the indicator and is named in the summary.
  indicator: { with: { approvers: APPROVERS }, without: { approvers: WITH_ESCALATED } },
};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

/** The host has forced the whole-list EMPTY state while approvers are still in props: the summary must
 *  stand down with the rows, or it counts a list the reader cannot see above the empty frame. */
export const EMPTY_FORCED = { approvers: APPROVERS, status: ['empty'], now: NOW };

export const stressArgs: Record<string, Record<string, unknown>> = {
  // The contract's stress kinds, spelled out instead of falling back to default.
  'empty': { approvers: [] },
  'one': { approvers: [APPROVERS[1]] },
  // Thirty approvers: the summary names two and counts the rest.
  'many': {
    approvers: Array.from({ length: 30 }, (_, i) => ({
      actor: { id: `m-${i}`, name: `Approver Number ${i + 1}`, avatar: null },
      verdict: i === 0 ? { state: 'pending', blocking: true, dueAt: at(-30) } : { state: 'pending', dueAt: at(12 + i) },
    })),
  },
  'long-text': {
    approvers: [
      { actor: { id: 'u-1', name: 'Mariangeles Fernandez-Castellanos y Villalobos', avatar: null }, verdict: { state: 'pending', blocking: true, dueAt: at(4) } },
      ...APPROVERS.slice(1),
    ],
  },
  emoji: { approvers: [{ actor: { id: 'u-2', name: '✅ Helena Duarte', avatar: null }, verdict: { state: 'approved', at: at(-2) } }, ...APPROVERS.slice(1)] },
  diacritics: { approvers: [{ actor: { id: 'u-4', name: 'João Conceição', avatar: null }, verdict: { state: 'pending', dueAt: at(9) } }, ...APPROVERS.slice(1)] },
  rtl: { approvers: [{ actor: { id: 'u-5', name: 'هيلينا دوارتي', avatar: null }, verdict: { state: 'pending', dueAt: at(9) } }, ...APPROVERS.slice(1)] },
};
