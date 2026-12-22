import type { Meta, StoryObj } from '@storybook/react-vite';
import { AnimatedBackgroundCollection } from './AnimatedBackgroundCollection';
import { AnimatedBackgroundAurora } from './AnimatedBackgroundAurora';
import { Button, InputEmail, SocialLoginGroup } from '../index';
import { backgroundArgs, backgroundControls, provesSvg } from './AnimatedBackgroundSvg.preview';

const meta = {
  title: 'Surfaces/AnimatedBackgrounds',
  component: AnimatedBackgroundCollection,
  tags: ['autodocs'],
  args: backgroundArgs,
  argTypes: backgroundControls,
  parameters: { layout: 'fullscreen', docs: { description: { component: 'Twenty named native SVG components. Palette and opacity controls apply across the collection. Every study runs like a screensaver by default; each one pauses on request, honours reduced motion and stops offscreen.' } } },
} satisfies Meta<typeof AnimatedBackgroundCollection>;
export default meta;
type Story = StoryObj<typeof meta>;
export const SvgCollection: Story = { name: '20 SVG backgrounds' };

/** The real usage the collection exists for: a scene full-bleed behind a login card. Every element is an
 *  existing library component or a contract token -- no bespoke control, no literal colour. */
export const SignIn: Story = {
  name: 'Sign-in screen over Aurora',
  parameters: { layout: 'fullscreen', docs: { description: { story: 'Aurora fills the viewport while a form card and the social login group sit on the scrim, the composition a login route renders.' } } },
  render: () => (
    <div style={{ width: '100%', height: '100svh' }}>
      <AnimatedBackgroundAurora>
        <div style={{ minHeight: '100%', display: 'grid', placeItems: 'center', padding: 'var(--space-5)' }}>
          <form
            onSubmit={(event) => event.preventDefault()}
            style={{
              width: 'min(400px, 100%)',
              display: 'grid',
              gap: 'var(--space-4)',
              padding: 'var(--space-6)',
              borderRadius: 'var(--radius-lg)',
              background: 'var(--color-surface-overlay)',
              boxShadow: 'var(--shadow-lg)',
              color: 'var(--color-text-body)',
            }}
          >
            <header style={{ display: 'grid', gap: 'var(--space-2)' }}>
              <h1 style={{ margin: 0, fontSize: 24, lineHeight: 1.2, color: 'var(--color-text-heading)' }}>Welcome back</h1>
              <p style={{ margin: 0, fontSize: 14, color: 'var(--color-text-muted)' }}>Sign in to continue to your workspace.</p>
            </header>
            <InputEmail label="Work email" autoComplete="email" required />
            <Button type="submit" block>Continue</Button>
            <SocialLoginGroup providers={[{ id: 'google' }, { id: 'microsoft' }, { id: 'apple' }]} label="Or continue with" />
          </form>
        </div>
      </AnimatedBackgroundAurora>
    </div>
  ),
  play: provesSvg,
};
