/**
 * Play functions for the EmptyState stories.
 */
// Geometry is a band around a declared reference, never a one-sided compare.
import { expect, userEvent } from 'storybook/test';
import { anchored, anchorPx, motionSettled, revealed } from '../core/_kit/visual';
import { activations } from './EmptyState.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/** Query a data part element inside the story canvas.
 * @param ctx - Storybook play context.
 * @param part - Data part name.
 * @returns The element or null.
 */
const at = (ctx: Ctx, part: string) => ctx.canvasElement.querySelector(`[data-part="${part}"]`) as HTMLElement | null;
/** Query a data part element and assert that it exists.
 * @param ctx - Storybook play context.
 * @param part - Data part name.
 * @returns The matching element.
 */
const need = (ctx: Ctx, part: string): HTMLElement => {
  const el = at(ctx, part);
  expect(el, `the ${part} part is not in the frame`).not.toBeNull();
  return el as HTMLElement;
};
/** Read an argument as text.
 * @param ctx - Storybook play context.
 * @param key - Argument name.
 * @returns The argument value as a string.
 */
const text = (ctx: Ctx, key: string) => String(ctx.args?.[key] ?? '');

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: a named status region carrying its whole message and one real action. */
  Default: async (ctx) => {
    const root = need(ctx, 'root');
    const header = need(ctx, 'header');
    const body = need(ctx, 'body');
    const trigger = need(ctx, 'trigger') as HTMLButtonElement;

    await motionSettled(ctx);
    await expect(root.getAttribute('role'), 'the empty state is a status region').toBe('status');
    await expect(root.getAttribute('data-state'), 'the state is what this component IS').toBe('empty');
    await expect(header.textContent, 'the header names the state').toBe(text(ctx, 'title'));
    await expect(body.textContent, 'the body carries the description').toBe(text(ctx, 'description'));
    await expect(trigger.textContent, 'the trigger renders the action label').toBe(text(ctx, 'actionLabel'));
    await expect(trigger.disabled, 'the resting action is activatable').toBe(false);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);

    // The declared naming channel: the title names the region.
    const labelledby = root.getAttribute('aria-labelledby');
    await expect(labelledby, 'the region is named by its header').not.toBeNull();
    await expect(ctx.canvasElement.ownerDocument.getElementById(String(labelledby))?.textContent, 'the name IS the title').toBe(
      text(ctx, 'title'),
    );

    // The declared effect: activation calls `action`.
    activations.length = 0;
    await userEvent.click(trigger);
    await expect(activations, 'activating the trigger calls action').toEqual([[]]);
  },

  /** `empty` is the component's own state, so every declared part is in the frame at rest. */
  Empty: async (ctx) => {
    const root = need(ctx, 'root');
    for (const part of ['icon', 'header', 'body', 'trigger']) {
      await expect(at(ctx, part), `the ${part} part is in the empty frame`).not.toBeNull();
    }
    await expect(root.getAttribute('data-state'), 'the empty frame carries the empty state').toBe('empty');
    await motionSettled(ctx);
    await expect(revealed(need(ctx, 'icon')).revealed, 'the illustration is painted').toBe(true);
  },

  /** The message column: one inset for header and body, one glyph, one full-width 44 px action. */
  Geometry: async (ctx) => {
    const root = need(ctx, 'root');
    const icon = need(ctx, 'icon');
    const header = need(ctx, 'header');
    const body = need(ctx, 'body');
    const trigger = need(ctx, 'trigger');
    const box = (el: HTMLElement) => el.getBoundingClientRect();

    // The illustration steps down to icon.size.lg, the token sizing it, not its box.
    anchored(box(icon).width, 'icon.size.lg', 1, { ...ctx, label: 'the icon size' });
    anchored(box(icon).height, 'icon.size.lg', 1, { ...ctx, label: 'the icon size' });

    // Header and body share one inset; a mismatch is invisible to role assertions.
    anchored(box(header).left + 1, box(body).left + 1, 1, { ...ctx, label: 'header and body share one inset' });
    anchored(box(header).right, box(body).right, 1, { ...ctx, label: 'header and body share one width' });

    // The gap between the mark and the message is the root's own spacing token.
    anchored(box(header).top - box(icon).bottom, 'space.3', 1, { ...ctx, label: 'the icon-to-header gap' });

    // The one action clears the touch floor at every width.
    anchored(box(trigger).height, 44, 1, { ...ctx, label: 'the trigger height' });
    anchored(box(trigger).width, box(root).width, box(root).width - 44, { ...ctx, label: 'the trigger clears the touch floor' });
    anchored(box(trigger).width, box(root).width, box(root).width - box(trigger).width, {
      ...ctx,
      label: 'the action never runs wider than the message column',
    });
    anchored(anchorPx(ctx, 'icon.size.lg'), 'icon.size.lg', 1, { ...ctx, label: 'the declared icon token resolves' });
  },
};
