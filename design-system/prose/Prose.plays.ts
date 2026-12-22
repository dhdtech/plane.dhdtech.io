/** Plays for Prose: resting long-form article and geometry over the prose tokens. */
import { expect } from 'storybook/test';
import { anchored, motionSettled, revealed } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: an article landmark holding headings, lists, a quote, code and a link. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root is in the frame').not.toBeNull();
    await motionSettled(ctx);
    await expect(root!.getAttribute('role'), 'the prose is an article landmark').toBe('article');
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
    await expect(root!.querySelectorAll('h1, h2, h3').length, 'headings render').toBeGreaterThan(0);
    await expect(root!.querySelectorAll('p').length, 'paragraphs render').toBeGreaterThan(0);
    await expect(root!.querySelectorAll('ul li').length, 'list items render').toBeGreaterThan(1);
    await expect(root!.querySelectorAll('blockquote').length, 'a quotation renders').toBeGreaterThan(0);
    await expect(root!.querySelectorAll('pre code').length, 'fenced code renders').toBeGreaterThan(0);
    await expect(root!.querySelectorAll('a[href]').length, 'an inline link renders').toBeGreaterThan(0);
  },

  /** Geometry: the article fills its room and headings step above body text at their own tokens. */
  Geometry: async (ctx) => {
    const root = rootOf(ctx)!;
    await motionSettled(ctx);
    const classes = root.getAttribute('class') ?? '';
    await expect(classes, 'the root fills its container').toContain('w-full');
    const host = ctx.canvasElement;
    if (host.clientWidth > 0) {
      anchored(root.getBoundingClientRect().width, host.clientWidth, 2, { ...ctx, label: 'the root against its host' });
    }
    const view = ctx.canvasElement.ownerDocument.defaultView!;
    const h1 = root.querySelector('h1') as HTMLElement | null;
    const p = root.querySelector('p') as HTMLElement | null;
    if (h1 && p) {
      const headingSize = parseFloat(view.getComputedStyle(h1).fontSize);
      const bodySize = parseFloat(view.getComputedStyle(p).fontSize);
      await expect(headingSize, 'a heading renders larger than body prose').toBeGreaterThan(bodySize);
    }
    const li = root.querySelector('li') as HTMLElement | null;
    if (li) {
      await expect(view.getComputedStyle(li).display, 'a list item is a list item').not.toBe('block');
    }
  },
};
