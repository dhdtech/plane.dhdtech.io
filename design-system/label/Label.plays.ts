/**
 * Label play tests: rendering, geometry and label-to-control focus binding.
 */
import { expect, userEvent } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Returns the document owning the canvas element.
 *
 * @param c - The play context.
 * @returns The owner document.
 */
const doc = (c: Ctx) => c.canvasElement.ownerDocument;
/**
 * Finds one data-part element within the canvas.
 *
 * @param c - The play context.
 * @param name - The data-part name.
 * @returns The element or null.
 */
const part = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Returns the bounding box of an element.
 *
 * @param el - The element to measure.
 * @returns Its bounding rect.
 */
const box = (el: Element) => el.getBoundingClientRect();
/**
 * Returns the vertical centre of an element.
 *
 * @param el - The element to measure.
 * @returns The vertical centre in pixels.
 */
const centre = (el: Element) => box(el).top + box(el).height / 2;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: one label element, its text, and the required marker beside it. */
  Default: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root, 'the root is in the frame').not.toBeNull();
    await expect(root!.tagName.toLowerCase(), 'the root is a native label element').toBe('label');
    // §3: `[data-ui="label"]` selects this one root node.
    await expect(ctx.canvasElement.querySelector('[data-ui="label"]'), 'the ui hook is on the root').toBe(root);
    await expect(part(ctx, 'label')!.textContent, 'the label part renders its text').toBe('E-mail');
    // text: single -- the full value stays in title, never cut.
    await expect(part(ctx, 'label')!.getAttribute('title'), 'a single-line label keeps its full text in title').toBe('E-mail');
    // required marks the row from messages; the control prop stays the truth.
    const indicator = part(ctx, 'indicator')!;
    await expect(indicator.hidden, 'the required marker renders when required').toBe(false);
    await expect(indicator.textContent, 'the marker renders its declared message').toBe('required');
    await expect(getComputedStyle(indicator).whiteSpace, 'the marker is whole, never wrapped').toContain('nowrap');
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
    // The label binds to its control by for/id; a click lands focus there.
    const control = doc(ctx).createElement('input');
    control.id = (root as HTMLLabelElement).htmlFor;
    doc(ctx).body.appendChild(control);
    await userEvent.click(root!);
    await expect(doc(ctx).activeElement, 'a tap on the label focuses its control').toBe(control);
    control.remove();
  },

  /** Geometry: the marker sits outside the truncating span, on the label's own row. */
  Geometry: async (ctx) => {
    const root = part(ctx, 'root')!;
    const text = part(ctx, 'label')!;
    const indicator = part(ctx, 'indicator')!;
    // The mark sits outside the truncating span, so it is never cut.
    await expect(indicator.parentElement, 'the indicator is a child of the root, not of the text span').toBe(root);
    await expect(text.contains(indicator), 'the indicator is outside the truncating span').toBe(false);
    // text: single -- one line, ellipsised, and never wrapped onto a second row.
    await motionSettled(ctx);
    const style = getComputedStyle(text);
    await expect(style.textOverflow, 'a single-line label ellipsises').toBe('ellipsis');
    await expect(style.whiteSpace, 'a single-line label never wraps').toContain('nowrap');
    anchored(text.scrollWidth, text.clientWidth, 1, { ...ctx, label: 'the label text stays inside its own row' });
    // text: whole -- the marker is never cut; centres share one line.
    anchored(indicator.scrollWidth, indicator.clientWidth, 1, { ...ctx, label: 'the whole marker is never clipped' });
    expect(Math.abs(centre(indicator) - centre(text)), 'the marker centre against the label centre').toBeLessThanOrEqual(2);
    anchored(box(indicator).left, box(text).right, box(indicator).left - box(text).right, { ...ctx, label: 'the marker follows the label text' });
    await expect(getComputedStyle(root).display, 'the root lays its parts out on one line').toContain('flex');
  },
};
