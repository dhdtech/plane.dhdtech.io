/** Diff view core: word diffing, row grouping, decisions, and attributes. */
import { CONTRACT_VERSION, step, storageKey, type Core, type Env, type PartAttrs } from '../_kit/core';

const MESSAGES = {"inline": "Inline", "sideBySide": "Side by side", "added": "Added", "removed": "Removed", "changed": "Changed", "unchangedLines": "{count} unchanged lines", "accept": "Accept", "reject": "Reject", "accepted": "Accepted", "rejected": "Rejected", "outOfDate": "Out of date", "empty": "No changes", "error": "Could not load the diff.", "retry": "Retry", "changeCount": "{count} changes"} as const;

export type Mode = 'inline' | 'side-by-side';
export type Kind = 'added' | 'removed' | 'changed' | 'unchanged';
export type Decision = 'pending' | 'accepted' | 'rejected';
export interface DiffSide { label: string; version: string; content: string }
export interface DiffChange { id: string; kind: Kind; before: DiffSide | null; after: DiffSide | null; path: string; decision: Decision; wordSpans: readonly { from: number; to: number }[] | null }
export interface DVProps {
  id: string; before: DiffSide; after: DiffSide; changes: readonly DiffChange[];
  mode?: Mode; contextLines?: number; allowDecision?: boolean; wordLevel?: boolean; loading?: boolean; error?: string | null;
  /** The record's current version, from the page; null when unknown (never stale). */
  currentVersion?: string | null;
  /** The binding's frame is at or under breakpoint.sm: inline only, no mode control; the stored mode is kept. */
  narrow?: boolean;
}
export interface DVState { mode: Mode; decisions: Readonly<Record<string, 'accepted' | 'rejected'>>; focus: string | null; expanded: readonly string[] }
export type DVAction =
  | { type: 'setMode'; mode: Mode } | { type: 'decide'; changeId: string; decision: 'accepted' | 'rejected' }
  | { type: 'focus'; id: string } | { type: 'move'; by: 1 | -1 } | { type: 'toggleGap'; id: string } | { type: 'toggleDecision' }
  | { type: 'retry' };

const MODES: readonly Mode[] = ['inline', 'side-by-side'];
/** The glyph a kind wears in the gutter. Exported so the binding draws the SAME mark the core names --
 *  a second map in the component is a second thing to keep in step. */
export const MARK: Readonly<Record<Kind, string | null>> = { added: '+', removed: '−', changed: '~', unchanged: null };

/**
 * Compute a word-level diff via longest common subsequence over tokens.
 *
 * @param a - Original text.
 * @param b - Updated text.
 * @returns Ordered diff pieces.
 */
export function wordDiff(a: string, b: string): { kind: 'same' | 'added' | 'removed'; text: string }[] {
  const A = a.split(/(\s+)/).filter(Boolean), B = b.split(/(\s+)/).filter(Boolean);
  const L = Array.from({ length: A.length + 1 }, () => new Array<number>(B.length + 1).fill(0));
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) L[i]![j] = A[i] === B[j] ? L[i + 1]![j + 1]! + 1 : Math.max(L[i + 1]![j]!, L[i]![j + 1]!);
  const out: { kind: 'same' | 'added' | 'removed'; text: string }[] = [];
  const push = (kind: 'same' | 'added' | 'removed', text: string) => { const last = out.at(-1); if (last?.kind === kind) last.text += text; else out.push({ kind, text }); };
  let i = 0, j = 0;
  while (i < A.length || j < B.length) {
    if (i < A.length && j < B.length && A[i] === B[j]) { push('same', A[i]!); i++; j++; }
    // Ties remove first.
    else if (j < B.length && (i === A.length || L[i]![j + 1]! > L[i + 1]![j]!)) push('added', B[j++]!);
    else push('removed', A[i++]!);
  }
  return out;
}
/**
 * Collapse unchanged lines farther than `context` from any change into counted gaps.
 *
 * @param lines - Input lines to collapse.
 * @param context - Context line count to keep around changes.
 * @returns Lines and gap expanders.
 */
export function collapseRuns<T extends { kind: string }>(lines: readonly T[], context: number): (T | { gap: number })[] {
  const keep = lines.map((l, i) => lines.slice(Math.max(0, i - context), i + context + 1).some((x) => x.kind !== 'unchanged'));
  const out: (T | { gap: number })[] = [];
  lines.forEach((l, i) => { if (keep[i]) out.push(l); else { const last = out.at(-1); if (last && 'gap' in last) last.gap++; else out.push({ gap: 1 }); } });
  return out;
}

/** One rendered row: a change line, or a gap expander named by its first hidden change's id. */
export type Row = { type: 'line'; change: DiffChange } | { type: 'gap'; id: string; count: number; expanded: boolean };
/**
 * Build rendered rows and gap expanders from the change list.
 *
 * @param s - Diff view state.
 * @param p - Diff view props.
 * @returns Rendered rows.
 */
export function rows(s: DVState, p: DVProps): Row[] {
  const out: Row[] = [];
  let at = 0;
  for (const r of collapseRuns(p.changes, p.contextLines ?? 3)) {
    if (!('gap' in r)) { out.push({ type: 'line', change: r }); at++; continue; }
    const hidden = p.changes.slice(at, at + r.gap);
    const id = hidden[0]!.id, expanded = s.expanded.includes(id);
    out.push({ type: 'gap', id, count: r.gap, expanded });
    if (expanded) hidden.forEach((change) => out.push({ type: 'line', change }));
    at += r.gap;
  }
  return out;
}
/**
 * Return a row's stable identifier.
 *
 * @param r - Rendered row.
 * @returns Gap id or change id.
 */
const rowId = (r: Row) => (r.type === 'gap' ? r.id : r.change.id);
export { rowId };
/**
 * Report whether a change can receive a decision.
 *
 * @param c - Diff change.
 * @returns True when the change is not unchanged.
 */
const decidable = (c: DiffChange) => c.kind !== 'unchanged';
/**
 * Resolve the effective decision for a change.
 *
 * @param s - Diff view state.
 * @param c - Diff change.
 * @returns Effective decision.
 */
export const decisionOf = (s: DVState, c: DiffChange): Decision => s.decisions[c.id] ?? c.decision ?? 'pending';
/**
 * Resolve the mode in effect for the current frame width.
 *
 * @param s - Diff view state.
 * @param p - Diff view props.
 * @returns Effective mode.
 */
export const effectiveMode = (s: DVState, p: DVProps): Mode => (p.narrow ? 'inline' : s.mode);
/**
 * Check whether the diff is stale against the current or base versions.
 *
 * @param p - Diff view props.
 * @returns True when stale.
 */
export function isStale(p: DVProps): boolean {
  const cur = p.currentVersion;
  if (cur != null && cur !== p.after.version) return true;
  return p.changes.some((c) => (c.before !== null && c.before.version !== p.before.version) || (c.after !== null && c.after.version !== p.after.version));
}
/**
 * Compute delta spans for a changed line.
 *
 * @param p - Diff view props.
 * @param c - Diff change.
 * @returns Changed character spans.
 */
export function deltaSpans(p: DVProps, c: DiffChange): { from: number; to: number }[] {
  const text = c.after?.content ?? '';
  if (c.kind !== 'changed') return [];
  if (p.wordLevel === false) return [{ from: 0, to: text.length }];
  if (c.wordSpans) return [...c.wordSpans];
  const out: { from: number; to: number }[] = [];
  let pos = 0;
  for (const piece of wordDiff(c.before?.content ?? '', text)) {
    if (piece.kind === 'removed') continue;
    if (piece.kind === 'added') out.push({ from: pos, to: pos + piece.text.length });
    pos += piece.text.length;
  }
  return out;
}

/**
 * Compute the parts and fields for one change's diff line.
 *
 * @param s - Diff view state.
 * @param p - Diff view props.
 * @param env - Component environment.
 * @param c - Diff change.
 * @returns Line parts and side-by-side fields.
 */
export function lineAttrs(s: DVState, p: DVProps, env: Env, c: DiffChange): { parts: PartAttrs; fields: readonly PartAttrs[] } {
  const d = decisionOf(s, c);
  const mark = MARK[c.kind];
  const withDecision = !!p.allowDecision && decidable(c);
  const stale = isStale(p);
  const parts: PartAttrs = {
    'diff-line': { 'data-state': c.kind, 'data-decision': withDecision ? d : undefined, tabIndex: s.focus === c.id ? '0' : '-1' },
    ...(mark ? { marker: { 'data-glyph': mark, 'aria-label': env.t(c.kind) } } : {}),
    // Shared accept/reject control; pressed state and accessible name are per button.
    ...(withDecision ? { control: { 'data-actions': 'accept reject', disabled: stale ? true : undefined } } : {}),
    ...(withDecision && d !== 'pending' ? { badge: { 'aria-label': env.t(d) } } : {}),
  };
  const fields = effectiveMode(s, p) === 'side-by-side' ? [{ 'diff-field': { 'data-side': 'before' } }, { 'diff-field': { 'data-side': 'after' } }] : [];
  return { parts, fields };
}
/**
 * Build the collapsed-run expander attributes stating how many lines are hidden.
 *
 * @param env - Component environment.
 * @param g - Gap row.
 * @returns Expander part attributes.
 */
export const gapAttrs = (env: Env, g: Extract<Row, { type: 'gap' }>): PartAttrs =>
  ({ control: { 'aria-expanded': g.expanded ? 'true' : 'false', 'aria-label': env.t('unchangedLines', { count: g.count }), 'data-state': g.expanded ? 'expanded' : 'collapsed' } });

/**
 * Build the toolbar's mode control attributes, absent on narrow frames.
 *
 * @param s - Diff view state.
 * @param p - Diff view props.
 * @param env - Component environment.
 * @returns Mode control attributes, or null.
 */
export const modeControl = (s: DVState, p: DVProps, env: Env): PartAttrs | null => (p.narrow ? null : {
  control: { role: 'radiogroup', 'data-value': s.mode, 'aria-label': `${env.t('inline')} / ${env.t('sideBySide')}` },
});

/**
 * Move focus to the next or previous row.
 *
 * @param s - Diff view state.
 * @param p - Diff view props.
 * @param by - Direction step.
 * @returns Next state.
 */
function move(s: DVState, p: DVProps, by: 1 | -1): DVState {
  const ids = rows(s, p).map(rowId);
  if (ids.length === 0) return s;
  const i = s.focus === null ? (by === 1 ? -1 : ids.length) : ids.indexOf(s.focus);
  const next = ids[Math.min(ids.length - 1, Math.max(0, i + by))]!;
  return next === s.focus ? s : { ...s, focus: next };
}
/**
 * Find the row currently carrying focus.
 *
 * @param s - Diff view state.
 * @param p - Diff view props.
 * @returns Focused row, or null.
 */
const focusedRow = (s: DVState, p: DVProps) => rows(s, p).find((r) => rowId(r) === s.focus) ?? null;

export const core: Core<DVProps, DVState, DVAction> = {
  id: 'diff-view', contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: (p) => ({ mode: p.mode ?? 'inline', decisions: {}, focus: null, expanded: [] }),
  reduce(s, a, p) {
    switch (a.type) {
      case 'setMode':
        return a.mode === s.mode || p.narrow || !MODES.includes(a.mode) ? step(s) : step({ ...s, mode: a.mode }, { name: 'onModeChange', payload: a.mode });
      case 'decide': {
        const c = p.changes.find((x) => x.id === a.changeId);
        // An out-of-date diff takes no decision.
        if (!p.allowDecision || !c || !decidable(c) || isStale(p)) return step(s);
        return step({ ...s, decisions: { ...s.decisions, [c.id]: a.decision }, focus: c.id }, { name: 'onDecision', payload: { changeId: c.id, decision: a.decision } });
      }
      case 'toggleDecision': {
        const r = focusedRow(s, p);
        if (r?.type !== 'line') return step(s);
        return core.reduce(s, { type: 'decide', changeId: r.change.id, decision: decisionOf(s, r.change) === 'accepted' ? 'rejected' : 'accepted' }, p);
      }
      case 'focus': return step({ ...s, focus: a.id });
      case 'move': return step(move(s, p, a.by));
      // Retry must act: a control that is a dead end is the one thing it may never be.
      case 'retry': return step(s, { name: 'onRetry' });
      case 'toggleGap': return step({ ...s, expanded: s.expanded.includes(a.id) ? s.expanded.filter((x) => x !== a.id) : [...s.expanded, a.id] });
    }
  },
  states(s, p) {
    const out = new Set<string>();
    if (p.error) return ['error'];
    if (p.loading) out.add('loading');
    for (const c of p.changes) out.add(c.kind);
    for (const r of rows(s, p)) if (r.type === 'gap') out.add(r.expanded ? 'expanded' : 'collapsed');
    if (isStale(p)) out.add('stale');
    if (!p.loading && !p.changes.some(decidable)) out.add('empty');
    return [...out];
  },
  keyboard: {
    ArrowDown: () => ({ type: 'move', by: 1 }),
    ArrowUp: () => ({ type: 'move', by: -1 }),
    Enter: (s, p) => { const r = focusedRow(s, p); return r?.type === 'gap' ? { type: 'toggleGap', id: r.id } : null; },
    Space: (s, p) => { const r = focusedRow(s, p); return r?.type === 'line' && p.allowDecision && decidable(r.change) ? { type: 'toggleDecision' } : null; },
  },
  attrs(s, p, env) {
    const st = core.states(s, p);
    const mode = effectiveMode(s, p);
    return {
      root: { 'data-state': st.join(' '), 'data-mode': mode, 'aria-busy': p.loading ? 'true' : undefined },
      toolbar: { 'data-before': p.before.version, 'data-after': p.after.version },
      ...(st.includes('stale') ? { indicator: { role: 'status', 'aria-label': env.t('outOfDate') } } : {}),
      ...(p.loading ? { skeleton: { 'aria-hidden': 'true' } } : {}),
      ...(st.includes('empty') ? { empty: { 'aria-label': env.t('empty') } } : {}),
      ...(p.error ? { error: { role: 'alert', 'aria-label': p.error }, control: { type: 'button', 'aria-label': env.t('retry') } } : {}),
    };
  },
  persistKeys: (p) => [storageKey('ui:diff:mode:<view id>', p.id)],
  persist: {
    save: (s, p) => ({ [core.persistKeys(p)[0]!]: s.mode }),
    restore: (s, p, stored) => {
      const v = stored[core.persistKeys(p)[0]!];
      return MODES.includes(v as Mode) ? { ...s, mode: v as Mode } : s;
    },
  },
};
