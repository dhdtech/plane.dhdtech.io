/**
 * Legend play tests: toggle behavior, static mode and row geometry.
 */
import { expect, userEvent } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import type { LegendItem } from '../types';
import { toggles } from './Legend.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Finds the legend root element.
 *
 * @param ctx - The play context.
 * @returns The root element or null.
 */
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Finds every item element in the legend.
 *
 * @param ctx - The play context.
 * @returns The item elements.
 */
const itemsOf = (ctx: Ctx) =>
  Array.from(ctx.canvasElement.querySelectorAll('[data-part="item"]')) as HTMLElement[];
/**
 * Finds the list row wrapping each legend item.
 *
 * @param ctx - The play context.
 * @returns The row elements.
 */
const rowsOf = (ctx: Ctx) => itemsOf(ctx).map((item) => item.closest('li') as HTMLElement);
/**
 * Finds elements with a given data-part inside an item.
 *
 * @param item - The item element to search.
 * @param part - The data-part name.
 * @returns The matching elements.
 */
const inItem = (item: HTMLElement, part: string) => Array.from(item.querySelectorAll(`[data-part="${part}"]`)) as HTMLElement[];

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The key: one toggle per series, each a real button carrying swatch, label and value. */
  Default: async (ctx) => {
    const root = rootOf(ctx)!;
    const declared = (ctx.args?.items ?? []) as LegendItem[];
    const items = itemsOf(ctx);

    await expect(root.getAttribute('role'), 'the key is a list').toBe('list');
    await expect(root.getAttribute('aria-label'), 'the declared naming channel names the list').toBe(
      String(ctx.args?.['aria-label'] ?? ''),
    );
    await motionSettled(ctx);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);

    // Item count equals declared count: a key dropping a series decodes nothing.
    await expect(items.length, 'one toggle per declared series').toBe(declared.length);
    await expect(declared.length, 'the fixture declares a real key').toBe(3);

    for (const [index, item] of items.entries()) {
      await expect(item.tagName.toLowerCase(), 'every row is a real toggle').toBe('button');
      await expect(item.getAttribute('aria-pressed'), `row ${index} carries its pressed state`).toBe('true');
      await expect(inItem(item, 'icon').length, `row ${index} carries its swatch and its state glyph`).toBe(2);
      // The row owns its label node: exactly one, with no wrapper.
      const labels = inItem(item, 'label');
      await expect(labels.length, `row ${index} declares exactly one label node`).toBe(1);
      const [swatch, badge, state] = [inItem(item, 'icon')[0], inItem(item, 'badge')[0], inItem(item, 'icon')[1]];
      const label = labels[0];
      // Row order is swatch, label, badge value, check/dot.
      const left = (el: HTMLElement) => el.getBoundingClientRect().left;
      await expect(left(swatch) <= left(label), `row ${index} leads with its swatch`).toBe(true);
      await expect(left(label) <= left(badge), `row ${index} puts its value after its label`).toBe(true);
      await expect(left(badge) <= left(state), `row ${index} ends with its state glyph`).toBe(true);
      // Full text is the accessible name; no reveal is needed to read it.
      await expect(label.textContent, `row ${index} renders its full label`).toBe(declared[index].label);
      await expect(badge.textContent, `row ${index} carries the value suffix`).toBe(
        `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(declared[index].value as number)}${String(
          ctx.args?.valueSuffix ?? '',
        )}`,
      );
      await expect(item.textContent, `row ${index} puts its label in the accessible name`).toContain(declared[index].label);
    }

    // Event is { index, hidden }; hidden is the next value the page applies.
    toggles.length = 0;
    await userEvent.click(items[0]);
    await expect(toggles, 'activating a row emits the toggled series').toEqual([{ index: 0, hidden: true }]);
  },

  /** A row whose series is toggled off drops its pressed state and hides its glyph, keeping its slot. */
  Hidden: async (ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    const items = itemsOf(ctx);
    await expect(items.length, 'the key has rows to read').toBe(3);

    await motionSettled(ctx);
    for (const [index, item] of items.entries()) {
      const off = index === 1;
      await expect(item.getAttribute('aria-pressed'), `row ${index} pressed=${!off}`).toBe(off ? 'false' : 'true');
      await expect(item.getAttribute('data-state'), `row ${index} carries a pressed state only while drawn`).toBe(off ? null : 'pressed');
      // Glyph keeps its slot (invisible, not hidden) so the row never reflows.
      const glyphs = inItem(item, 'icon');
      await expect(glyphs.length, `row ${index} keeps its glyph node`).toBe(2);
      const visibility = doc.defaultView!.getComputedStyle(glyphs[1]).visibility;
      await expect(visibility, `row ${index} glyph visibility`).toBe(off ? 'hidden' : 'visible');
    }
  },

  /** The static form: no `onToggle`, so no button, no focus target and no pressed state anywhere. */
  Static: async (ctx) => {
    const root = rootOf(ctx)!;
    const items = itemsOf(ctx);

    await expect(root.querySelectorAll('button').length, 'a key that cannot be toggled ships no button').toBe(0);
    await expect(root.querySelectorAll('[aria-pressed]').length, 'no row announces a pressed state').toBe(0);
    await expect(items.length, 'the declared series still render').toBe(3);

    for (const [index, item] of items.entries()) {
      await expect(item.tagName.toLowerCase(), `row ${index} is a plain list item`).toBe('li');
      await expect(inItem(item, 'icon').length, `row ${index} carries its swatch and no state glyph`).toBe(1);
      await expect(inItem(item, 'label').length, `row ${index} declares exactly one label node`).toBe(1);
    }
  },

  /** The rows are real keys: a fixed swatch, one line of label, and a 44 px target on the chosen axis. */
  Geometry: async (ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    const root = rootOf(ctx)!;
    const rows = rowsOf(ctx);
    const items = itemsOf(ctx);
    await motionSettled(ctx);
    const box = (el: HTMLElement) => el.getBoundingClientRect();

    for (const [index, item] of items.entries()) {
      const swatch = inItem(item, 'icon')[0];
      const label = inItem(item, 'label')[0];
      // Swatch is a fixed token and never squashes; a long label gives way.
      anchored(box(swatch).width, 'icon.size.sm', 1, { ...ctx, label: `row ${index} swatch width` });
      anchored(box(swatch).height, 'icon.size.sm', 1, { ...ctx, label: `row ${index} swatch height` });
      // Swatch and label ride one line; their centres are the pair.
      anchored(
        box(swatch).top + box(swatch).height / 2,
        box(label).top + box(label).height / 2,
        2,
        { ...ctx, label: `row ${index} swatch centre` },
      );
      // Every row is a 44 px touch target, on both axes.
      anchored(box(item).height, 44, 1, { ...ctx, label: `row ${index} height` });
      anchored(Math.min(box(item).width, 44), 44, 1, { ...ctx, label: `row ${index} clears the touch floor` });
      await expect(revealed(label).revealed, `row ${index} label box has extent`).toBe(true);
    }

    // Stacked at 320, one row above md; either way rows agree on the space token.
    const direction = doc.defaultView!.getComputedStyle(root).flexDirection;
    const horizontal = direction === 'row';
    if (rows.length > 1) {
      const gap = horizontal ? box(rows[1]).left - box(rows[0]).right : box(rows[1]).top - box(rows[0]).bottom;
      anchored(gap, horizontal ? 'space.4' : 'space.2', 1, { ...ctx, label: 'the gap between two rows' });
    }
    await expect(revealed(rows[0]).revealed, revealed(rows[0]).why).toBe(true);
  },
};
