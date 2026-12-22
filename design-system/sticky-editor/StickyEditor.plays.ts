/** Play assertions for StickyEditor. */
import { expect, userEvent } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the sticky root.
 *
 * @param c - Play context.
 * @returns Root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="sticky-editor"]') as HTMLElement | null;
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
    await expect(rootOf(ctx), 'sticky-editor root renders').not.toBeNull();
    await expect(ctx.canvasElement.querySelectorAll('[data-part="toolbar-control"]').length, 'toolbar renders bold, italic and to-do').toBe(3);
    const swatches = ctx.canvasElement.querySelectorAll<HTMLButtonElement>('[data-part="swatch"]');
    await expect(swatches.length, 'eight-colour sticky palette renders').toBe(8);
    await expect(partOf(ctx, 'minimize'), 'minimize action exists').not.toBeNull();
    await expect(partOf(ctx, 'delete'), 'delete action exists').not.toBeNull();
    await expect(partOf(ctx, 'editor')?.getAttribute('contenteditable'), 'editor is contenteditable').toBe('true');
    await expect(swatches[0]?.getAttribute('aria-pressed'), 'current sticky colour is pressed').toBe('true');
    await userEvent.click(swatches[1]!);
    await expect(swatches[1]?.getAttribute('aria-pressed'), 'choosing a palette colour updates selection').toBe('true');
  },
  Editing: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries editing state').toContain('editing');
  },
  Collapsed: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries collapsed state').toContain('collapsed');
    await expect(partOf(ctx, 'minimize'), 'collapsed bar exposes restore action').not.toBeNull();
  },
  Saving: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries saving state').toContain('saving');
    await expect(partOf(ctx, 'notice')?.textContent ?? '', 'saving status is announced').not.toBe('');
  },
  Saved: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries saved state').toContain('saved');
  },
  Error: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries error state').toContain('error');
    await expect(partOf(ctx, 'error')?.getAttribute('role'), 'save error is announced').toBe('alert');
    await expect(partOf(ctx, 'retry'), 'save error offers retry').not.toBeNull();
  },
  ReadOnly: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries read-only state').toContain('read-only');
    await expect(partOf(ctx, 'toolbar'), 'no toolbar in read-only mode').toBeNull();
  },
  Geometry: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('role'), 'sticky surface renders in geometry frame').toBe('region');
  },
};
