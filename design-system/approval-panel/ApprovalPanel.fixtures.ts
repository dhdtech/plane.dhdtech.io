/**
 * Story data for ApprovalPanel -- the model fills it. The generated stories read these exports and nothing else.
 */
import type { Actor, Option, RecordRef, Verdict } from '../types';

const HOUR = 3_600_000;
/**
 * Return an ISO timestamp shifted by the given number of hours from now.
 *
 * @param hours - Offset in hours from the current time.
 * @returns ISO 8601 timestamp string.
 */
const at = (hours: number): string => new Date(Date.now() + hours * HOUR).toISOString();

export const ACTOR: Actor = { id: 'u-3', name: 'Helena Duarte', avatar: null };
export const DELEGATE: Actor = { id: 'u-8', name: 'Tomas Bergstrom', avatar: null };

export const SUBJECT: RecordRef = {
  id: 'AP-7710',
  kind: 'record',
  label: 'Northwind renewal — Q3 amendment',
  href: '/records/AP-7710',
  actor: ACTOR,
  deadline: null,
  state: 'pending',
  stale: false,
};

/** The three verdicts a page may offer; one of them declares that it cannot be committed silently. */
export const VERDICTS: Verdict[] = [
  { id: 'approve', outcome: 'approved', label: 'Approve as amended' },
  { id: 'reject', outcome: 'rejected', label: 'Reject the amendment', requiresRationale: true },
  { id: 'escalate', outcome: 'escalated', label: 'Escalate to the desk' },
];

export const REASON_CODES: Option[] = [
  { value: 'scope', label: 'Out of scope' },
  { value: 'budget', label: 'Budget exceeded' },
  { value: 'legal', label: 'Legal review required' },
];

export const DELEGATEES: Actor[] = [DELEGATE, ACTOR];

/** A committed decision: the verdict, who made it and when -- the auditable record. */
export const DECISION: Verdict = {
  id: 'approve',
  outcome: 'approved',
  label: 'Approve as amended',
  rationale: 'Within the delegated authority for this segment.',
  reasonCode: null,
  delegateeId: null,
  actor: ACTOR,
  at: at(-2),
};

export const REJECTED: Verdict = {
  ...DECISION,
  id: 'reject',
  outcome: 'rejected',
  label: 'Reject the amendment',
  rationale: 'The indemnity schedule was not agreed with legal.',
  reasonCode: 'legal',
  at: at(-3),
};

/** A decision carried by a delegate: it reads escalated, and it names the delegate in the record. */
export const ESCALATED: Verdict = {
  ...DECISION,
  id: 'escalate',
  outcome: 'escalated',
  label: 'Escalate to the desk',
  rationale: 'Above the delegated limit.',
  delegateeId: DELEGATE.id,
  at: at(-1),
};

/** A case sent back for more information: neither approved nor rejected, and it reads its own word. */
export const RETURNED: Verdict = {
  ...DECISION,
  id: 'return',
  outcome: 'returned',
  label: 'Return for more information',
  rationale: 'The cost breakdown is missing.',
  reasonCode: null,
  at: at(-4),
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  // The resting frame: no verdict chosen, nothing committed, the panel editable.
  default: { subject: SUBJECT, verdicts: VERDICTS, reasonCodes: REASON_CODES, delegatees: DELEGATEES },
  // `draft` has no prop driver; its own play tells the story.
  'draft': {},
  // `pending` names its own record: an earlier story's verdict is not its draft.
  'pending': { subject: { ...SUBJECT, id: 'AP-7710-pending' } },
  'approved': { decision: DECISION },
  'rejected': { decision: REJECTED },
  'escalated': { decision: ESCALATED },
  'read-only': { decision: DECISION },
  'saving': { saving: true },
  'error': { error: 'The decision was refused: this subject is already decided.' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  // The reason code: a select when the page supplies codes, else absent.
  value: { with: { reasonCodes: REASON_CODES }, without: { reasonCodes: [] } },
  // The delegation: a select of actors; choosing one marks the decision delegated.
  delegate: { with: { delegatees: DELEGATEES }, without: { delegatees: [] } },
  // The committed who and when: read-only, with no editable control in the panel.
  decision: { with: { decision: DECISION }, without: {} },
  // Refused decision: error renders, panel stays editable, nothing re-typed.
  error: { with: { error: 'The decision was refused.' }, without: {} },
};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { error: 'The decision was refused because the subject had already been decided by another member of the desk while this panel was open.' },
  emoji: { error: '⛔ The decision was refused.' },
  diacritics: { error: 'A decisão foi recusada pelo motor de aprovação.' },
  rtl: { error: 'تم رفض القرار بواسطة محرك الموافقة.' },
};
