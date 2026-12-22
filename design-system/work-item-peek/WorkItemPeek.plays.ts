/** Play definitions for WorkItemPeek. */
import { makeWorkItemPlays } from '../core/work-item/plays';

export const plays = makeWorkItemPlays('work-item-peek', ['open', 'loading', 'error', 'read-only', 'archived', 'active']);
