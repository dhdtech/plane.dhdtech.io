import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { AnimatedBackgroundGrid } from './AnimatedBackgroundGrid';
import { Fullscreen, SizePreview, backgroundArgs, backgroundControls, provesSvg, motionPreference } from './AnimatedBackgroundSvg.preview';
import { stateArgs } from './AnimatedBackgroundGrid.fixtures';

const meta = {
  title: 'Surfaces/AnimatedBackgroundGrid',
  component: AnimatedBackgroundGrid,
  tags: ['autodocs'],
  args: backgroundArgs,
  argTypes: backgroundControls,
  parameters: { layout: 'fullscreen', ds: { id: 'animated-background-grid' }, docs: { description: { component: 'A perspective wireframe plane recedes into a distant horizon. Parent controls width and height; the SVG redraws at that exact size. Set color or colors (palette takes precedence), and opacity to fade artwork without fading content. CSS variables are accepted. Motion pauses offscreen and in hidden tabs; reduced-motion users see a complete still. For a viewport use a parent with height: 100svh.' } } },
} satisfies Meta<typeof AnimatedBackgroundGrid>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { render: (args) => <Fullscreen component={AnimatedBackgroundGrid} args={args}/>, play: provesSvg };
export const Mobile: Story = { render: (args) => <SizePreview component={AnimatedBackgroundGrid} args={args} width={320} height={568}/>, play: provesSvg };
export const Desktop: Story = { render: (args) => <SizePreview component={AnimatedBackgroundGrid} args={args} width={1440} height={900}/>, play: provesSvg };
export const Ultrawide: Story = { render: (args) => <SizePreview component={AnimatedBackgroundGrid} args={args} width={3440} height={1440}/>, play: provesSvg };
export const SuperUltrawide: Story = { render: (args) => <SizePreview component={AnimatedBackgroundGrid} args={args} width={5120} height={1440}/>, play: provesSvg };
export const Palette: Story = { args: { colors: ['var(--color-artwork-1)', 'var(--color-artwork-2)', 'var(--color-artwork-3)'], opacity: .65 }, render: (args) => <SizePreview component={AnimatedBackgroundGrid} args={args} width={1440} height={900}/>, play: provesSvg };
export const Paused: Story = { args: { ...stateArgs.paused }, beforeEach: () => motionPreference(false), render: (args) => <Fullscreen component={AnimatedBackgroundGrid} args={args}/>, play: (ctx) => provesSvg(ctx, 'paused') };
export const ReducedMotion: Story = { args: { ...stateArgs.default }, beforeEach: () => motionPreference(true), render: (args) => <Fullscreen component={AnimatedBackgroundGrid} args={args}/>, play: (ctx) => provesSvg(ctx, 'static-frame') };
export const Content: Story = {
  args: { ...stateArgs.default, opacity: .3, children: 'Foreground content' },
  render: (args) => <Fullscreen component={AnimatedBackgroundGrid} args={args}/>,
  play: async ({ canvasElement }) => {
    await provesSvg({ canvasElement });
    const root = canvasElement.querySelector('[data-ui^="animated-background-"]');
    await expect(root).not.toBeNull();
    if (!root) return;
    const content = root.querySelector('[data-part="content"]');
    const effect = root.querySelector('[data-part="effect"]');
    await expect(content).not.toBeNull();
    await expect(effect).not.toBeNull();
    if (!content || !effect) return;
    await expect(content.textContent).toContain('Foreground content');
    await expect(getComputedStyle(content).opacity, 'artwork opacity never reaches the content slot').toBe('1');
    await expect(Number(getComputedStyle(effect).opacity), 'the effect layer is the faded one').toBeLessThan(1);
    await expect(getComputedStyle(content).zIndex, 'content stacks above the effect').not.toBe(getComputedStyle(effect).zIndex);
  },
};
