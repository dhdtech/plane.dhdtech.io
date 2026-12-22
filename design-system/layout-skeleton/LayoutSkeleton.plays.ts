/** Storybook plays for LayoutSkeleton: layout geometry and loading announcement. */
import { expect } from 'storybook/test';
import { motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
const parts = (ctx: Ctx, name: string) => Array.from(ctx.canvasElement.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('role')).toBe('status');
    await expect(root.getAttribute('data-state')).toBe('loading');
    await expect(root.getAttribute('aria-busy')).toBe('true');
    await expect(parts(ctx, 'item').length).toBe(4);
    await expect(parts(ctx, 'skeleton').length).toBeGreaterThan(0);
    await motionSettled(ctx);
  },
  Loading: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('data-state')).toBe('loading');
    await expect(parts(ctx, 'skeleton').length).toBeGreaterThan(0);
  },
  Geometry: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.className).toContain('w-full');
    await motionSettled(ctx);
  },
};
