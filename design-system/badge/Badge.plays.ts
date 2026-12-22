/**
 * Play assertions for Badge; geometry is a band around a declared reference, never one-sided.
 */
import { expect, userEvent } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import { defaultMessage } from '../messages';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Finds a part element by its data-part name.
 *
 * @param c - Play context with the canvas element.
 * @param name - Data-part name to query.
 * @returns The matching element or null.
 */
const partOf = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Returns the badge root span.
 *
 * @param c - Play context with the canvas element.
 * @returns The root span or null.
 */
const rootOf = (c: Ctx) => partOf(c, 'root') as HTMLSpanElement | null;
/**
 * Reads the root data-state attribute.
 *
 * @param c - Play context with the canvas element.
 * @returns The state string, or an empty string when absent.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The whole chip: five parts in their declared order, both affordances real, the floor met. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    const icon = partOf(ctx, 'icon');
    const label = partOf(ctx, 'label');
    const count = partOf(ctx, 'badge');
    const close = partOf(ctx, 'close') as HTMLButtonElement | null;
    await expect(root, 'the root is in the frame').not.toBeNull();
    for (const name of ['label', 'icon', 'badge', 'close']) await expect(partOf(ctx, name), name).not.toBeNull();
    await expect(root!.tagName.toLowerCase(), 'the root is a span: a span cannot take the native attribute').toBe('span');
    await expect(root!.getAttribute('aria-label'), 'the label is the badge accessible name').toBe(String(ctx.args?.['label']));
    await expect(label!.textContent, 'the label renders in full').toBe(String(ctx.args?.['label']));
    await expect(count!.textContent, 'the count renders the number it was given').toBe(String(ctx.args?.['count']));
    await expect(icon!.tagName.toLowerCase(), 'the tone glyph is a drawn svg').toBe('svg');
    await expect(icon!.querySelector('path, circle, rect, line'), 'the status is never colour alone: the glyph carries it').not.toBeNull();
    await expect(close!.tagName.toLowerCase(), 'the close part is a real button').toBe('button');
    await expect(close!.getAttribute('aria-label'), 'the close is named by the library own word').toBe(defaultMessage('badge', 'remove'));
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
    // Compact: height floor is component.badge.size; the close is a 16px square.
    anchored(root!.getBoundingClientRect().height, 'component.badge.size', 1, { ...ctx, label: 'the root height' });
    anchored(close!.getBoundingClientRect().width, 'icon.size.sm', 1, { ...ctx, label: 'the close control width' });
    anchored(close!.getBoundingClientRect().height, 'icon.size.sm', 1, { ...ctx, label: 'the close control height' });
    // Declared order icon-label-badge: each gap is banded against its spacing token.
    const ib = icon!.getBoundingClientRect(), lb = label!.getBoundingClientRect(), cb = count!.getBoundingClientRect();
    anchored(lb.left - ib.right, 'space.1', 1, { ...ctx, label: 'the icon-to-label gap' });
    anchored(cb.left - lb.right, 'space.1', 1, { ...ctx, label: 'the label-to-count gap' });
    // Root renders inert (role status, not focusable); the close owns the interaction.
    await expect(root!.getAttribute('role'), 'a chip that carries a close is not a toggle').toBe('status');
    await expect(root!.getAttribute('tabindex'), 'an inert root is not focusable').toBeNull();
  },

  /** Selected: the chip IS the button, pressed, and the state is a named carrier on the root. */
  Selected: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root is in the frame').not.toBeNull();
    await expect(root!.getAttribute('role'), 'a selectable chip with no close is the declared button').toBe('button');
    await expect(root!.getAttribute('aria-pressed'), 'the selected chip is pressed').toBe('true');
    await expect(stateOf(ctx), 'the selected state is a carrier on the root').toContain('selected');
    await expect(root!.getAttribute('aria-label'), 'the label is still the accessible name').toBe(String(ctx.args?.['label']));
    // This frame carries the button root with no close in the DOM.
    await expect(partOf(ctx, 'close'), 'no close renders in the frame that needs the button root').toBeNull();
  },

  /** Disabled: announced rather than native, and activation is refused. */
  Disabled: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root is in the frame').not.toBeNull();
    await expect(root!.getAttribute('aria-disabled'), 'a span cannot take the native attribute, so it is announced').toBe('true');
    await expect(stateOf(ctx), 'the disabled state is a carrier on the root').toContain('disabled');
    await expect(root!.getAttribute('aria-pressed'), 'a disabled chip is not a pressed toggle').toBeNull();
    const before = stateOf(ctx);
    await userEvent.click(root!);
    await expect(stateOf(ctx), 'a disabled chip takes no activation').toBe(before);
    await expect(partOf(ctx, 'close')!.getAttribute('aria-disabled'), 'the close is disabled with its chip').toBe('true');
  },

  /** Pressed: the pointer-held state, which no arg can express -- the story is the gesture. */
  Active: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root is in the frame').not.toBeNull();
    await expect(stateOf(ctx), 'the resting chip is not pressed').not.toContain('active');
    await userEvent.pointer([{ target: root!, keys: '[MouseLeft>]' }]);
    await expect(stateOf(ctx), 'a held pointer puts the chip in its pressed state').toContain('active');
  },

  /** Geometry: the glyph against its slot, and the glyph against the word it qualifies. */
  Geometry: async (ctx) => {
    const root = rootOf(ctx);
    const icon = partOf(ctx, 'icon');
    const label = partOf(ctx, 'label');
    await expect(icon, 'the icon part is in the frame').not.toBeNull();
    await expect(icon!.tagName.toLowerCase(), 'the icon part IS the glyph').toBe('svg');
    await expect(icon!.getAttribute('viewBox'), 'the glyph is drawn on its pack grid').toBe('0 0 24 24');
    await motionSettled(ctx);
    anchored(parseFloat(getComputedStyle(icon!).width), 'icon.size.sm', 1, { ...ctx, label: 'the glyph box' });
    anchored(root!.getBoundingClientRect().height, 'component.badge.size', 1, { ...ctx, label: 'the chip height' });
    // Await the 260ms ds-flag-pop entry so the measured box is layout, not paint.
    await Promise.all(icon!.getAnimations().map((a) => a.finished));
    // One line: the glyph's vertical centre and the label's centre must agree.
    const ib = icon!.getBoundingClientRect(), lb = label!.getBoundingClientRect();
    anchored(ib.top + ib.height / 2, lb.top + lb.height / 2, 2, { ...ctx, label: 'the glyph centre against the label centre' });
  },
};
