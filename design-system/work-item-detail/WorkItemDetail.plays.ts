/** Play definitions for WorkItemDetail. */
import { makeWorkItemPlays } from '../core/work-item/plays';

export const plays = makeWorkItemPlays('work-item-detail', ['archived', 'read-only', 'loading', 'error', 'collapsed']);
