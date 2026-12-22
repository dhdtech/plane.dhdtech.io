/** Play assertions for EditorBlocks. */
import { expect, userEvent } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the blocks root.
 *
 * @param c - Play context.
 * @returns Root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="editor-blocks"]') as HTMLElement | null;
/**
 * Find a named part.
 *
 * @param c - Play context.
 * @param name - Part name.
 * @returns Part element or null.
 */
const partOf = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    await expect(rootOf(ctx), 'editor-blocks root renders').not.toBeNull();
    const callout = partOf(ctx, 'callout');
    await expect(callout?.getAttribute('data-color'), 'callout persists colour attribute').toBe('info');
    await expect(callout?.getAttribute('data-emoji') ?? '', 'callout persists emoji attribute').not.toBe('');
    await expect(partOf(ctx, 'code')?.querySelector('.text-syntax-keyword'), 'code block highlights keywords with token classes').not.toBeNull();
    await expect(partOf(ctx, 'language')?.tagName, 'language selector renders').toBe('SELECT');
    await expect(partOf(ctx, 'copy'), 'copy action renders').not.toBeNull();
    await expect(ctx.canvasElement.querySelectorAll('[data-part="item"]').length, 'emoji suggestion block renders choices').toBe(8);
    await expect(partOf(ctx, 'quote'), 'quote block renders').not.toBeNull();
    await expect(partOf(ctx, 'divider'), 'divider block renders').not.toBeNull();
    await userEvent.click(ctx.canvasElement.querySelectorAll('[data-part="swatch"]')[4]!);
    await expect(partOf(ctx, 'callout')?.getAttribute('data-color'), 'callout colour selector persists a change').toBe('error');
  },
  ReadOnly: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries read-only state').toContain('read-only');
    await expect(partOf(ctx, 'swatch'), 'callout selectors are hidden in read-only mode').toBeNull();
  },
  Empty: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries empty state').toContain('empty');
    await expect(partOf(ctx, 'empty')?.textContent ?? '', 'empty message renders').not.toBe('');
  },
  Geometry: async (ctx) => {
    await expect(partOf(ctx, 'callout'), 'callout renders in geometry frame').not.toBeNull();
  },
};
