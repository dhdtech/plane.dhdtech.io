/** Play helpers for the IconButton stories. */
import { expect, userEvent } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/** Returns the root button. @param c - the play context. @returns the button or null. */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLButtonElement | null;
/** Returns the root data-state. @param c - the play context. @returns state text. */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/** Returns a named part element. @param c - context. @param part - part name. @returns element or null. */
const partOf = (c: Ctx, part: string) => c.canvasElement.querySelector(`[data-part="${part}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: enabled, painted, square enough to tap, and named by its label alone. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root button is in the frame').not.toBeNull();
    await expect(root!.disabled, 'the resting button is not disabled').toBe(false);
    await expect(root!.getAttribute('aria-busy'), 'the resting button is not busy').toBeNull();
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
    anchored(root!.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the root height' });
    anchored(root!.getBoundingClientRect().width, 44, 1, { ...ctx, label: 'the root clears the touch floor' });
    // Name comes from the label prop; no visible text supplies it here.
    await expect(root!.getAttribute('aria-label'), 'the accessible name is the label prop').toBe(ctx.args?.label);
    await expect(partOf(ctx, 'tooltip')!.hidden, 'the tooltip never names the control: it is hidden at rest').toBe(true);
  },

  /** Busy: aria-busy, the indicator in the icon's slot, and a box that never moves. */
  Loading: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root!.getAttribute('aria-busy'), 'a busy button announces itself').toBe('true');
    await expect(stateOf(ctx), 'the busy state is on the root').toContain('loading');
    await expect(partOf(ctx, 'indicator'), 'the indicator renders').not.toBeNull();
    await expect(partOf(ctx, 'indicator')!.hidden, 'the indicator is in the busy frame').toBe(false);
    // Loading replaces the glyph while the button keeps its size.
    await expect(partOf(ctx, 'icon'), 'the indicator REPLACES the icon').toBeNull();
    // Busy stays in tab order: aria-disabled names it, never the native attribute.
    await expect(root!.getAttribute('aria-disabled'), 'a busy button is named unavailable').toBe('true');
    await expect(root!.disabled, 'a busy button is not removed from the tab order').toBe(false);
    // The spinner runs; asserted before `motionSettled` stills the box.
    const spinner = partOf(ctx, 'indicator')!.querySelector('[aria-hidden="true"]') as HTMLElement | null;
    await expect(spinner, 'the busy indicator carries a spinner').not.toBeNull();
    await expect(getComputedStyle(spinner!).animationName, 'the spinner runs while the button is busy').toBe('spin');
    await motionSettled(ctx);
    anchored(root!.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the busy box height' });
  },

  /** Disabled: out of the tab order, and activation emits nothing. */
  Disabled: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root!.disabled, 'a disabled button is not focusable').toBe(true);
    await expect(stateOf(ctx), 'the disabled state is on the root').toContain('disabled');
    root!.focus();
    await expect(root!.ownerDocument.activeElement, 'a disabled button refuses focus').not.toBe(root);
  },

  /** Pressed: the pointer-held state, which no arg can express -- the story is the gesture. */
  Active: async (ctx) => {
    const root = rootOf(ctx);
    await userEvent.pointer([{ target: root!, keys: '[MouseLeft>]' }]);
    await expect(stateOf(ctx), 'a held pointer puts the button in its pressed state').toContain('active');
  },

  /** Geometry: the glyph fills its slot exactly, and the slot is the icon-size token, not a number. */
  Geometry: async (ctx) => {
    const root = rootOf(ctx)!;
    const icon = partOf(ctx, 'icon')!;
    const glyph = icon.querySelector('svg') as SVGElement;
    // The pair that must agree: slot box and glyph drawn inside it.
    await motionSettled(ctx);
    anchored(glyph.getBoundingClientRect().width, icon.getBoundingClientRect().width, 1, { ...ctx, label: 'the glyph width' });
    anchored(glyph.getBoundingClientRect().height, icon.getBoundingClientRect().height, 1, { ...ctx, label: 'the glyph height' });
    // The slot is an icon.size.* token, so the glyph stays within it.
    anchored(icon.getBoundingClientRect().width, 'icon-size-md', 1, { ...ctx, label: 'the icon slot width' });
    anchored(root.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the icon never shrinks the 44px target' });
  },
};
