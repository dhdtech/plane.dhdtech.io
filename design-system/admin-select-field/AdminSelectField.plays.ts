/** Play functions for AdminSelectField: selection, error linking and disabled state. */
import { expect, userEvent } from 'storybook/test';
import { emitted } from './AdminSelectField.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-ui="admin-select-field"]') as HTMLElement | null;
const partOf = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-ui="admin-select-field"] [data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const control = partOf(ctx, 'control') as HTMLSelectElement;
    await expect(rootOf(ctx)).not.toBeNull();
    await expect(control.getAttribute('aria-required')).toBe('true');
    emitted.length = 0;
    await userEvent.selectOptions(control, 'dark');
    await expect(emitted.at(-1)).toBe('dark');
  },
  Geometry: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
  },
  Disabled: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state')).toContain('disabled');
    await expect((partOf(ctx, 'control') as HTMLSelectElement).disabled).toBe(true);
  },
  Error: async (ctx) => {
    const control = partOf(ctx, 'control') as HTMLSelectElement;
    await expect(rootOf(ctx)?.getAttribute('data-state')).toContain('error');
    await expect(control.getAttribute('aria-invalid')).toBe('true');
    await expect(control.getAttribute('aria-describedby')).toContain(partOf(ctx, 'error')?.id ?? '');
  },
};
