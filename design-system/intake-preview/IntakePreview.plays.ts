/** Play definitions for IntakePreview. */
import { makeWorkItemPlays } from '../core/work-item/plays';

export const plays = makeWorkItemPlays('intake-preview', [
  'pending', 'accepted', 'declined', 'snoozed', 'loading', 'error', 'embed',
]);
