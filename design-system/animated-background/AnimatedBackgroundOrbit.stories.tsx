import type { Meta, StoryObj } from '@storybook/react-vite';
import { AnimatedBackgroundOrbit } from './AnimatedBackgroundOrbit';
import { Fullscreen, SizePreview, backgroundArgs, backgroundControls, provesSvg, motionPreference } from './AnimatedBackgroundSvg.preview';
import { stateArgs } from './AnimatedBackgroundOrbit.fixtures';

const meta = {
  title: 'Surfaces/AnimatedBackgroundOrbit',
  component: AnimatedBackgroundOrbit,
  tags: ['autodocs'],
  args: backgroundArgs,
  argTypes: backgroundControls,
  parameters: { layout: 'fullscreen', ds: { id: 'animated-background-orbit' }, docs: { description: { component: 'Orbital rings and satellites form a repeated geometric field. Parent controls width and height; the SVG redraws at that exact size. Set color or colors (palette takes precedence), and opacity to fade artwork without fading content. CSS variables are accepted. Motion pauses offscreen and in hidden tabs; reduced-motion users see a complete still. For a viewport use a parent with height: 100svh.' } } },
} satisfies Meta<typeof AnimatedBackgroundOrbit>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { render: (args) => <Fullscreen component={AnimatedBackgroundOrbit} args={args}/>, play: provesSvg };
export const Mobile: Story = { render: (args) => <SizePreview component={AnimatedBackgroundOrbit} args={args} width={320} height={568}/>, play: provesSvg };
export const Desktop: Story = { render: (args) => <SizePreview component={AnimatedBackgroundOrbit} args={args} width={1440} height={900}/>, play: provesSvg };
export const Ultrawide: Story = { render: (args) => <SizePreview component={AnimatedBackgroundOrbit} args={args} width={3440} height={1440}/>, play: provesSvg };
export const SuperUltrawide: Story = { render: (args) => <SizePreview component={AnimatedBackgroundOrbit} args={args} width={5120} height={1440}/>, play: provesSvg };
export const Palette: Story = { args: { colors: ['var(--color-artwork-1)', 'var(--color-artwork-2)', 'var(--color-artwork-3)'], opacity: .65 }, render: (args) => <SizePreview component={AnimatedBackgroundOrbit} args={args} width={1440} height={900}/>, play: provesSvg };
export const SingleColor: Story = { args: { color: 'var(--color-artwork-1)', opacity: .8 }, render: (args) => <SizePreview component={AnimatedBackgroundOrbit} args={args} width={1440} height={900}/>, play: provesSvg };
export const Paused: Story = { args: { ...stateArgs.paused }, beforeEach: () => motionPreference(false), render: (args) => <Fullscreen component={AnimatedBackgroundOrbit} args={args}/>, play: (ctx) => provesSvg(ctx, 'paused') };
export const ReducedMotion: Story = { args: { ...stateArgs.default }, beforeEach: () => motionPreference(true), render: (args) => <Fullscreen component={AnimatedBackgroundOrbit} args={args}/>, play: (ctx) => provesSvg(ctx, 'static-frame') };
export const WithContent: Story = { render: (args) => <div style={{ width: '100%', height: '100svh' }}><AnimatedBackgroundOrbit {...args}><div style={{ padding: 'var(--space-6, 32px)', color: 'var(--color-text-body)' }}><h1 style={{ margin: 0 }}>Readable over the artwork</h1><p>Body copy and controls sit on the scrim, so the slot clears its contrast pair in light and dark.</p><input aria-label="Sample input" placeholder="Type here" style={{ padding: 'var(--space-2, 8px) var(--space-3, 12px)', borderRadius: 'var(--radius-md, 14px)', background: 'var(--color-surface-raised)', color: 'var(--color-text-body)' }} /></div></AnimatedBackgroundOrbit></div>, play: provesSvg };
