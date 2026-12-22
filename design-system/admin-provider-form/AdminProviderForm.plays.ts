/** Play functions for AdminProviderForm: masked secret and submission. */
import { expect, userEvent } from 'storybook/test';
import { submissions } from './AdminProviderForm.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-ui="admin-provider-form"]') as HTMLFormElement | null;
const partOf = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-ui="admin-provider-form"] [data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = rootOf(ctx) as HTMLFormElement;
    await expect(root).not.toBeNull();
    const secret = root.querySelector('input[type="password"]') as HTMLInputElement | null;
    await expect(secret).not.toBeNull();
    await expect(root.querySelector('[data-part="copy"]')).toBeNull();
    submissions.length = 0;
    await userEvent.click(partOf(ctx, 'submit') as HTMLButtonElement);
    await expect(submissions.length).toBe(1);
  },
  Geometry: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
  },
  Saving: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state')).toBe('saving');
    await expect((partOf(ctx, 'submit') as HTMLButtonElement).disabled).toBe(true);
  },
};
