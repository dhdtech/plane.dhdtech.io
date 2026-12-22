/**
 * Play functions for the PageTransition stories.
 *
 * Geometry is a band around a declared reference, never a one-sided compare.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown>; label?: string; canvas?: number; viewport?: number };
/**
 * Find a named part in the story canvas.
 *
 * @param c - Story context.
 * @param name - Part name.
 * @returns The part element or null.
 */
const part = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Find the incoming or outgoing page element.
 *
 * @param c - Story context.
 * @param which - Page direction.
 * @returns The page element or null.
 */
const page = (c: Ctx, which: 'incoming' | 'outgoing') => c.canvasElement.querySelector(`[data-page="${which}"]`) as HTMLElement | null;
/**
 * Return the navigation button.
 *
 * @param c - Story context.
 * @returns The button element.
 */
const navigate = (c: Ctx) => c.canvasElement.querySelector('section button') as HTMLButtonElement;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: an outlet and a hidden overlay, nothing transitioning. */
  Default: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root, 'the root is in the frame').not.toBeNull();
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
    const overlay = part(ctx, 'overlay');
    await expect(overlay, 'the overlay part is in every frame').not.toBeNull();
    await expect(overlay!.hidden, 'a resting overlay is hidden, never an invisible layer that swallows clicks').toBe(true);
    await expect(overlay!.getAttribute('aria-hidden'), 'the overlay is never in the accessibility tree').toBe('true');
    await expect(root!.getAttribute('data-state'), 'nothing is running at rest').toBeNull();
    await expect(page(ctx, 'incoming'), 'the outlet is mounted').not.toBeNull();
    // Destination is visible at rest; an unscoped opacity-0 blanks the outlet.
    await expect(getComputedStyle(page(ctx, 'incoming')!).opacity, 'the outlet is visible at rest').toBe('1');
    await expect(page(ctx, 'outgoing'), 'no page is retained at rest').toBeNull();
    // The declared duration reaches the DOM as --pt-half, halved per phase.
    await expect(getComputedStyle(root!).getPropertyValue('--pt-half').trim()).toBe('600ms');
  },

  /** A navigation: both pages mounted, then the incoming page alone, filling the outlet. */
  Running: async (ctx) => {
    const root = part(ctx, 'root')!;
    await userEvent.click(navigate(ctx));
    await waitFor(() => expect(root.getAttribute('data-state'), 'the transition announces itself').toBe('running'), {
      timeout: 4000,
    });
    const outgoing = page(ctx, 'outgoing');
    const incoming = page(ctx, 'incoming');
    await expect(outgoing, 'the outgoing page stays mounted while the transition runs').not.toBeNull();
    await expect(incoming, 'the incoming page is mounted while the transition runs').not.toBeNull();
    // The retained page is leaving: unreachable by tab and screen readers.
    await expect(outgoing!.hasAttribute('inert'), 'the retained page leaves the tab order').toBe(true);
    await expect(outgoing!.getAttribute('aria-hidden'), 'the retained page leaves the accessibility tree').toBe('true');
    // The incoming page paints at final size under the overlay before reveal.
    await motionSettled(ctx);
    anchored(incoming!.getBoundingClientRect().width, 'canvas', 1, {
      ...ctx,
      canvas: root.clientWidth,
      label: 'the incoming page against the outlet it fills',
    });
    await expect(part(ctx, 'overlay')!.hidden, 'the overlay is a real layer while running').toBe(false);

    await waitFor(() => expect(root.getAttribute('data-state'), 'the running state clears when the run ends').toBeNull(), {
      timeout: 4000,
    });
    await expect(page(ctx, 'outgoing'), 'the outgoing page is removed when the transition ends').toBeNull();
    await expect(part(ctx, 'overlay')!.hidden, 'the overlay leaves the layer stack').toBe(true);
    const tail = page(ctx, 'incoming')!;
    const box = tail.getBoundingClientRect();
    const rootBox = root.getBoundingClientRect();
    const fill = (box.width * box.height) / Math.max(1, rootBox.width * rootBox.height);
    await expect(fill, 'the incoming page ends at at least 90% of the outlet').toBeGreaterThan(0.89);
  },

  /** Geometry: the outlet is sized, and the overlay covers the outlet it draws over. */
  Geometry: async (ctx) => {
    const root = part(ctx, 'root')!;
    const layer = part(ctx, 'overlay')!;
    // The room given is the host content box, as the sizing check reads it.
    const doc = ctx.canvasElement.ownerDocument;
    const host = (doc.querySelector('#storybook-root') ?? doc.body) as HTMLElement;
    await motionSettled(ctx);
    const pad = getComputedStyle(host);
    const given = host.clientWidth - parseFloat(pad.paddingLeft || '0') - parseFloat(pad.paddingRight || '0');
    anchored(root.getBoundingClientRect().width, 'canvas', 2, { ...ctx, canvas: given, label: 'the outlet against the room it is given' });
    // The outlet and its page are the same box; the page never overflows.
    anchored(page(ctx, 'incoming')!.getBoundingClientRect().width, 'canvas', 1, {
      ...ctx,
      canvas: root.clientWidth,
      label: 'the incoming page against the outlet it fills',
    });
    // The overlay is a layer, never an in-flow box that pushes the outlet.
    await expect(getComputedStyle(layer).position, 'the overlay is out of flow').toBe('absolute');
    await expect(getComputedStyle(root).overflow, 'the outlet clips its own patterns').toBe('hidden');
  },
};
