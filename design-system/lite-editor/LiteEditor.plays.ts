/** Play assertions for LiteEditor. */
import { expect, userEvent } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the editor root.
 *
 * @param c - Play context.
 * @returns Root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="lite-editor"]') as HTMLElement | null;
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
    await expect(rootOf(ctx), 'lite-editor root renders').not.toBeNull();
    const controls = ctx.canvasElement.querySelectorAll<HTMLButtonElement>('[data-part="toolbar-control"]');
    await expect(controls.length, 'lite toolbar renders bold, italic, list and link controls').toBe(4);
    await expect(ctx.canvasElement.querySelector('[data-ui="access-specifier"]'), 'access specifier is composed').not.toBeNull();
    await expect(partOf(ctx, 'control')?.textContent ?? '', 'submit control renders').toContain('Submit');
    await expect(partOf(ctx, 'attach'), 'attachment picker control exists').not.toBeNull();
    await expect(partOf(ctx, 'file')?.textContent ?? '', 'attached file renders').toContain('spec.pdf');
    await userEvent.click(controls[0]!);
    await expect(partOf(ctx, 'editor')?.textContent ?? '', 'formatting control inserts marks').toContain('**');
  },
  ReadOnly: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries read-only state').toContain('read-only');
    await expect(partOf(ctx, 'toolbar'), 'no toolbar in read-only mode').toBeNull();
    await expect(partOf(ctx, 'control'), 'no submit control in read-only mode').toBeNull();
  },
  Loading: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries loading state').toContain('loading');
    await expect(partOf(ctx, 'control')?.getAttribute('aria-busy'), 'submit exposes busy state').toBe('true');
  },
  Disabled: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries disabled state').toContain('disabled');
    await expect(partOf(ctx, 'control')?.hasAttribute('disabled'), 'submit is disabled').toBe(true);
  },
  Ready: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries ready state').toContain('ready');
  },
  Geometry: async (ctx) => {
    await expect(partOf(ctx, 'content'), 'content box renders').not.toBeNull();
    await expect(partOf(ctx, 'control'), 'submit sits inside the frame').not.toBeNull();
  },
};
