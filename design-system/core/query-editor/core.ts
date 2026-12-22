/** Query-editor core: draft persistence, destructive guard, run/cancel state and ARIA attrs. */
import { CONTRACT_VERSION, fetchInit, step, storageKey, type Core, type Emit, type Env, type Fetch, type PartAttrs } from '../_kit/core';
import type { Column, QueryResult } from '../../types';

const MESSAGES = {"run": "Run", "cancel": "Cancel", "confirmDestructive": "Run anyway", "destructive": "This statement changes data.", "resultCount": "{count} rows", "truncated": "Showing the first {count} rows", "dirty": "Unsaved", "position": "Line {line}, column {column}", "copy": "Copy", "retry": "Retry", "empty": "No results"} as const;

export interface QueryRequest { statement: string; parameters: readonly object[]; language: string; engine: string; maxRows: number | null }
export type { Column, QueryResult };
/** This component OWNS the language selection: the page names a language and the surface gets the closed
 *  union's member for it, `plaintext` when the name is one the library bundles no grammar for. */
export { toCodeLanguage } from '../code-editor/core';
/** Contract props; `runner` stays in the binding and answers the core's '$run'. */
export interface QEProps {
  id: string; language: string; destructiveGuard?: boolean; maxRows?: number | null; readOnly?: boolean;
  /** The connected engine's name (QueryRequest.engine). */
  engine?: string;
  /** The engine's destructive classifier. Without one the guard is absent, never emulated. */
  classify?: ((statement: string) => boolean) | null;
}
export interface QEState {
  text: string; saved: string; confirming: boolean; run: Fetch<QueryRequest, QueryResult>;
  /** The last result shown (kept while the reader edits or a run is cancelled). */
  last: QueryResult | null;
  /** The engine's failure message for the last run, or null. */
  failure: string | null;
}
export type QEAction =
  | { type: 'type'; text: string } | { type: 'run' } | { type: 'dismiss' } | { type: 'cancel' } | { type: 'saved' }
  | { type: 'result'; seq: number; result: QueryResult } | { type: 'failed'; seq: number; error: string };

const DRAFT_VERSION = 1;
/**
 * A statement that changes or removes data or schema. Comments and string literals are ignored.
 *
 * @param sql - The SQL statement to classify.
 * @returns True when the statement is destructive.
 */
export function isDestructive(sql: string): boolean {
  const code = sql.replace(/--.*$/gm, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/'(?:''|[^'])*'/g, "''");
  return /\b(delete|drop|truncate|update|alter|insert|merge|grant|revoke)\b/i.test(code);
}
/**
 * The first non-empty trimmed line of a statement.
 *
 * @param text - The statement text.
 * @returns The first non-empty trimmed line of a statement.
 */
export const firstLine = (text: string) => text.split('\n').map((l) => l.trim()).find(Boolean) ?? '';
/**
 * The guard applies only when the page turned it on and the engine supplied a classifier that flags the statement.
 *
 * @param s - The query-editor state.
 * @param p - The query-editor props.
 * @returns The guard applies only when the page turned it on and the engine supplied a classifier that flags the statement.
 */
export const guarded = (s: QEState, p: QEProps) => !!p.destructiveGuard && !!p.classify && p.classify(s.text);
/**
 * Whether the last result is truncated by the result flag or the maxRows prop.
 *
 * @param p - The query-editor props.
 * @param r - The last query result, or null.
 * @returns True when the last result is truncated by the result flag or the maxRows prop.
 */
export const truncated = (p: QEProps, r: QueryResult | null) => !!r && (r.truncated || (p.maxRows != null && r.rowCount > p.maxRows));

/**
 * Start a run, aborting the previous in-flight request.
 *
 * @param s - The query-editor state.
 * @param p - The query-editor props.
 * @returns The next state step that starts the run.
 */
function start(s: QEState, p: QEProps) {
  // A new run cancels the one in flight.
  const emit: Emit[] = s.run.loading ? [{ name: '$abort', payload: { seq: s.run.seq } }] : [];
  const request: QueryRequest = { statement: s.text, parameters: [], language: p.language, engine: p.engine ?? '', maxRows: p.maxRows ?? null };
  const seq = s.run.seq + 1;
  return step({ ...s, confirming: false, failure: null, run: { ...s.run, seq, query: request, loading: true, error: null } },
    ...emit, { name: 'onRun', payload: request }, { name: '$run', payload: { seq, request } });
}

export const core: Core<QEProps, QEState, QEAction> = {
  id: 'query-editor', contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: () => ({ text: '', saved: '', confirming: false, run: fetchInit(), last: null, failure: null }),
  reduce(s, a, p) {
    switch (a.type) {
      case 'type': return p.readOnly ? step(s) : step({ ...s, text: a.text, confirming: false });
      case 'run':
        if (p.readOnly || !s.text.trim()) return step(s);
        if (guarded(s, p) && !s.confirming) return step({ ...s, confirming: true });
        return start(s, p);
      case 'dismiss': return s.confirming ? step({ ...s, confirming: false }) : step(s);
      case 'cancel':
        if (!s.run.loading) return step(s);
        return step({ ...s, run: { ...s.run, loading: false } }, { name: 'onCancel' }, { name: '$abort', payload: { seq: s.run.seq } });
      // The ran statement becomes the saved draft; in-flight edits stay dirty.
      case 'saved': return step({ ...s, saved: s.run.query?.statement ?? s.text });
      case 'result': {
        if (a.seq !== s.run.seq || !s.run.loading) return step(s);
        const run = { ...s.run, loading: false, result: a.result, error: a.result.error ?? null };
        if (a.result.error != null) return step({ ...s, run, last: a.result, failure: a.result.error }, { name: 'onError', payload: a.result.error });
        return step({ ...s, run, last: a.result, failure: null }, { name: 'onResult', payload: a.result });
      }
      case 'failed':
        if (a.seq !== s.run.seq || !s.run.loading) return step(s);
        return step({ ...s, run: { ...s.run, loading: false, error: a.error }, failure: a.error }, { name: 'onError', payload: a.error });
    }
  },
  states(s, p) {
    const out: string[] = [];
    const ran = s.run.query?.statement;
    if (s.text !== s.saved) out.push('dirty');
    if (p.readOnly) out.push('read-only');
    if (s.run.loading) return [...out, 'running', 'loading'];
    if (ran === undefined || ran !== s.text) out.push('draft');
    if (s.failure !== null) out.push('failed', 'error');
    else if (s.last) out.push(s.last.rowCount === 0 ? 'empty' : 'succeeded');
    return out;
  },
  keyboard: {
    // Enter stays CodeMirror's; Mod-Enter runs, inert while a run is in flight.
    'Mod-Enter': (s) => (s.run.loading ? null : { type: 'run' }),
    Escape: (s) => (s.confirming ? { type: 'dismiss' } : null),
  },
  attrs(s, p, env) {
    const st = core.states(s, p);
    const caption = firstLine(s.run.query?.statement ?? s.text);
    const destructive = guarded(s, p);
    const r = s.failure === null ? s.last : null;
    const control = s.run.loading
      ? { 'aria-label': env.t('cancel'), 'data-action': 'cancel' }
      : s.confirming
        ? { 'aria-label': `${env.t('confirmDestructive')}; ${env.t('destructive')}`, 'data-action': 'confirm' }
        : { 'aria-label': destructive ? `${env.t('run')}; ${env.t('destructive')}` : env.t('run'), 'data-action': 'run' };
    const parts: PartAttrs = {
      root: { 'data-state': st.join(' ') },
      header: { 'aria-label': caption || undefined },
      toolbar: {},
      // The statement slot; code-editor sets role, multiline and aria-readonly on it.
      code: { 'data-language': p.language },
      // readOnly: the run control is absent from the DOM.
      ...(p.readOnly ? {} : { control }),
      ...(destructive ? { badge: { 'aria-label': env.t('destructive') } } : {}),
      ...(s.text !== s.saved ? { indicator: { 'aria-label': env.t('dirty') } } : {}),
      'result-set': { role: 'region', 'aria-label': caption || undefined, 'aria-busy': s.run.loading ? 'true' : undefined, 'data-dimmed': st.includes('draft') && s.last ? 'true' : undefined },
      ...(s.run.loading ? { skeleton: { 'aria-hidden': 'true' } } : {}),
      ...(r && !s.run.loading ? { footer: { 'aria-live': 'polite', 'aria-label': env.t('resultCount', { count: r.rowCount }) } } : {}),
      ...(r && !s.run.loading && truncated(p, r) ? { notice: { 'aria-label': `${env.t('truncated', { count: p.maxRows ?? r.rows.length })} (${env.t('resultCount', { count: r.rowCount })})` } } : {}),
      ...(r && !s.run.loading && r.rowCount === 0 ? { empty: { 'aria-label': env.t('empty') } } : {}),
    };
    if (s.failure === null || s.run.loading) return parts;
    // error-action is the shared hook; each control names itself from the catalogue.
    return { ...parts, error: { role: 'alert', 'aria-live': 'assertive', 'aria-label': s.failure, tabIndex: '-1' }, 'error-action': { 'data-actions': 'copy retry' } };
  },
  persistKeys: (p) => [storageKey('ui:query:draft:<editor id>', p.id)],
  persist: {
    save: (s, p) => ({ [core.persistKeys(p)[0]!]: { v: DRAFT_VERSION, text: s.text } }),
    restore: (s, p, stored) => {
      const v = stored[core.persistKeys(p)[0]!] as { v?: unknown; text?: unknown } | null | undefined;
      return v && typeof v === 'object' && v.v === DRAFT_VERSION && typeof v.text === 'string' ? { ...s, text: v.text, saved: v.text } : s;
    },
  },
};
