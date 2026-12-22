/**
 * The record lifecycle's own vocabulary: one glyph, one word and one token per state (§42's table).
 *
 * It lives in `_shared` because TWO components state the same lifecycle -- §42's identity bar and §43's
 * workflow control -- and a second copy of the table is a second answer to "what colour is `pending`".
 * A component that states the lifecycle imports these; it never re-declares them.
 */

/** §42: glyph, word and `color.state.<state>` -- the colour is the third signal, never the first. */
export const LIFECYCLE_GLYPH: Record<string, string> = {
  draft: 'edit',
  pending: 'clock',
  approved: 'circle-check',
  rejected: 'circle-x',
  escalated: 'arrow-up',
  'on-hold': 'pause',
  resolved: 'circle-check',
  'at-risk': 'triangle-alert',
  overdue: 'bell',
};

/** A state the pack has no word for takes the neutral circle: honest, where a clock would be a lie about a
 *  state nobody declared. */
export const LIFECYCLE_GLYPH_NEUTRAL = 'circle';

/** `color.state.*` by name; the token, never a literal. */
export const LIFECYCLE_TOKEN: Record<string, string> = {
  draft: 'state-draft',
  pending: 'state-pending',
  approved: 'state-approved',
  rejected: 'state-rejected',
  escalated: 'state-escalated',
  'on-hold': 'state-on-hold',
  resolved: 'state-resolved',
  'at-risk': 'state-at-risk',
  overdue: 'state-overdue',
};

/**
 * The state's own word: the page's value, cased. The vocabulary declares no copy of its own here.
 * @param state - Lifecycle state key.
 * @returns The state rendered as a capitalized word.
 */
export const lifecycleWord = (state: string): string => {
  const s = state.replace(/[-_]+/g, ' ').trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
};

/**
 * The glyph the pack draws for a lifecycle state, neutrally circled when the pack has no word for it.
 * @param state - Lifecycle state key.
 * @returns Icon name for the state.
 */
export const lifecycleGlyph = (state: string): string => LIFECYCLE_GLYPH[state] ?? LIFECYCLE_GLYPH_NEUTRAL;

/**
 * The ink a lifecycle state reads in: its own token, or the muted ink for a state nobody declared.
 * @param state - Lifecycle state key.
 * @returns CSS colour token for the state.
 */
export const lifecycleInk = (state: string): string =>
  LIFECYCLE_TOKEN[state] ? `var(--color-${LIFECYCLE_TOKEN[state]})` : 'var(--color-text-muted)';
