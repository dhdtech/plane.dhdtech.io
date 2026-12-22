/** Play functions for AdminAuthLayout: header order, slots and responsive frame. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-ui="admin-auth-layout"]') as HTMLElement | null;
const partOf = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-ui="admin-auth-layout"] [data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root).not.toBeNull();
    await expect(root?.getAttribute('role')).toBe('main');
    const header = partOf(ctx, 'header') as HTMLElement;
    const content = partOf(ctx, 'content') as HTMLElement;
    await expect(header.compareDocumentPosition(content) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  },
  Geometry: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
    await expect(partOf(ctx, 'brand')).not.toBeNull();
  },
  WithBanner: async (ctx) => {
    await expect(partOf(ctx, 'banner')).not.toBeNull();
  },
  WithoutBanner: async (ctx) => {
    await expect(partOf(ctx, 'banner')).toBeNull();
  },
};
