/** Play assertions for LinkEditor. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the editor root.
 *
 * @param c - Play context.
 * @returns Root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="link-editor"]') as HTMLElement | null;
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
    await expect(rootOf(ctx), 'link-editor root renders').not.toBeNull();
    await expect(partOf(ctx, 'link')?.getAttribute('href'), 'safe link renders an active href').toBe('https://example.com/product/docs');
    await expect(partOf(ctx, 'copy'), 'copy control exists').not.toBeNull();
    await expect(partOf(ctx, 'edit'), 'edit control exists').not.toBeNull();
    await expect(partOf(ctx, 'remove'), 'remove control exists').not.toBeNull();
  },
  Editing: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries editing state').toContain('editing');
    await expect(partOf(ctx, 'confirm'), 'save control exists while editing').not.toBeNull();
    await expect(partOf(ctx, 'cancel'), 'cancel control exists while editing').not.toBeNull();
  },
  Invalid: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries invalid state').toContain('invalid');
    await expect(partOf(ctx, 'error')?.getAttribute('role'), 'link error is announced').toBe('alert');
    await expect(ctx.canvasElement.querySelector('[aria-invalid="true"]'), 'URL field is marked invalid').not.toBeNull();
  },
  ReadOnly: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries read-only state').toContain('read-only');
    await expect(partOf(ctx, 'edit'), 'no edit control in read-only mode').toBeNull();
    await expect(partOf(ctx, 'remove'), 'no remove control in read-only mode').toBeNull();
  },
  Geometry: async (ctx) => {
    await expect(partOf(ctx, 'preview'), 'preview renders in geometry frame').not.toBeNull();
  },
};
