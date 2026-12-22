/**
 * Geometry is a band around a declared reference, never a one-sided compare; uses the
 * `anchored` and `revealed` helpers from `_kit/visual`.
 */
import { expect, waitFor } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Find a named part in the story frame, asserting it exists.
 *
 * @param ctx - Story context.
 * @param name - The part name.
 * @returns The part element.
 */
const part = (ctx: Ctx, name: string): HTMLElement => {
  const el = ctx.canvasElement.querySelector(`[data-part="${name}"]`);
  expect(el, `[data-part="${name}"] is in the frame`).not.toBeNull();
  return el as HTMLElement;
};
/**
 * The avatar root element.
 *
 * @param ctx - Story context.
 * @returns The avatar root element.
 */
const rootOf = (ctx: Ctx) => part(ctx, 'root');
/**
 * The avatar root's data-state attribute.
 *
 * @param ctx - Story context.
 * @returns The avatar root's data-state attribute.
 */
const stateOf = (ctx: Ctx) => rootOf(ctx).getAttribute('data-state');
/**
 * The centre point of a bounding box.
 *
 * @param b - The bounding rect.
 * @returns The centre point of a bounding box.
 */
const centre = (b: DOMRect) => [b.left + b.width / 2, b.top + b.height / 2] as const;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The src-less side of the fork: the initials are the frame, and there is no state to announce. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(stateOf(ctx), 'an avatar with no source is in no state').toBeNull();
    await expect(ctx.canvasElement.querySelector('img'), 'no image is mounted without a source').toBeNull();
    await expect(part(ctx, 'initials').textContent, 'the initials derive from the name').toBe('AL');
    await expect(part(ctx, 'label').textContent, 'the label part carries the name').toBe('Ada Lovelace');
    await motionSettled(ctx);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
    // The floor is the declared token, read by probe, never the number 44.
    anchored(root.getBoundingClientRect().height, 'component.avatar.size.md', 1, { ...ctx, label: 'the avatar box' });
  },

  /** The pending side: the skeleton is the frame and the initials are withheld, never shown as content. */
  Loading: async (ctx) => {
    const root = rootOf(ctx);
    await expect(stateOf(ctx), 'a forced pending frame is the loading state').toBe('loading');
    await expect(
      ctx.canvasElement.querySelector('img'),
      'a forced pending frame issues no request, so no image is mounted and the network stays idle',
    ).toBeNull();
    await expect(part(ctx, 'initials').hidden, 'a pending frame withholds the initials').toBe(true);
    await expect(part(ctx, 'label').textContent, 'the label part carries the name').toBe('Ada Lovelace');
    await motionSettled(ctx);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
    // The badge is declared one: present, hidden because no status is set.
    await expect(part(ctx, 'badge').hidden, 'the badge has nothing to say and is hidden').toBe(true);
    // The frame still clears the declared box, so the row never squashes.
    anchored(root.getBoundingClientRect().height, 'component.avatar.size.md', 1, { ...ctx, label: 'the pending box' });
  },

  /** The failed side: the fallback replaces the initials, and the state reaches the element that carries it. */
  Error: async (ctx) => {
    await waitFor(() => expect(stateOf(ctx), 'the failed load reaches the root').toBe('error'));
    await expect(part(ctx, 'initials').textContent, 'a failed load draws the initials from the name').toBe('AL');
    await expect(part(ctx, 'initials').hidden, 'the initials are the frame a failed load draws').toBe(false);
    await motionSettled(ctx);
    await expect(revealed(rootOf(ctx)).revealed, revealed(rootOf(ctx)).why).toBe(true);
  },

  /** presence: online -- the declared value draws its dot, and the dot carries a shape, not colour alone. */
  Online: async (ctx) => {
    const badge = part(ctx, 'badge');
    await expect(badge.hidden, 'a declared presence value draws its dot').toBe(false);
    await expect(badge.querySelector('svg'), 'the presence carries a glyph, never a colour alone').not.toBeNull();
  },
  /** presence: active -- the declared value draws its dot, and the dot carries a shape, not colour alone. */
  Active: async (ctx) => {
    const badge = part(ctx, 'badge');
    await expect(badge.hidden, 'a declared presence value draws its dot').toBe(false);
    await expect(badge.querySelector('svg'), 'the presence carries a glyph, never a colour alone').not.toBeNull();
  },
  /** presence: away -- the declared value draws its dot, and the dot carries a shape, not colour alone. */
  Away: async (ctx) => {
    const badge = part(ctx, 'badge');
    await expect(badge.hidden, 'a declared presence value draws its dot').toBe(false);
    await expect(badge.querySelector('svg'), 'the presence carries a glyph, never a colour alone').not.toBeNull();
  },
  /** presence: idle -- the declared value draws its dot, and the dot carries a shape, not colour alone. */
  Idle: async (ctx) => {
    const badge = part(ctx, 'badge');
    await expect(badge.hidden, 'a declared presence value draws its dot').toBe(false);
    await expect(badge.querySelector('svg'), 'the presence carries a glyph, never a colour alone').not.toBeNull();
  },
  /** presence: busy -- the declared value draws its dot, and the dot carries a shape, not colour alone. */
  Busy: async (ctx) => {
    const badge = part(ctx, 'badge');
    await expect(badge.hidden, 'a declared presence value draws its dot').toBe(false);
    await expect(badge.querySelector('svg'), 'the presence carries a glyph, never a colour alone').not.toBeNull();
  },
  /** presence: offline -- the declared value draws its dot, and the dot carries a shape, not colour alone. */
  Offline: async (ctx) => {
    const badge = part(ctx, 'badge');
    await expect(badge.hidden, 'a declared presence value draws its dot').toBe(false);
    await expect(badge.querySelector('svg'), 'the presence carries a glyph, never a colour alone').not.toBeNull();
  },
  /** presence: inactive -- the declared value draws its dot, and the dot carries a shape, not colour alone. */
  Inactive: async (ctx) => {
    const badge = part(ctx, 'badge');
    await expect(badge.hidden, 'a declared presence value draws its dot').toBe(false);
    await expect(badge.querySelector('svg'), 'the presence carries a glyph, never a colour alone').not.toBeNull();
  },

  /** Computed values BETWEEN the elements that must agree -- never a literal, never an element against itself. */
  Geometry: async (ctx) => {
    const root = rootOf(ctx);
    const initials = part(ctx, 'initials');
    const badge = part(ctx, 'badge');
    await motionSettled(ctx);
    const r = root.getBoundingClientRect();
    const i = initials.getBoundingClientRect();
    const b = badge.getBoundingClientRect();

    // The root is the square its token declares.
    anchored(r.width, r.height, 0.5, { ...ctx, label: 'the root is square' });
    // The content against the box that centres it: both centres agree on both axes.
    anchored(centre(i)[0], centre(r)[0], 0.5, { ...ctx, label: 'the initials centre horizontally' });
    anchored(centre(i)[1], centre(r)[1], 0.5, { ...ctx, label: 'the initials centre vertically' });
    // The badge is pinned to the trailing bottom corner of the root.
    anchored(b.right, r.right, 0.5, { ...ctx, label: 'the badge sits on the root trailing edge' });
    anchored(b.bottom, r.bottom, 0.5, { ...ctx, label: 'the badge sits on the root bottom edge' });
    // Nothing the component draws escapes its own box.
    anchored(b.width, b.height, 0.5, { ...ctx, label: 'the status badge is square' });
  },
};
