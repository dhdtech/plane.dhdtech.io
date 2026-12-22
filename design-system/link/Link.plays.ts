/** Play helpers for the Link stories. */
import { expect, fireEvent } from 'storybook/test';
import { anchorPx, anchored, revealed, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/** Returns the root anchor. @param c - context. @returns anchor or null. */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLAnchorElement | null;
/** Returns the root state string. @param c - context. @returns state text. */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/** Returns an element's bounding box. @param el - element. @returns the DOMRect. */
const box = (el: Element) => el.getBoundingClientRect();

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: an anchor, focusable, painted, carrying no state, and a real 44x44 target. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root anchor is in the frame').not.toBeNull();
    await expect(root!.tagName.toLowerCase(), 'the root is an anchor').toBe('a');
    await expect(root!.getAttribute('href'), 'the root resolves to the destination').toBe(
      'https://plane.example.com/acme/website-redesign/cycles/12',
    );
    await expect(root!.getAttribute('role'), 'the root is a link').toBe('link');
    await expect(stateOf(ctx), 'the resting link carries no state').toBe('');
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
    // The stand-alone target floor, asserted on the box the frame actually paints.
    anchored(box(root!).height, 44, 1, { ...ctx, label: 'the root height' });
    const linkWidth = box(root!).width;
    const touchFloor = anchorPx(ctx, 'component.field.height');
    await expect(linkWidth, 'the root clears the touch floor').toBeGreaterThanOrEqual(touchFloor);
    // The variant's declared effect: the external anchor is safe to open in a new tab.
    await expect(root!.getAttribute('rel'), 'an external link carries rel=noopener noreferrer').toBe(
      'noopener noreferrer',
    );
    // The hint is `whole` and comes from the contract's message catalogue.
    const hint = ctx.canvasElement.querySelector('[data-part="external-hint"]') as HTMLElement;
    await expect(hint.textContent, 'the hint renders its declared message').toBe('(opens in new tab)');
  },

  /** Pressed: the pointer-held state, which no arg can express -- the story is the gesture. */
  Active: async (ctx) => {
    const root = rootOf(ctx)!;
    fireEvent.pointerDown(root);
    await expect(stateOf(ctx), 'a held pointer puts the link in its pressed state').toContain('active');
    fireEvent.pointerUp(root);
    await expect(stateOf(ctx), 'releasing the pointer takes the state off again').toBe('');
  },

  /** Geometry: the glyph fills its declared slot, and the hint stays whole beside it. */
  Geometry: async (ctx) => {
    const root = rootOf(ctx)!;
    const icon = ctx.canvasElement.querySelector('[data-part="icon"]') as SVGElement;
    const hint = ctx.canvasElement.querySelector('[data-part="external-hint"]') as HTMLElement;
    // The glyph is the declared `icon.size.sm` box, measured against the token itself.
    await motionSettled(ctx);
    anchored(box(icon).width, 'icon.size.sm', 1, { ...ctx, label: 'the glyph width' });
    anchored(box(icon).height, 'icon.size.sm', 1, { ...ctx, label: 'the glyph height' });
    // text: whole -- one line, in full, never wrapped or ellipsised.
    await expect(getComputedStyle(hint).textOverflow, 'the hint never ellipsises').not.toBe('ellipsis');
    anchored(hint.scrollWidth, hint.clientWidth, 1, { ...ctx, label: 'a whole hint is never clipped by its own box' });
    // Glyph and hint share one line: assert their vertical centres agree.
    anchored(
      box(icon).top + box(icon).height / 2,
      box(hint).top + box(hint).height / 2,
      2,
      { ...ctx, label: 'the glyph centre against the hint centre' },
    );
    // The icon is a sibling of the label and the root lays them out on one line.
    await expect(getComputedStyle(root).display, 'the root lays its parts out on one line').toContain('flex');
  },
};
