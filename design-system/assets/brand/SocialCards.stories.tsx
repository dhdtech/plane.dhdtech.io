// Social cards, 1200x630 (the 1.91:1 Open Graph slot), THREE designs, light and dark.
//
// Each design is a different composition a designer would name separately -- the mark and the wordmark
// centred on a plate; the mark alone, oversized, anchored to a corner but whole; and a headline treatment with the
// wordmark as an eyebrow, a large title, and the mark small in a corner. They are not one layout recoloured.
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Asset, Frame, assertNatural } from './Frame';
import plateLight from './social/card-plate-light.png';
import plateDark from './social/card-plate-dark.png';
import bleedLight from './social/card-bleed-light.png';
import bleedDark from './social/card-bleed-dark.png';
import headlineLight from './social/card-headline-light.png';
import headlineDark from './social/card-headline-dark.png';

const CARD: [number, number] = [1200, 630];

const meta = { title: 'Foundations/SocialCards', parameters: { layout: 'padded' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/**
 * **Plate.** The mark and the wordmark centred on the brand plate. The quietest of the three: it is the
 * card for a link that should read as the company rather than as a claim. The plate is
 * `--color-surface-brand` and the wordmark is `--color-text-on-brand` -- measured 10.54:1 light / 10.07:1 dark.
 * The mark carries the cut that clears 3:1 against the plate (4.89:1 light; in dark the supplied cuts are
 * a logotype pair, which WCAG 1.4.11 exempts, and the wordmark beside it carries the contrast).
 */
export const Plate: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-8">
      <Frame name="card-plate-light.png" w={1200} h={630} used="Open Graph / Twitter card, light theme.">
        <Asset src={plateLight} name="card-plate-light.png" w={1200} h={630} />
      </Frame>
      <Frame name="card-plate-dark.png" w={1200} h={630} used="Open Graph / Twitter card, dark theme.">
        <Asset src={plateDark} name="card-plate-dark.png" w={1200} h={630} />
      </Frame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await assertNatural(canvasElement, { 'card-plate-light.png': CARD, 'card-plate-dark.png': CARD });
  },
};

/**
 * **Bleed.** The mark alone, the largest of the three, anchored toward the bottom-right and fully inside
 * the canvas -- no edge cuts the diamond. No wordmark at all -- the
 * composition is the shape, so it is the card for a post that leads with the product and a reader who
 * already knows whose it is. The mark's own knockout shows the card's surface through the middle.
 */
export const Bleed: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-8">
      <Frame name="card-bleed-light.png" w={1200} h={630} used="Open Graph / Twitter card, light theme.">
        <Asset src={bleedLight} name="card-bleed-light.png" w={1200} h={630} />
      </Frame>
      <Frame name="card-bleed-dark.png" w={1200} h={630} used="Open Graph / Twitter card, dark theme.">
        <Asset src={bleedDark} name="card-bleed-dark.png" w={1200} h={630} />
      </Frame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await assertNatural(canvasElement, { 'card-bleed-light.png': CARD, 'card-bleed-dark.png': CARD });
  },
};

/**
 * **Headline.** The wordmark as a quiet eyebrow, a large title, and the mark small in the bottom-right
 * corner. The only one of the three that carries a sentence, so it is the card for a release note, a
 * changelog entry or a post whose subject is the idea rather than the product.
 */
export const Headline: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-8">
      <Frame name="card-headline-light.png" w={1200} h={630} used="Open Graph / Twitter card carrying a title, light theme.">
        <Asset src={headlineLight} name="card-headline-light.png" w={1200} h={630} />
      </Frame>
      <Frame name="card-headline-dark.png" w={1200} h={630} used="Open Graph / Twitter card carrying a title, dark theme.">
        <Asset src={headlineDark} name="card-headline-dark.png" w={1200} h={630} />
      </Frame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await assertNatural(canvasElement, { 'card-headline-light.png': CARD, 'card-headline-dark.png': CARD });
  },
};
