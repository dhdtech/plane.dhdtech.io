/**
 * More CommentThread stories: the order="desc" record and the mention picker interaction.
 */
import { CommentThread } from '../index';
import { stateArgs } from './CommentThread.fixtures';
import { plays } from './CommentThread.plays';

const meta = {
  title: 'Collaboration/CommentThread',
  component: CommentThread,
  parameters: { layout: 'padded' },
};
export default meta;

/** `order="desc"`: the composer moves above the list, the newest entry renders first, and the saving
 *  skeleton takes the position the new entry will occupy -- the top. */
export const Descending = {
  args: { ...stateArgs.default, ...stateArgs['desc'], saving: true },
  play: plays.Descending,
};

/** The mention picker: typing `@` opens the named listbox, the arrow keys move the active option, Enter
 *  inserts the name, and Escape closes the panel and returns the focus to the field. */
export const MentionPicker = {
  args: { ...stateArgs.default },
  play: plays.MentionPicker,
};
