/** Page-under-bar footer story proving the component reserve keeps content above the bar. */
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Footer } from './Footer';

const meta = {
  title: 'Navigation/Footer',
  component: Footer,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Footer>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A page that relies on the COMPONENT's own reserve -- no caller padding: nothing is hidden under the fixed bar. */
export const OnAPage: Story = {
  args: { siteName: 'App' },
  render: (args) => (
    <div data-testid="page" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <p data-testid="last-content" style={{ margin: 0, flex: 1 }}>
        Last content element on the page.
      </p>
      <Footer {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const view = canvasElement.ownerDocument.defaultView!;
    const last = canvasElement.querySelector('[data-testid="last-content"]') as HTMLElement;
    const root = canvasElement.querySelector('[data-ui="footer"][data-part="root"]') as HTMLElement;
    const bar = root.firstElementChild as HTMLElement;

    // The footer root is as tall as the bar and in flow; no caller padding is needed.
    const rootBox = root.getBoundingClientRect();
    const barBox = bar.getBoundingClientRect();
    await expect(rootBox.height, 'the footer reserves the bar height in flow').toBeGreaterThanOrEqual(44);
    await expect(Math.abs(rootBox.height - barBox.height), 'the reserve and the bar agree').toBeLessThanOrEqual(1);
    // ...and the last thing on the page ends above the bar, never under it.
    await expect(last.getBoundingClientRect().bottom, 'the last content ends above the bar').toBeLessThanOrEqual(
      barBox.top + 1,
    );
    await expect(Math.abs(barBox.bottom - view.innerHeight), 'the bar is pinned to the viewport bottom').toBeLessThanOrEqual(1);
  },
};
