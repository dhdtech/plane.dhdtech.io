/** Plays for IconFont: declared family, size and fallback. */
import { expect } from 'storybook/test';
import { motionSettled, revealed } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
const part = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: declared icon family glyph beside the declared fallback at the same size. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    const glyph = part(ctx, 'glyph');
    const fallback = part(ctx, 'fallback');
    await expect(root, 'the root is in the frame').not.toBeNull();
    await expect(glyph, 'the glyph part is in the frame').not.toBeNull();
    await expect(fallback, 'the fallback part is in the frame').not.toBeNull();
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
    await expect(root!.getAttribute('role'), 'the icon is an image').toBe('img');
    await expect(root!.getAttribute('aria-label'), 'the label names the icon').toBe(String(ctx.args?.label ?? ''));
    await expect(glyph!.textContent, 'the glyph renders the declared name').toBe(String(ctx.args?.name ?? ''));
    await expect(glyph!.getAttribute('class') ?? '', 'the glyph reads the icon font family').toContain('font-icon');
    await expect(glyph!.getAttribute('class') ?? '', 'the glyph reads the declared size').toContain('text-icon-');
    await expect(fallback!.textContent, 'the fallback renders the declared fallback').toBe(String(ctx.args?.fallback ?? ''));
    await expect(fallback!.getAttribute('class') ?? '', 'the fallback reads the fallback family').toContain('font-icon-fallback');
  },

  /** Geometry: glyph and fallback share the declared size, and the root stays intrinsic. */
  Geometry: async (ctx) => {
    const root = rootOf(ctx)!;
    const glyph = part(ctx, 'glyph')!;
    const fallback = part(ctx, 'fallback')!;
    const size = String(ctx.args?.size ?? 'md');
    await expect(root.getAttribute('class') ?? '', 'the root carries the root sizing').toContain('inline-flex');
    await expect(glyph.getAttribute('class') ?? '', 'the glyph carries the declared size class').toContain(`text-icon-${size}`);
    await expect(fallback.getAttribute('class') ?? '', 'the fallback shares the declared size class').toContain(`text-icon-${size}`);
    const view = ctx.canvasElement.ownerDocument.defaultView!;
    const gs = view.getComputedStyle(glyph);
    const fs = view.getComputedStyle(fallback);
    await expect(gs.fontSize, 'the glyph sets a font size').toBeTruthy();
    await expect(fs.fontSize, 'the fallback inherits the same font size').toBe(gs.fontSize);
  },
};
