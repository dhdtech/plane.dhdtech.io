/** Play definitions for ReactionBar. */
import { makeWorkItemPlays } from '../core/work-item/plays';

export const plays = makeWorkItemPlays('reaction-bar', [
  'selected', 'disabled', 'optimistic', 'active', 'loading', 'error', 'public', 'read-only',
]);
