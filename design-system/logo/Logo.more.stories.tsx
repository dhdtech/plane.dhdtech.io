// The frames the generated stories cannot carry: the size vocabulary, the tone cut and the fallback chain --
// none of which a prop of the resting frame exercises. Same title as the generated file, no autodocs tag.
//
// One page, every form at every height and every tone, so a reader sees the whole vocabulary at once -- and a
// headless probe can read all of it from one frame. The theme is not a prop: flipping `data-theme` on <html>
// is what makes `tone="auto"` re-resolve its asset, which is exactly what the `Tones` play sweeps.
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Logo, type LogoSize, type LogoTone, type LogoVariant } from './Logo';
import { LogoAssetsContext } from './assets';
import { plays } from './Logo.plays';
import { toneArgs } from './Logo.fixtures';

const VARIANTS: LogoVariant[] = ['full', 'mark', 'wordmark'];
const SIZES: LogoSize[] = ['xs', 'sm', 'md', 'lg', 'xl'];
const TONES = Object.keys(toneArgs) as LogoTone[];
const NAME = 'My Demo App';

const meta = {
  title: 'Foundations/Logo',
  component: Logo,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Logo>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every form at every height, in the row of the form it belongs to. */
export const Sizes: Story = {
  args: { alt: NAME },
  render: ({ alt }) => (
    <div style={{ display: 'grid', gap: 'var(--space-6)' }}>
      {VARIANTS.map((variant) => (
        <div key={variant} data-row={variant} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-6)' }}>
          {SIZES.map((size) => (
            <Logo key={size} variant={variant} size={size} alt={alt} />
          ))}
        </div>
      ))}
    </div>
  ),
};

/** Every form at every tone: the cut the run labelled for each surface, side by side. */
export const Tones: Story = {
  args: { alt: NAME },
  render: ({ alt }) => (
    <div style={{ display: 'grid', gap: 'var(--space-6)' }}>
      {VARIANTS.map((variant) => (
        <div key={variant} data-row={variant} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-6)' }}>
          {TONES.map((tone) => (
            <Logo key={tone} variant={variant} tone={tone} alt={alt} />
          ))}
        </div>
      ))}
    </div>
  ),
  play: plays.Tones,
};

/** The chain: with no asset for any form the name alone renders -- no image, no placeholder, no empty box. */
export const FallbackChain: Story = {
  args: { alt: NAME },
  render: ({ alt }) => (
    <LogoAssetsContext.Provider value={{}}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-6)' }}>
        {VARIANTS.map((variant) => (
          <Logo key={variant} variant={variant} alt={alt} />
        ))}
      </div>
    </LogoAssetsContext.Provider>
  ),
  play: plays.Fallback,
};
