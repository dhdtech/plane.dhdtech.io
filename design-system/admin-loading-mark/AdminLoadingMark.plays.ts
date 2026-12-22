/** Play functions for AdminLoadingMark: busy status and loading label. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-ui="admin-loading-mark"]') as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root?.getAttribute('role')).toBe('status');
    await expect(root?.getAttribute('aria-busy')).toBe('true');
    await expect(root?.textContent).toContain('Loading admin console');
  },
  Geometry: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
  },
  Loading: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state')).toContain('loading');
  },
};
