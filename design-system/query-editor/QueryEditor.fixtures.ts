/** Story data for QueryEditor -- the model fills it; the generated stories read these exports. */
import type { Column, QueryResult } from '../types';
import { isDestructive } from '../core/query-editor/core';

/** The page's own record of what the component asked it to do. The plays read these back. */
export const runs: string[] = [];
export const results: QueryResult[] = [];
export const errors: string[] = [];
export const resets = { cancels: 0 };
/**
 * Clears every recorded call and reset counter between plays.
 *
 * @returns Nothing.
 */
export const reset = () => {
  runs.length = 0;
  results.length = 0;
  errors.length = 0;
  resets.cancels = 0;
};

export const SELECT = 'select id, lead, budget from projects order by budget desc';

/** The base table's own money convention: a `Column` is where a result column says what its values ARE,
 *  so the engine formats `projects.budget` as money rather than handing the reader `4200.5`. */
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export const COLUMNS: Column[] = [
  { key: 'id', header: 'Project' },
  { key: 'email', header: 'Lead' },
  { key: 'total', header: 'Budget', align: 'right', filterType: 'money', formatter: (raw) => (raw === null || raw === undefined ? '' : money.format(Number(raw))) },
];

/**
 * Builds one raw result row.
 *
 * @param id - The project name.
 * @param email - The project lead.
 * @param total - The project budget.
 * @returns The row as an object array.
 */
const row = (id: string, email: string, total: number): object[] => [id, email, total] as unknown as object[];

export const ROWS: object[][] = [
  row('Website Redesign', 'ana.ribeiro@example.com', 4200.5),
  row('Mobile App', 'joao.salgado@example.com', 1180),
  row('Q4 Roadmap', 'maria.albuquerque@example.com', 96.25),
];

/** The engine answered with rows. */
export const OK: QueryResult = { columns: COLUMNS, rows: ROWS, rowCount: ROWS.length, truncated: false, durationMs: 42, error: null, errorPosition: null };
/** The engine answered, and matched nothing: a result, not a failure. */
export const NONE: QueryResult = { columns: COLUMNS, rows: [], rowCount: 0, truncated: false, durationMs: 7, error: null, errorPosition: null };
/** The engine refused the statement and said where. */
export const SYNTAX: QueryResult = { columns: COLUMNS, rows: [], rowCount: 0, truncated: false, durationMs: 12, error: 'syntax error at or near "SELCT"', errorPosition: { line: 1, column: 8 } };
/** More rows than the cap: the footer says so. */
export const CAPPED: QueryResult = { columns: COLUMNS, rows: ROWS, rowCount: 5000, truncated: true, durationMs: 91, error: null, errorPosition: null };

/**
 * Builds a runner that resolves with the given result.
 *
 * @param answer - The query result to resolve.
 * @returns A runner function resolving to that result.
 */
const answers = (answer: QueryResult) => () => Promise.resolve(answer);
/**
 * A runner that never settles, keeping the loading state on screen.
 *
 * @returns A never-resolving query result promise.
 */
const never = () => new Promise<QueryResult>(() => {});
/**
 * Builds a runner that resolves with the given result after a delay.
 *
 * @param answer - The query result to resolve.
 * @param ms - The delay in milliseconds.
 * @returns A runner function resolving after the delay.
 */
const slow = (answer: QueryResult, ms: number) => () => new Promise<QueryResult>((resolve) => setTimeout(() => resolve(answer), ms));

const record = {
  onRun: (request: { statement: string }) => {
    runs.push(request.statement);
  },
  onResult: (result: QueryResult) => {
    results.push(result);
  },
  onError: (error: string) => {
    errors.push(error);
  },
  onCancel: () => {
    resets.cancels += 1;
  },
};

/** The page's executor, the engine's own classifier, and the guard it turns on. */
const base = {
  id: 'qe-resting',
  language: 'sql',
  engine: 'postgres',
  maxRows: 500,
  destructiveGuard: true,
  classify: isDestructive,
  runner: answers(OK),
  ...record,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  // Distinct instance ids keep each story's persisted draft separate.
  draft: { ...base, id: 'qe-draft' },
  dirty: { ...base, id: 'qe-dirty' },
  running: { ...base, id: 'qe-running', runner: never },
  succeeded: { ...base, id: 'qe-succeeded' },
  failed: { ...base, id: 'qe-failed', runner: answers(SYNTAX) },
  empty: { ...base, id: 'qe-empty', runner: answers(NONE) },
  loading: { ...base, id: 'qe-loading', runner: slow(OK, 400) },
  error: { ...base, id: 'qe-error', runner: () => Promise.reject(new Error('connection reset by peer')) },
  'read-only': { ...base, id: 'qe-readonly', readOnly: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  runner: { ...base, id: 'qe-wide', runner: answers(CAPPED) },
};

// The Step 4 fixture API base; an Error story with no handler returns 500 from MSW.
export const apiBase = '/api';
// Per-frame MSW handler sets: data, loading, empty, error; empty uses shared ones.
export const handlers: Record<string, unknown[]> = { data: [], loading: [], empty: [], error: [] };
