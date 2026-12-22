/**
 * FabButton frames the generated stories cannot carry: the circular icon-only
 * FAB and the four fixed corner anchors. Same title as the generated file,
 * no autodocs tag.
 */
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import { Plus } from 'lucide-react';
import { FabButton } from './FabButton';
import { ACTIONS, LABEL } from './FabButton.fixtures';

const glyph = <Plus />;

const meta = {
  title: 'Buttons & Actions/FabButton',
  component: FabButton,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof FabButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Find the FAB root element inside the canvas.
 *
 * @param c - Canvas element.
 * @returns Root button element.
 */
const rootOf = (c: HTMLElement) => c.querySelector('[data-part="root"]') as HTMLButtonElement;
/**
 * Resolve the window owning the canvas document.
 *
 * @param c - Canvas element.
 * @returns Owning window.
 */
const viewOf = (c: HTMLElement) => c.ownerDocument.defaultView!;

/** The default circular FAB: icon-only, and named by `label` -- never a nameless 48x48 primary action. */
export const Circular: Story = {
  args: { label: LABEL, shape: 'default', iconOnly: true, children: glyph },
  parameters: { layout: 'centered' },
  play: async ({ canvasElement }) => {
    const root = rootOf(canvasElement);
    await expect(root.getAttribute('aria-label'), 'the icon-only FAB is named by label').toBe(LABEL);
    await expect(
      (canvasElement.querySelector('[data-part="label"]') as HTMLElement).hidden,
      'the circular form hides its label',
    ).toBe(true);
    const box = root.getBoundingClientRect();
    await expect(box.height, 'the FAB clears the touch floor').toBeGreaterThanOrEqual(44);
    // The default shape is a circle: radius is half the box.
    const radius = Number.parseFloat(viewOf(canvasElement).getComputedStyle(root).borderTopLeftRadius);
    await expect(radius, 'the default shape is circular').toBeGreaterThanOrEqual(box.width / 2);
  },
};

/**
 * One corner anchor: the root pins to the viewport corner and the dial follows it, flush and clear.
 *
 * @param position - Viewport corner to anchor to.
 * @returns Story asserting the corner pin and dial placement.
 */
const corner = (position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'): Story => ({
  args: { label: LABEL, shape: 'extended', position, actions: ACTIONS, children: glyph },
  play: async ({ canvasElement }) => {
    const view = viewOf(canvasElement);
    const root = rootOf(canvasElement);
    await expect(view.getComputedStyle(root).position, `position=${position} pins the root to the viewport`).toBe('fixed');
    // The anchor inset is 1rem of the document root, set to 150% by touch.
    const rem = Number.parseFloat(view.getComputedStyle(view.document.documentElement).fontSize);
    const rb = root.getBoundingClientRect();
    const startSide = position.endsWith('-left');
    const topSide = position.startsWith('top');
    if (startSide) await expect(Math.abs(rb.left - rem), `${position} pins to the start edge`).toBeLessThanOrEqual(1);
    else await expect(Math.abs(rb.right - (view.innerWidth - rem)), `${position} pins to the end edge`).toBeLessThanOrEqual(1);
    if (topSide) await expect(Math.abs(rb.top - rem), `${position} pins to the top edge`).toBeLessThanOrEqual(1);
    else await expect(Math.abs(rb.bottom - (view.innerHeight - rem)), `${position} pins to the bottom edge`).toBeLessThanOrEqual(1);

    await userEvent.click(root);
    const actions = Array.from(canvasElement.querySelectorAll('[data-part="action"]')) as HTMLElement[];
    await expect(actions.length, 'the dial opens one action per item').toBe(ACTIONS.length);
    const dial = canvasElement.querySelector('[data-part="dial"]') as HTMLElement;
    await expect(dial.getAttribute('data-state'), "the open dial carries its own state, not the FAB's").toBe('open');
    const db = dial.getBoundingClientRect();
    // The dial shares the FAB's logical corner, flush to the same edge.
    const edge = startSide
      ? Math.min(...actions.map((a) => a.getBoundingClientRect().left))
      : Math.max(...actions.map((a) => a.getBoundingClientRect().right));
    await expect(Math.abs(edge - (startSide ? rb.left : rb.right)), 'the dial aligns to the FAB edge, not a fixed one').toBeLessThanOrEqual(1);
    // ...and it opens clear of the FAB, on the inside of the corner.
    if (topSide) await expect(db.top, 'the dial opens below the FAB').toBeGreaterThanOrEqual(rb.bottom - 1);
    else await expect(db.bottom, 'the dial opens above the FAB').toBeLessThanOrEqual(rb.top + 1);
  },
});

export const TopLeft: Story = corner('top-left');
export const TopRight: Story = corner('top-right');
export const BottomLeft: Story = corner('bottom-left');
export const BottomRight: Story = corner('bottom-right');
