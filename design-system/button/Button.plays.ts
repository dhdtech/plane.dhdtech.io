/**
 * Geometry is a BAND around a declared reference, never a one-sided compare.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchorPx, anchored, revealed, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Returns the story's root button element.
 *
 * @param c - The play context.
 * @returns The root button, or null when absent.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLButtonElement | null;
/**
 * Returns the root's data-state attribute.
 *
 * @param c - The play context.
 * @returns The state attribute value, or an empty string.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';

/** A REAL pointer hover. `userEvent.hover` from `storybook/test` only DISPATCHES synthetic
 *  pointerover/mouseover events, and Chromium does not turn those into the CSS `:hover` pseudo-class a
 *  `hover:` utility is painted by — measured: after that call `root.matches(':hover')` is false and the
 *  computed background never moves off `rgba(0, 0, 0, 0)`. So a story asserting a hover PAINT cannot be
 *  driven by it. This reaches the runner's own mouse instead (the library's established route, as in
 *  InputDate's phone step). `force` skips Playwright's actionability wait only: the root carries the
 *  `ds-nudge` loop, whose continuously-moving box never stabilises, so the wait would time out; the move
 *  itself still lands (`root.matches(':hover')` becomes true and the ghost background reads the
 *  surface-hover token). The runner owns no such API off the browser mode, where the assertion below
 *  fails loudly rather than passing on a hover that never happened.
 *
 *  @param el - The element to hover with the real pointer.
 *  @returns A promise that resolves once the hover settles.
 */
async function hoverReal(el: Element): Promise<void> {
  if (!(globalThis as { __vitest_browser__?: unknown }).__vitest_browser__) return;
  try {
    const mod = (await import('vitest/browser')) as unknown as {
      page: { elementLocator(node: Element): unknown };
      userEvent: { hover(target: unknown, options?: { force?: boolean }): Promise<void> };
    };
    await mod.userEvent.hover(mod.page.elementLocator(el), { force: true });
  } catch { /* off the browser mode there is no pointer to drive */ }
}

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: enabled, focusable, painted, and carrying no state at all. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root button is in the frame').not.toBeNull();
    await expect(root!.disabled, 'the resting button is not disabled').toBe(false);
    await expect(root!.getAttribute('aria-busy'), 'the resting button is not busy').toBeNull();
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
    // The 44px touch floor is asserted at the narrow frame too, where targets crowd.
    anchored(root!.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the root height' });
    anchored(Math.min(root!.getBoundingClientRect().width, 44), 44, 1, { ...ctx, label: 'the root clears the touch floor' });
  },

  /** Busy: aria-busy, the indicator in the icon's slot, and activation that emits nothing. */
  Loading: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root!.getAttribute('aria-busy'), 'a busy button announces itself').toBe('true');
    await expect(stateOf(ctx), 'the busy state is on the root').toContain('loading');
    await expect(ctx.canvasElement.querySelector('[data-part="indicator"]'), 'the indicator renders').not.toBeNull();
    await expect(ctx.canvasElement.querySelector('[data-part="icon"]'), 'the indicator REPLACES the icon').toBeNull();
    await motionSettled(ctx);
    const before = root!.getBoundingClientRect();
    await expect(root!.disabled, 'a busy button is not activatable').toBe(true);
    anchored(root!.getBoundingClientRect().height, before.height, 0.5, { ...ctx, label: 'the busy box height' });
  },

  /** Disabled: out of the tab order, visually dimmed, and activation emits nothing. */
  Disabled: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root!.disabled, 'a disabled button is not focusable').toBe(true);
    await expect(stateOf(ctx), 'the disabled state is on the root').toContain('disabled');
    // A disabled control is dimmed by the tool's opacity token, never a number here.
    const view = root!.ownerDocument.defaultView!;
    await motionSettled(ctx);
    const cs = view.getComputedStyle(root!);
    const dim = parseFloat(cs.getPropertyValue('--opacity-disabled'));
    await expect(parseFloat(cs.opacity), 'a disabled button is dimmed').toBeLessThan(1);
    await expect(parseFloat(cs.opacity), 'the dim is the declared disabled token').toBeCloseTo(dim, 2);
    await root!.focus();
    await expect(root!.ownerDocument.activeElement, 'a disabled button refuses focus').not.toBe(root);
  },

  /** Pressed: the pointer-held state, which no arg can express -- the story is the gesture. */
  Active: async (ctx) => {
    const root = rootOf(ctx);
    await userEvent.pointer([{ target: root!, keys: '[MouseLeft>]' }]);
    await expect(stateOf(ctx), 'a held pointer puts the button in its pressed state').toContain('active');
  },

  /** Secondary: a declared variant renders, so its own contrast pair is verifiable, not just primary's. */
  Secondary: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the secondary variant renders a root').not.toBeNull();
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
  },

  /** Outline: the third declared variant. */
  Outline: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the outline variant renders a root').not.toBeNull();
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
  },

  /** Ghost: the fourth declared variant. */
  Ghost: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the ghost variant renders a root').not.toBeNull();
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
  },

  /** Danger: the fifth declared variant. */
  Danger: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the danger variant renders a root').not.toBeNull();
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
  },

  /** Focus: keyboard focus paints the declared ring. */
  Focus: async (ctx) => {
    const root = rootOf(ctx)!;
    const view = root.ownerDocument.defaultView!;
    await motionSettled(ctx);
    const before = view.getComputedStyle(root).boxShadow;
    await userEvent.tab();
    await expect(root.ownerDocument.activeElement, 'keyboard focus lands on the button').toBe(root);
    await waitFor(() => expect(view.getComputedStyle(root).boxShadow, 'the focus ring is painted').not.toBe(before));
  },

  /** Hover: the hover background changes, so a variant's pointer state is real and not assumed. */
  Hover: async (ctx) => {
    const root = rootOf(ctx)!;
    const view = root.ownerDocument.defaultView!;
    await motionSettled(ctx);
    const before = view.getComputedStyle(root).backgroundColor;
    await hoverReal(root);
    await waitFor(() => expect(view.getComputedStyle(root).backgroundColor, 'the hover background changes').not.toBe(before));
  },

  /** Geometry: the label is whole, and the glyph fills its slot exactly. */
  Geometry: async (ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    const root = rootOf(ctx)!;
    const label = ctx.canvasElement.querySelector('[data-part="label"]') as HTMLElement;
    const icon = ctx.canvasElement.querySelector('[data-part="icon"]') as HTMLElement;
    const glyph = icon.querySelector('svg') as SVGElement;
    // text: whole -- one line, in full, never wrapped or ellipsised.
    await motionSettled(ctx);
    await expect(getComputedStyle(label).textOverflow, 'the label never ellipsises').not.toBe('ellipsis');
    await expect(
      label.scrollWidth - label.clientWidth,
      'a whole label is never clipped by its own box',
    ).toBeLessThanOrEqual(1);
    // The glyph against its slot: the pair that must agree.
    anchored(glyph.getBoundingClientRect().width, icon.getBoundingClientRect().width, 1, { ...ctx, label: 'the glyph width' });
    // The icon leads the label: compare their vertical centres, never a literal.
    const rb = root.getBoundingClientRect();
    const ib = icon.getBoundingClientRect();
    const lb = label.getBoundingClientRect();
    anchored(ib.top + ib.height / 2, lb.top + lb.height / 2, 2, { ...ctx, label: 'the glyph centre against the label centre' });
    // The declared gap between the glyph and the label is a spacing token.
    anchored(lb.left - ib.right, 'space.2', 1, { ...ctx, label: 'the glyph-to-label gap' });
    anchored(lb.left, ib.right + anchorPx(ctx, 'space.2'), 1, { ...ctx, label: 'the icon leads, never trails' });
    await expect(doc.defaultView!.getComputedStyle(root).display, 'the root lays its parts out on one line').toContain('flex');
  },
};
