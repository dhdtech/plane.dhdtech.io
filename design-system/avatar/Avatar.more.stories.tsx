/** Extra Avatar stories covering the size ramp and fallback vocabulary frames. */
// The size ramp and fallback vocabulary frames the generated stories cannot carry.
import { expect } from 'storybook/test';
import { Avatar } from './Avatar';

/** Every declared size step, so the `size` prop is visible to a screenshot and to the probe below. */
const SIZES = ['sm', 'md', 'lg'] as const;
/** Every fallback form the stress vocabulary declares: a word, a diacritic and an emoji. */
const FALLBACKS = ['Sem imagem', 'Ação', '🚀'];

type Ctx = { canvasElement: HTMLElement };

/**
 * Collect every avatar root element in the canvas.
 *
 * @param ctx - Story play context.
 * @returns The root elements.
 */
const rootsOf = (ctx: Ctx) => Array.from(ctx.canvasElement.querySelectorAll('[data-part="root"]')) as HTMLElement[];
/**
 * Read the bounding rect of a root's initials element.
 *
 * @param root - Avatar root element.
 * @returns The initials bounding rect.
 */
const initialsOf = (root: HTMLElement) => (root.querySelector('[data-part="initials"]') as HTMLElement).getBoundingClientRect();
/**
 * Check whether an inner rect sits within an outer rect.
 *
 * @param inner - Inner bounding rect.
 * @param outer - Outer bounding rect.
 * @returns True when inner fits inside outer.
 */
const inside = (inner: DOMRect, outer: DOMRect) =>
  inner.left >= outer.left - 0.5 && inner.right <= outer.right + 0.5 && inner.top >= outer.top - 0.5 && inner.bottom <= outer.bottom + 0.5;

const meta = {
  title: 'Data Display/Avatar',
  component: Avatar,
  tags: ['!autodocs'],
  parameters: { layout: 'centered' },
};
export default meta;

/** Every size step in a row, so the ramp is one frame rather than three invisible prop values. */
export const Sizes = {
  render: () => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-6)' }}>
      {SIZES.map((size) => (
        <Avatar key={size} name="Ada Lovelace" size={size} />
      ))}
    </div>
  ),
  play: async (ctx: Ctx) => {
    const roots = rootsOf(ctx);
    await expect(roots.length, 'every size step renders').toBe(SIZES.length);
    for (const root of roots) {
      const r = root.getBoundingClientRect();
      await expect(Math.abs(r.width - r.height), 'the root is square at every step').toBeLessThanOrEqual(0.5);
      // Nothing the component draws may escape the box it is given at any size step.
      await expect(inside(initialsOf(root), r), 'the initials stay inside the root at every step').toBe(true);
    }
  },
};

/** Every fallback form: a word-length fallback must not spill out of the fixed circle it is drawn in. */
export const Fallbacks = {
  render: () => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-6)' }}>
      {FALLBACKS.map((fallback) => (
        <Avatar key={fallback} name="Ada Lovelace" fallback={fallback} />
      ))}
    </div>
  ),
  play: async (ctx: Ctx) => {
    const roots = rootsOf(ctx);
    await expect(roots.length, 'every fallback form renders').toBe(FALLBACKS.length);
    for (const root of roots) {
      await expect(inside(initialsOf(root), root.getBoundingClientRect()), 'the fallback never spills out of the circle').toBe(true);
    }
  },
};
