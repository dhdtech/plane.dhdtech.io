/** Play functions for AdminCodeSnippet: inert text, copy confirmation. */
import { expect, userEvent } from 'storybook/test';
import { copies } from './AdminCodeSnippet.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-ui="admin-code-snippet"]') as HTMLElement | null;
const partOf = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-ui="admin-code-snippet"] [data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = rootOf(ctx) as HTMLElement;
    await expect(root.getAttribute('role')).toBe('region');
    await expect(root.querySelector('script')).toBeNull();
    await expect(partOf(ctx, 'code')?.textContent).toContain('<script>alert(1)</script>');
    copies.length = 0;
    await userEvent.click(partOf(ctx, 'copy') as HTMLButtonElement);
    await expect(copies.length).toBe(1);
    await expect(partOf(ctx, 'status')?.textContent).toBe('Copied');
  },
  Geometry: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
  },
};
