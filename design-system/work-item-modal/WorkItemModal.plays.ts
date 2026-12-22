/** Play definitions for WorkItemModal. */
import { makeWorkItemPlays } from '../core/work-item/plays';

export const plays = makeWorkItemPlays('work-item-modal', ['open', 'loading', 'error', 'saving', 'draft', 'offline']);
