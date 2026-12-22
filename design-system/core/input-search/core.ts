/** Core state machine for the search input combobox with local or server suggestions. */
import { CONTRACT_VERSION, step, type Attrs, type Core, type Env, type Host, type Step } from '../_kit/core';
import { controlAttrs, fieldAttrs, fieldInit, fieldReduce, fieldStates, type FieldAction, type FieldCodec, type FieldProps, type FieldState } from '../_shared/field/core';
import type { Option } from '../../types';

const MESSAGES = { required: 'This field is required', saved: 'Saved!', placeholder: 'Search…', clear: 'Clear' } as const;

export const DEBOUNCE_MS = 300;
export interface ISProps extends FieldProps, Host {
  value?: string | null; placeholder?: string | null;
  /** The page's own suggestions for the typed query -- never a client-side filter of a form control's
   *  options. `server` hands the query out through `onSearch` and renders whatever `results` come back;
   *  `local` narrows this list here as the reader types and hands the QUERY over to nobody. Either mode
   *  activates a row the same way: the row's value leaves through `onSearch`. */
  results?: readonly Option[] | null;
  searchAction?: 'server' | 'local';
}
/** The field state plus the listbox's own: `open` while focus is anywhere in the field, and `active` --
 *  the row a keyboard reader has moved onto. `active` of -1 is "no row highlighted", so Enter submits the
 *  typed query instead of picking a suggestion. */
export interface ISState extends FieldState<string> { open: boolean; active: number }
export type ISAction = FieldAction<string> | { type: 'flush' } | { type: 'clear' } | { type: 'enter' }
  | { type: 'open' } | { type: 'close' } | { type: 'move'; by: 1 | -1 } | { type: 'edge'; to: 'first' | 'last' }
  | { type: 'activate'; index?: number };
const text: FieldCodec<string> = { parse: (t) => t, format: (v) => v ?? '' };
type S = ISState;

/**
 * Wrap a field-core step while carrying the listbox fields open and active.
 *
 * @param s - Current search state.
 * @param r - Step returned by the field core.
 * @returns The wrapped step.
 */
const asState = (s: S, r: Step<FieldState<string>>): Step<S> => step({ ...s, ...r.state }, ...r.emit);

// A required empty query blocks submit; local mode never emits onSearch for a query.
/**
 * Run the search submit handler for the current query.
 *
 * @param s - Current search state.
 * @param p - Search props.
 * @returns The next step, emitting onSearch when applicable.
 */
const search = (s: S, p: ISProps): Step<S> =>
  p.required && s.text.trim() === '' ? asState(s, fieldReduce(s, { type: 'submit' }, p, text, MESSAGES.required))
  : p.searchAction === 'local' ? step(s)
  : step(s, { name: 'onSearch', payload: s.text });

/**
 * Fold case and accents so jose matches José and JOSE matches jose.
 *
 * @param v - Input text.
 * @returns The folded text.
 */
export const fold = (v: string): string => v.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/**
 * Return whether an option matches the query; an empty query matches everything.
 *
 * @param o - Option with value and label.
 * @param query - Typed query.
 * @returns True when the option matches.
 */
export const localMatch = (o: { value: string; label: string }, query: string): boolean => {
  const q = fold(query.trim());
  return q === '' || fold(o.label).includes(q) || fold(o.value).includes(q);
};

/**
 * Return the suggestions shown this frame: server results or locally filtered ones.
 *
 * @param p - Search props.
 * @param s - State carrying the current text.
 * @returns The suggestions the listbox renders.
 */
export const suggestionsOf = (p: ISProps, s: { text: string }): readonly Option[] => {
  const all = p.results ?? [];
  return p.searchAction === 'local' ? all.filter((o) => localMatch(o, s.text)) : all;
};

/**
 * Return the index of the first enabled option, or -1.
 *
 * @param o - Options list.
 * @returns First enabled index or -1.
 */
const firstEnabled = (o: readonly Option[]): number => o.findIndex((x) => !x.disabled);
/**
 * Return the index of the last enabled option, or -1.
 *
 * @param o - Options list.
 * @returns Last enabled index or -1.
 */
const lastEnabled = (o: readonly Option[]): number => {
  for (let k = o.length - 1; k >= 0; k--) if (!o[k]!.disabled) return k;
  return -1;
};
/**
 * Find the next enabled option in the direction without wrapping.
 *
 * @param o - Options list.
 * @param from - Current active index, or -1 for none.
 * @param by - Direction: 1 forward, -1 backward.
 * @returns The next enabled index, or the same index at an edge.
 */
function nextEnabled(o: readonly Option[], from: number, by: 1 | -1): number {
  if (o.length === 0) return -1;
  if (from < 0) return by === 1 ? firstEnabled(o) : lastEnabled(o);
  for (let k = from + by; k >= 0 && k < o.length; k += by) if (!o[k]!.disabled) return k;
  return from;
}

export const core: Core<ISProps, S, ISAction> = {
  id: 'input-search', contractVersion: CONTRACT_VERSION, messages: MESSAGES,
  init: (p) => ({ ...fieldInit(p.value ?? '', text), open: false, active: -1 }),
  reduce(s, a, p) {
    if (p.disabled) return step(s);
    const opts = suggestionsOf(p, s);
    switch (a.type) {
      case 'open': return s.open ? step(s) : step({ ...s, open: true });
      case 'close': return s.open ? step({ ...s, open: false, active: -1 }) : step(s);
      case 'move': return s.open ? step({ ...s, active: nextEnabled(opts, s.active, a.by) }) : step(s);
      case 'edge': return s.open ? step({ ...s, active: a.to === 'first' ? firstEnabled(opts) : lastEnabled(opts) }) : step(s);
      case 'activate': {
        const o = opts[a.index ?? s.active];
        // Row activation emits once; the page decides what a pick means.
        if (!o || o.disabled) return step(s);
        return step({ ...s, open: false, active: -1 }, { name: 'onSearch', payload: o.value });
      }
      case 'flush': case 'enter': return search(s, p);
      case 'clear': {
        const cleared: S = { ...s, text: '', value: '', active: -1 };
        return p.searchAction === 'local'
          ? step(cleared, { name: '$focus', payload: 'control' })
          : step(cleared, { name: 'onSearch', payload: '' }, { name: '$focus', payload: 'control' });
      }
      // onChange is not a contract event: the binding dispatches 'flush' on a timer.
      case 'input': return step({ ...s, ...fieldReduce(s, a, p, text, MESSAGES.required).state, active: -1 }, { name: '$debounce', payload: DEBOUNCE_MS });
      default: return asState(s, fieldReduce(s, a, p, text, MESSAGES.required));
    }
  },
  states: (s, p) => [s.open ? 'open' : 'closed', ...fieldStates(s, p)],
  keyboard: {
    ArrowDown: (s, p): ISAction | null => (s.open && suggestionsOf(p, s).length > 0 ? { type: 'move', by: 1 } : null),
    ArrowUp: (s, p): ISAction | null => (s.open && suggestionsOf(p, s).length > 0 ? { type: 'move', by: -1 } : null),
    // Home/End act on the list only when a row is highlighted; else caret keys.
    Home: (s): ISAction | null => (s.open && s.active >= 0 ? { type: 'edge', to: 'first' } : null),
    End: (s): ISAction | null => (s.open && s.active >= 0 ? { type: 'edge', to: 'last' } : null),
    // Enter picks the highlighted row; with none it submits the query.
    Enter: (s): ISAction | null => (s.open && s.active >= 0 ? { type: 'activate' } : { type: 'enter' }),
  },
  attrs(s, p, env) {
    const f = fieldAttrs(s, p, env, controlAttrs('input-search'));
    const opts = suggestionsOf(p, s);
    const activeId = s.open && s.active >= 0 && opts[s.active] ? `${env.baseId}-opt-${s.active}` : undefined;
    return {
      ...f,
      control: {
        ...f.control,
        placeholder: p.placeholder ?? env.t('placeholder'),
        // The searchbox owns its listbox as a combobox with activedescendant.
        role: 'combobox',
        'aria-expanded': s.open ? 'true' : 'false',
        'aria-controls': `${env.baseId}-listbox`,
        'aria-activedescendant': activeId,
        'aria-autocomplete': 'list',
      },
      icon: { 'aria-hidden': 'true' },
      listbox: { id: `${env.baseId}-listbox`, role: 'listbox', 'aria-label': p.label ?? env.t('placeholder') },
      ...(s.text === '' ? {} : { trigger: { 'aria-label': env.t('clear'), type: 'button', disabled: p.disabled ? true : undefined } }),
    };
  },
  persistKeys: () => [],
};

/**
 * Build the attributes for the option row at an index.
 *
 * @param s - Current search state.
 * @param p - Search props.
 * @param env - Core environment with base id and translator.
 * @param index - Row index.
 * @returns The row attributes.
 */
export function optionAttrs(s: ISState, p: ISProps, env: Env, index: number): Attrs {
  const o = suggestionsOf(p, s)[index];
  if (!o) return {};
  return {
    id: `${env.baseId}-opt-${index}`,
    role: 'option',
    'aria-selected': index === s.active ? 'true' : 'false',
    'aria-disabled': o.disabled ? 'true' : undefined,
    'data-active': index === s.active ? 'true' : undefined,
  };
}
