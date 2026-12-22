/**
 * Play functions for the Typography stories.
 *
 * Geometry is a band around a declared reference, never a one-sided compare.
 */
import { expect } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import { expectedMetrics, lineHeightToken, sizeNarrowToken, sizeToken, styleOrder, weightToken, type StyleName } from './Typography.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Return the root part element from the story canvas.
 *
 * @param c - Story context.
 * @returns The root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Return all item elements from the story canvas.
 *
 * @param c - Story context.
 * @returns The item elements.
 */
const itemsOf = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll('[data-part="item"]')) as HTMLElement[];
/**
 * Find a named part inside an item element.
 *
 * @param item - Item element.
 * @param part - Part name.
 * @returns The part element or null.
 */
const inItem = (item: HTMLElement, part: string) => item.querySelector(`[data-part="${part}"]`) as HTMLElement | null;

/**
 * Read a token value through a fresh probe rather than a class string.
 *
 * @param doc - Owner document.
 * @param token - Token name.
 * @param property - CSS property to read.
 * @returns The resolved numeric value.
 */
function probe(doc: Document, token: string, property: 'fontSize' | 'fontWeight'): number {
  const el = doc.createElement('span');
  el.style.setProperty(property === 'fontSize' ? 'font-size' : 'font-weight', `var(${token})`);
  doc.body.append(el);
  const value = parseFloat(doc.defaultView!.getComputedStyle(el)[property]);
  el.remove();
  return value;
}

/**
 * Read unitless leading as the ratio a probe resolves to.
 *
 * @param doc - Owner document.
 * @param token - Line-height token name.
 * @returns The resolved line-height ratio.
 */
function probeLeading(doc: Document, token: string): number {
  const el = doc.createElement('span');
  el.style.setProperty('line-height', `var(${token})`);
  doc.body.append(el);
  const cs = doc.defaultView!.getComputedStyle(el);
  const ratio = parseFloat(cs.lineHeight) / parseFloat(cs.fontSize);
  el.remove();
  return ratio;
}

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: the whole scale, each style with its sample and the four metrics it reads. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root section is in the frame').not.toBeNull();
    await expect(root!.getAttribute('role'), 'the root declares its region role').toBe('region');
    await expect(root!.getAttribute('aria-label')?.trim(), 'the region carries an accessible name').toBeTruthy();
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);

    const items = itemsOf(ctx);
    await expect(items.map((item) => item.dataset.variant), 'the resting frame is the whole scale').toEqual([
      ...styleOrder,
    ]);

    // The contract declares `specimen` `multiplicity: "many"`: one hook per style row.
    await expect(
      ctx.canvasElement.querySelectorAll('[data-part="specimen"]').length,
      'the specimen hook appears on every style row',
    ).toBe(items.length);
    await expect(ctx.canvasElement.querySelector('[data-part="specimen"]')?.tagName.toLowerCase(), 'the specimen is a paragraph').toBe('p');

    for (const item of items) {
      const style = item.dataset.variant as StyleName;
      const label = inItem(item, 'label');
      await expect(label?.textContent?.trim(), 'every style is named').toBeTruthy();
      // label: whole — one line, in full, never cut.
      anchored(label!.scrollWidth, label!.clientWidth, 1, { ...ctx, label: 'a whole label is never cut' });

      const sample = item.querySelector('p') as HTMLElement;
      await expect(sample.textContent?.trim(), 'every style renders its sample').toBeTruthy();

      // caption: whole per metric; tokens come from the contract, not the component.
      const captions = Array.from(item.querySelectorAll('[data-part="caption"]')) as HTMLElement[];
      await expect(captions.map((caption) => caption.textContent), 'the declared metrics render their tokens').toEqual(
        expectedMetrics(style),
      );
      for (const caption of captions) {
        anchored(caption.scrollWidth + 1, caption.clientWidth + 1, 1, { ...ctx, label: 'a whole metric is never cut' });
        const captionHeight = caption.getBoundingClientRect().height;
        await expect(captionHeight, 'a metric is one line tall').toBeLessThanOrEqual(parseFloat(getComputedStyle(caption).lineHeight) + 1);
      }
    }
  },

  /** Geometry: each sample renders at the size, weight and leading its own style token declares. */
  Geometry: async (ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    const root = rootOf(ctx)!;
    const items = itemsOf(ctx);
    await motionSettled(ctx);
    const innerBox = (el: HTMLElement) => {
      const cs = getComputedStyle(el);
      return (
        el.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0')
      );
    };

    for (const item of items) {
      const style = item.dataset.variant as StyleName;
      const sample = item.querySelector('p') as HTMLElement;
      const cs = getComputedStyle(sample);
      // Specimen against the token it renders at; narrow uses the narrow token.
      const narrow = doc.defaultView!.innerWidth <= 640;
      anchored(parseFloat(cs.fontSize), probe(doc, narrow ? sizeNarrowToken(style) : sizeToken(style), 'fontSize'), 0.5, {
        ...ctx,
        label: `the ${style} specimen size against its token`,
      });
      anchored(parseFloat(cs.fontWeight), probe(doc, weightToken(style), 'fontWeight'), 1, {
        ...ctx,
        label: `the ${style} specimen weight against its token`,
      });
      anchored(parseFloat(cs.lineHeight) / parseFloat(cs.fontSize), probeLeading(doc, lineHeightToken(style)), 0.01, {
        ...ctx,
        label: `the ${style} specimen leading against its token`,
      });
      // Each row fills the region so the scale reads as one column.
      anchored(item.getBoundingClientRect().width, innerBox(root), 2, {
        ...ctx,
        label: `the ${style} row against the region`,
      });
      // The metrics close the row: their right edge is the row's own content edge.
      const metrics = item.querySelector('[data-part="caption"]')!.parentElement as HTMLElement;
      const itemRight = item.getBoundingClientRect().right - parseFloat(getComputedStyle(item).paddingRight || '0');
      anchored(metrics.getBoundingClientRect().right, itemRight, 1, {
        ...ctx,
        label: `the ${style} metrics against the row edge`,
      });
    }
  },
};
