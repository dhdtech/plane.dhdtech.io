/** Play functions for AdminCard: region naming and actions slot. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-ui="admin-card"]') as HTMLElement | null;
const partOf = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-ui="admin-card"] [data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('role')).toBe('region');
    await expect(partOf(ctx, 'title')?.textContent).toBe('Instance details');
  },
  Geometry: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
  },
  WithActions: async (ctx) => {
    await expect(partOf(ctx, 'actions')).not.toBeNull();
  },
  WithoutActions: async (ctx) => {
    await expect(partOf(ctx, 'actions')).toBeNull();
  },
};
