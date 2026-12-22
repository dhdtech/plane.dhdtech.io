/** Play functions for AdminFailureView: retry and busy state. */
import { expect, userEvent } from 'storybook/test';
import { retries } from './AdminFailureView.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-ui="admin-failure-view"]') as HTMLElement | null;
const partOf = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-ui="admin-failure-view"] [data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
    retries.count = 0;
    await userEvent.click(partOf(ctx, 'retry') as HTMLButtonElement);
    await expect(retries.count).toBe(1);
  },
  Geometry: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
  },
  Loading: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state')).toContain('loading');
    await expect((partOf(ctx, 'retry') as HTMLButtonElement).disabled).toBe(true);
  },
};
