/**
 * Divider play helpers: geometry is a band around a declared reference, never a one-sided compare.
 */
import { expect } from 'storybook/test';
import { anchored, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Query the divider root element in the canvas.
 *
 * @param c - Storybook play context.
 * @returns The root hr element, or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLHRElement | null;
/**
 * Query the divider label element in the canvas.
 *
 * @param c - Storybook play context.
 * @returns The label element, or null.
 */
const labelOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="label"]') as HTMLElement | null;
/**
 * Read the rule pseudo-element style of the divider root.
 *
 * @param el - Divider root element.
 * @returns Computed style of the ::before pseudo-element.
 */
const ruleOf = (el: HTMLElement) => getComputedStyle(el, '::before');
/**
 * Read a parsed pixel value from the rule pseudo-element style.
 *
 * @param el - Divider root element.
 * @param prop - Style property to read.
 * @returns The parsed pixel value.
 */
const rulePx = (el: HTMLElement, prop: 'width' | 'top') => parseFloat(ruleOf(el)[prop]);

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: an unnamed separator whose rule spans the box it is given. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    const label = labelOf(ctx);
    await expect(root, 'the root is in the frame').not.toBeNull();
    await expect(root!.tagName.toLowerCase(), 'the separator IS an hr').toBe('hr');
    await expect(root!.getAttribute('role'), 'the root carries the declared role').toBe('separator');
    await expect(root!.getAttribute('aria-label'), 'a divider with no label announces no name').toBeNull();
    await expect(label, 'the label part is in the frame').not.toBeNull();
    await expect(label!.hidden, 'the part with nothing to say is hidden, never absent').toBe(true);
    await expect(ruleOf(root!).content, 'the rule is drawn by the root own pseudo-element').not.toBe('none');
    await expect(ruleOf(root!).borderTopStyle, 'the resting rule is solid, never dashed').toBe('solid');
    // Rule span versus root box: nothing is inset in this frame.
    await motionSettled(ctx);
    anchored(rulePx(root!, 'width'), root!.getBoundingClientRect().width, 2, { ...ctx, label: 'the rule span against the root' });
    anchored(root!.getBoundingClientRect().height, 'size.6', 1, { ...ctx, label: 'the rule box height' });
  },

  /** The pair: the rule's position on the root's own centre line, and its span against the root. */
  Geometry: async (ctx) => {
    const root = rootOf(ctx);
    await expect(labelOf(ctx), 'the declared label part is in every frame').not.toBeNull();
    await motionSettled(ctx);
    anchored(rulePx(root!, 'width'), root!.getBoundingClientRect().width, 2, { ...ctx, label: 'the rule fills the room it is given' });
    anchored(rulePx(root!, 'top'), root!.getBoundingClientRect().height / 2, 1, { ...ctx, label: 'the rule rides the root centre' });
  },
};
