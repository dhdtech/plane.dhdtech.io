/**
 * input-select core: one picker with three filter modes (none, client, server) and single or
 * multiple selection. Wraps the field core for label, helper and validation.
 */
import { CONTRACT_VERSION, fetchDone, fetchFail, fetchInit, fetchStart, hostStates, step, type Attrs, type Core, type Emit, type Env, type Fetch, type Host, type Step } from '../_kit/core';
import { fieldAttrs, fieldStates, type FieldProps, type FieldState } from '../_shared/field/core';
import { helperLine, isEmpty, isInvalid, requiredError } from '../_shared/required/core';

const MESSAGES = { required: 'This field is required', saved: 'Saved!', placeholder: 'Search…', noResults: 'No results found', loading: 'Loading…' } as const;

export interface Option { value: string; label: string; disabled?: boolean; icon?: string | null }
/** How the list narrows while the reader types. `none` keeps the plain select; `client` filters `options`
 *  here; `server` hands the query to `search`. Unset, a `search` means `server` and its absence means `none`. */
export type FilterMode = 'none' | 'client' | 'server';
/** What a caller may hand in as the current value, in either cardinality. */
export type SelValue = Option | string | ReadonlyArray<Option | string> | null;

export interface SelProps extends FieldProps, Host {
  options?: readonly Option[] | null; value?: SelValue;
  /** The binding's `search(query)` function; the core only needs to know it exists and emits `$fetch`. */
  search?: unknown; filter?: FilterMode | null; multiple?: boolean | null;
  minSearchLength?: number | null; open?: boolean | null;
}
export interface SelState {
  open: boolean; active: number; chosen: readonly Option[]; buffer: string; query: string;
  fetch: Fetch<string, readonly Option[]>; touched: boolean; submitted: boolean; validation: string | null;
}
export type SelAction =
  | { type: 'open' } | { type: 'close' } | { type: 'move'; by: 1 | -1 } | { type: 'edge'; to: 'first' | 'last' }
  | { type: 'choose'; index?: number } | { type: 'unpick'; value: string }
  | { type: 'letter'; ch: string } | { type: 'bufferReset' } | { type: 'query'; text: string }
  | { type: 'results'; seq: number; options: readonly Option[] } | { type: 'failed'; seq: number; error: string }
  | { type: 'blur' } | { type: 'submit' } | { type: 'value'; value: SelValue };

export const TYPEAHEAD_RESET_MS = 500;
const STATES = ['open', 'closed', 'selected', 'multiple', 'disabled', 'invalid', 'error', 'loading', 'searching', 'empty'] as const;

/**
 * The mode the props ask for: explicit `filter` wins, else `search` means server.
 *
 * @param p - the component props.
 * @returns the resolved filter mode.
 */
export const modeOf = (p: SelProps): FilterMode => p.filter ?? (p.search ? 'server' : (p.multiple ? 'client' : 'none'));
/**
 * Whether the picker allows multiple selections.
 *
 * @param p - the component props.
 * @returns true for a multiple picker.
 */
export const isMultiple = (p: SelProps): boolean => Boolean(p.multiple);
/**
 * Case- and accent-insensitive folding, so "acao" finds "Ação".
 *
 * @param s - the source text.
 * @returns the folded text.
 */
export const fold = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase();
/**
 * Filters options by a case- and accent-insensitive query.
 *
 * @param options - the options to filter.
 * @param query - the search text.
 * @returns the matching options.
 */
export const filterOptions = (options: readonly Option[], query: string): readonly Option[] => {
  const q = fold(query.trim());
  return q === '' ? options : options.filter((o) => fold(o.label).includes(q));
};
/**
 * Select-only typeahead: next enabled option whose label starts with the buffer.
 *
 * @param options - the options list.
 * @param buffer - the typed buffer.
 * @param from - the starting index.
 * @returns the matching index or `from`.
 */
export function typeahead(options: readonly Option[], buffer: string, from: number): number {
  const b = buffer.toLocaleLowerCase(); const n = options.length;
  for (let i = 1; i <= n; i++) { const k = (from + i) % n; const o = options[k]!; if (!o.disabled && o.label.toLocaleLowerCase().startsWith(b)) return k; }
  return from;
}
/**
 * The next enabled index in the direction; stays put at either end.
 *
 * @param options - the options list.
 * @param from - the starting index.
 * @param by - step direction.
 * @returns the next enabled index.
 */
function nextEnabled(options: readonly Option[], from: number, by: 1 | -1): number {
  for (let k = from + by; k >= 0 && k < options.length; k += by) if (!options[k]!.disabled) return k;
  return from;
}
/** Returns the first enabled index. @param o - options. @returns the index. */
const firstEnabled = (o: readonly Option[]) => Math.max(0, o.findIndex((x) => !x.disabled));
/** Returns the last enabled index. @param o - options. @returns the index. */
const lastEnabled = (o: readonly Option[]) => { for (let k = o.length - 1; k >= 0; k--) if (!o[k]!.disabled) return k; return 0; };

/**
 * The list this frame shows: remote reply, filtered array, or the raw array.
 *
 * @param p - the component props.
 * @param s - the component state.
 * @returns the visible options.
 */
export const optionsOf = (p: SelProps, s: SelState): readonly Option[] => {
  const mode = modeOf(p);
  if (mode === 'server') return s.fetch.result ?? [];
  const all = p.options ?? [];
  return mode === 'client' ? filterOptions(all, s.query) : all;
};
/**
 * Whether the panel is open.
 *
 * @param s - the component state.
 * @param p - the component props.
 * @returns true when open and not disabled.
 */
export const isOpen = (s: SelState, p: SelProps): boolean => !p.disabled && (p.open ?? s.open);
/**
 * A string value resolves against the options; unknown values keep their value as label.
 *
 * @param v - a value or option.
 * @param options - the available options.
 * @returns the resolved option.
 */
const asOption = (v: Option | string, options: readonly Option[]): Option =>
  typeof v === 'string' ? { value: v, label: options.find((o) => o.value === v)?.label ?? v } : v;
/**
 * Normalises any supplied value to an option list.
 *
 * @param v - the supplied value.
 * @param options - the available options.
 * @returns the chosen options.
 */
const chosenOf = (v: SelValue | undefined, options: readonly Option[]): readonly Option[] => {
  if (v === null || v === undefined) return [];
  return (Array.isArray(v) ? v : [v] as const).map((x) => asOption(x as Option | string, options));
};
/**
 * Returns the chosen values.
 *
 * @param s - the component state.
 * @returns the chosen value strings.
 */
export const chosenValues = (s: SelState): readonly string[] => s.chosen.map((c) => c.value);
/**
 * Whether a value is chosen.
 *
 * @param s - the component state.
 * @param value - the candidate value.
 * @returns true when chosen.
 */
export const isChosen = (s: SelState, value: string): boolean => s.chosen.some((c) => c.value === value);
/** Returns the minimum search length. @param p - props. @returns the length. */
const minLength = (p: SelProps) => p.minSearchLength ?? 1;
/**
 * Builds the field-core view of the state.
 *
 * @param s - the component state.
 * @returns the field state.
 */
const asField = (s: SelState): FieldState<string | null> =>
  ({ value: s.chosen.length ? chosenValues(s).join(' ') : null, text: '', touched: s.touched, submitted: s.submitted, focused: false, validation: s.validation });
/** Returns the validation message, if any. @param s - state. @param p - props. @returns message or null. */
const validate = (s: SelState, p: SelProps) => requiredError(Boolean(p.required), s.chosen, s, MESSAGES.required);
/**
 * What `onChange` carries: the caller's own cardinality and shape.
 *
 * @param v - the supplied value.
 * @returns true when options carry object shape.
 */
const wantsObjects = (v: SelValue | undefined): boolean => (Array.isArray(v) ? v.some((x) => typeof x === 'object' && x !== null) : typeof v === 'object' && v !== null);
/**
 * Builds the payload emitted on change.
 *
 * @param p - the component props.
 * @param chosen - the chosen options.
 * @returns the caller-shaped payload.
 */
const payloadFor = (p: SelProps, chosen: readonly Option[]): unknown => {
  const rows = wantsObjects(p.value) ? chosen : chosen.map((c) => c.value);
  return isMultiple(p) ? rows : rows[0];
};

/**
 * Opens the list with an active index.
 *
 * @param s - the component state.
 * @param p - the component props.
 * @param patch - extra state fields to merge.
 * @returns the state step.
 */
function openStep(s: SelState, p: SelProps, patch: Partial<SelState> = {}): Step<SelState> {
  const o = optionsOf(p, s);
  const idx = o.findIndex((x) => isChosen(s, x.value));
  const next = { ...s, open: true, active: idx >= 0 ? idx : firstEnabled(o), ...patch };
  return s.open ? step(next) : step(next, { name: 'onOpenChange', payload: true });
}
/**
 * Closes the list and clears the typeahead buffer.
 *
 * @param s - the component state.
 * @param extra - additional emits to carry.
 * @returns the state step.
 */
function closeStep(s: SelState, ...extra: Emit[]): Step<SelState> {
  const next = { ...s, open: false, buffer: '' };
  return s.open ? step(next, { name: 'onOpenChange', payload: false }, ...extra) : step(next, ...extra);
}
/**
 * Choosing rewrites the whole set, so pick and unpick share one validation pass.
 *
 * @param s - the component state.
 * @param p - the component props.
 * @param chosen - the new chosen options.
 * @param extra - additional emits to carry.
 * @returns the state step.
 */
function settle(s: SelState, p: SelProps, chosen: readonly Option[], ...extra: Emit[]): Step<SelState> {
  const next = { ...s, chosen, validation: validate({ ...s, chosen }, p) };
  return step(next, { name: 'onChange', payload: payloadFor(p, chosen) }, ...extra);
}

export const core: Core<SelProps, SelState, SelAction> = {
  id: 'input-select', contractVersion: CONTRACT_VERSION, messages: MESSAGES,
  init: (p) => ({
    open: false, active: 0, chosen: chosenOf(p.value, p.options ?? []), buffer: '', query: '',
    fetch: fetchInit(), touched: false, submitted: false, validation: null,
  }),
  reduce(s, a, p) {
    if (p.disabled && a.type !== 'value') return step(s);
    const o = optionsOf(p, s);
    switch (a.type) {
      case 'open': return openStep(s, p);
      case 'close': return closeStep(s, { name: '$focus', payload: 'control' });
      case 'move': {
        if (!s.open) { const opened = openStep(s, p); return step({ ...opened.state, active: s.chosen.length === 0 && a.by === 1 ? opened.state.active : nextEnabled(o, opened.state.active, a.by) }, ...opened.emit); }
        return step({ ...s, active: nextEnabled(o, s.active, a.by) });
      }
      case 'edge': return step({ ...s, active: a.to === 'first' ? firstEnabled(o) : lastEnabled(o) });
      case 'choose': {
        const opt = o[a.index ?? s.active];
        if (!opt || opt.disabled) return step(s);
        // Multiple: pick toggles and panel stays open for several picks in one visit.
        if (isMultiple(p)) {
          return settle(s, p, isChosen(s, opt.value) ? s.chosen.filter((c) => c.value !== opt.value) : [...s.chosen, opt]);
        }
        const closed = closeStep({ ...s, chosen: [opt], query: '' }, { name: '$focus', payload: 'control' });
        return step(closed.state, { name: 'onChange', payload: payloadFor(p, [opt]) }, ...closed.emit);
      }
      // Removing a chip by name works even when the list no longer holds the row.
      case 'unpick': {
        if (!isChosen(s, a.value)) return step(s);
        return settle(s, p, s.chosen.filter((c) => c.value !== a.value));
      }
      case 'letter': {
        if (modeOf(p) !== 'none' || o.length === 0) return step(s);
        const buffer = s.buffer + a.ch;
        // Extending the buffer re-checks current option first, so "be" stays on Beta.
        const from = buffer.length > 1 ? (s.active - 1 + o.length) % o.length : s.active;
        const active = typeahead(o, buffer, from);
        const opened = s.open ? step(s) : openStep(s, p);
        return step({ ...opened.state, buffer, active }, ...opened.emit, { name: '$debounce', payload: TYPEAHEAD_RESET_MS });
      }
      case 'bufferReset': return step({ ...s, buffer: '' });
      case 'query': {
        const mode = modeOf(p);
        if (mode === 'none') return step(s);
        const opened = s.open ? step({ ...s, query: a.text }) : openStep(s, p, { query: a.text });
        // Client array narrows as typed: no request, no debounce, nothing to abort.
        if (mode === 'client') return opened;
        if (a.text.length < minLength(p)) {
          // Abandoned request reply must not land: advance seq and drop results.
          return step({ ...opened.state, fetch: { ...s.fetch, seq: s.fetch.seq + 1, loading: false, result: null, error: null } }, ...opened.emit);
        }
        const f = fetchStart(s.fetch, a.text);
        return step({ ...opened.state, fetch: f.fetch }, ...opened.emit, f.emit);
      }
      case 'results': {
        const fetch = fetchDone(s.fetch, a.seq, a.options);
        return fetch === s.fetch ? step(s) : step({ ...s, fetch, active: firstEnabled(a.options) });
      }
      case 'failed': return step({ ...s, fetch: fetchFail(s.fetch, a.seq, a.error) });
      case 'blur': {
        const touched = { ...s, touched: true };
        return closeStep({ ...touched, validation: validate(touched, p) });
      }
      case 'submit': {
        const next = { ...s, submitted: true };
        const validation = validate(next, p);
        return step({ ...next, validation }, { name: isInvalid({ error: p.error, validation }) ? '$submitBlocked' : '$submit' });
      }
      case 'value': return step({ ...s, chosen: chosenOf(a.value, o) });
    }
  },
  states(s, p) {
    const out: string[] = [isOpen(s, p) ? 'open' : 'closed', ...fieldStates(asField(s), p)];
    if (s.chosen.length > 0) out.push('selected');
    if (isMultiple(p)) out.push('multiple');
    if (s.fetch.error && !out.includes('error')) out.push('error');
    if (s.fetch.loading && s.fetch.result === null) out.push('loading');
    if (s.fetch.loading && s.query !== '') out.push('searching');
    // Remote list empty only after an empty reply; local one when filtering empties it.
    if (!s.fetch.loading) {
      if (modeOf(p) === 'server') { if (s.fetch.result !== null && s.fetch.result.length === 0) out.push('empty'); }
      else if (optionsOf(p, s).length === 0) out.push('empty');
    }
    for (const h of hostStates(p, STATES)) if (!out.includes(h)) out.push(h);
    return out;
  },
  keyboard: {
    ArrowDown: () => ({ type: 'move', by: 1 }),
    ArrowUp: () => ({ type: 'move', by: -1 }),
    Home: (s) => (s.open ? { type: 'edge', to: 'first' } : null),
    End: (s) => (s.open ? { type: 'edge', to: 'last' } : null),
    Enter: (s) => (s.open ? { type: 'choose' } : { type: 'open' }),
    // Space types while a query is written, and is part of a select-only buffer.
    Space: (s, p) => (modeOf(p) !== 'none' && s.query !== '' ? null : modeOf(p) === 'none' && s.buffer !== '' ? { type: 'letter', ch: ' ' } : s.open ? { type: 'choose' } : { type: 'open' }),
    // Backspace on an empty query removes the last chip without the pointer.
    Backspace: (s, p) => (isMultiple(p) && s.query === '' && s.chosen.length > 0 ? { type: 'unpick', value: s.chosen[s.chosen.length - 1]!.value } : null),
    Escape: (s) => (s.open ? { type: 'close' } : null),
  },
  attrs(s, p, env) {
    const open = isOpen(s, p);
    const f = fieldAttrs(asField(s), p, env, {
      role: 'combobox', 'data-element': modeOf(p) === 'none' && !isMultiple(p) ? 'button' : 'input',
      'aria-haspopup': 'listbox', 'aria-expanded': String(open), 'aria-controls': `${env.baseId}-panel`,
      'aria-activedescendant': open && optionsOf(p, s).length ? `${env.baseId}-opt-${s.active}` : undefined,
      'aria-autocomplete': modeOf(p) === 'none' ? 'none' : 'list', tabindex: p.disabled ? '-1' : '0',
    });
    const states = core.states(s, p);
    return {
      ...f,
      icon: { 'aria-hidden': 'true' },
      panel: {
        id: `${env.baseId}-panel`, role: 'listbox', 'aria-labelledby': `${env.baseId}-label`,
        'aria-multiselectable': isMultiple(p) ? 'true' : undefined,
        hidden: open ? undefined : true, 'aria-busy': s.fetch.loading ? 'true' : undefined,
      },
      empty: { hidden: states.includes('empty') ? undefined : true, 'aria-live': 'polite' },
      indicator: { hidden: s.fetch.loading ? undefined : true, 'aria-hidden': 'true' },
      status: { 'aria-live': 'polite' },
    };
  },
  persistKeys: () => [],
};

/**
 * Attributes for the option at `index` of optionsOf(p, s).
 *
 * @param s - the component state.
 * @param p - the component props.
 * @param env - the core environment.
 * @param index - the option index.
 * @returns the option attributes.
 */
export function optionAttrs(s: SelState, p: SelProps, env: Env, index: number): Attrs {
  const o = optionsOf(p, s)[index];
  if (!o) return {};
  return {
    id: `${env.baseId}-opt-${index}`, role: 'option', 'aria-selected': String(isChosen(s, o.value)),
    'aria-disabled': o.disabled ? 'true' : undefined, 'data-active': index === s.active ? 'true' : undefined,
  };
}
/**
 * What a control shows: typed query while writing, else the chosen label.
 *
 * @param s - the component state.
 * @param p - the component props.
 * @returns the control text.
 */
export const controlText = (s: SelState, p: SelProps): string =>
  (modeOf(p) !== 'none' && (isMultiple(p) || s.query !== '') ? s.query : s.chosen[0]?.label ?? '');

/**
 * The one message the helper part shows (error > validation > success > helper).
 *
 * @param s - the component state.
 * @param p - the component props.
 * @returns the helper message or null.
 */
export const helperOf = (s: SelState, p: SelProps): string | null =>
  helperLine({ error: p.error, validation: s.validation, success: p.success, helper: p.helper })?.text ?? null;
/**
 * Whether the required rule is satisfied.
 *
 * @param s - the component state.
 * @returns true when a value is chosen.
 */
export const hasValue = (s: SelState): boolean => !isEmpty(s.chosen);
