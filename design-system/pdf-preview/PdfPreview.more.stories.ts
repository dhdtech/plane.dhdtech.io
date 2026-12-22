/**
 * The frame the generated stories cannot hold: the optional `title`. `contract.json` marks
 * `title` required:false and names the modal from it via aria-labelledby, so a frame with no
 * title must still yield a non-empty accessible name.
 */
import { expect } from 'storybook/test';
import { PdfPreview } from '../index';
import { PDF } from './PdfPreview.fixtures';

type Ctx = { canvasElement: HTMLElement };
/**
 * Find a named part in the rendered document.
 *
 * @param c - Story context carrying the canvas element.
 * @param name - The data-part name to find.
 * @returns The named part in the rendered document.
 */
const part = (c: Ctx, name: string) => c.canvasElement.ownerDocument.querySelector(`[data-part="${name}"]`) as HTMLElement | null;

const meta = {
  title: 'Overlays/PdfPreview',
  component: PdfPreview,
  parameters: { layout: 'centered', ds: { id: 'pdf-preview' } },
};
export default meta;

/** No `title`: the documented optional path still names the dialog, from the fallback. */
export const NoTitle = {
  args: { src: PDF, open: true },
  play: async (ctx: Ctx) => {
    const root = part(ctx, 'root');
    await expect(root, 'the dialog is in the frame').not.toBeNull();
    const labelled = root!.getAttribute('aria-labelledby');
    await expect(labelled, 'the modal is named through aria-labelledby').not.toBeNull();
    const name = (ctx.canvasElement.ownerDocument.getElementById(labelled!)?.textContent ?? '').trim();
    await expect(name.length, 'an omitted title still yields a non-empty accessible name').toBeGreaterThan(0);
  },
};
