/** Play functions for AdminPasswordField: show/hide, strength announcement and error contract. */
import { expect, userEvent } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-ui="admin-password-field"]') as HTMLElement | null;
const partOf = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-ui="admin-password-field"] [data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const control = partOf(ctx, 'control') as HTMLInputElement;
    const reveal = partOf(ctx, 'reveal') as HTMLButtonElement;
    const strength = partOf(ctx, 'strength') as HTMLElement;
    await expect(rootOf(ctx)).not.toBeNull();
    await expect(control.type).toBe('password');
    await expect(strength.getAttribute('role')).toBe('status');
    await userEvent.click(reveal);
    await expect(control.type).toBe('text');
    await userEvent.click(reveal);
    await expect(control.type).toBe('password');
    await userEvent.type(control, 'Stronger1!Passw0rd');
    await expect(strength.textContent).toContain('Strong');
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
    await expect(partOf(ctx, 'error')?.getAttribute('role')).toBe('alert');
  },
};
