/** Plays for ThemePalette: resting, first-use empty, error, success and geometry frames. */
import { expect, userEvent } from 'storybook/test';
import { anchored, motionSettled, revealed } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const part = (ctx: Ctx, name: string): HTMLElement | null =>
  ctx.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
const need = (ctx: Ctx, name: string): HTMLElement => {
  const el = part(ctx, name);
  expect(el, `the ${name} part is in the frame`).not.toBeNull();
  return el as HTMLElement;
};
const all = (ctx: Ctx, name: string): HTMLElement[] =>
  Array.from(ctx.canvasElement.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
const rootOf = (ctx: Ctx): HTMLElement => need(ctx, 'root');

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** Resting populated frame: title, four colour fields, presets, actions, import/export and live regions. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await motionSettled(ctx);
    await expect(root.getAttribute('role'), 'the root is a region').toBe('region');
    await expect(root.getAttribute('aria-label')?.trim(), 'the region has an accessible name').toBeTruthy();
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
    await expect(need(ctx, 'title').textContent?.trim(), 'the title is named').toBeTruthy();
    await expect(all(ctx, 'control').length, 'one control per palette colour').toBe(4);
    await expect(all(ctx, 'preset').length, 'preset options render').toBeGreaterThan(1);
    await expect(need(ctx, 'apply').tagName.toLowerCase(), 'apply is a button').toBe('button');
    await expect(need(ctx, 'reset').tagName.toLowerCase(), 'reset is a button').toBe('button');
    await expect(need(ctx, 'status').getAttribute('role'), 'status is a live status region').toBe('status');
    await expect(need(ctx, 'error').getAttribute('role'), 'error is an alert region').toBe('alert');
    await expect(root.getAttribute('data-state') ?? '', 'the resting populated frame is not empty').not.toContain('empty');
  },

  /** First-use empty: default palette label, summary and create action in that order. */
  Empty: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root.getAttribute('data-state') ?? '', 'the root carries the empty state').toContain('empty');
    const emptyBox = need(ctx, 'empty-state');
    const label = need(ctx, 'label');
    const summary = need(ctx, 'palette-summary');
    const create = need(ctx, 'create');
    await expect(emptyBox.hidden, 'the empty state is visible').toBe(false);
    await expect(label.textContent?.trim(), 'the default palette label renders').toBeTruthy();
    await expect(summary.textContent ?? '', 'the summary names the default palette values').toContain('#');
    await expect(
      label.compareDocumentPosition(summary) & Node.DOCUMENT_POSITION_FOLLOWING,
      'the values summary follows the default palette label',
    ).toBeTruthy();
    await expect(
      summary.compareDocumentPosition(create) & Node.DOCUMENT_POSITION_FOLLOWING,
      'the create action follows the values summary',
    ).toBeTruthy();
    await expect(create.tagName.toLowerCase(), 'create is a button').toBe('button');
    await userEvent.click(create);
    await expect(need(ctx, 'content').hidden, 'create reveals the palette editor').toBe(false);
  },

  /** Error: the root carries error and the error part announces its message. */
  Error: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root.getAttribute('data-state') ?? '', 'the root carries the error state').toContain('error');
    const error = need(ctx, 'error');
    await expect(error.hidden, 'the error part is visible').toBe(false);
    await expect(error.getAttribute('role'), 'the error is announced as an alert').toBe('alert');
    await expect(error.textContent, 'the error renders the supplied message').toBe(String(ctx.args?.error ?? ''));
  },

  /** Success: the root carries success and the status live region speaks the message. */
  Success: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root.getAttribute('data-state') ?? '', 'the root carries the success state').toContain('success');
    const status = need(ctx, 'status');
    await expect(status.getAttribute('role'), 'success is announced as a status').toBe('status');
    await expect(status.getAttribute('aria-live'), 'the status is polite').toBe('polite');
    await expect(status.textContent, 'the status renders the supplied message').toBe(String(ctx.args?.success ?? ''));
  },

  /** Geometry: the root fills its room and every interactive target clears the 44 px floor. */
  Geometry: async (ctx) => {
    const root = rootOf(ctx);
    await motionSettled(ctx);
    const host = ctx.canvasElement;
    const given = host.clientWidth;
    if (given > 0) anchored(root.getBoundingClientRect().width, given, 2, { ...ctx, label: 'the root fills its room' });
    const targets = Array.from(
      ctx.canvasElement.querySelectorAll('button, input, textarea'),
    ) as HTMLElement[];
    for (const target of targets) {
      const classes = target.getAttribute('class') ?? '';
      await expect(classes, 'a target carries the field-height floor').toContain('min-h-[var(--component-field-height)]');
      if (target.tagName.toLowerCase() === 'button') {
        await expect(classes, 'a button carries the field-width floor').toContain('min-w-[var(--component-field-height)]');
      } else {
        await expect(classes, 'a field fills its width').toContain('w-full');
      }
    }
  },
};
