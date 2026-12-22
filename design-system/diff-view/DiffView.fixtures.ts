/** Story data for DiffView consumed by the generated stories. */
// Story data for DiffView -- the model fills it; generated stories read these exports.
import type { DiffChange, DiffSide, Kind } from '../core/diff-view/core';

/** The two sides the toolbar names, at the versions every change in the default set was taken against. */
const BEFORE: DiffSide = { label: 'Before', version: 'v12', content: '' };
const AFTER: DiffSide = { label: 'After', version: 'v13', content: '' };

/**
 * Build a copy of a diff side with the given content.
 * @param side - Base diff side.
 * @param content - Content string to attach.
 * @returns Diff side with updated content.
 */
const body = (side: DiffSide, content: string): DiffSide => ({ ...side, content });

/**
 * Build a diff change record.
 * @param id - Change identifier.
 * @param kind - Change kind.
 * @param before - Before side or null.
 * @param after - After side or null.
 * @param wordSpans - Optional changed word spans.
 * @returns Diff change record.
 */
const line = (id: string, kind: Kind, before: DiffSide | null, after: DiffSide | null, wordSpans: DiffChange['wordSpans'] = null): DiffChange => ({
  id, kind, before, after, path: 'billing/invoice.py', decision: 'pending', wordSpans,
});

const CTX = body(BEFORE, 'total = sum(line.amount for line in rows)');
const CTX_A = body(AFTER, 'total = sum(line.amount for line in rows)');

/**
 * Build an unchanged run of the given length.
 * @param prefix - Id prefix for generated lines.
 * @param n - Number of unchanged lines.
 * @returns Array of unchanged diff changes.
 */
const run = (prefix: string, n: number): DiffChange[] =>
  Array.from({ length: n }, (_, i) => line(`${prefix}${i}`, 'unchanged', CTX, CTX_A));

const CHANGED = line('changed-1', 'changed', body(BEFORE, 'currency = "BRL"'), body(AFTER, 'currency = "USD"'), [{ from: 11, to: 16 }]);
const ADDED = line('added-1', 'added', null, body(AFTER, 'rate = load_rate(currency)'));
const REMOVED = line('removed-1', 'removed', body(BEFORE, 'rate = 1.0'), null);
const CHANGED_2 = line('changed-2', 'changed', body(BEFORE, 'if total <= 0:'), body(AFTER, 'if total < 0 or waived:'), [{ from: 9, to: 22 }]);

/**
 * Build a realistic file diff with context, changes, insertion and deletion.
 * @returns Array of diff changes.
 */
const full = (): DiffChange[] => [...run('a', 8), CHANGED, ADDED, REMOVED, ...run('b', 2), CHANGED_2];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { id: 'diff-default', before: BEFORE, after: AFTER, changes: full(), currentVersion: 'v13', allowDecision: true },
  // Each kind's own frame: the glyph, the word and the token, all three.
  'added': { changes: [...run('a', 1), ADDED, ...run('b', 1)] },
  'removed': { changes: [...run('a', 1), REMOVED, ...run('b', 1)] },
  'changed': { changes: [...run('a', 1), CHANGED, ...run('b', 1)] },
  // Context renders only beside a change; unchanged-only frames collapse whole.
  'unchanged': { contextLines: 1, changes: [...run('a', 1), ADDED, ...run('b', 1), REMOVED, ...run('c', 1)] },
  // A tighter context collapses more of the unchanged runs into counted gaps.
  'collapsed': { contextLines: 0 },
  // `expanded` is a gap the reader opened; no prop carries it, so the play tells it.
  'expanded': {},
  // The record has moved past the version this comparison was taken against.
  'stale': { currentVersion: 'v14' },
  'loading': { loading: true },
  'empty': { changes: [] },
  'error': { error: 'Could not load the diff.' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': {
    id: 'diff-long', before: BEFORE, after: AFTER, currentVersion: 'v13',
    changes: [line('long', 'changed', body(BEFORE, 'pais = "Brasil"'), body(AFTER, 'pais = "Brasil" and the invoice was reissued against the corrected tax identifier after the audit'), [{ from: 15, to: 106 }])],
  },
  emoji: { id: 'diff-emoji', before: BEFORE, after: AFTER, currentVersion: 'v13', changes: [line('emoji', 'changed', body(BEFORE, 'status = "draft"'), body(AFTER, 'status = "✅ pago"'), [{ from: 10, to: 18 }])] },
  diacritics: { id: 'diff-dia', before: BEFORE, after: AFTER, currentVersion: 'v13', changes: [line('dia', 'changed', body(BEFORE, 'acao = "salvar"'), body(AFTER, 'ação = "salvar alterações"'), [{ from: 0, to: 25 }])] },
  rtl: { id: 'diff-rtl', before: BEFORE, after: AFTER, currentVersion: 'v13', changes: [line('rtl', 'changed', body(BEFORE, 'حالة = "مسودة"'), body(AFTER, 'حالة = "مدفوع"'), [{ from: 0, to: 15 }])] },
};
