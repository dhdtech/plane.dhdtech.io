/** Play assertions for EditorToolbar. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the toolbar root.
 *
 * @param c - Play context.
 * @returns Root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="editor-toolbar"]') as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root?.getAttribute('role'), 'toolbar role is exposed').toBe('toolbar');
    await expect(ctx.canvasElement.querySelectorAll('[data-part="toolbar-control"]').length, 'format controls render').toBeGreaterThan(4);
    await expect(ctx.canvasElement.querySelectorAll('[data-part="action"]').length, 'insert actions render').toBe(2);
    const bold = Array.from(ctx.canvasElement.querySelectorAll<HTMLButtonElement>('button')).find((b) => (b.getAttribute('aria-label') ?? '').startsWith('Bold'));
    await expect(bold?.getAttribute('aria-pressed'), 'bold reflects active formatting').toBe('true');
    await expect(ctx.canvasElement.querySelector('[data-part="shortcut"]'), 'shortcut tooltip data renders').not.toBeNull();
  },
  Active: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries active state').toContain('active');
  },
  Disabled: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries disabled state').toContain('disabled');
    const buttons = ctx.canvasElement.querySelectorAll<HTMLButtonElement>('button');
    await expect(Array.from(buttons).every((button) => button.disabled), 'all toolbar controls are disabled').toBe(true);
  },
  Geometry: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('role'), 'toolbar renders in geometry frame').toBe('toolbar');
  },
};
