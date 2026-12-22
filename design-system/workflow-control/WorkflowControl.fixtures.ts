/** Story data for WorkflowControl; the story generator reads these exports. */
import type { Actor, RecordRef, Transition } from '../types';
import type { HistoryEntry, WTransition } from '../core/workflow-control/core';

const HOUR = 3_600_000;
/**
 * Return an ISO timestamp offset from now by a number of hours.
 *
 * @param hours - Hours offset, positive or negative.
 * @returns The ISO-8601 timestamp.
 */
const at = (hours: number): string => new Date(Date.now() + hours * HOUR).toISOString();

export const ACTOR: Actor = { id: 'u-7', name: 'Rafael Lima', avatar: null };
export const OTHER: Actor = { id: 'u-9', name: 'Priya Raghunathan', avatar: null };

export const RECORD: RecordRef = {
  id: 'WF-2201',
  kind: 'record',
  label: 'Northwind renewal — Q3 amendment',
  href: '/records/WF-2201',
  actor: ACTOR,
  deadline: null,
  state: 'pending',
  stale: false,
};

/**
 * The reachable set for `pending`: two plain moves, one that must collect a rationale first, and one the
 * engine refuses until something else is attached. Nothing outside `pending` is in the list at all.
 */
export const TRANSITIONS: WTransition[] = [
  { from: 'pending', to: 'approved', label: 'Approve the amendment' },
  { from: 'pending', to: 'rejected', label: 'Reject', requiresRationale: true },
  { from: 'pending', to: 'escalated', label: 'Escalate to the desk', requiresRationale: true },
  { from: 'pending', to: 'on-hold', label: 'Put on hold', allowed: false, blockedReason: 'A finance review must be attached first' },
];

/** The same set with every move refused: the toolbar is present and every control is disabled. */
export const BLOCKED: WTransition[] = TRANSITIONS.map((x) => (
  x.allowed === false ? x : { ...x, allowed: false, blockedReason: 'The period is closed for edits' }
));

/**
 * Two moves already made, newest last; the last one is the row a host state marks. Each carries the reason
 * it was made -- §43's "actor plus timestamp (and the rationale)" -- because an audit line that omits the
 * reason is the half of the record nobody can reconstruct.
 */
export const HISTORY: HistoryEntry[] = [
  {
    from: 'draft', to: 'pending', label: 'Submitted for review', actor: OTHER, at: at(-6),
    rationale: 'Package complete: the amendment, the schedule and the finance review are all attached.',
  },
  {
    from: 'pending', to: 'on-hold', label: 'Put on hold', actor: ACTOR, at: at(-1),
    rationale: 'Held until the finance review is signed off.',
  },
];

/**
 * Return the transitions list unchanged.
 *
 * @param transitions - The transitions to expose.
 * @returns The same transitions list.
 */
const moves = (transitions: readonly Transition[]): readonly Transition[] => transitions;

export const stateArgs: Record<string, Record<string, unknown>> = {
  // The resting frame: a pending record with four reachable moves and no history.
  default: {
    record: RECORD,
    state: 'pending',
    transitions: moves(TRANSITIONS),
    history: [],
    rationaleMinLength: 4,
  },
  // loading/succeeded/failed are host states reported by the page, not the core.
  'loading': { status: ['loading'] },
  'saving': { saving: true },
  'succeeded': { status: ['succeeded'], history: HISTORY },
  'failed': { status: ['failed'], history: HISTORY },
  'error': { error: 'The workflow engine refused the move: the record was reassigned mid-flight.' },
  'disabled': { transitions: moves(BLOCKED) },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  // With history the rows render; without it the list is absent, not empty.
  row: { with: { history: HISTORY }, without: { history: [] } },
  // The refused move is present and disabled, never hidden.
  control: { with: { transitions: moves(TRANSITIONS) }, without: { transitions: moves(BLOCKED) } },
  // Failure: the error part renders and the failed move is operable again.
  error: { with: { error: 'The move was refused.' }, without: { error: null } },
};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { error: 'The workflow engine refused the move because the record was reassigned to another desk mid-flight and the acting scope no longer owns the transition.' },
  emoji: { error: '⛔ The move was refused.' },
  diacritics: { error: 'A transição foi recusada pelo motor de fluxo.' },
  rtl: { error: 'تم رفض الانتقال بواسطة محرك سير العمل.' },
};
