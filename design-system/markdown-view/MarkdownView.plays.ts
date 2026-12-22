/** Storybook plays for MarkdownView: safe links, inert raw markup, lists, code and headings. */
import { expect } from 'storybook/test';
import { motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
const parts = (ctx: Ctx, name: string) => Array.from(ctx.canvasElement.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('role')).toBe('article');
    const headings = parts(ctx, 'heading');
    await expect(headings.length).toBeGreaterThan(0);
    await expect(headings[0]!.getAttribute('aria-level')).toBe('1');
    await expect(parts(ctx, 'list').length).toBeGreaterThanOrEqual(2);
    await expect(parts(ctx, 'item').length).toBeGreaterThanOrEqual(4);
    await expect(parts(ctx, 'code').length).toBeGreaterThan(0);
    await expect(parts(ctx, 'block').length).toBeGreaterThan(0);
    const links = parts(ctx, 'link');
    await expect(links.length).toBe(1);
    await expect(links[0]!.getAttribute('href')).toBe('https://example.com/guide');
    // Unsafe protocol link and raw markup are inert text, never active nodes.
    await expect(ctx.canvasElement.querySelector('a[href^="javascript"]')).toBeNull();
    await expect(ctx.canvasElement.querySelector('script')).toBeNull();
    await expect(ctx.canvasElement.querySelector('[data-part="notice"]')!.hasAttribute('hidden')).toBe(false);
    await motionSettled(ctx);
  },
  Geometry: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.className).toContain('w-full');
    await motionSettled(ctx);
  },
};
