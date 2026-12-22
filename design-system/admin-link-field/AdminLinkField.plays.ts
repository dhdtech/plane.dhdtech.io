/** Play functions for AdminLinkField: safe protocols, copy confirmation and rejection. */
import { expect, userEvent } from 'storybook/test';
import { copies } from './AdminLinkField.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-ui="admin-link-field"]') as HTMLElement | null;
const partOf = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-ui="admin-link-field"] [data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
    const link = partOf(ctx, 'link') as HTMLAnchorElement | null;
    await expect(link?.getAttribute('href')).toBe('https://status.example.com/admin');
    copies.length = 0;
    await userEvent.click(partOf(ctx, 'copy') as HTMLButtonElement);
    await expect(copies).toContain('https://status.example.com/admin');
    await expect(partOf(ctx, 'status')?.textContent).toBe('Copied');
  },
  Geometry: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
  },
  Error: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state')).toContain('error');
    await expect(partOf(ctx, 'link')).toBeNull();
    await expect(partOf(ctx, 'value')).not.toBeNull();
  },
  WithLink: async (ctx) => {
    await expect(partOf(ctx, 'link')).not.toBeNull();
  },
  WithoutLink: async (ctx) => {
    await expect(partOf(ctx, 'link')).toBeNull();
  },
  WithValue: async (ctx) => {
    await expect(partOf(ctx, 'value')).not.toBeNull();
  },
  WithoutValue: async (ctx) => {
    await expect(partOf(ctx, 'value')).toBeNull();
  },
};
