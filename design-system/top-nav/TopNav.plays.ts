/** Play functions for TopNav stories. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Return the first element carrying a data-part name in the canvas.
 *
 * @param ctx - Story context.
 * @param name - data-part value.
 * @returns The element or null.
 */
const part = (ctx: Ctx, name: string): HTMLElement | null =>
  ctx.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The bar: a banner landmark composing workspace, search, inbox, help, GitHub and account triggers. */
  Default: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root).not.toBeNull();
    await expect(root!.getAttribute('role')).toBe('banner');
    await expect(part(ctx, 'workspace')).not.toBeNull();
    await expect(part(ctx, 'search')).not.toBeNull();
    await expect(part(ctx, 'inbox')).not.toBeNull();
    await expect(part(ctx, 'help')).not.toBeNull();
    await expect(part(ctx, 'link')!.getAttribute('href')).toBe('https://github.com/plane/plane');
    await expect(part(ctx, 'account')).not.toBeNull();
    await expect(part(ctx, 'indicator')!.hidden).toBe(false);
  },
  /** Geometry: the bar keeps its context slot, title and icon glyphs. */
  Geometry: async (ctx) => {
    await expect(part(ctx, 'root')).not.toBeNull();
    await expect(part(ctx, 'content')).not.toBeNull();
    await expect(part(ctx, 'icon')).not.toBeNull();
  },
};
