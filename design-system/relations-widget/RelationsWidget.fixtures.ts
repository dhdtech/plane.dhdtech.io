/** Story data for RelationsWidget. */
export const RELATIONS = [
  { id: 'r1', type: 'blocks', targetId: 't1', identifier: 'PLANE-20', label: 'Billing migration' },
  { id: 'r2', type: 'relates', targetId: 't2', identifier: 'PLANE-21', label: 'Invoice export' },
];

export const SEARCH_RESULTS = [
  { id: 't3', type: 'relates', targetId: 't3', identifier: 'PLANE-22', label: 'Payment retries' },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { relations: RELATIONS, searchResults: SEARCH_RESULTS, searchQuery: '', defaultType: 'blocks' },
  loading: { loading: true },
  error: { error: 'Could not load relations.' },
  empty: { relations: [], searchResults: [] },
  searching: { searchLoading: true },
  'no-results': { searchQuery: 'zzz-no-match', searchResults: [] },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
export const variantFrames: Array<Record<string, unknown>> = [{ defaultType: 'blocked' }, { defaultType: 'relates' }];
