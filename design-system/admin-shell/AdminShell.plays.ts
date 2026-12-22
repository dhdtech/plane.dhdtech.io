/** Play functions for AdminShell: frames, states, navigation and mobile sidebar behaviour. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-ui="admin-shell"]') as HTMLElement | null;
const partOf = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-ui="admin-shell"] [data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root).not.toBeNull();
    await expect(root?.getAttribute('role')).toBe('region');
    await expect(partOf(ctx, 'skip-link')).not.toBeNull();
    await expect(partOf(ctx, 'breadcrumbs')).not.toBeNull();
    await expect(partOf(ctx, 'content')).not.toBeNull();
  },
  Geometry: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
    await expect(partOf(ctx, 'rail')).not.toBeNull();
  },
  Loading: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root?.getAttribute('data-state')).toContain('loading');
    await expect(partOf(ctx, 'skeleton')?.getAttribute('role')).toBe('status');
  },
  Denied: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root?.getAttribute('data-state')).toContain('denied');
    await expect(partOf(ctx, 'denied')?.getAttribute('role')).toBe('alert');
  },
  Collapsed: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root?.getAttribute('data-state')).toContain('collapsed');
    await expect(partOf(ctx, 'toggle')?.getAttribute('aria-expanded')).toBe('false');
  },
  Open: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root?.getAttribute('data-state')).toContain('open');
    await expect(partOf(ctx, 'menu-toggle')?.getAttribute('aria-expanded')).toBe('true');
  },
  WithDenied: async (ctx) => {
    await expect(partOf(ctx, 'denied')).not.toBeNull();
  },
  WithoutDenied: async (ctx) => {
    await expect(partOf(ctx, 'denied')).toBeNull();
  },
  WithSkeleton: async (ctx) => {
    await expect(partOf(ctx, 'skeleton')).not.toBeNull();
  },
  WithoutSkeleton: async (ctx) => {
    await expect(partOf(ctx, 'skeleton')).toBeNull();
  },
};
