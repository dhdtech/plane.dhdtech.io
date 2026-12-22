/** Play handlers for the Spinner component. */
// Geometry is a BAND around a declared reference, never a one-sided compare.
import { expect } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import { defaultMessage } from '../messages';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the root part element in the canvas.
 * @param c - Story context with the canvas element.
 * @returns Root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLDivElement | null;
/**
 * Find the indicator ring element in the canvas.
 * @param c - Story context with the canvas element.
 * @returns Ring SVG element or null.
 */
const ringOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="indicator"]') as SVGSVGElement | null;
/**
 * Check whether an element is revealed, casting to HTMLElement for the kit predicate.
 * @param el - Element to check.
 * @returns Visibility predicate result.
 */
const shown = (el: Element) => revealed(el as HTMLElement);

/**
 * Assert the frame of an indeterminate spinner across all stories.
 * @param ctx - Story context with the canvas element.
 * @returns Resolves when the assertions pass.
 */
const loop = async (ctx: Ctx) => {
  const root = rootOf(ctx);
  const ring = ringOf(ctx);
  await expect(root, 'the root is in the frame').not.toBeNull();
  await expect(ring, 'the indicator is in the frame').not.toBeNull();
  await expect(root!.tagName.toLowerCase(), 'the root is the slot, never the glyph').toBe('div');
  await expect(root!.getAttribute('role'), 'a spinner is a polite status region').toBe('status');
  await expect(root!.getAttribute('aria-busy'), 'the busy state is announced').toBe('true');
  await expect(root!.getAttribute('aria-label'), 'the name is the library own word for loading').toBe(defaultMessage('spinner', 'loading'));
  await expect(root!.getAttribute('data-state'), 'the declared loading state is on the root').toContain('loading');
  await expect(ring!.getAttribute('aria-hidden'), 'the ring is decoration: the text beside it is the message').toBe('true');
  await expect(shown(ring!).revealed, shown(ring!).why).toBe(true);
  await expect(ring!.querySelector('circle'), 'the ring is a drawn circle').not.toBeNull();
  // The slot IS the ring: the root measures the ring's size step with no touch floor.
  await motionSettled(ctx);
  anchored(root!.getBoundingClientRect().height, 'icon.size.md', 1, { ...ctx, label: 'the slot height' });
  anchored(root!.getBoundingClientRect().width, 'icon.size.md', 1, { ...ctx, label: 'the slot width' });
  // The ring box is the size step, read from the resolved layout box.
  anchored(parseFloat(getComputedStyle(ring!).width), 'icon.size.md', 1, { ...ctx, label: 'the ring width' });
  anchored(parseFloat(getComputedStyle(ring!).height), 'icon.size.md', 1, { ...ctx, label: 'the ring height' });
  // The loop rides the circle, not the SVG box, so the measured box stays at rest.
  const ink = ring!.querySelector('circle');
  await expect(getComputedStyle(ink!).animationName, 'the indeterminate loop is a running animation under no-preference motion').not.toBe('none');
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** Indeterminate loading, at rest. */
  Default: loop,

  /** The same frame, told as the contract's one state: nothing about it may differ but the name of the story. */
  Loading: loop,

  /** The pair: the ring's box against the size step, and the slot it is centred in. */
  Geometry: async (ctx) => {
    const root = rootOf(ctx);
    const ring = ringOf(ctx);
    await expect(ring!.getAttribute('viewBox'), 'the ring is drawn on its own grid').toBe('0 0 24 24');
    // The ring box against the size step and the slot it sits in against the target.
    await motionSettled(ctx);
    anchored(parseFloat(getComputedStyle(ring!).width), 'icon.size.md', 1, { ...ctx, label: 'the ring box' });
    anchored(parseFloat(getComputedStyle(ring!).height), 'icon.size.md', 1, { ...ctx, label: 'the ring box height' });
    // The slot measures the ring's own size step, never a control floor.
    anchored(root!.getBoundingClientRect().width, 'icon.size.md', 1, { ...ctx, label: 'the ring slot width' });
    anchored(root!.getBoundingClientRect().height, 'icon.size.md', 1, { ...ctx, label: 'the ring slot height' });
  },
};
