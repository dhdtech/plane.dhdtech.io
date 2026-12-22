/** Play functions for AdminToggleField: switch semantics, error and disabled states. */
import { expect, userEvent } from 'storybook/test';
import { emitted } from './AdminToggleField.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-ui="admin-toggle-field"]') as HTMLElement | null;
const partOf = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-ui="admin-toggle-field"] [data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const control = partOf(ctx, 'control') as HTMLButtonElement;
    await expect(rootOf(ctx)).not.toBeNull();
    await expect(control.getAttribute('role')).toBe('switch');
    emitted.length = 0;
    await userEvent.click(control);
    await expect(emitted.at(-1)).toBe(true);
    await expect(control.getAttribute('aria-checked')).toBe('true');
  },
  Geometry: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
  },
  Disabled: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state')).toContain('disabled');
    await expect((partOf(ctx, 'control') as HTMLButtonElement).disabled).toBe(true);
  },
  Error: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state')).toContain('error');
    await expect(partOf(ctx, 'error')?.getAttribute('role')).toBe('alert');
  },
};
