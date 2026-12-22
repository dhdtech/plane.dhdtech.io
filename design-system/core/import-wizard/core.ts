/** Import wizard core: mapping, preview validation and commit state machine. */
import { CONTRACT_VERSION, fetchDone, fetchFail, fetchInit, fetchStart, hostStates, step, storageKey, type Attrs, type Core, type Env, type Fetch, type Host } from '../_kit/core';

const MESSAGES = { map: 'Map', preview: 'Preview', commit: 'Commit', unmapped: 'Not mapped', doubleBound: 'Mapped twice', typeMismatch: 'Wrong type', rowFailed: 'Fails', failing: '{failing} of {total} rows will fail', counts: '{valid} valid, {failing} failing', notValidated: 'Not validated', viewRecords: 'View imported records', back: 'Back', next: 'Next', cancel: 'Cancel', empty: 'No data rows', error: 'Could not validate the file.', retry: 'Retry' } as const;

export interface ImportSource { id: string; name: string; sizeBytes: number; mimeType: string; sheet: string | null; url: string }
export interface ImportColumn { key: string; label: string; type: 'text' | 'number' | 'money' | 'date' | 'boolean'; required: boolean; sample: string | null }
export interface ImportMapping { source: string; target: string | null; transform: string | null; required: boolean }
export interface ValidateRequest { mapping: ImportMapping[]; from: number; count: number }
export interface Cell { value: string; error: string | null }
export interface ValidateResult { rows: Cell[][]; failing: number; total: number }
/** `columns`: the source file's columns, detected by the page's server — the component never parses the file. */
export interface IWProps extends Host {
  id: string; source: ImportSource; columns: readonly ImportColumn[]; targetFields: readonly ImportColumn[];
  mapping: readonly ImportMapping[] | null; previewRows: number; allowPartial: boolean;
}
export type IWStep = 'map' | 'preview' | 'commit';
/** `validation.result` is null until the validator answers for the current mapping; a mapping change bumps `seq`, so an older answer is ignored. */
export interface IWState { step: IWStep; mapping: ImportMapping[]; dirty: string[]; validation: Fetch<ValidateRequest, ValidateResult>; focus: string | null; picker: string | null; committed: boolean }
export type IWAction =
  | { type: 'focus'; source: string } | { type: 'openPicker' } | { type: 'closePicker' }
  | { type: 'bind'; source: string; target: string | null } | { type: 'next' } | { type: 'back' }
  | { type: 'validated'; seq: number; result: ValidateResult } | { type: 'failed'; seq: number; error: string } | { type: 'retry' }
  | { type: 'commit' } | { type: 'cancel' };

const DECLARED = ['draft', 'dirty', 'loading', 'partial', 'invalid', 'committed', 'empty', 'error'] as const;
/**
 * Storage key for this wizard instance's mapping draft.
 * @param p - Wizard props carrying the id.
 * @returns Storage key string.
 */
const key = (p: IWProps) => storageKey('ui:import:mapping:<wizard id>', p.id);

/**
 * Required targets nobody maps, and targets two source columns map (the contract's invalid state).
 * @param mapping - Current source-to-target mapping rows.
 * @param targets - Target fields with their required flags.
 * @returns Unmapped and doubly-bound target keys.
 */
export function mappingProblems(mapping: readonly { source: string; target: string | null }[], targets: readonly { key: string; required?: boolean }[]) {
  const bound = new Map<string, number>();
  for (const m of mapping) if (m.target) bound.set(m.target, (bound.get(m.target) ?? 0) + 1);
  return {
    unmapped: targets.filter((t) => t.required && !bound.has(t.key)).map((t) => t.key),
    doubleBound: [...bound].filter(([, n]) => n > 1).map(([k]) => k),
  };
}
/**
 * Whether a target field requires a mapping.
 * @param p - Wizard props.
 * @param target - Target field key or null.
 * @returns True when the target exists and is required.
 */
const requiredOf = (p: IWProps, target: string | null) => p.targetFields.some((t) => t.key === target && t.required);
/**
 * One mapping row per source column: the given mapping where it names that column, else unmapped.
 * @param p - Wizard props.
 * @param given - Persisted mapping rows, if any.
 * @returns Mapping rows for every source column.
 */
export function mappingFor(p: IWProps, given: readonly ImportMapping[] | null): ImportMapping[] {
  return p.columns.map((c) => {
    const m = given?.find((x) => x.source === c.key);
    const target = m && (m.target === null || p.targetFields.some((t) => t.key === m.target)) ? m.target : null;
    return { source: c.key, target, transform: m?.transform ?? null, required: requiredOf(p, target) };
  });
}
/**
 * Current unmapped and doubly-bound mapping problems.
 * @param s - Wizard state.
 * @param p - Wizard props.
 * @returns Mapping problems for the current state.
 */
const problemsOf = (s: IWState, p: IWProps) => mappingProblems(s.mapping, p.targetFields);
/**
 * Whether the current mapping has no unmapped required target and no double binding.
 * @param s - Wizard state.
 * @param p - Wizard props.
 * @returns True when the mapping is clean.
 */
const clean = (s: IWState, p: IWProps) => { const x = problemsOf(s, p); return !x.unmapped.length && !x.doubleBound.length; };
/**
 * The current validation result, if any.
 * @param s - Wizard state.
 * @returns Validation result or null.
 */
const result = (s: IWState) => s.validation.result;
/**
 * Whether the wizard may commit the previewed rows.
 * @param s - Wizard state.
 * @param p - Wizard props.
 * @returns True when commit is allowed.
 */
export const canCommit = (s: IWState, p: IWProps): boolean => {
  const r = result(s);
  return s.step === 'preview' && !s.committed && !!r && r.total > 0 && clean(s, p) && (r.failing === 0 || p.allowPartial);
};
/**
 * The mapped rows the preview renders — never more than previewRows; the summary still counts the whole file.
 * @param s - Wizard state.
 * @param p - Wizard props.
 * @returns Previewed cell rows.
 */
export const previewOf = (s: IWState, p: IWProps): Cell[][] => (result(s)?.rows ?? []).slice(0, Math.max(0, p.previewRows));
/**
 * Starts validation of the current mapping and enters the preview step.
 * @param s - Wizard state.
 * @param p - Wizard props.
 * @returns Next step with the validation fetch started.
 */
function validate(s: IWState, p: IWProps) {
  const { fetch, emit } = fetchStart(s.validation, { mapping: s.mapping, from: 0, count: p.previewRows });
  return step({ ...s, step: 'preview' as IWStep, validation: fetch }, { name: '$validate', payload: emit.payload });
}
/**
 * A doubly-bound or wrongly-typed row is invalid; a row changed since the last validation is dirty.
 * @param s - Wizard state.
 * @param p - Wizard props.
 * @param env - Host environment with translations.
 * @param source - Source column key for the row.
 * @returns Row attributes for the source column.
 */
export function rowAttrs(s: IWState, p: IWProps, env: Env, source: string): Attrs {
  const m = s.mapping.find((x) => x.source === source);
  if (!m) return {};
  const x = problemsOf(s, p);
  const col = p.columns.find((c) => c.key === source); const tgt = p.targetFields.find((t) => t.key === m.target);
  const reason = m.target && x.doubleBound.includes(m.target) ? 'doubleBound' : col && tgt && col.type !== tgt.type && tgt.type !== 'text' ? 'typeMismatch' : m.target === null ? 'unmapped' : null;
  const bad = reason === 'doubleBound' || reason === 'typeMismatch';
  return {
    'data-state': [bad ? 'invalid' : '', s.dirty.includes(source) ? 'dirty' : ''].filter(Boolean).join(' ') || undefined,
    'aria-invalid': bad ? 'true' : undefined,
    'aria-description': reason ? env.t(reason) : undefined,
  };
}
/**
 * Attributes for a preview cell, marking it invalid when the validator reported an error.
 * @param c - Preview cell.
 * @returns Cell attributes.
 */
export const cellAttrs = (c: Cell): Attrs => (c.error ? { 'aria-invalid': 'true', 'aria-description': c.error, 'data-state': 'invalid' } : {});
/**
 * The validation summary text for the current result.
 * @param s - Wizard state.
 * @param p - Wizard props.
 * @param env - Host environment with translations.
 * @returns Summary text for the status region.
 */
export function summaryText(s: IWState, p: IWProps, env: Env): string {
  const r = result(s);
  if (!r) return env.t('notValidated');
  if (r.total === 0) return env.t('empty');
  if (r.failing > 0 && !p.allowPartial) return env.t('failing', { failing: r.failing, total: r.total });
  return env.t('counts', { valid: r.total - r.failing, failing: r.failing });
}

export const core: Core<IWProps, IWState, IWAction> = {
  id: 'import-wizard', contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: (p) => ({ step: 'map', mapping: mappingFor(p, p.mapping), dirty: [], validation: fetchInit(), focus: null, picker: null, committed: false }),
  reduce(s, a, p) {
    switch (a.type) {
      case 'focus': return step(s.mapping.some((m) => m.source === a.source) ? { ...s, focus: a.source } : s);
      case 'openPicker': return step(s.focus && !s.committed ? { ...s, picker: s.focus } : s);
      case 'closePicker': return step({ ...s, picker: null });
      case 'bind': {
        if (s.committed || !s.mapping.some((m) => m.source === a.source)) return step(s);
        if (a.target !== null && !p.targetFields.some((t) => t.key === a.target)) return step(s);
        const mapping = s.mapping.map((m) => (m.source === a.source ? { ...m, target: a.target, required: requiredOf(p, a.target) } : m));
        // A mapping change resets validation: the previous preview is no longer valid.
        const validation = { ...fetchInit<ValidateRequest, ValidateResult>(), seq: s.validation.seq + 1 };
        const dirty = s.dirty.includes(a.source) ? s.dirty : [...s.dirty, a.source];
        return step({ ...s, mapping, dirty, validation, picker: null }, { name: 'onMappingChange', payload: mapping });
      }
      case 'next': return s.step === 'map' && clean(s, p) && !s.committed ? validate(s, p) : step(s);
      case 'back': return step(s.step === 'preview' ? { ...s, step: 'map' } : s);
      case 'validated': {
        const validation = fetchDone(s.validation, a.seq, a.result);
        return step(validation === s.validation ? s : { ...s, validation, dirty: [] });
      }
      case 'failed': return step({ ...s, validation: fetchFail(s.validation, a.seq, a.error) });
      case 'retry': {
        if (s.step !== 'preview' || s.validation.loading) return step(s);
        const r = validate(s, p);
        return step(r.state, { name: 'onRetry' }, ...r.emit);
      }
      case 'commit': {
        const r = result(s);
        if (!canCommit(s, p) || !r) return step(s);
        return step({ ...s, step: 'commit', committed: true }, { name: 'onCommit', payload: { mapping: s.mapping, total: r.total, failing: r.failing } });
      }
      case 'cancel': return step(s, { name: 'onCancel', payload: null });
    }
  },
  states(s, p) {
    const out = new Set<string>();
    const r = result(s);
    if (!s.committed) out.add('draft');
    if (s.dirty.length) out.add('dirty');
    if (s.validation.loading) out.add('loading');
    if (r && r.failing > 0) out.add('partial');
    if (!clean(s, p)) out.add('invalid');
    if (s.committed) out.add('committed');
    if (r && r.total === 0) out.add('empty');
    if (s.validation.error) out.add('error');
    for (const h of hostStates(p, DECLARED)) out.add(h);
    return [...out];
  },
  keyboard: {
    Enter: (s) => (s.focus && !s.picker ? { type: 'openPicker' } : null),
    Space: (s) => (s.focus && !s.picker ? { type: 'openPicker' } : null),
    Escape: (s) => (s.picker ? { type: 'closePicker' } : null),
  },
  attrs(s, p, env) {
    const st = core.states(s, p);
    return {
      root: { 'data-state': st.join(' '), 'data-step': s.step, 'aria-busy': s.validation.loading ? 'true' : undefined },
      'step-marker': { 'aria-current': 'step', 'aria-label': env.t(s.step) },
      ...(s.focus ? { 'mapping-row': { ...rowAttrs(s, p, env, s.focus), 'aria-expanded': s.picker === s.focus ? 'true' : 'false' } } : {}),
      summary: { role: 'status', 'aria-live': 'polite', 'aria-label': summaryText(s, p, env) },
      commit: { 'aria-label': env.t('commit'), 'aria-disabled': canCommit(s, p) ? 'false' : 'true' },
      ...(s.validation.loading ? { skeleton: { 'aria-hidden': 'true' } } : {}),
      ...(s.validation.error ? { 'error-state': { role: 'alert', 'aria-label': env.t('error') }, retry: { 'aria-label': env.t('retry') } } : {}),
      ...(st.includes('empty') ? { empty: { 'aria-label': env.t('empty') } } : {}),
    };
  },
  persistKeys: (p) => [key(p)],
  persist: {
    save: (s, p) => ({ [key(p)]: s.mapping.map(({ source, target, transform }) => ({ source, target, transform })) }),
    restore(s, p, stored) {
      const raw = stored[key(p)];
      if (!Array.isArray(raw)) return s;
      const rows = raw.filter((x): x is ImportMapping => !!x && typeof (x as ImportMapping).source === 'string'
        && ((x as ImportMapping).target === null || typeof (x as ImportMapping).target === 'string'));
      return { ...s, mapping: mappingFor(p, rows.map((r) => ({ ...r, transform: typeof r.transform === 'string' ? r.transform : null, required: false }))) };
    },
  },
};
