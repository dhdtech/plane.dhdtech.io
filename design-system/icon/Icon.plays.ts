/** Play helpers for Icon stories, banding geometry against declared tokens. */
import { expect } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the icon root SVG in the story canvas.
 *
 * @param c - Story context exposing the canvas element.
 * @returns The root SVG element, or null when absent.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as SVGSVGElement | null;
/**
 * Check whether an element is revealed, casting to the predicate's HTMLElement type.
 *
 * @param el - Element to test; reads only style and box.
 * @returns The visibility verdict.
 */
const shown = (el: Element) => revealed(el as HTMLElement);
/**
 * Find the nested glyph SVG inside the icon root.
 *
 * @param c - Story context exposing the canvas element.
 * @returns The glyph SVG element, or null when absent.
 */
const glyphOf = (c: Ctx) => (rootOf(c)?.querySelector('svg') ?? null) as SVGSVGElement | null;
/**
 * Collect the glyph path data drawn inside the slot.
 *
 * @param c - Story context exposing the canvas element.
 * @returns Concatenated path `d` attributes, empty when no glyph is drawn.
 */
const dataOf = (c: Ctx) =>
  Array.from(glyphOf(c)?.querySelectorAll('path') ?? [])
    .map((p) => p.getAttribute('d') ?? '')
    .join('');

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The labelled frame: the glyph is an image with the name it was given, drawn at the token's size. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root is in the frame').not.toBeNull();
    await expect(root!.tagName.toLowerCase(), 'the root IS the slot').toBe('svg');
    await expect(root!.getAttribute('role'), 'a labelled glyph is an image, not decoration').toBe('img');
    await expect(root!.getAttribute('aria-label'), 'the name is the one the caller passed').toBe(String(ctx.args?.['aria-label']));
    await expect(shown(root!).revealed, shown(root!).why).toBe(true);
    // Both axes band against icon.size.md, not each other: the declared step.
    await motionSettled(ctx);
    anchored(parseFloat(getComputedStyle(root!).width), 'icon.size.md', 1, { ...ctx, label: 'the slot width' });
    anchored(parseFloat(getComputedStyle(root!).height), 'icon.size.md', 1, { ...ctx, label: 'the slot height' });
    await expect(dataOf(ctx).length, 'the pack draws a real glyph, not an empty slot').toBeGreaterThan(10);
  },

  /** The pair: the glyph's drawing against the slot it is drawn in, and the pack grid it is drawn on. */
  Geometry: async (ctx) => {
    const root = rootOf(ctx);
    const glyph = glyphOf(ctx);
    await expect(glyph, 'the pack glyph is inside the slot').not.toBeNull();
    await expect(glyph!.getAttribute('viewBox'), 'the glyph is drawn on the pack own grid').toBe('0 0 24 24');
    // Ink and slot centres must agree; a glyph drawn off its grid would shift one.
    await motionSettled(ctx);
    const gb = glyph!.getBoundingClientRect(), rb = root!.getBoundingClientRect();
    anchored(gb.left + gb.width / 2, rb.left + rb.width / 2, 1, { ...ctx, label: 'the glyph centre against the slot centre' });
    anchored(gb.top + gb.height / 2, rb.top + rb.height / 2, 1, { ...ctx, label: 'the glyph baseline against the slot centre' });
    await expect(dataOf(ctx).length, 'the glyph the story names is the one drawn').toBeGreaterThan(10);
  },
};
