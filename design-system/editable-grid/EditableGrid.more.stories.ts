/**
 * The frames the generator emits none of, under the generated file's own title and with no autodocs tag:
 * the toolbar and its `toolbarActions` slot, the control a column's type selects, and a rejected commit.
 * The generated file is written from contract.json and never edited; data lives in the .fixtures file.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { EditableGrid } from '../index';
import { commits, exported, moneyArgs, onExport, rejectingCommit, stateArgs, toolbarActions } from './EditableGrid.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Returns one part element by name.
 *
 * @param c - The play context.
 * @param name - The part name.
 * @returns The matching element, or null when absent.
 */
const part = (c: Ctx, name: string) =>
  (c.canvasElement.querySelector(`[data-part="${name}"]`) ??
    c.canvasElement.ownerDocument.querySelector(`[data-part="${name}"]${name === 'panel' ? '[role="dialog"]' : ''}`)) as HTMLElement | null;
/**
 * Returns the grid's row elements.
 *
 * @param c - The play context.
 * @returns The row elements in document order.
 */
const bodyRows = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll('[data-part="row"]'));
/**
 * Returns the root's data-state attribute.
 *
 * @param c - The play context.
 * @returns The state attribute value, or an empty string.
 */
const statesOf = (c: Ctx) => part(c, 'root')?.getAttribute('data-state') ?? '';
/**
 * Drawn, not merely attributed: a closed disclosure is in the frame and paints nothing.
 *
 * @param el - The element to inspect.
 * @returns True when the element exists and is visible.
 */
const drawn = (el: HTMLElement | null) => el !== null && el.checkVisibility();
/**
 * Finds a button by the label the library's own `Button` renders.
 *
 * @param c - The play context.
 * @param name - The visible label text.
 * @returns The matching button, or null when absent.
 */
const labelled = (c: Ctx, name: string) =>
  Array.from(c.canvasElement.querySelectorAll<HTMLElement>('button')).find(
    (el) => (el.querySelector('[data-part="label"]')?.textContent ?? '').trim() === name,
  ) ?? null;
/**
 * Whether `a` comes before `b` in the document, as a bit mask.
 *
 * @param a - The first element.
 * @param b - The second element.
 * @returns The document-position comparison mask.
 */
const precedes = (a: HTMLElement, b: HTMLElement) =>
  a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING;
/**
 * Waits for the activated cell's control input to appear.
 *
 * @param c - The play context.
 * @param cell - The cell key.
 * @returns The control input element.
 */
const controlOf = async (c: Ctx, cell: string) =>
  waitFor(() => {
    const el = c.canvasElement.querySelector<HTMLInputElement>(`[data-cell-control="${cell}"]`);
    expect(el, `the activated row renders a control in ${cell}`).not.toBeNull();
    return el!;
  });
/**
 * Which frame is on: `grid` above the breakpoint, `card` below it.
 *
 * @param c - The play context.
 * @returns The data-frame attribute value.
 */
const frameOf = (c: Ctx) =>
  (c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null)?.getAttribute('data-frame');
/**
 * Opens a cell for editing in whichever frame is on and returns its control.
 *
 * @param c - The play context.
 * @param cell - The cell key.
 * @returns The control input element.
 */
const openCell = async (c: Ctx, cell: string) => {
  const row = cell.split('|')[0] as string;
  if (frameOf(c) === 'card') {
    const edit = c.canvasElement.querySelector<HTMLElement>(`[data-part="card"][data-row-key="${row}"] [data-action="edit"]`);
    expect(edit, `the ${row} card opens its edit sheet`).not.toBeNull();
    await userEvent.click(edit!);
  } else {
    await userEvent.click(c.canvasElement.querySelector<HTMLElement>(`[data-cell="${cell}"]`)!);
  }
  return controlOf(c, cell);
};
/**
 * Returns the row's Save action button.
 *
 * @param c - The play context.
 * @returns The Save button, or null when absent.
 */
const saveOf = (c: Ctx) => c.canvasElement.querySelector<HTMLButtonElement>('[data-action="save"]');

const meta = {
  title: 'Data Grids/EditableGrid',
  component: EditableGrid,
  parameters: { layout: 'padded', ds: { id: 'editable-grid' } },
};
export default meta;

/** The toolbar the grid renders itself, and the page's own controls injected through `toolbarActions`:
 *  the page's lead the group, the Columns trigger follows them, and the two exports keep the end. */
export const Toolbar = {
  args: { ...stateArgs.default, id: 'eg-toolbar', toolbarActions, onExport },
  play: async (ctx: Ctx) => {
    await waitFor(() => expect(bodyRows(ctx).length, 'the resting frame draws its rows').toBe(3));

    const toolbar = part(ctx, 'toolbar');
    await expect(toolbar, "the grid's toolbar is in the frame").not.toBeNull();
    const actions = labelled(ctx, 'Grid actions');
    const note = labelled(ctx, 'Grid note');
    const columns = labelled(ctx, 'Columns');
    const pdf = ctx.canvasElement.querySelector<HTMLButtonElement>('button[aria-label="Export PDF"]');
    const csv = ctx.canvasElement.querySelector<HTMLButtonElement>('button[aria-label="Export CSV"]');
    await expect(actions, "the page's first control is in the frame").not.toBeNull();
    await expect(note, "the page's second control is in the frame").not.toBeNull();
    await expect(columns, "the grid's own Columns trigger is in the frame").not.toBeNull();
    await expect(pdf, 'the export controls are in the frame').not.toBeNull();
    await expect(csv, 'both export controls are in the frame').not.toBeNull();

    // Placed, not merely accepted: drawn, and drawn inside the grid's own toolbar.
    await expect(drawn(actions), "the page's first control is drawn").toBe(true);
    await expect(drawn(note), "the page's second control is drawn").toBe(true);
    await expect(toolbar!.contains(actions), "the page's first control is drawn inside the toolbar").toBe(true);
    await expect(toolbar!.contains(pdf), 'and the exports are drawn in that same toolbar').toBe(true);

    // The declared order of the group, read off the document not the array passed in.
    await expect(precedes(actions!, note!), 'the page controls keep the order the page declared').toBeTruthy();
    await expect(precedes(actions!, columns!), "the page's controls precede the Columns trigger").toBeTruthy();
    await expect(precedes(note!, columns!), "both of the page's controls precede it").toBeTruthy();
    await expect(precedes(columns!, pdf!), 'the Columns trigger precedes the exports').toBeTruthy();
    await expect(precedes(pdf!, csv!), 'Export PDF precedes Export CSV').toBeTruthy();
    await expect(
      actions!.parentElement!.contains(csv!),
      "the page's controls and the grid's exports share one group",
    ).toBe(true);

    // An export acts on the grid's rows and hands the page the format pressed.
    await expect(pdf!.disabled, 'an export is live while the grid holds rows').toBe(false);
    exported.length = 0;
    await userEvent.click(pdf!);
    await expect(exported.at(-1)?.format, 'the pressed control names its format').toBe('pdf');
    await expect(exported.at(-1)?.ids.length, 'the sink is handed every row the grid holds').toBe(3);

    // The Columns trigger opens the base's picker; boxes follow the core's visible set.
    await expect(drawn(part(ctx, 'panel')), 'the picker is closed until the trigger asks for it').toBe(false);
    await userEvent.click(columns!);
    const panel = part(ctx, 'panel');
    await expect(drawn(panel), 'the trigger opens the column picker').toBe(true);
    const status = panel!.querySelector<HTMLInputElement>('input[data-part="select"][aria-label="Status"]');
    await expect(status, 'the picker carries one box per column').not.toBeNull();
    await expect(status!.checked, 'a visible column starts checked').toBe(true);
    await userEvent.click(status!);
    await waitFor(() => expect(status!.checked, 'the box follows the set the trigger dispatches to').toBe(false));
    await expect(drawn(part(ctx, 'panel')), 'the panel stays open while the reader chooses').toBe(true);
  },
};

/** The control follows the column's own type: a money column's cell renders the library's money field. */
export const MoneyColumn = {
  args: { ...moneyArgs },
  play: async (ctx: Ctx) => {
    await waitFor(() => expect(bodyRows(ctx).length, 'the money frame draws its rows').toBe(2));
    const input = await openCell(ctx, 'm-1|total');
    // A money column renders the money field, not a text box with money attributes.
    await expect(input.closest('[data-ui="input-money"]'), "a money column's control is the money field").not.toBeNull();
    await expect(input.closest('[data-ui="input-text"]'), 'and never the text field').toBeNull();
    // A typed negative sign survives: the grid never re-formats text under the reader.
    await userEvent.clear(input);
    await userEvent.type(input, '-5');
    await expect(input.value.replace(/[^0-9-]/g, ''), 'the signed digits the reader typed survive').toBe('-5');
    await expect(statesOf(ctx), 'the cell is dirty with the signed draft').toContain('dirty');
  },
};

/** A rejected commit paints the row: the server's own words, the draft kept, and a retry that re-commits. */
export const CommitRejected = {
  args: { ...stateArgs.default, id: 'eg-rejected', onRowCommit: rejectingCommit },
  play: async (ctx: Ctx) => {
    await waitFor(() => expect(bodyRows(ctx).length, 'the resting frame draws its rows').toBe(3));
    const input = await openCell(ctx, 'o-1|amount');
    await userEvent.clear(input);
    await userEvent.type(input, '750');
    await userEvent.keyboard('{Enter}');

    await waitFor(() => expect(statesOf(ctx), 'a refused commit is carried').toContain('failed'));
    const alert = ctx.canvasElement.querySelector<HTMLElement>('[data-part="toolbar"] [data-part="error"][role="alert"]');
    await expect(alert, "the row's toolbar paints the failure").not.toBeNull();
    await expect(alert!.textContent, 'and it says what the request said').toContain('The server refused the save.');
    // The drafts stay where typed and the row still offers its own actions.
    await expect(input.value, 'the draft survives the rejection').toBe('750');
    await expect(
      ctx.canvasElement.querySelector('[data-action="retry"]'),
      'the failed row offers a retry',
    ).not.toBeNull();

    // Retry re-issues that row's commit and the frame fails again with the same reason.
    const before = commits.length;
    await userEvent.click(ctx.canvasElement.querySelector<HTMLElement>('[data-action="retry"]')!);
    await waitFor(() => expect(commits.length, 'the retry re-issued the commit').toBeGreaterThan(before));
    await waitFor(() => expect(statesOf(ctx), 'and the frame says it failed again').toContain('failed'));
    await expect(input.value, 'the draft is still there after the retry is refused too').toBe('750');
  },
};

/** `commitPolicy: 'per-row'` -- the contract's own default code path. Nothing commits on blur: the row's
 *  Save/Discard toolbar is what carries the write, and Save is blocked while a cell is invalid. */
export const PerRow = {
  args: { ...stateArgs.default, ...stateArgs['per-row'] },
  play: async (ctx: Ctx) => {
    await waitFor(() => expect(bodyRows(ctx).length, 'the frame draws its rows').toBe(3));
    const input = await openCell(ctx, 'o-1|amount');
    await userEvent.clear(input);
    await userEvent.type(input, '750');

    // A per-row commit keeps the draft and offers Save instead of committing per key.
    await waitFor(() => expect(saveOf(ctx), 'a per-row frame offers its row a Save').not.toBeNull());
    await expect(statesOf(ctx), 'and the draft is not committed by typing').not.toContain('committed');
    await expect(saveOf(ctx)!.disabled, 'Save is live while the draft is valid').toBe(false);

    // An invalid cell blocks the row's commit.
    await userEvent.clear(input);
    await userEvent.type(input, '-5');
    await waitFor(() => expect(saveOf(ctx)!.disabled, 'Save is blocked while a cell is invalid').toBe(true));

    // A valid draft commits on Save; the settled frame is committed, never saving.
    await userEvent.clear(input);
    await userEvent.type(input, '750');
    await waitFor(() => expect(saveOf(ctx)!.disabled).toBe(false));
    await userEvent.click(saveOf(ctx)!);
    await waitFor(() => expect(statesOf(ctx), "the row's Save commits it").toContain('committed'));
  },
};

/** `rowEditMode: 'always'`: every editable cell is a control before any row is taken. In the card frame the
 *  grid never holds a box (the sheet does), so the resting frame authors values and offers the row's Edit. */
export const RowEditAlways = {
  args: { ...stateArgs.default, ...stateArgs['always'] },
  play: async (ctx: Ctx) => {
    await waitFor(() => expect(bodyRows(ctx).length, 'the frame draws its rows').toBe(3));
    if (frameOf(ctx) === 'card') {
      await expect(ctx.canvasElement.querySelectorAll('[data-part="card"] input').length, 'a card holds no live box at rest').toBe(0);
      await expect(ctx.canvasElement.querySelector('[data-part="card"] [data-action="edit"]'), 'and the card offers Edit').not.toBeNull();
      return;
    }
    await expect(ctx.canvasElement.querySelectorAll('[data-part="cell"] input').length, 'every editable cell is a control at rest').toBeGreaterThan(0);
  },
};

/** `frozenColumns`: the leading column pins inside the grid's own scrollport, header and body together. A card
 *  frame has no columns to pin, so there it pins nothing. */
export const FrozenColumns = {
  args: { ...stateArgs.default, ...stateArgs['frozen'] },
  play: async (ctx: Ctx) => {
    await waitFor(() => expect(bodyRows(ctx).length, 'the frame draws its rows').toBe(3));
    const styleOf = (el: HTMLElement) => ctx.canvasElement.ownerDocument.defaultView!.getComputedStyle(el);
    if (frameOf(ctx) === 'card') {
      const sticky = Array.from(ctx.canvasElement.querySelectorAll('[data-part="cell"]')).some((c) => styleOf(c as HTMLElement).position === 'sticky');
      await expect(sticky, 'a card frame pins no column').toBe(false);
      return;
    }
    await expect(ctx.canvasElement.querySelector('[data-part="scroller"]')?.className, 'a scrollport is what a pin resolves against').toContain('overflow-x-auto');
    const th = ctx.canvasElement.querySelector('[data-part="header"] th') as HTMLElement;
    const td = ctx.canvasElement.querySelector('[data-part="cell"]') as HTMLElement;
    await expect(styleOf(th).position, 'the frozen column holds its header').toBe('sticky');
    await expect(styleOf(td).position, 'and its body cell').toBe('sticky');
  },
};
