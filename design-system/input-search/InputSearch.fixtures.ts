/** Story data for InputSearch, filled by the model and read by generated stories. */
/** Every query the component submitted, in order. */
export const searched: string[] = [];
/**
 * Record one submitted search query.
 *
 * @param value - Submitted query text.
 * @returns Nothing; appends to the recorded list.
 */
const record = (value: string) => { searched.push(value); };

/** The page's own suggestions for the typed query -- never a client-side filter of an option list. */
const SUGGESTIONS = [
  { value: 'fix-login-redirect', label: 'Fix login redirect' },
  { value: 'add-dark-mode-toggle', label: 'Add dark mode toggle' },
  { value: 'pl-142-onboarding', label: 'PLANE-142 — Onboarding (ação)' },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  // A value is what the clear trigger appears for, so the resting frame carries one.
  default: { label: 'Search work items', value: 'login', placeholder: 'Find a work item', results: SUGGESTIONS, onSearch: record },
  // A null placeholder is the frame that renders the message catalogue's own default.
  disabled: { label: 'Search work items', value: 'login', placeholder: null, disabled: true, onSearch: record },
  invalid: { label: 'Search work items', value: '', required: true, helper: 'Type a query first.', onSearch: record },
  error: { label: 'Search work items', value: 'login', error: 'Search is unavailable right now', onSearch: record },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

// `results` is not a string prop, so each kind carries its own suggestion list.
export const stressArgs: Record<string, Record<string, unknown>> = {
  results: {
    'long-text': [{ value: 'a-very-long-suggestion-value', label: 'A suggestion whose label is long enough to be cut by a phone-width field and must keep its full text' }],
    emoji: [{ value: 'launch', label: 'Launch 🚀 the migration' }],
    diacritics: [{ value: 'acao', label: 'Ação — relatório çedilha' }],
    rtl: [{ value: 'search-ar', label: 'البحث في السجلات' }],
  },
};
