/**
 * Extra Accordion stories for multi-open sections and per-section disabled state.
 */
import { Accordion } from './Accordion';
import { SECTIONS, moreArgs } from './Accordion.fixtures';
import { plays } from './Accordion.plays';

const meta = {
  title: 'Navigation/Accordion',
  component: Accordion,
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
};
export default meta;

/** `multi`: two sections open at once, and opening a third leaves them both open. */
export const Multi = {
  args: { children: SECTIONS, ...moreArgs.multi },
  play: plays.Multi,
};

/** A per-section `disabled`: that section refuses activation while its enabled siblings still toggle. */
export const SectionDisabled = {
  args: { children: moreArgs.sectionDisabled.children },
  play: plays.SectionDisabled,
};
