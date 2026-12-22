/** FabButton plays: interaction, hover and geometry assertions for each frame. */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, motionSettled, revealed } from '../core/_kit/visual';
import { ACTIONS } from './FabButton.fixtures';

/** The CSS `:hover` state is a real pointer state, not a dispatched event: it needs the CDP-backed
 *  locator, which moves the mouse, or `:hover` never matches in headless chromium. Reached LAZILY -- a
 *  module-scope `import` of the vitest browser context makes Storybook refuse the whole story, so no
 *  assertion in the file ever runs (rule 6).
 *  @param el - Element to hover or unhover.
 *  @param leave - When true, moves away instead of hovering.
 *  @returns A promise resolved when the pointer action completes. */
async function realHover(el: Element, leave = false): Promise<void> {
  if (!(globalThis as { __vitest_browser__?: unknown }).__vitest_browser__) return;
  try {
    const mod = (await import('vitest/browser')) as unknown as {
      page: { elementLocator(node: Element): { hover(o?: { force?: boolean }): Promise<void>; unhover(): Promise<void> } };
    };
    const loc = mod.page.elementLocator(el);
    if (leave) await loc.unhover();
    else await loc.hover({ force: true });
  } catch { /* off the browser mode there is no pointer to drive */ }
}

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/** Finds the root button element in the story canvas.
 *
 * @param c - Story context.
 * @returns The root button element, or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLButtonElement | null;
/** Reads the root element's data-state attribute.
 *
 * @param c - Story context.
 * @returns The state string, or empty.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/** Finds a data-part element in the story canvas.
 *
 * @param c - Story context.
 * @param part - Data-part name.
 * @returns The element, or null.
 */
const partOf = (c: Ctx, part: string) => c.canvasElement.querySelector(`[data-part="${part}"]`) as HTMLElement | null;
/** Finds the speed-dial container around an action part.
 *
 * @param c - Story context.
 * @returns The dial element, or null.
 */
const dialOf = (c: Ctx) => partOf(c, 'action')?.parentElement as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: in flow, extended, and one glyph leading a whole label. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root button is in the frame').not.toBeNull();
    await expect(root!.disabled, 'the resting FAB is not disabled').toBe(false);
    await expect(stateOf(ctx), 'the resting FAB carries no state').toBe('');
    // Read at rest: motionSettled disarms the wrapper's ambient breathe animation.
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
    anchored(Math.min(root!.getBoundingClientRect().height, 44), 44, 1, { ...ctx, label: 'the FAB clears the touch floor' });
    // Match sibling button hover feedback, then return to rest for the baseline.
    const view = ctx.canvasElement.ownerDocument.defaultView!;
    // Hover needs a real pointer; force skips the stability pre-check.
    await realHover(root!);
    await waitFor(() => expect(view.getComputedStyle(root!).filter, 'the FAB lifts on hover').not.toBe('none'));
    await realHover(root!, true);
    await waitFor(() => expect(view.getComputedStyle(root!).filter, 'the FAB drops back to rest').toBe('none'));
    // position=static is the in-flow form: it is not fixed and it occupies flow space.
    const css = ctx.canvasElement.ownerDocument.defaultView!.getComputedStyle(root!);
    await expect(css.position, 'a static FAB is not anchored to the viewport').not.toBe('fixed');
    await expect(partOf(ctx, 'label')!.hidden, 'the extended form renders its label').toBe(false);
    await expect(partOf(ctx, 'label')!.textContent, 'the label is the label prop').toBe(ctx.args?.label);
    // Activating the root opens the speed-dial with one named action part per item.
    await userEvent.click(root!);
    const actions = Array.from(ctx.canvasElement.querySelectorAll('[data-part="action"]')) as HTMLElement[];
    await expect(actions.length, 'one action part per item').toBe(ACTIONS.length);
    for (const [i, el] of actions.entries()) {
      const text = el.querySelector('[data-part="action-label"]')!.textContent;
      await expect(text, `action ${i} is named by its action-label`).toBe(ACTIONS[i].label);
      await expect(revealed(el).revealed, `action ${i}: ${revealed(el).why}`).toBe(true);
      anchored(el.getBoundingClientRect().height, 44, 1, { ...ctx, label: `action ${i} height` });
    }
    // Escape closes the dial and focus returns to the FAB.
    await userEvent.keyboard('{Escape}');
    await expect(dialOf(ctx)!.hidden, 'Escape closes the speed-dial').toBe(true);
    await expect(root!.ownerDocument.activeElement, 'focus returns to the FAB').toBe(root);
  },

  /** Pressed: the pointer-held state, which no arg can express -- the story is the gesture. */
  Active: async (ctx) => {
    const root = rootOf(ctx);
    await userEvent.pointer([{ target: root!, keys: '[MouseLeft>]' }]);
    await expect(stateOf(ctx), 'a held pointer puts the FAB in its pressed state').toContain('active');
    // The pressed filter stays visible even with reduced motion enabled.
    const view = ctx.canvasElement.ownerDocument.defaultView!;
    await waitFor(() => expect(view.getComputedStyle(root!).filter, 'the held FAB is visibly pressed').not.toBe('none'));
  },

  /** Disabled: not focusable, aria-disabled mirrors it, and activation emits nothing. */
  Disabled: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root!.disabled, 'a disabled FAB is not focusable').toBe(true);
    await expect(root!.getAttribute('aria-disabled'), 'aria-disabled mirrors the disabled prop').toBe('true');
    await expect(stateOf(ctx), 'the disabled state is on the root').toContain('disabled');
    await expect(dialOf(ctx)!.hidden, 'the speed-dial starts closed').toBe(true);
    root!.click();
    await expect(dialOf(ctx)!.hidden, 'a disabled FAB opens nothing').toBe(true);
  },

  /** Geometry: the glyph fills its slot and sits centred on the label's line. */
  Geometry: async (ctx) => {
    const root = rootOf(ctx)!;
    const icon = partOf(ctx, 'icon')!;
    const label = partOf(ctx, 'label')!;
    const glyph = icon.querySelector('svg') as SVGElement;
    // The pair that must agree: the slot's measured box and the glyph drawn inside it.
    anchored(glyph.getBoundingClientRect().width, icon.getBoundingClientRect().width, 1, { ...ctx, label: 'the glyph width' });
    anchored(glyph.getBoundingClientRect().height, icon.getBoundingClientRect().height, 1, { ...ctx, label: 'the glyph height' });
    // The glyph leads the label; their centres agree by band, never a literal.
    const ib = icon.getBoundingClientRect();
    const lb = label.getBoundingClientRect();
    anchored(ib.top + ib.height / 2, lb.top + lb.height / 2, 2, { ...ctx, label: 'the glyph centre against the label centre' });
    anchored(lb.left - ib.right, 'space.2', 1, { ...ctx, label: 'the icon leads, never trails' });
    // Label weight uses the --font-weight-medium token, not default 400.
    const view = ctx.canvasElement.ownerDocument.defaultView!;
    const medium = view.getComputedStyle(view.document.documentElement).getPropertyValue('--font-weight-medium').trim();
    await expect(view.getComputedStyle(label).fontWeight, 'the label carries the medium weight').toBe(medium);
    // text: whole -- one line, in full, never wrapped or ellipsised.
    await expect(ctx.canvasElement.ownerDocument.defaultView!.getComputedStyle(label).textOverflow, 'the label never ellipsises').not.toBe('ellipsis');
    anchored(label.scrollWidth, label.clientWidth, 1, { ...ctx, label: 'a whole label is never clipped by its own box' });
    anchored(Math.min(root.getBoundingClientRect().height, 44), 44, 1, { ...ctx, label: 'the FAB clears the touch floor' });
  },
};
