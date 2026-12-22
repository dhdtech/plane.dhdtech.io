/**
 * Play handlers for the skeleton geometry checks; geometry is a band around a declared reference,
 * never a one-sided compare.
 */
import { expect } from 'storybook/test';
import { anchored, anchorPx, motionSettled, revealed } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Query the skeleton root element inside the canvas.
 *
 * @param c - Story play context.
 * @returns The root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Query every element with the given data-part name.
 *
 * @param c - Story play context.
 * @param part - Part name to query.
 * @returns The matching elements.
 */
const all = (c: Ctx, part: string) => Array.from(c.canvasElement.querySelectorAll(`[data-part="${part}"]`)) as HTMLElement[];
/**
 * Return the bounding box of an element.
 *
 * @param el - Element to measure.
 * @returns The element's bounding rectangle.
 */
const box = (el: Element) => el.getBoundingClientRect();

/** How far a run of boxes sits from the two edges of its frame: equal means centred, whatever axis the
 *  frame lays them on -- a column centred on its cross axis and a row on its main axis measure the same.
 *
 * @param frame - Frame element.
 * @param items - Items laid out inside the frame.
 * @returns Absolute difference between the two edge gaps.
 */
const offCentre = (frame: HTMLElement, items: HTMLElement[]): number => {
  const fb = box(frame);
  return Math.abs((box(items[0]!).left - fb.left) - (fb.right - box(items[items.length - 1]!).right));
};

/** The WCAG relative-luminance ratio between two resolved `rgb(...)` colours, so the placeholder ink is
 *  MEASURED against the ground it is drawn on (the same helper the sibling plays files carry).
 *
 * @param a - First resolved colour.
 * @param b - Second resolved colour.
 * @returns Contrast ratio between the two colours.
 */
const ratioOf = (a: string, b: string): number => {
  const channels = (v: string): [number, number, number] => {
    const n = (v.match(/-?\d+(?:\.\d+)?/g) ?? ['0', '0', '0']).map(Number);
    return [n[0] ?? 0, n[1] ?? 0, n[2] ?? 0];
  };
  const f = (c: number) => { const x = c / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  const lum = ([r, g, b]: [number, number, number]) => 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  const [hi, lo] = [lum(channels(a)), lum(channels(b))].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: a reserved shape, announced busy and painting nothing that reads as content. */
  Default: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('data-state'), 'a skeleton is always in the loading state').toContain('loading');
    await expect(root.getAttribute('role'), 'the placeholder claims no role of its own').toBe('presentation');
    // A global ARIA state on a presentational node defeats the role.
    await expect(root.hasAttribute('aria-busy'), 'no global ARIA state sits on the presentational root').toBe(false);
    await expect(root.textContent, 'a placeholder bar is a box, never a string').toBe('');
    await expect(all(ctx, 'item').length, 'the placeholder reserves real rows').toBe(5);
    await expect(all(ctx, 'skeleton').length, 'each row reserves real blocks').toBe(12);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
    anchored(root.scrollWidth, root.clientWidth, 1, { ...ctx, label: 'the placeholder never scrolls sideways' });
  },

  /** Loading: the state the component exists for, and the shimmer that carries it honouring motion. */
  Loading: async (ctx) => {
    const root = rootOf(ctx)!;
    const doc = ctx.canvasElement.ownerDocument;
    await expect(root.getAttribute('data-state'), 'the loading state is on the root').toContain('loading');
    await expect(root.hasAttribute('aria-busy'), 'the busy signal belongs to the region, never the presentational root').toBe(false);
    const block = all(ctx, 'skeleton')[0];
    const animation = getComputedStyle(block).animationName;
    const reduced = doc.defaultView!.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // The declared fork: reduced motion keeps the shape and drops the shimmer sweep.
    if (reduced) await expect(animation, 'reduced motion leaves a static placeholder').toBe('none');
    else await expect(animation, 'the loading state is carried by the shimmer').not.toBe('none');
  },

  /** Geometry: the reserved box is the content's box, read off the same token the content reads. */
  Geometry: async (ctx) => {
    const root = rootOf(ctx)!;
    const items = all(ctx, 'item');
    const blocks = all(ctx, 'skeleton');
    await expect(items.length, 'the menu variant reserves its rows').toBe(5);
    // The row's reserved height is the row token, not a number written here.
    for (const item of items) {
      anchored(box(item).height, 'component.nav.row.height', 1, { ...ctx, label: 'the reserved row height' });
    }
    // A line block reserves the line token, and the icon block the glyph box.
    const line = blocks.find((b) => b.dataset.block === 'line')!;
    const icon = blocks.find((b) => b.dataset.block === 'icon')!;
    anchored(box(line).height, 'size.2', 1, { ...ctx, label: 'the reserved line height' });
    anchored(box(icon).width, 'icon.size.sm', 1, { ...ctx, label: 'the reserved glyph width' });
    anchored(box(icon).height, 'icon.size.sm', 1, { ...ctx, label: 'the reserved glyph height' });
    // The blocks share their row rather than overflowing it.
    for (const block of blocks) {
      anchored((box(block).left + box(block).right) / 2, (box(root).left + box(root).right) / 2, (box(root).width - box(block).width) / 2, { ...ctx, label: 'a block stays inside its row' });
    }
  },

  /** Graph: the graph family's own geometry -- a column per depth, cards at the node width, the graph's gaps. */
  Graph: async (ctx) => {
    // ds-row-enter staggers rows; measure the frame at rest, not mid-entrance.
    await motionSettled(ctx);
    const root = rootOf(ctx)!;
    const view = ctx.canvasElement.ownerDocument.defaultView!;
    const items = all(ctx, 'item');
    const cards = all(ctx, 'skeleton');
    await expect(root.getAttribute('data-variant'), 'the frame is the graph shape').toBe('graph');
    await expect(root.hasAttribute('aria-busy'), 'the busy signal belongs to the region, never the presentational root').toBe(false);
    await expect(items.length, 'one column per depth').toBe(3);
    await expect(cards.length, 'a deeper depth holds more cards').toBeGreaterThan(items.length);
    // Every column is one node wide, and each card fills its column.
    for (const item of items) {
      anchored(box(item).width, 'component.graph.node.width', 1, { ...ctx, label: 'the reserved node width' });
      for (const card of Array.from(item.querySelectorAll('[data-part="skeleton"]')) as HTMLElement[]) {
        anchored(box(card).width, box(item).width, 1, { ...ctx, label: 'a card fills its column, never spills it' });
      }
    }
    // The graph's two gaps, read off the frame: within a column and between columns.
    anchored(parseFloat(view.getComputedStyle(items[0]!).rowGap) || 0, 'space.6', 1, { ...ctx, label: 'the row gap inside a column' });
    anchored(parseFloat(view.getComputedStyle(root).rowGap) || 0, 'space.4', 1, { ...ctx, label: 'the column gap' });
    // Centred in the frame: the pane fits the whole graph to its middle.
    await expect(offCentre(root, items), 'the columns stand centred, never against the leading edge').toBeLessThanOrEqual(2);
    if (view.matchMedia('(min-width: 768px)').matches) {
      anchored(Math.abs(box(items[0]!).left - box(items[1]!).left), anchorPx(ctx, 'component.graph.node.width') + anchorPx(ctx, 'space.4'), 1, { ...ctx, label: 'a column stands one node and one gap from the next' });
    } else {
      anchored(box(items[1]!).top - box(items[0]!).bottom, 'space.4', 1, { ...ctx, label: 'the phone stacks the columns' });
    }
  },

  /** Legend: the key's own rows -- a square swatch and the word it decodes -- aligned as the key aligns. */
  Legend: async (ctx) => {
    // Same entrance as the graph: rows slide on ds-row-enter, so read at rest.
    await motionSettled(ctx);
    const root = rootOf(ctx)!;
    const view = ctx.canvasElement.ownerDocument.defaultView!;
    const items = all(ctx, 'item');
    await expect(root.getAttribute('data-variant'), 'the frame is the key shape').toBe('legend');
    await expect(items.length, 'one row per series').toBe(3);
    for (const item of items) {
      // The key-row target uses the legend token, falling back to 2.75rem.
      anchored(box(item).height, anchorPx(ctx, 'component.legend.row.height') || 44, 1, { ...ctx, label: 'the reserved key-row target' });
      const swatch = item.querySelector('[data-part="skeleton"][data-block="swatch"]') as HTMLElement;
      await expect(swatch, 'every row reserves its swatch').not.toBeNull();
      anchored(box(swatch!).width, 'icon.size.sm', 1, { ...ctx, label: 'the reserved swatch' });
      anchored(box(swatch!).height, box(swatch!).width, 0.5, { ...ctx, label: 'the swatch is the square the key draws, not a round glyph slot' });
      // The swatch the row draws and the word it decodes -- in the key's own order.
      const word = item.querySelector('[data-part="skeleton"][data-block="word"]') as HTMLElement;
      anchored(box(word).left - box(swatch!).right, 'space.2', 1, { ...ctx, label: 'the word follows the swatch it decodes' });
    }
    // The legend alignment on md: one centred row, one stacked column below it.
    const isMd = view.matchMedia('(min-width: 768px)').matches;
    await expect(view.getComputedStyle(root).flexDirection, 'the key goes horizontal on md').toBe(isMd ? 'row' : 'column');
    await expect(view.getComputedStyle(root).justifyContent, 'and centres exactly as the key centres').toBe(isMd ? 'center' : 'flex-start');
    await expect(offCentre(root, items), 'the rows sit centred on md and square-edged below it').toBeLessThanOrEqual(2);
  },

  /**
   * Line: one placeholder and no shape of its own -- whatever box the caller hands it is the box it
   * reserves. This is the variant a bar's title slot and a bar's pill slot both wear, so the two things
   * that must hold are that it draws exactly ONE line at the line token, and that the line never
   * reaches past the frame that gave it the box.
   */
  Line: async (ctx) => {
    const root = rootOf(ctx)!;
    const view = ctx.canvasElement.ownerDocument.defaultView!;
    const items = all(ctx, 'item');
    const blocks = all(ctx, 'skeleton');
    await expect(root.getAttribute('data-variant'), 'the frame is the single-line shape').toBe('line');
    await expect(root.hasAttribute('aria-busy'), 'the busy signal belongs to the region, never the presentational root').toBe(false);
    await expect(items.length, 'one line reserves one row').toBe(1);
    await expect(blocks.length, 'and that row reserves one block').toBe(1);
    anchored(box(blocks[0]!).height, 'size.2', 1, { ...ctx, label: 'the reserved line height' });
    anchored(box(blocks[0]!).width, box(root).width, 1, { ...ctx, label: 'the line fills the box it was given, and no more' });
    // The row has no floor: the frame's height is the reservation, at any pill size.
    anchored(box(root).height, box(blocks[0]!).height, 1, { ...ctx, label: 'the line adds no height the caller did not give it' });
    anchored(root.scrollWidth, root.clientWidth, 1, { ...ctx, label: 'the placeholder never scrolls sideways' });
    await expect(view.getComputedStyle(root).flexDirection, 'the line is one row, never a column').toBe('row');
  },

  /** Heatmap: the matrix's own cells -- one row per band, one square per x/y pair at the cell token. */
  Heatmap: async (ctx) => {
    const root = rootOf(ctx)!;
    const items = all(ctx, 'item');
    const cells = all(ctx, 'skeleton');
    await expect(root.getAttribute('data-variant'), 'the frame is the matrix shape').toBe('heatmap');
    await expect(items.length, 'the matrix reserves one row per band').toBe(4);
    await expect(cells.length, 'and one cell per x/y pair').toBe(20);
    for (const cell of cells) {
      anchored(box(cell).width, 'component.heat.cell.size', 1, { ...ctx, label: 'the reserved heat-cell width' });
      anchored(box(cell).height, 'component.heat.cell.size', 1, { ...ctx, label: 'the reserved heat-cell height' });
    }
    anchored(root.scrollWidth, root.clientWidth, 1, { ...ctx, label: 'the placeholder never scrolls sideways' });
  },

  /** Table: the narrow frame reserves the card stack the table draws, at the table's own row height. */
  Table: async (ctx) => {
    const root = rootOf(ctx)!;
    const items = all(ctx, 'item');
    await expect(root.getAttribute('data-variant'), 'the frame is the table shape').toBe('table');
    await expect(items.length, 'the table reserves its rows').toBe(4);
    for (const item of items) {
      anchored(box(item).height, 'component.table.row.height', 1, { ...ctx, label: 'the reserved table row height' });
      anchored(box(item).width, box(root).width, 1, { ...ctx, label: 'a row never overflows the frame' });
    }
    // The declared pair is ink on the card, never the surface default pair.
    const block = items[0]!.querySelector('[data-part="skeleton"]') as HTMLElement;
    await expect(
      ratioOf(getComputedStyle(block).backgroundColor, getComputedStyle(items[0]!).backgroundColor),
      'the placeholder ink clears 3:1 on the card it is drawn on',
    ).toBeGreaterThan(3 - 0.01);
    anchored(root.scrollWidth, root.clientWidth, 1, { ...ctx, label: 'the placeholder never scrolls sideways' });
  },

  /** KPI: one card per measure. The card's own padding makes it taller than a table row, so the row
   *  token is the card's declared FLOOR -- the value block is the token the card reserves. */
  Kpi: async (ctx) => {
    const root = rootOf(ctx)!;
    const items = all(ctx, 'item');
    const numbers = all(ctx, 'skeleton').filter((b) => b.dataset.block === 'number');
    await expect(root.getAttribute('data-variant'), 'the frame is the KPI shape').toBe('kpi');
    await expect(items.length, 'the KPI row reserves one card per measure').toBe(4);
    await expect(numbers.length, 'each card reserves its value block').toBe(8);
    for (const number of numbers) {
      anchored(box(number).height, 'size.6', 1, { ...ctx, label: 'the reserved value-block height' });
    }
    for (const item of items) {
      const cardHeight = box(item).height;
      const rowFloor = anchorPx(ctx, 'component.table.row.height');
      await expect(cardHeight, 'a KPI card clears the table-row floor').toBeGreaterThanOrEqual(rowFloor - 1);
    }
    // The card frame has its own ground, so measure ink against THAT.
    const block = items[0]!.querySelector('[data-part="skeleton"]') as HTMLElement;
    await expect(
      ratioOf(getComputedStyle(block).backgroundColor, getComputedStyle(items[0]!).backgroundColor),
      'the placeholder ink clears 3:1 on the card it is drawn on',
    ).toBeGreaterThan(3 - 0.01);
    anchored(root.scrollWidth, root.clientWidth, 1, { ...ctx, label: 'the placeholder never scrolls sideways' });
  },

  /** Input: a label line and the field's own height, the declared `component.field.height`. */
  Input: async (ctx) => {
    const root = rootOf(ctx)!;
    const fields = all(ctx, 'skeleton').filter((b) => b.dataset.block === 'field');
    await expect(root.getAttribute('data-variant'), 'the frame is the field shape').toBe('input');
    await expect(fields.length, 'the form reserves its fields').toBe(3);
    for (const field of fields) {
      anchored(box(field).height, 'component.field.height', 1, { ...ctx, label: 'the reserved field height' });
    }
    anchored(root.scrollWidth, root.clientWidth, 1, { ...ctx, label: 'the placeholder never scrolls sideways' });
  },
};
