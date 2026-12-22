/** Play functions for AuthMethodCard: anatomy, host state and actions. */
import { expect, userEvent } from 'storybook/test';
import { configurations, toggles } from './AuthMethodCard.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-ui="auth-method-card"]') as HTMLElement | null;
const partOf = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-ui="auth-method-card"] [data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state')).toBe('configured');
    await expect(partOf(ctx, 'icon')).not.toBeNull();
    await expect(partOf(ctx, 'status')?.textContent).toBe('Configured');
    toggles.length = 0;
    await userEvent.click(partOf(ctx, 'toggle') as HTMLButtonElement);
    await expect(toggles).toContain(false);
    configurations.length = 0;
    await userEvent.click(partOf(ctx, 'action') as HTMLButtonElement);
    await expect(configurations).toContain('Single sign-on');
  },
  Geometry: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
  },
  Configured: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state')).toBe('configured');
    await expect((partOf(ctx, 'action') as HTMLButtonElement).disabled).toBe(false);
  },
  Unconfigured: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state')).toBe('unconfigured');
    await expect(partOf(ctx, 'status')?.textContent).toBe('Not configured');
    await expect((partOf(ctx, 'toggle') as HTMLButtonElement).disabled).toBe(true);
    await expect((partOf(ctx, 'action') as HTMLButtonElement).disabled).toBe(false);
  },
  Unavailable: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state')).toBe('unavailable');
    await expect((partOf(ctx, 'action') as HTMLButtonElement).disabled).toBe(true);
  },
  Disabled: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state')).toBe('disabled');
    await expect((partOf(ctx, 'toggle') as HTMLButtonElement).disabled).toBe(true);
  },
};
