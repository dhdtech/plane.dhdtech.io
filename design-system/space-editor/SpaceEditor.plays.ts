/** Plays for SpaceEditor: toolbar, placeholder, mentions, uploads and submission states. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/** Find the editor root. */
const rootOf = (ctx: Ctx): HTMLElement | null =>
  ctx.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;

/** Assert the frame renders its root. */
const expectRoot = async (ctx: Ctx): Promise<HTMLElement> => {
  const root = rootOf(ctx);
  await expect(root, 'the editor root renders').not.toBeNull();
  return root as HTMLElement;
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = await expectRoot(ctx);
    await expect(root.getAttribute('role'), 'the editor is a region').toBe('region');
    await expect(ctx.canvasElement.querySelector('[data-part="toolbar"]')?.getAttribute('role'), 'the formatting toolbar exposes toolbar semantics').toBe('toolbar');
    const buttons = Array.from(ctx.canvasElement.querySelectorAll<HTMLElement>('[data-part="format-button"]'));
    await expect(buttons.length, 'the toolbar renders formatting controls').toBeGreaterThan(0);
    await expect(buttons[0]!.getAttribute('aria-pressed'), 'the active bold formatting is exposed').toBe('true');
    await expect(ctx.canvasElement.querySelector('[data-part="editor"]')?.getAttribute('role'), 'the editor is a textbox').toBe('textbox');
    await expect(ctx.canvasElement.querySelectorAll('[data-part="mention"]').length, 'mention results render').toBe(2);
    await expect(ctx.canvasElement.querySelectorAll('[data-part="upload"]').length, 'uploaded files render').toBe(2);
    await expect(ctx.canvasElement.querySelector('[data-part="upload-progress"]')?.getAttribute('role'), 'upload progress exposes a progressbar').toBe('progressbar');
    await expect((ctx.canvasElement.querySelector('[data-part="submit"]') as HTMLButtonElement).disabled, 'submit is enabled with content').toBe(false);
  },

  Loading: async (ctx) => {
    const root = await expectRoot(ctx);
    await expect(root.getAttribute('data-state')?.split(/\s+/), 'the loading state is carried').toContain('loading');
    await expect((ctx.canvasElement.querySelector('[data-part="submit"]') as HTMLButtonElement).disabled, 'repeat submission is disabled while loading').toBe(true);
    await expect(ctx.canvasElement.querySelector('[data-part="status"]')?.textContent, 'the saving status is announced').not.toBe('');
  },

  Error: async (ctx) => {
    const root = await expectRoot(ctx);
    await expect(root.getAttribute('data-state')?.split(/\s+/), 'the error state is carried').toContain('error');
    await expect((ctx.canvasElement.querySelector('[data-part="error"]') as HTMLElement).hidden, 'the error panel is shown').toBe(false);
    await expect((ctx.canvasElement.querySelector('[data-part="retry"]') as HTMLElement).hidden, 'the retry action is shown').toBe(false);
  },

  Empty: async (ctx) => {
    const root = await expectRoot(ctx);
    await expect(root.getAttribute('data-state')?.split(/\s+/), 'the empty state is carried').toContain('empty');
    await expect((ctx.canvasElement.querySelector('[data-part="placeholder"]') as HTMLElement).hidden, 'the placeholder is shown when empty').toBe(false);
    await expect((ctx.canvasElement.querySelector('[data-part="submit"]') as HTMLButtonElement).disabled, 'submit is disabled when empty').toBe(true);
  },

  Geometry: async (ctx) => {
    await expectRoot(ctx);
    await expect(ctx.canvasElement.querySelector('[data-part="editor"]')?.tagName.toLowerCase(), 'the editor is a div contenteditable').toBe('div');
    await expect(ctx.canvasElement.querySelector('[data-part="file-input"]')?.getAttribute('type'), 'the file input is a file control').toBe('file');
    await expect(ctx.canvasElement.querySelector('[data-part="mention-query"]')?.getAttribute('type'), 'the mention query is a text input').toBe('text');
  },
};
