// The lockup family: the mark at sizes `xl` cannot reach, the one-ink cuts, and the tagline lockup.
//
// The component rung tops out at 48px (`--component-logo-size-xl`), and a login hero has nowhere to go.
// The three large bands below are the raster art at those heights; the rungs themselves are a contract
// change (see the report) and are NOT applied here.
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Asset, Frame, assertNatural } from './Frame';
import large240Light from './lockups/large-240-light.png';
import large240Dark from './lockups/large-240-dark.png';
import large320Light from './lockups/large-320-light.png';
import large320Dark from './lockups/large-320-dark.png';
import large480Light from './lockups/large-480-light.png';
import large480Dark from './lockups/large-480-dark.png';
import monoBlack from './lockups/mono-black.png';
import monoWhite from './lockups/mono-white.png';
import monoMarkBlack from './lockups/mark-mono-black.svg';
import monoMarkWhite from './lockups/mark-mono-white.svg';
import taglineLight from './lockups/tagline-light.svg';
import taglineDark from './lockups/tagline-dark.svg';

const meta = { title: 'Foundations/Lockups', parameters: { layout: 'padded' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const LARGE = {
  'large-240-light.png': [960, 240],
  'large-240-dark.png': [960, 240],
  'large-320-light.png': [1280, 320],
  'large-320-dark.png': [1280, 320],
  'large-480-light.png': [1920, 480],
  'large-480-dark.png': [1920, 480],
} as Record<string, [number, number]>;

/**
 * The large bands, at 240 / 320 / 480 px of mark height -- the rungs a login hero, a section opener or a
 * deck slide needs. The canvas is a fixed 4:1 band, so the shipped size is a number a caller can write
 * down. Each is drawn on the surface its ink was cut for.
 */
export const Large: Story = {
  render: () => (
    <div className="flex w-full max-w-full min-w-0 flex-col items-start gap-10">
      {[
        ['large-240', large240Light, large240Dark, 240],
        ['large-320', large320Light, large320Dark, 320],
        ['large-480', large480Light, large480Dark, 480],
      ].map(([name, light, dark, h]) => (
        <div key={name as string} className="flex w-full max-w-full min-w-0 flex-col items-start gap-4">
          <Frame name={`${name}-light.png`} w={(h as number) * 4} h={h as number} ground="checker" used="Light ink, on the light ground it is cut for.">
            <Asset src={light as string} name={`${name}-light.png`} w={(h as number) * 4} h={h as number} />
          </Frame>
          <Frame name={`${name}-dark.png`} w={(h as number) * 4} h={h as number} ground="press" used="Dark ink, on the dark ground it is cut for.">
            <Asset src={dark as string} name={`${name}-dark.png`} w={(h as number) * 4} h={h as number} />
          </Frame>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await assertNatural(canvasElement, LARGE);
  },
};

/**
 * The one-ink pair, for print, stamps and single-colour press. These use the supplied mark's geometry
 * with its gradient ink swapped for one colour, so the shape is identical to `assets/mark.svg`; nothing
 * was traced or redrawn. `mono-white` is shown on the inverse surface because that is the only ground it exists for.
 */
export const OneInk: Story = {
  render: () => (
    <div className="flex w-full max-w-full min-w-0 flex-col items-start gap-8">
      <Frame name="mono-black.png" w={760} h={260} ground="checker" used="Single-colour black lockup; transparent ground.">
        <Asset src={monoBlack} name="mono-black.png" w={760} h={260} />
      </Frame>
      <Frame name="mono-white.png" w={760} h={260} ground="press" used="Single-colour white lockup; knocked out of a dark press.">
        <Asset src={monoWhite} name="mono-white.png" w={760} h={260} />
      </Frame>
      <div className="flex w-full max-w-full min-w-0 items-start gap-8">
        <Frame name="mark-mono-black.svg" w={512} h={512} ground="paper" used="The mono mark alone, vector, black.">
          <Asset src={monoMarkBlack} name="mark-mono-black.svg" w={512} h={512} />
        </Frame>
        <Frame name="mark-mono-white.svg" w={512} h={512} ground="press" used="The mono mark alone, vector, white.">
          <Asset src={monoMarkWhite} name="mark-mono-white.svg" w={512} h={512} />
        </Frame>
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await assertNatural(canvasElement, {
      'mono-black.png': [760, 260],
      'mono-white.png': [760, 260],
      'mark-mono-black.svg': [512, 512],
      'mark-mono-white.svg': [512, 512],
    });
  },
};

/**
 * The tagline lockup: the mark, the wordmark, and the descriptor line under it -- what a letterhead and a
 * deck title slide carry. Vector, so it scales to any press; the descriptor sits two type steps down from
 * the wordmark and is the one string the contract would need a message key for (see the report).
 */
export const Tagline: Story = {
  render: () => (
    <div className="flex w-full max-w-full min-w-0 flex-col items-start gap-8">
      <Frame name="tagline-light.svg" w={960} h={260} ground="paper" used="Letterheads, decks, invoice headers — light press.">
        <Asset src={taglineLight} name="tagline-light.svg" w={960} h={260} />
      </Frame>
      <Frame name="tagline-dark.svg" w={960} h={260} ground="press" used="Letterheads, decks, invoice headers — dark press.">
        <Asset src={taglineDark} name="tagline-dark.svg" w={960} h={260} />
      </Frame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await assertNatural(canvasElement, { 'tagline-light.svg': [960, 260], 'tagline-dark.svg': [960, 260] });
  },
};
