/**
 * Extra Panel stories for variant and padding frames the generated file does not cover.
 *
 * Covers elevated and glass variants plus the none, sm and lg padding steps.
 */
import { Panel } from './Panel';
import { stateArgs, optionalArgs } from './Panel.fixtures';

const meta = {
  title: 'Data Display/Panel',
  component: Panel,
  tags: ['!autodocs'],
  parameters: { layout: 'padded', ds: { id: 'panel' } },
};
export default meta;

/** The three declared variants. `bordered` is the generated Default's own frame; the other two are the
 *  surfaces no story rendered -- `glass` being the one that mixes the translucent surface with a blur. */
export const Bordered = { args: { ...stateArgs.default, ...optionalArgs.variant.without } };
export const Elevated = { args: { ...stateArgs.default, variant: 'elevated' } };
export const Glass = { args: { ...stateArgs.default, ...optionalArgs.variant.with } };

/** Every step of the ONE padding map, so each entry is a rendered frame and not a claim. */
export const PaddingNone = { args: { ...stateArgs.default, padding: 'none' } };
export const PaddingSm = { args: { ...stateArgs.default, padding: 'sm' } };
export const PaddingMd = { args: { ...stateArgs.default, ...optionalArgs.padding.without } };
export const PaddingLg = { args: { ...stateArgs.default, ...optionalArgs.padding.with } };

/** The two optional frames the fixtures already declare: no title (and no region role) and no footer. */
export const Untitled = { args: { ...stateArgs.default, ...optionalArgs.title.without } };
export const NoFooter = { args: { ...stateArgs.default, ...optionalArgs.footer.without } };
