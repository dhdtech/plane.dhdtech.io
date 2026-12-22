/** Extra LocaleSwitcher stories for the footer variant and locale stress lists. */
import { LocaleSwitcher } from '../index';
import { stressArgs } from './LocaleSwitcher.fixtures';
import { plays } from './LocaleSwitcher.plays';

const meta = {
  title: 'Buttons & Actions/LocaleSwitcher',
  component: LocaleSwitcher,
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
};
export default meta;

/** `variant="footer"`: the list anchored below the trigger -- the variant that never locks body scroll. */
export const Footer = { args: { variant: 'footer' }, play: plays.Footer };

/** Stress `locales`: the empty list renders no item (§83 behaviour 3). */
export const StressEmpty = { args: { ...stressArgs.empty }, play: plays.StressEmpty };

/** Stress `locales`: a single-locale list renders exactly one item. */
export const StressOne = { args: { ...stressArgs.one }, play: plays.StressOne };

/** Stress `locales`: the many-locale list renders one item per locale. */
export const StressMany = { args: { ...stressArgs.many }, play: plays.StressMany };
