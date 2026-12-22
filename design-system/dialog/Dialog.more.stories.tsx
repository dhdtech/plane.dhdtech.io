/** Extra Dialog stories: confirm, danger tone, and custom footer without autodocs. */
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import { Dialog } from './Dialog';
import { confirmArgs, footerArgs, stressArgs } from './Dialog.fixtures';

const meta = {
  title: 'Overlays/Dialog',
  component: Dialog,
  tags: ['!autodocs'],
  parameters: { layout: 'centered' },
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Query dialog and alertdialog elements in the canvas document.
 *
 * @param canvasElement - Story canvas root element.
 * @returns Matching dialog role elements.
 */
const dialogRoles = (canvasElement: HTMLElement) =>
  canvasElement.ownerDocument.querySelectorAll('[role="dialog"],[role="alertdialog"]');
/**
 * Query the footer buttons rendered in the doc canvas.
 *
 * @param canvasElement - Story canvas root element.
 * @returns Footer button elements.
 */
const footerButtons = (canvasElement: HTMLElement) =>
  Array.from(canvasElement.ownerDocument.querySelectorAll<HTMLElement>('[data-part="footer"] button'));

/** The confirm variant: the panel is an alertdialog and the confirm control receives focus on open. */
export const Confirm: Story = {
  args: confirmArgs.confirm,
  play: async ({ canvasElement }) => {
    const doc = canvasElement.ownerDocument;
    const panel = doc.querySelector('[data-part="panel"]') as HTMLElement;
    await waitFor(() => expect(panel, 'the panel is in the frame').not.toBeNull());
    await waitFor(() => expect(panel.getAttribute('role'), 'the confirm panel is an alertdialog').toBe('alertdialog'));
    await expect(dialogRoles(canvasElement).length, 'exactly one element carries the dialog role').toBe(1);
    await expect(doc.querySelector('[data-part="body"]'), 'the body renders').not.toBeNull();
    const confirm = footerButtons(canvasElement).at(-1) as HTMLElement;
    await waitFor(() =>
      expect(doc.activeElement === confirm || confirm.contains(doc.activeElement), 'the confirm control takes focus').toBe(true),
    );
  },
};

/** The danger tone: the same alertdialog, its confirm control carrying the error tone. */
export const DangerConfirm: Story = {
  args: confirmArgs.danger,
  play: async ({ canvasElement }) => {
    const doc = canvasElement.ownerDocument;
    const panel = doc.querySelector('[data-part="panel"]') as HTMLElement;
    await waitFor(() => expect(panel.getAttribute('role'), 'the danger panel is an alertdialog').toBe('alertdialog'));
    const confirm = footerButtons(canvasElement).at(-1) as HTMLElement;
    await expect(confirm.getAttribute('data-tone'), 'the danger confirm carries the error tone').toBe('error');
    await waitFor(() =>
      expect(doc.activeElement === confirm || confirm.contains(doc.activeElement), 'focus lands on the danger confirm').toBe(true),
    );
  },
};

/** The custom footer slot: a supplied `footer` replaces the built-in cancel/confirm pair. */
export const CustomFooter: Story = {
  args: footerArgs,
  play: async ({ canvasElement }) => {
    const doc = canvasElement.ownerDocument;
    const footer = doc.querySelector('[data-part="footer"]') as HTMLElement;
    await expect(footer.querySelector('[data-testid="custom-footer"]'), 'the supplied footer renders').not.toBeNull();
    await expect(footerButtons(canvasElement).length, 'the built-in actions are replaced, not appended').toBe(1);
  },
};

/** A long title wraps inside the title column and never collides with the close control. */
export const LongTitle: Story = {
  args: { open: true, title: stressArgs.title['long-text'] as string, content: confirmArgs.confirm.content },
  play: async ({ canvasElement }) => {
    const doc = canvasElement.ownerDocument;
    const panel = doc.querySelector('[data-part="panel"]') as HTMLElement;
    await waitFor(() => expect(panel, 'the panel is in the frame').not.toBeNull());
    await waitFor(() => expect(getComputedStyle(panel).opacity, 'the panel settles at rest').toBe('1'));
    const header = doc.querySelector('[data-part="header"]') as HTMLElement;
    const title = header.querySelector('h2') as HTMLElement;
    const close = doc.querySelector('[data-part="close"]') as HTMLElement;
    const tb = title.getBoundingClientRect();
    const cb = close.getBoundingClientRect();
    const pb = panel.getBoundingClientRect();
    await expect(Math.abs(cb.width - cb.height), 'the close control stays square').toBeLessThanOrEqual(1);
    await expect(cb.width, 'the close control clears the touch floor').toBeGreaterThanOrEqual(44 - 1);
    await expect(tb.right <= cb.left + 1 || cb.right <= tb.left + 1, 'the long title does not overlap the close control').toBe(true);
    await expect(tb.left, 'the title starts inside the panel').toBeGreaterThanOrEqual(pb.left - 1);
    await expect(tb.right, 'the title ends inside the panel').toBeLessThanOrEqual(pb.right + 1);
    await expect(cb.left, 'the close control starts inside the panel').toBeGreaterThanOrEqual(pb.left - 1);
    await expect(cb.right, 'the close control ends inside the panel').toBeLessThanOrEqual(pb.right + 1);
  },
};
