/**
 * EditableGrid Storybook plays: state, editing, and geometry assertions.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, motionSettled, revealed } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the grid root element.
 *
 * @param c - Play context.
 * @returns The root element, or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Read the active frame: grid above the breakpoint, card below it.
 *
 * @param c - Play context.
 * @returns The frame name, or null.
 */
const frameOf = (c: Ctx) => rootOf(c)?.getAttribute('data-frame');
/**
 * Find the table element when present.
 *
 * @param c - Play context.
 * @returns The table element, or null.
 */
const tableOf = (c: Ctx) => c.canvasElement.querySelector('table[data-part="table"]') as HTMLTableElement | null;
/**
 * Read the root data-state attribute.
 *
 * @param c - Play context.
 * @returns The state token string.
 */
const statesOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * Find a cell element by its cell key.
 *
 * @param c - Play context.
 * @param cell - Cell key.
 * @returns The cell element, or null.
 */
const cellOf = (c: Ctx, cell: string) => c.canvasElement.querySelector(`[data-cell="${cell}"]`) as HTMLElement | null;
/**
 * Find a cell's input control by cell key.
 *
 * @param c - Play context.
 * @param cell - Cell key.
 * @returns The input element, or null.
 */
const inputOf = (c: Ctx, cell: string) => c.canvasElement.querySelector(`[data-cell-control="${cell}"]`) as HTMLInputElement | null;
/**
 * Find the cell's error element in the active frame.
 *
 * @param c - Play context.
 * @param cell - Cell key.
 * @returns The error element, or null.
 */
const errorOf = (c: Ctx, cell: string): HTMLElement | null =>
  frameOf(c) === 'card'
    ? c.canvasElement.querySelector('[data-part="panel"] [data-part="error"]')
    : (cellOf(c, cell)?.querySelector('[data-part="error"]') ?? null);
/**
 * Wait for the page to hold the expected row count.
 *
 * @param c - Play context.
 * @param n - Expected row count.
 * @returns Resolves when the row count matches.
 */
const settle = (c: Ctx, n: number) =>
  waitFor(() => expect(c.canvasElement.querySelectorAll('[data-part="row"]').length, `the page holds ${n} rows`).toBe(n));

/**
 * Open the cell for editing in the active frame.
 *
 * @param ctx - Play context.
 * @param cell - Cell key.
 * @returns The opened input element.
 */
async function open(ctx: Ctx, cell: string) {
  const row = cell.split('|')[0] as string;
  if (frameOf(ctx) === 'card') {
    const edit = ctx.canvasElement.querySelector(`[data-part="card"][data-row-key="${row}"] [data-action="edit"]`) as HTMLElement | null;
    expect(edit, `the ${row} card opens its edit sheet`).not.toBeNull();
    await userEvent.click(edit!);
  } else {
    const td = cellOf(ctx, cell)!;
    await userEvent.click(td);
  }
  return waitFor(() => {
    const el = inputOf(ctx, cell);
    expect(el, `the ${cell} cell renders a real input, never a contenteditable div`).not.toBeNull();
    return el!;
  });
}

/**
 * Activate a row and type a value into one cell.
 *
 * @param ctx - Play context.
 * @param cell - Cell key.
 * @param text - Text to enter.
 * @returns The edited input element.
 */
async function draft(ctx: Ctx, cell: string, text: string) {
  const input = await open(ctx, cell);
  await expect(input.tagName, 'a cell control is an input element').toBe('INPUT');
  await userEvent.clear(input);
  await userEvent.type(input, text);
  return input;
}

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: values, no controls -- `rowEditMode: on-edit` edits nothing until a row is taken. */
  Default: async (ctx) => {
    await settle(ctx, 3);
    const root = rootOf(ctx)!;
    // Above the breakpoint the frame is the grid; below it cards, with no grid role.
    if (frameOf(ctx) === 'card') {
      await expect(tableOf(ctx)!.getAttribute('role'), 'the narrow frame draws no grid role').toBeNull();
      await expect(ctx.canvasElement.querySelectorAll('[data-part="card"]').length, 'one card per record').toBe(3);
    } else {
      await expect(tableOf(ctx)!.getAttribute('role'), 'the grid announces itself as a grid').toBe('grid');
    }
    await expect(ctx.canvasElement.querySelectorAll('[data-part="cell"] input').length, 'no cell is a control yet').toBe(0);
    await expect(statesOf(ctx), 'a grid with editable columns is not read-only').not.toContain('read-only');
    // Settle the ambient breathe before revealed reads the loop's settled state.
    await motionSettled(ctx);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
  },

  /** An uncommitted edit is `dirty`: a marker on the cell AND the row's toolbar (D27). */
  Dirty: async (ctx) => {
    await settle(ctx, 3);
    const input = await draft(ctx, 'o-1|amount', '750');
    await expect(statesOf(ctx), 'the dirty state is carried').toContain('dirty');
    await expect(input.value, 'the draft is in the control').toBe('750');
    // One tab stop on the editable control; a separate cell target cannot meet 24px.
    await expect(input.getAttribute('tabindex'), 'the focused cell\'s control takes the tab stop').toBe('0');
    await expect(cellOf(ctx, 'o-1|amount')!.getAttribute('tabindex'), 'and the cell does not').toBe('-1');
    await expect(cellOf(ctx, 'o-1|amount')!.getAttribute('data-state'), 'the cell itself is dirty').toContain('dirty');
    await expect(statesOf(ctx), 'and nothing is committed yet').not.toContain('committed');
    const toolbar = ctx.canvasElement.querySelector('[data-part="row"][data-row-key="o-1"] + tr [data-part="toolbar"]');
    await expect(toolbar, "the row's toolbar appears with the draft").not.toBeNull();
    await expect(toolbar!.querySelector('[data-part="row-action"]'), 'and carries the discard action').not.toBeNull();
  },

  /** An invalid cell blocks the commit and says why: the draft never leaves the control. */
  Invalid: async (ctx) => {
    await settle(ctx, 3);
    const input = await draft(ctx, 'o-1|amount', '-5');
    await expect(statesOf(ctx), 'the invalid state is carried').toContain('invalid');
    const error = errorOf(ctx, 'o-1|amount');
    await expect(error?.textContent, 'the cell says why').toContain('Amount must be zero or more');
    // Cell error is the alert the control describes; aria-invalid belongs to field.
    await expect(error?.getAttribute('role'), 'the cell error is an announced alert').toBe('alert');
    await expect(input.getAttribute('aria-describedby'), 'the control points at the cell alert').toBe(error?.getAttribute('id'));
    await userEvent.keyboard('{Enter}');
    await expect(statesOf(ctx), 'the commit is blocked while a cell is invalid').not.toContain('committed');
    await expect(input.value, 'and the draft stays where it was typed').toBe('-5');
  },

  /** `saving` disables the inputs and shows an indeterminate indicator in the row's toolbar. */
  Saving: async (ctx) => {
    await settle(ctx, 3);
    const input = await draft(ctx, 'o-1|amount', '750');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(statesOf(ctx), 'the saving state is carried').toContain('saving'));
    await expect(input.disabled, 'a saving row disables its inputs').toBe(true);
    await expect(ctx.canvasElement.querySelector('[data-part="toolbar"] [data-part="badge"]'), 'the toolbar shows the indeterminate indicator').not.toBeNull();
  },

  /** `committed` is not the same frame as pristine: the saved value replaces the fetched one. */
  Committed: async (ctx) => {
    await settle(ctx, 3);
    await draft(ctx, 'o-1|amount', '750');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(statesOf(ctx), 'the committed state is carried').toContain('committed'));
    await expect(statesOf(ctx), 'the dirty state cleared with the commit').not.toContain('dirty');
    await waitFor(() => expect(cellOf(ctx, 'o-1|amount')!.textContent, 'the cell renders the committed value').toContain('750'));
  },

  /** A refused commit is `failed`: the server's own words, the draft kept, and a retry still offered. */
  Failed: async (ctx) => {
    await settle(ctx, 3);
    const input = await draft(ctx, 'o-1|amount', '750');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(statesOf(ctx), 'a refused commit is carried').toContain('failed'));
    const alert = ctx.canvasElement.querySelector('[data-part="toolbar"] [data-part="error"][role="alert"]');
    await expect(alert, "the row's toolbar paints the failure").not.toBeNull();
    await expect(alert!.textContent, 'and it says what the request said').toContain('The server refused the save.');
    await expect(input.value, 'the draft survives the rejection').toBe('750');
    await expect(ctx.canvasElement.querySelector('[data-action="retry"]'), 'the failed row still offers a retry').not.toBeNull();
  },

  /** Read-only is text at every row, never a disabled control (D5). */
  ReadOnly: async (ctx) => {
    await settle(ctx, 3);
    await expect(statesOf(ctx), 'the read-only state is carried').toContain('read-only');
    await expect(ctx.canvasElement.querySelectorAll('[data-part="cell"] input').length, 'a column outside editableColumns authors no control').toBe(0);
  },

  /** Loading replaces the body with the skeleton at the table's real geometry and keeps the header. */
  Loading: async (ctx) => {
    await expect(statesOf(ctx), 'the loading state is carried').toContain('loading');
    await expect(ctx.canvasElement.querySelector('[data-part="header"]'), 'the header stays').not.toBeNull();
    await expect(ctx.canvasElement.querySelector('[data-part="body"]'), 'the body stays').not.toBeNull();
    await expect(ctx.canvasElement.querySelectorAll('[data-part="row"]').length, 'no row is painted from nothing').toBe(0);
  },

  /** An empty result is a state with a body, not an error. */
  Empty: async (ctx) => {
    await waitFor(() => expect(statesOf(ctx), 'the empty state is carried').toContain('empty'));
    await expect(ctx.canvasElement.querySelectorAll('[data-part="row"]').length, 'there is no row').toBe(0);
    await expect(ctx.canvasElement.querySelector('[data-part="range"]')?.textContent, 'the range says so').toContain('0');
  },

  /** Geometry: two elements that must agree, banded against the box they share. */
  Geometry: async (ctx) => {
    await settle(ctx, 3);
    const root = rootOf(ctx)!;
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
    // In the card frame measure cards; hidden table bands band nothing.
    if (frameOf(ctx) === 'card') {
      const cards = Array.from(ctx.canvasElement.querySelectorAll('[data-part="card"]')) as HTMLElement[];
      await expect(cards.length, 'one card per record').toBe(3);
      for (const card of cards) await expect(revealed(card).revealed, revealed(card).why).toBe(true);
      return;
    }
    // The footer band and the root must share the same right edge.
    const feet = Array.from((ctx.canvasElement.querySelector('[data-part="footer"]') as HTMLElement).querySelectorAll('td')) as HTMLElement[];
    anchored(feet[feet.length - 1]!.getBoundingClientRect().right, root.getBoundingClientRect().right, 1, { ...ctx, label: 'the footer band edge' });
    // Header and body share one column grid: first column widths must agree.
    const head = ctx.canvasElement.querySelector('[data-part="header"] th') as HTMLElement;
    const cell = ctx.canvasElement.querySelector('[data-part="cell"]') as HTMLElement;
    anchored(head.getBoundingClientRect().width, cell.getBoundingClientRect().width, 1, { ...ctx, label: 'the first column width, header against body' });
  },
};
