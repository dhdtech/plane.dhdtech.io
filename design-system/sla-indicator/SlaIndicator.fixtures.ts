/**
 * Story data for SlaIndicator: argument maps consumed by the generated stories.
 */
import type { RecordRef, SlaSpec } from '../types';

const HOUR = 3_600_000;
/** `now` is injectable (§51), so every frame below is deterministic: the instants are read once. */
const BASE = Date.now();
/**
 * Build an ISO instant offset from the shared base time.
 *
 * @param hours - Offset in hours from the base time.
 * @returns The ISO-8601 instant.
 */
const iso = (hours: number): string => new Date(BASE + hours * HOUR).toISOString();

/** The commitment: ten hours in, two hours left, an at-risk threshold an hour out and a breach an hour past `dueAt`. */
export const SPEC: SlaSpec = {
  startedAt: iso(-10),
  dueAt: iso(2),
  atRiskAt: iso(1),
  breachedAt: iso(6),
  policy: 'Work item response within one business day',
  metAt: null,
  held: false,
};

export const MET: SlaSpec = { ...SPEC, metAt: iso(-1) };
export const HELD: SlaSpec = { ...SPEC, held: true };

/** The record the commitment belongs to: what makes the `link` part a real, ≥ 44 px target (§51). */
export const RECORD: RecordRef = {
  id: 'PLANE-142',
  kind: 'record',
  label: 'Fix login redirect',
  href: '/issues/PLANE-142',
};

/** A policy that names no threshold at all: at-risk and overdue are UNREACHABLE, and the frame says so. */
export const NO_THRESHOLD: SlaSpec = { ...SPEC, atRiskAt: null, breachedAt: null };

/**
 * A commitment whose own instants cannot be parsed. The frame must NOT compute a countdown from the clock
 * and present it as the commitment's: it states the commitment and says nothing about the clock.
 */
export const UNREADABLE: SlaSpec = { ...SPEC, startedAt: 'not an instant', dueAt: 'also not an instant' };

/** A three-day commitment: the reading must carry a day unit, not "72 hr." */
const LONG_BASE: SlaSpec = {
  startedAt: iso(-24),
  dueAt: iso(48),
  atRiskAt: iso(24),
  breachedAt: iso(72),
  policy: 'Quarterly cycle review completed within five business days',
  metAt: null,
  held: false,
};
export const LONG: SlaSpec = LONG_BASE;
export const LONG_NOW = BASE;

/** One instant per declared state, expressed against the same base the spec is built from. */
export const NOW = {
  current: BASE,
  atRisk: BASE + 1.5 * HOUR,
  breached: BASE + 3 * HOUR,
  overdue: BASE + 7 * HOUR,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  // The resting frame: inside the commitment, marker before the at-risk threshold.
  default: { spec: SPEC, now: NOW.current },
  'current': { spec: SPEC, now: NOW.current },
  'at-risk': { spec: SPEC, now: NOW.atRisk },
  'breached': { spec: SPEC, now: NOW.breached },
  'overdue': { spec: SPEC, now: NOW.overdue },
  // `now` is past the deadline on purpose: §51 caps the fill at the completion marker.
  'resolved': { spec: MET, now: NOW.overdue },
  'on-hold': { spec: HELD, now: NOW.current },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  // `remaining` counts to the deadline, `elapsed` from the start.
  value: { with: { mode: 'remaining' }, without: { mode: 'elapsed' } },
  // A policy with no thresholds leaves at-risk and overdue unreachable (§51).
  deadline: { with: { spec: SPEC }, without: { spec: NO_THRESHOLD } },
};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { spec: { ...SPEC, policy: 'First response within one business day of the request being logged by the duty desk in the regional office' } },
  emoji: { spec: { ...SPEC, policy: '⏱️ First response within one business day' } },
  diacritics: { spec: { ...SPEC, policy: 'Prazo de resposta — primeiro dia útil' } },
  rtl: { spec: { ...SPEC, policy: 'الاستجابة الأولى خلال يوم عمل واحد' } },
};
