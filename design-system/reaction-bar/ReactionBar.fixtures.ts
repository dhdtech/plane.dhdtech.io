/** Story data for ReactionBar. */
export const REACTIONS = [
  { emoji: '👍', count: 3, selected: true },
  { emoji: '❤️', count: 1 },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { reactions: REACTIONS, votes: 5, voted: false, subscription: 'active', publicSpace: false },
  selected: { reactions: [{ emoji: '👍', count: 4, selected: true }] },
  disabled: { disabled: true },
  optimistic: { reactions: [{ emoji: '👍', count: 5, selected: true, optimistic: true }] },
  active: { subscription: 'active', voted: true },
  loading: { subscription: 'loading' },
  error: { error: 'Could not update reaction. Try again.' },
  public: { publicSpace: true },
  'read-only': { readOnly: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
