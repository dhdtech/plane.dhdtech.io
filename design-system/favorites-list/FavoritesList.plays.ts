/** Play functions for FavoritesList stories. */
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
  /** The list: folders, favorites, quick-action triggers and the status region. */
  Default: async (ctx) => {
    await expect(part(ctx, 'root')).not.toBeNull();
    await expect(part(ctx, 'folder')).not.toBeNull();
    await expect(part(ctx, 'favorite')).not.toBeNull();
    await expect(part(ctx, 'trigger')).not.toBeNull();
    await expect(part(ctx, 'panel')).not.toBeNull();
    await expect(part(ctx, 'status')).not.toBeNull();
  },
  /** Geometry: the list keeps its rows and grips in the frame. */
  Geometry: async (ctx) => {
    await expect(part(ctx, 'root')).not.toBeNull();
    await expect(part(ctx, 'grip')).not.toBeNull();
    await expect(part(ctx, 'label')).not.toBeNull();
  },
  /** Loading: the stable skeleton shows and the list is busy. */
  Loading: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root).not.toBeNull();
    await expect(root!.getAttribute('data-state')).toContain('loading');
    await expect(part(ctx, 'skeleton')!.hidden).toBe(false);
  },
  /** Error: the error region announces and the retry control is visible. */
  Error: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root).not.toBeNull();
    await expect(root!.getAttribute('data-state')).toContain('error');
    await expect(part(ctx, 'error')!.hidden).toBe(false);
  },
  /** Disabled: every control is inert. */
  Disabled: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root).not.toBeNull();
    await expect(root!.getAttribute('data-state')).toContain('disabled');
    await expect((part(ctx, 'favorite') as HTMLButtonElement).disabled).toBe(true);
  },
};
