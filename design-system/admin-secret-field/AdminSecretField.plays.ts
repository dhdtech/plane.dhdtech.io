/** Play functions for AdminSecretField: masking, reveal and no copy action. */
import { expect, userEvent } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-ui="admin-secret-field"]') as HTMLElement | null;
const partOf = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-ui="admin-secret-field"] [data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = rootOf(ctx) as HTMLElement;
    const control = partOf(ctx, 'control') as HTMLInputElement;
    await expect(control.type).toBe('password');
    await expect(root.querySelector('[data-part="copy"]')).toBeNull();
    await userEvent.click(partOf(ctx, 'reveal') as HTMLButtonElement);
    await expect(control.type).toBe('text');
    await expect((partOf(ctx, 'reveal') as HTMLButtonElement).getAttribute('aria-pressed')).toBe('true');
  },
  Geometry: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
  },
  Disabled: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state')).toContain('disabled');
    await expect((partOf(ctx, 'control') as HTMLInputElement).disabled).toBe(true);
  },
  Error: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state')).toContain('error');
    await expect(partOf(ctx, 'error')?.textContent).not.toContain('sk-live-secret');
  },
};
