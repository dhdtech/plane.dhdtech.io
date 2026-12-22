/** Play functions for AdminAuthBanner: announcement tone, dismissal and close visibility. */
import { expect, userEvent } from 'storybook/test';
import { dismissals } from './AdminAuthBanner.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-ui="admin-auth-banner"]') as HTMLElement | null;
const partOf = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-ui="admin-auth-banner"] [data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root).not.toBeNull();
    await expect(root?.getAttribute('role')).toBe('status');
    await expect(partOf(ctx, 'message')?.textContent).toContain('session');
  },
  Geometry: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
  },
  WithClose: async (ctx) => {
    await expect(partOf(ctx, 'close')).not.toBeNull();
    dismissals.length = 0;
    await userEvent.click(partOf(ctx, 'close') as HTMLElement);
    await expect(dismissals).toContain('dismissed');
  },
  WithoutClose: async (ctx) => {
    await expect(partOf(ctx, 'close')).toBeNull();
  },
};
