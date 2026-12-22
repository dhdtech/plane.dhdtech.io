/** Play assertions for DocumentEditor. */
import { expect, userEvent } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the editor root.
 *
 * @param c - Play context.
 * @returns Root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="document-editor"]') as HTMLElement | null;
/**
 * Find a named part.
 *
 * @param c - Play context.
 * @param name - Part name.
 * @returns Part element or null.
 */
const partOf = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    await expect(rootOf(ctx), 'document-editor root renders').not.toBeNull();
    await expect((partOf(ctx, 'title') as HTMLInputElement | null)?.value, 'title editor shows the document title').toBe('Release plan');
    await expect(partOf(ctx, 'editor')?.getAttribute('contenteditable'), 'body is contenteditable').toBe('true');
    await expect(ctx.canvasElement.querySelectorAll('[data-part="heading"]').length, 'outline renders headings').toBe(2);
    await expect(ctx.canvasElement.querySelectorAll('[data-part="block"]').length, 'block side menu renders blocks').toBeGreaterThan(1);
    await expect(ctx.canvasElement.querySelectorAll('[data-part="drag-handle"]').length, 'blocks carry drag handles').toBeGreaterThan(1);
    await expect(partOf(ctx, 'bubble')?.getAttribute('role'), 'selection bubble menu renders').toBe('toolbar');
    await expect(partOf(ctx, 'panel')?.getAttribute('role'), 'AI menu panel is a dialog').toBe('dialog');
    const bubble = ctx.canvasElement.querySelector('[data-part="bubble"] [data-part="item"]')!;
    await userEvent.click(bubble);
    await expect(partOf(ctx, 'editor')?.textContent ?? '', 'bubble action wraps selection marks').toContain('**');
  },
  Open: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries open state').toContain('open');
  },
  Loading: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries loading state').toContain('loading');
    await expect(partOf(ctx, 'status')?.textContent ?? '', 'AI loading is announced').not.toBe('');
  },
  Error: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries error state').toContain('error');
    await expect(partOf(ctx, 'error')?.getAttribute('role'), 'AI error is announced').toBe('alert');
    await expect(partOf(ctx, 'retry'), 'AI error offers retry').not.toBeNull();
  },
  ReadOnly: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries read-only state').toContain('read-only');
    await expect(partOf(ctx, 'editor'), 'no editable surface in read-only mode').toBeNull();
    await expect(partOf(ctx, 'title')?.hasAttribute('readonly'), 'title is read-only').toBe(true);
  },
  Geometry: async (ctx) => {
    await expect(partOf(ctx, 'title'), 'title renders in geometry frame').not.toBeNull();
  },
};
