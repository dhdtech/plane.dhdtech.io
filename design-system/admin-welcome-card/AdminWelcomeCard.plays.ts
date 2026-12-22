/** Play functions for AdminWelcomeCard: non-modal region and dismissal. */
import { expect, userEvent } from 'storybook/test';
import { dismissals } from './AdminWelcomeCard.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-ui="admin-welcome-card"]') as HTMLElement | null;
const partOf = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-ui="admin-welcome-card"] [data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('role')).toBe('region');
    await expect(partOf(ctx, 'title')).not.toBeNull();
  },
  Geometry: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
  },
  WithClose: async (ctx) => {
    dismissals.length = 0;
    await expect(partOf(ctx, 'close')).not.toBeNull();
    await userEvent.click(partOf(ctx, 'close') as HTMLButtonElement);
    await expect(dismissals).toContain('dismissed');
    await expect(rootOf(ctx)).toBeNull();
  },
  WithoutClose: async (ctx) => {
    await expect(partOf(ctx, 'close')).toBeNull();
  },
};
