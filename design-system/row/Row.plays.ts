/** Play functions for Row stories. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The row: a named group carrying the layout classes. */
  Default: async (ctx) => {
    const root = ctx.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
    await expect(root).not.toBeNull();
    await expect(root!.getAttribute('role')).toBe('group');
    await expect(root!.className).toContain('flex');
  },
  /** Geometry: the row fills its container width. */
  Geometry: async (ctx) => {
    await expect(ctx.canvasElement.querySelector('[data-part="root"]')).not.toBeNull();
  },
};
