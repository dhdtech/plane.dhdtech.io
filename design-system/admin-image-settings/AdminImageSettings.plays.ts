/** Play functions for AdminImageSettings: masked key, save and busy state. */
import { expect, userEvent } from 'storybook/test';
import { submissions } from './AdminImageSettings.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-ui="admin-image-settings"]') as HTMLFormElement | null;
const partOf = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-ui="admin-image-settings"] [data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = rootOf(ctx) as HTMLFormElement;
    await expect(root).not.toBeNull();
    await expect(root.querySelector('input[type="password"]')).not.toBeNull();
    await expect(root.querySelector('[data-part="copy"]')).toBeNull();
    submissions.length = 0;
    await userEvent.click(partOf(ctx, 'submit') as HTMLButtonElement);
    await expect(submissions.length).toBe(1);
    await expect(partOf(ctx, 'status')?.textContent).toBe('Settings saved');
  },
  Geometry: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
  },
  Saving: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state')).toBe('saving');
    await expect(partOf(ctx, 'progress')?.getAttribute('role')).toBe('progressbar');
  },
};
