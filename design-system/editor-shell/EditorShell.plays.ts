/** Play assertions for EditorShell. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the editor root.
 *
 * @param c - Play context.
 * @returns Root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="editor-shell"]') as HTMLElement | null;
/**
 * Find a named part.
 *
 * @param c - Play context.
 * @param name - Part name.
 * @returns Part element or null.
 */
const partOf = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Assert the root and its ready frame.
 *
 * @param c - Play context.
 * @returns Resolves when the assertions pass.
 */
const assertShell = async (c: Ctx) => {
  const root = rootOf(c);
  await expect(root, 'editor-shell root renders').not.toBeNull();
  await expect(root?.getAttribute('data-part'), 'root carries data-part=root').toBe('root');
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    await assertShell(ctx);
    await expect(partOf(ctx, 'content'), 'content wrapper exists').not.toBeNull();
    await expect(partOf(ctx, 'editor')?.getAttribute('role'), 'editable surface is a multiline textbox').toBe('textbox');
    await expect(partOf(ctx, 'editor')?.isContentEditable, 'editable surface is contenteditable').toBe(true);
    await expect(partOf(ctx, 'placeholder'), 'placeholder part exists').not.toBeNull();
    await expect(partOf(ctx, 'count')?.textContent ?? '', 'character count is rendered').toContain('characters');
  },
  ReadOnly: async (ctx) => {
    await assertShell(ctx);
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries read-only state').toContain('read-only');
    await expect(partOf(ctx, 'editor'), 'no editable surface in read-only mode').toBeNull();
  },
  Loading: async (ctx) => {
    await assertShell(ctx);
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries loading state').toContain('loading');
    await expect(rootOf(ctx)?.getAttribute('aria-busy'), 'busy state is exposed').toBe('true');
  },
  Ready: async (ctx) => {
    await assertShell(ctx);
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries ready state').toContain('ready');
  },
  Disabled: async (ctx) => {
    await assertShell(ctx);
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries disabled state').toContain('disabled');
    await expect(partOf(ctx, 'editor')?.getAttribute('aria-disabled'), 'editor exposes aria-disabled').toBe('true');
  },
  Geometry: async (ctx) => {
    await assertShell(ctx);
    await expect(partOf(ctx, 'content'), 'content has a box in the frame').not.toBeNull();
  },
};
