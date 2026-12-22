/** Story data for CapacityView, consumed by the generated stories. */
import type { AllocationBar, CapacityRow, Period } from '../core/capacity-view/core';

const PERIOD: Period = { from: '2026-02-02', to: '2026-02-22', unit: 'week' };

/**
 * Build an allocation bar fixture for one period.
 *
 * @param period - Period identifier.
 * @param scheduled - Scheduled hours.
 * @param capacity - Available capacity hours.
 * @param state - Allocation state for the bar.
 * @returns Allocation bar fixture.
 */
const bar = (period: string, scheduled: number, capacity: number, state: AllocationBar['state']): AllocationBar =>
  ({ period, scheduled, capacity, commitment: 'committed', state });

const OK: AllocationBar[] = [
  bar('2026-W06', 8, 8, 'ok'),
  bar('2026-W07', 12, 16, 'ok'),
  bar('2026-W08', 12, 16, 'ok'),
];

const AT_RISK: AllocationBar[] = [
  bar('2026-W06', 8, 8, 'ok'),
  bar('2026-W07', 15, 16, 'at-risk'),
  bar('2026-W08', 14, 16, 'at-risk'),
];

const BREACHED: AllocationBar[] = [
  bar('2026-W06', 8, 8, 'ok'),
  bar('2026-W07', 20, 16, 'breached'),
  bar('2026-W08', 16, 16, 'ok'),
];

/**
 * Build a capacity row fixture for one person.
 *
 * @param id - Person identifier.
 * @param label - Display name.
 * @param allocated - Allocated hours.
 * @param capacity - Available capacity hours.
 * @param allocations - Allocation bars for the person.
 * @param extra - Optional field overrides.
 * @returns Capacity row fixture.
 */
const person = (id: string, label: string, allocated: number, capacity: number, allocations: AllocationBar[], extra: Partial<CapacityRow> = {}): CapacityRow =>
  ({ id, label, role: null, unit: 'hours', allocated, capacity, available: true, reason: null, allocations, ...extra });

const ROWS: CapacityRow[] = [
  person('dana', 'Dana Alves', 32, 40, OK),
  person('rui', 'Rui Pinto', 30, 40, OK),
  // A person on leave is EMPTY: the row states the reason instead of drawing a bar.
  person('mira', 'Mira Costa', 0, 0, [], { available: false, reason: 'On leave until 3 March' }),
];

const ROWS_AT_RISK: CapacityRow[] = [
  person('dana', 'Dana Alves', 37, 40, AT_RISK),
  person('rui', 'Rui Pinto', 30, 40, OK),
];

const ROWS_BREACHED: CapacityRow[] = [
  person('dana', 'Dana Alves', 44, 40, BREACHED),
  person('rui', 'Rui Pinto', 30, 40, OK),
];

const base = {
  rows: ROWS, period: PERIOD, mode: 'proposed' as const, atRiskThreshold: 0.9, allowOverload: false,
  // Legend rows match the chart fills and reuse the same state token as the bars.
  legend: [
    { label: 'Within capacity', color: 'color.state.pending', value: 2 },
    { label: 'At risk', color: 'color.state.at-risk', value: 0 },
    { label: 'Over capacity', color: 'color.state.breached', value: 0 },
  ],
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  'loading': { status: ['loading'] },
  'empty': { rows: [] },
  'error': { status: ['error'] },
  // `pending` is the resting frame of a proposed allocation; no change needed.
  'pending': {},
  'at-risk': { rows: ROWS_AT_RISK },
  'breached': { rows: ROWS_BREACHED },
  'committed': { mode: 'committed' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { ...base, rows: [person('long', 'Reconcile every open supplier account against the purchase ledger before the quarter closes', 32, 40, OK)] },
  emoji: { ...base, rows: [person('emoji', '🚀 Dana Alves', 32, 40, OK)] },
  diacritics: { ...base, rows: [person('dia', 'Verificar a configuração — ação', 32, 40, OK)] },
  rtl: { ...base, rows: [person('rtl', 'دانة ألفيس', 32, 40, OK)] },
};
