/** Play assertions for RichTextContent. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the component root.
 *
 * @param c - Play context.
 * @returns Root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="rich-text-content"]') as HTMLElement | null;
/**
 * Find a named part.
 *
 * @param c - Play context.
 * @param name - Part name.
 * @returns Part element or null.
 */
const partOf = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Assert the base structure.
 *
 * @param c - Play context.
 * @returns Resolves when the assertions pass.
 */
const assertBase = async (c: Ctx) => {
  await expect(rootOf(c), 'rich-text-content root renders').not.toBeNull();
  await expect(partOf(c, 'toolbar'), 'formatting toolbar exists').not.toBeNull();
  await expect(partOf(c, 'content'), 'content wrapper exists').not.toBeNull();
  await expect(partOf(c, 'result'), 'serialized result exists').not.toBeNull();
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    await assertBase(ctx);
    const controls = ctx.canvasElement.querySelectorAll('[data-part="toolbar-control"]');
    await expect(controls.length, 'feature toggles render formatting controls').toBeGreaterThan(1);
    await expect(partOf(ctx, 'editor')?.getAttribute('contenteditable'), 'editable surface is contenteditable').toBe('true');
    await expect(partOf(ctx, 'count')?.textContent ?? '', 'character count is rendered').toContain('characters');
    await expect(partOf(ctx, 'result')?.textContent ?? '', 'serialized conversion includes the heading').toContain('# Rich content');
  },
  ReadOnly: async (ctx) => {
    await assertBase(ctx);
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries read-only state').toContain('read-only');
    await expect(partOf(ctx, 'editor'), 'no editable surface in read-only mode').toBeNull();
    await expect(partOf(ctx, 'content')?.querySelector('strong'), 'rich content renders marks safely').not.toBeNull();
  },
  Empty: async (ctx) => {
    await assertBase(ctx);
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries empty state').toContain('empty');
    await expect(partOf(ctx, 'placeholder')?.textContent ?? '', 'empty placeholder is shown').not.toBe('');
  },
  Geometry: async (ctx) => {
    await assertBase(ctx);
    await expect(partOf(ctx, 'editor'), 'editor box exists').not.toBeNull();
  },
};
