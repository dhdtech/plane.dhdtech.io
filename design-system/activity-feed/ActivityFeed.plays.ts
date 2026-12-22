/** Play definitions for ActivityFeed. */
import { makeWorkItemPlays } from '../core/work-item/plays';

export const plays = makeWorkItemPlays('activity-feed', [
  'loading', 'error', 'partial', 'empty', 'cleared', 'no-results', 'sorted-asc', 'sorted-desc', 'inbox',
]);
