import type { Meta, StoryObj } from '@storybook/react-vite';
import { AnimatedBackgroundOrigami } from './AnimatedBackgroundOrigami';
import { Fullscreen, SizePreview, backgroundArgs, backgroundControls, provesSvg, motionPreference } from './AnimatedBackgroundSvg.preview';
import { stateArgs } from './AnimatedBackgroundOrigami.fixtures';

const meta = {
  title: 'Surfaces/AnimatedBackgroundOrigami',
  component: AnimatedBackgroundOrigami,
  tags: ['autodocs'],
  args: backgroundArgs,
  argTypes: backgroundControls,
  parameters: { layout: 'fullscreen', ds: { id: 'animated-background-origami' }, docs: { description: { component: 'Folded geometric shapes gently turn through layered planes. Parent controls width and height; the SVG redraws at that exact size. Set color or colors (palette takes precedence), and opacity to fade artwork without fading content. CSS variables are accepted. Motion pauses offscreen and in hidden tabs; reduced-motion users see a complete still. For a viewport use a parent with height: 100svh.' } } },
} satisfies Meta<typeof AnimatedBackgroundOrigami>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { render: (args) => <Fullscreen component={AnimatedBackgroundOrigami} args={args}/>, play: provesSvg };
export const Mobile: Story = { render: (args) => <SizePreview component={AnimatedBackgroundOrigami} args={args} width={320} height={568}/>, play: provesSvg };
export const Desktop: Story = { render: (args) => <SizePreview component={AnimatedBackgroundOrigami} args={args} width={1440} height={900}/>, play: provesSvg };
export const Ultrawide: Story = { render: (args) => <SizePreview component={AnimatedBackgroundOrigami} args={args} width={3440} height={1440}/>, play: provesSvg };
export const SuperUltrawide: Story = { render: (args) => <SizePreview component={AnimatedBackgroundOrigami} args={args} width={5120} height={1440}/>, play: provesSvg };
export const Palette: Story = { args: { colors: ['var(--color-artwork-1)', 'var(--color-artwork-2)', 'var(--color-artwork-3)'], opacity: .65 }, render: (args) => <SizePreview component={AnimatedBackgroundOrigami} args={args} width={1440} height={900}/>, play: provesSvg };
export const Paused: Story = { args: { ...stateArgs.paused }, beforeEach: () => motionPreference(false), render: (args) => <Fullscreen component={AnimatedBackgroundOrigami} args={args}/>, play: (ctx) => provesSvg(ctx, 'paused') };
export const ReducedMotion: Story = { args: { ...stateArgs.default }, beforeEach: () => motionPreference(true), render: (args) => <Fullscreen component={AnimatedBackgroundOrigami} args={args}/>, play: (ctx) => provesSvg(ctx, 'static-frame') };
