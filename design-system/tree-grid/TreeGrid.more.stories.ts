/**
 * Narrow-frame and roll-up stories for TreeGrid, pinned by column width rather
 * than viewport so the card frame is reached wherever the story runs.
 */
import { createElement } from 'react';
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, ownPart, revealed } from '../core/_kit/visual';
import { TreeGrid, type TreeGridProps } from './TreeGrid';
import { COLUMNS, dataSource } from './TreeGrid.fixtures';

/** 360 is the phone frame's own width, and it is a COLUMN, not the window: the component measures its own
 *  box, which is what a grid in a sidebar has to answer to. */
const COLUMN_WIDTH = 360;

const meta = {
  title: 'Data Grids/TreeGrid',
  component: TreeGrid,
  tags: [],
  parameters: { layout: 'padded' },
};
export default meta;

const ARGS = {
  id: 'tg-narrow',
  columns: COLUMNS,
  dataSource,
  rowKey: 'id',
  selectionMode: 'cascade',
  'aria-label': 'Orders by region',
};

/** The one frame whose a parent's own value is NOT the sum of its children. The roll-up exists for exactly
 *  this — a stored figure the rows below it no longer add up to — and it is the only story anywhere in this
 *  component whose data is deliberately inconsistent, so a reader opening `Default` never has to work out
 *  whether the screen is wrong or the data is. Here the story's own name says which. */
const ROLLUP_ROWS: Array<Record<string, unknown>> = [
  {
    id: 'north', order: 'North region', amount: 1200.5, status: 'Pending',
    children: [
      { id: 'north-14', order: 'Store 14', amount: 700.25, status: 'Paid' },
      // 400.25, not 500.25: the parent's 1,200.50 exceeds its children by 100.00.
      { id: 'north-22', order: 'Store 22', amount: 400.25, status: 'Overdue' },
    ],
  },
];

/**
 * Serve the inconsistent roll-up rows as a paginated data source.
 *
 * @param query - Page request with page number and page size.
 * @returns One page of roll-up rows.
 */
const rollUpSource = async (query: { page: number; pageSize: number }): Promise<{ count: number; next: null; previous: null; results: Array<Record<string, unknown>> }> => ({
  count: ROLLUP_ROWS.length, next: null, previous: null, results: ROLLUP_ROWS.slice(0, query.pageSize),
});

export const Narrow = {
  args: ARGS,
  parameters: { layout: 'padded' },
  render: (a: Record<string, unknown>) =>
    createElement(
      'div',
      { 'data-column-frame': '', style: { width: `${COLUMN_WIDTH}px`, maxWidth: '100%' } },
      createElement(TreeGrid, a as unknown as TreeGridProps),
    ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const cardsNow = () => Array.from(canvasElement.querySelectorAll('[data-part="card"]:not([hidden])')) as HTMLElement[];
    await waitFor(() => expect(cardsNow().length, 'one card per root row').toBe(3));

    const root = ownPart(canvasElement, 'root', 'tree-grid')!;
    await expect(root.getAttribute('data-frame'), 'the frame is the card one').toBe('card');
    await expect(root.getBoundingClientRect().height, 'the grid frame is the hidden half, not drawn').toBe(0);

    const cards = cardsNow();
    // The card is what is drawn; the one measured is the row the reader sees.
    await expect(revealed(cards[0]!).revealed, revealed(cards[0]!).why).toBe(true);
    await expect(cards[0]!.getAttribute('role'), 'a card is a row').toBe('row');
    await expect(cards[0]!.querySelector('[role="gridcell"]'), 'and a row holds a cell').not.toBeNull();

    // One expander per parent; the leaf keeps the column so labels line up.
    const expanders = cards.filter((c) => c.querySelector('[data-part="control"][aria-expanded]') !== null);
    await expect(expanders.length, 'one expander per parent card, never per leaf').toBe(2);
    await expect(cards[2]!.querySelector('[data-part="control"][aria-expanded]'), 'the leaf card carries none').toBeNull();
    // The touch floor, banded against the token that declares it.
    anchored(
      expanders[0]!.querySelector('[data-part="control"]')!.getBoundingClientRect().width,
      'component.tree.control.size',
      1,
      { label: 'the expander box' },
    );

    // Depth is a breadcrumb here; the count shows only where it means something.
    await expect(cards[0]!.querySelector('[data-part="ancestors"]'), 'a card states its depth as a breadcrumb').not.toBeNull();
    const badges = Array.from(canvasElement.querySelectorAll('[data-part="card"]:not([hidden]) [data-part="badge"]')) as HTMLElement[];
    await expect(badges.length, 'one count per collapsed parent card').toBe(2);
    await expect(badges.some((b) => b.textContent?.trim() === '0'), 'a collapsed count is never zero').toBe(false);

    // The gesture belongs to the frame that is on; the table never sees a card press.
    await expect((canvasElement.querySelector('table[data-part="root"]') as HTMLElement).classList.contains('hidden'), 'the grid frame is the hidden half').toBe(true);
    cards[0]!.focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(canvasElement.ownerDocument.activeElement, 'ArrowDown walks the cards').toBe(cards[1]);
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(cardsNow().length, 'and the arrow expands the card it is on').toBe(4));

    // Nothing runs off the column it was given.
    const col = canvasElement.querySelector('[data-column-frame]') as HTMLElement;
    await expect(col.scrollWidth - col.clientWidth, 'the card frame stays inside its column').toBeLessThanOrEqual(1);
  },
};

export const RollUp = {
  args: { ...ARGS, id: 'tg-rollup', dataSource: rollUpSource },
  parameters: { layout: 'padded' },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const cellOf = (key: string) => canvasElement.querySelector(`[data-part="row"][data-row-key="${key}"] [data-part="cell"][data-column="amount"]`) as HTMLElement;
    await waitFor(() => expect(cellOf('north'), 'the parent row is drawn').not.toBeNull());
    const cell = cellOf('north');
    // The row's own value, then its children's sum, named for what they are.
    await expect(cell.textContent, 'the row own value reads first, as money').toContain('$1,200.50');
    const label = cell.querySelector('[data-part="rollup-label"]');
    const sub = cell.querySelector('[data-part="subtotal"]');
    // Named for the relation, so the second number says whose value it is.
    await expect(label?.textContent, 'the second number says whose it is').toBe('Subtotal of children');
    await expect(sub?.textContent, 'and it is the sum of the two rows below').toBe('$1,100.50');
    await expect(sub?.textContent === '$1,200.50', 'the two numbers are genuinely two numbers').toBe(false);
  },
};
