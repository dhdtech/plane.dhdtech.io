/** Play assertions for DescriptionEditor. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the editor root.
 *
 * @param c - Play context.
 * @returns Root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="description-editor"]') as HTMLElement | null;
/**
 * Find a named part owned by the description editor.
 *
 * @param c - Play context.
 * @param name - Part name.
 * @returns Part element or null.
 */
const partOf = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-ui="description-editor"] [data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    await expect(rootOf(ctx), 'description-editor root renders').not.toBeNull();
    await expect(partOf(ctx, 'toolbar')?.getAttribute('role'), 'bubble toolbar renders').toBe('toolbar');
    await expect(partOf(ctx, 'editor')?.getAttribute('contenteditable'), 'description is contenteditable').toBe('true');
    await expect(partOf(ctx, 'attach'), 'attachment picker exists').not.toBeNull();
    await expect(ctx.canvasElement.querySelector('[data-ui="mention-picker"]'), 'mention autocomplete composes into the editor').not.toBeNull();
    await expect(ctx.canvasElement.querySelectorAll('[data-ui="mention-picker"] [data-part="item"]').length, 'mention options render').toBe(2);
    await expect(partOf(ctx, 'file')?.textContent ?? '', 'uploaded file row renders').toContain('mockup.png');
  },
  Ready: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries ready state').toContain('ready');
  },
  Dirty: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries dirty state').toContain('dirty');
  },
  Loading: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries loading state').toContain('loading');
    await expect(rootOf(ctx)?.getAttribute('aria-busy'), 'loading exposes busy state').toBe('true');
  },
  Error: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries error state').toContain('error');
    await expect(ctx.canvasElement.querySelector('[data-ui="description-editor"] [data-part="notice"][role="alert"]'), 'error is announced').not.toBeNull();
  },
  ReadOnly: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries read-only state').toContain('read-only');
    await expect(partOf(ctx, 'toolbar'), 'no toolbar in read-only mode').toBeNull();
    await expect(partOf(ctx, 'editor'), 'no editable surface in read-only mode').toBeNull();
  },
  Geometry: async (ctx) => {
    await expect(partOf(ctx, 'content'), 'content region renders in geometry frame').not.toBeNull();
  },
};
