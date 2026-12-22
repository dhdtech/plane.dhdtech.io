/** Play definitions for AttachmentsWidget. */
import { makeWorkItemPlays } from '../core/work-item/plays';

export const plays = makeWorkItemPlays('attachments-widget', ['loading', 'error', 'empty', 'drop-target', 'rejected']);
