/** Play functions for AdminSetup: validation, preservation and submission. */
import { expect, userEvent } from 'storybook/test';
import { submissions } from './AdminSetup.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-ui="admin-setup"]') as HTMLElement | null;
const partOf = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-ui="admin-setup"] [data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const form = rootOf(ctx) as HTMLFormElement;
    await expect(form).not.toBeNull();
    await expect(partOf(ctx, 'title')?.textContent).toContain('Set up');
    submissions.length = 0;
    const confirm = form.querySelectorAll<HTMLInputElement>('input[type="password"]')[1] as HTMLInputElement;
    await userEvent.clear(confirm);
    await userEvent.type(confirm, 'Different1!Password');
    await userEvent.click(partOf(ctx, 'submit') as HTMLButtonElement);
    await expect(form.textContent).toContain('Passwords do not match');
    await expect((form.querySelector('input[type="text"]') as HTMLInputElement).value).toBe('Ada');
    submissions.length = 0;
  },
  Geometry: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
  },
  Loading: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state')).toContain('loading');
    await expect((partOf(ctx, 'submit') as HTMLButtonElement).disabled).toBe(true);
  },
};
