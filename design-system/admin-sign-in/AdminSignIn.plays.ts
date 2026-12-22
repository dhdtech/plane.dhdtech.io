/** Play functions for AdminSignIn: submission, generic failure and no secret echo. */
import { expect, userEvent } from 'storybook/test';
import { attempts } from './AdminSignIn.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-ui="admin-sign-in"]') as HTMLElement | null;
const partOf = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-ui="admin-sign-in"] [data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
    attempts.length = 0;
    await userEvent.click(partOf(ctx, 'submit') as HTMLButtonElement);
    await expect(attempts.length).toBe(1);
  },
  Geometry: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
  },
  Loading: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state')).toContain('loading');
  },
  Error: async (ctx) => {
    const error = partOf(ctx, 'error') as HTMLElement;
    await expect(rootOf(ctx)?.getAttribute('data-state')).toContain('error');
    await expect(error.getAttribute('role')).toBe('alert');
    await expect(error.textContent).not.toContain('correct-horse-battery');
  },
};
