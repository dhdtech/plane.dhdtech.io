/** Play functions for ContentWrapper stories. */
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
  /** The wrapper: a region with heading, description and body content. */
  Default: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root).not.toBeNull();
    await expect(root!.getAttribute('role')).toBe('region');
    await expect(part(ctx, 'title')!.textContent).toBe('Projects');
    await expect(part(ctx, 'caption')!.textContent).toBe('Every project in the workspace.');
    await expect(part(ctx, 'body')).not.toBeNull();
  },
  /** Geometry: the wrapper keeps its header and body parts. */
  Geometry: async (ctx) => {
    await expect(part(ctx, 'root')).not.toBeNull();
    await expect(part(ctx, 'header')).not.toBeNull();
    await expect(part(ctx, 'body')).not.toBeNull();
  },
};
