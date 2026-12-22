/**
 * Play functions for TreeGrid stories covering focus, keyboard, selection and geometry.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, ownPart, revealed, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * The grid's own root, never a composed primitive's `data-part="root"`.
 *
 * @param c - Play context.
 * @returns The tree-grid root element, or null.
 */
const rootOf = (c: Ctx) => ownPart(c.canvasElement, 'root', 'tree-grid');
/**
 * Which frame is on: `grid` above the breakpoint, `card` below it.
 *
 * @param c - Play context.
 * @returns The active frame name, or null.
 */
const frameOf = (c: Ctx) => rootOf(c)?.getAttribute('data-frame');
/**
 * The row the reader sees: the card below the breakpoint, the table row above it.
 *
 * @param c - Play context.
 * @param key - Row key.
 * @returns The live row element, or null.
 */
const liveRowOf = (c: Ctx, key: string) => (frameOf(c) === 'card'
  ? c.canvasElement.querySelector(`[data-part="card"][data-row-key="${key}"]`)
  : c.canvasElement.querySelector(`[data-part="row"][data-row-key="${key}"]`)) as HTMLElement | null;
/**
 * Read an attribute from a part.
 *
 * @param c - Play context.
 * @param part - data-part name.
 * @param name - Attribute name.
 * @returns The attribute value, or null.
 */
const attr = (c: Ctx, part: string, name: string): string | null =>
  c.canvasElement.querySelector(`[data-part="${part}"]`)?.getAttribute(name) ?? null;
/**
 * Read the root's data-state value.
 *
 * @param c - Play context.
 * @returns The data-state string.
 */
const statesOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * List every table row element.
 *
 * @param c - Play context.
 * @returns The row elements.
 */
const rowsOf = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll('[data-part="row"]')) as HTMLElement[];
/**
 * The visible set: a collapsed subtree stays in the DOM but is hidden/inert.
 *
 * @param c - Play context.
 * @returns The visible row elements.
 */
const shownRows = (c: Ctx) => rowsOf(c).filter((r) => !r.hasAttribute('hidden'));
/**
 * Row expanders only: the toolbar's Columns disclosure also carries `aria-expanded`.
 *
 * @param c - Play context.
 * @returns The expander elements.
 */
const expandersOf = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll('[data-part="row"] [data-part="control"][aria-expanded]')) as HTMLElement[];
/**
 * The grid's own `indicator` part, never a composed `Button`'s.
 *
 * @param scope - Element to search.
 * @returns The indicator element, or null.
 */
const indicatorOf = (scope: HTMLElement) => ownPart(scope, 'indicator', 'tree-grid');
/**
 * Find a table row by row key.
 *
 * @param c - Play context.
 * @param key - Row key.
 * @returns The row element, or null.
 */
const rowOf = (c: Ctx, key: string) => c.canvasElement.querySelector(`[data-part="row"][data-row-key="${key}"]`) as HTMLElement | null;
/**
 * Wait until the visible row count equals n.
 *
 * @param c - Play context.
 * @param n - Expected visible row count.
 * @returns The wait promise.
 */
const settle = (c: Ctx, n: number) => waitFor(() => expect(shownRows(c).length, `the visible set is ${n} rows`).toBe(n));

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: every root revealed at level 1, the leaf carrying no expander at all. */
  Default: async (ctx) => {
    await settle(ctx, 3);
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('role'), 'the grid announces itself as a treegrid').toBe('treegrid');
    await expect(root.getAttribute('aria-busy'), 'the settled grid is not busy').toBe('false');
    for (const row of shownRows(ctx)) await expect(row.getAttribute('aria-level'), 'every root is at level 1').toBe('1');
    await expect(expandersOf(ctx).length, 'one expander per parent, never per leaf').toBe(2);
    await expect(rowOf(ctx, 'store-40')!.querySelector('[data-part="control"][aria-expanded]'), 'a leaf renders no expander').toBeNull();
    await motionSettled(ctx);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
    await expect(ctx.canvasElement.querySelector('[data-part="range"]')!.textContent, 'the range names the filtered total').toContain('3');

    // The expander draws the library glyph, never a vendor one.
    await expect(expandersOf(ctx)[0]!.querySelector('[data-ui="icon"]'), 'the expander draws the library glyph').not.toBeNull();
    // Badges show a hidden subtree's size, and nowhere else.
    const badges = Array.from(ctx.canvasElement.querySelectorAll('[data-part="badge"]')) as HTMLElement[];
    await expect(badges.some((b) => b.textContent?.trim() === '0'), 'a collapsed count is never zero').toBe(false);
    await expect(rowOf(ctx, 'store-40')!.querySelector('[data-part="badge"]'), 'a leaf carries no count').toBeNull();
    await expect(rowOf(ctx, 'north')!.querySelector('[data-part="badge"]')?.textContent?.trim(), 'a collapsed parent says how much it hides').toBe('2');

    // Roll-ups draw only when they add something beyond the visible value.
    const cellsOf = (key: string) => Array.from(rowOf(ctx, key)!.querySelectorAll('[data-part="cell"]')) as HTMLElement[];
    // Money reads as money through the caller's formatter, not a bare number.
    await expect(cellsOf('north')[1]!.textContent?.trim(), 'the amount column reads as currency').toBe('$1,200.50');
    // The first frame shows no roll-up contradicting the value beside it.
    await expect(ctx.canvasElement.querySelectorAll('[data-part="subtotal"]').length, 'no roll-up contradicts the value beside it').toBe(0);
    // A status is a word, in the casing its declared vocabulary gives it.
    await expect(cellsOf('north')[2]!.textContent?.trim(), 'a status reads as a declared word').toBe('Pending');
    // The frame name renders first, before the controls, and names the table.
    const frame = root.parentElement!;
    await expect(root.getAttribute('aria-label'), 'the table is named').toBe('Orders by region');
    await expect(frame.firstElementChild?.textContent, 'the name is drawn above everything else on the frame').toBe('Orders by region');
    await expect(frame.children[1]?.getAttribute('data-part'), 'and the controls come after it').toBe('toolbar');
    // The footer reads through the same formatter the cell above it does.
    await expect(ctx.canvasElement.querySelector('[data-part="footer"] [data-part="total"]')!.textContent, 'the footer total is money too').toBe('$2,351.25');
    // A numeric column width must reach the col as a px length, not unitless.
    const cols = Array.from(ctx.canvasElement.querySelectorAll('colgroup > col')) as HTMLElement[];
    anchored(parseFloat(cols[1]!.style.width), 160, 1, { ...ctx, label: 'a numeric column width reaches the col as a px length' });

    // The column menu is live: what it switches is what the grid draws.
    const columnsTrigger = ctx.canvasElement.querySelector('[data-part="toolbar"] [data-part="control"]') as HTMLElement;
    await userEvent.click(columnsTrigger);
    await expect(columnsTrigger.getAttribute('aria-expanded'), 'the columns disclosure opens').toBe('true');
    await expect(ctx.canvasElement.querySelectorAll('[role="group"] [type="checkbox"]').length, 'one switch per column').toBe(3);
    await userEvent.click(columnsTrigger);
    await expect(columnsTrigger.getAttribute('aria-expanded'), 'and closes again').toBe('false');

    // Sorting is legible: the sort glyph and ink change, not just aria-sort.
    const headOf = (key: string) => ctx.canvasElement.querySelector(`[data-part="column-header"][data-column="${key}"]`) as HTMLElement;
    const glyphOf = (key: string) => headOf(key).querySelector('[data-ui="icon"] svg');
    await expect(glyphOf('order')!.getAttribute('class'), 'an unsorted sortable column carries a faint pair').toContain('chevrons-up-down');
    await userEvent.click(headOf('amount'));
    await waitFor(() => expect(headOf('amount').getAttribute('aria-sort'), 'the clicked column is the sorted one').toBe('ascending'));
    await expect(glyphOf('amount')!.getAttribute('class'), 'and its glyph shows the direction, not just that it sorts').toContain('arrow-up');
    await expect(headOf('amount').querySelector('[data-ui="icon"]')!.getAttribute('class'), 'drawn in full ink, unlike the rest').toContain('text-text-heading');
    await userEvent.click(headOf('amount'));
    await waitFor(() => expect(headOf('amount').getAttribute('aria-sort'), 'a second press reverses it').toBe('descending'));
    await expect(glyphOf('amount')!.getAttribute('class'), 'and the glyph reverses with it').toContain('arrow-down');
  },

  /** Expanding is real, and ArrowRight is the same expansion: the visible set grows, the level is 2. */
  Expanded: async (ctx) => {
    await settle(ctx, 3);
    const before = shownRows(ctx).length;
    liveRowOf(ctx, 'north')!.focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(shownRows(ctx).length, 'the children join the visible set').toBeGreaterThan(before));
    await expect(statesOf(ctx), 'the expanded state is carried').toContain('expanded');
    await expect(expandersOf(ctx)[0]!.getAttribute('aria-expanded'), 'the expander flips').toBe('true');
    for (const key of ['north-14', 'north-22']) {
      await expect(rowOf(ctx, key)!.getAttribute('aria-level'), `${key} sits one level down`).toBe('2');
      await expect(rowOf(ctx, key)!.hasAttribute('hidden'), `${key} is revealed`).toBe(false);
      // A data-placed row is a leaf, not a lazy parent fetching an unclaimed subtree.
      await expect(rowOf(ctx, key)!.querySelector('[data-part="control"][aria-expanded]'), `${key} is no lazy parent`).toBeNull();
      await expect(rowOf(ctx, key)!.querySelector('[data-part="badge"]'), `${key} carries no count it does not have`).toBeNull();
    }
    // ArrowDown moves to the next visible row and takes the tab stop.
    await userEvent.keyboard('{ArrowDown}');
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'ArrowDown moves to the next visible row').toBe(liveRowOf(ctx, 'north-14'));
    await expect(liveRowOf(ctx, 'north-14')!.getAttribute('tabindex'), 'and the tab stop moves with it').toBe('0');
    // A lazy parent shows skeleton rows then the fetched subtree, with one fetch.
    await userEvent.keyboard('{End}');
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(
      ctx.canvasElement.querySelectorAll('[data-part="skeleton"][data-level]').length,
      'the lazy row shows skeleton rows at its own indent',
    ).toBe(1));
    await waitFor(() => expect(rowOf(ctx, 'lazy-55'), 'and then the subtree it fetched').not.toBeNull());
    await expect(ctx.canvasElement.querySelectorAll('[data-part="skeleton"][data-level]').length, 'the skeleton gives way to the rows').toBe(0);
    // A half-loaded subtree claims no roll-up it cannot support.
    await expect(rowOf(ctx, 'store-40')!.querySelector('[data-part="subtotal"]'), 'a half-loaded subtree claims nothing its value does not').toBeNull();
  },

  /** ArrowLeft collapses what ArrowRight opened, and the subtree leaves the visible set (D12). */
  Collapsed: async (ctx) => {
    await settle(ctx, 3);
    liveRowOf(ctx, 'north')!.focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(shownRows(ctx).length).toBe(5));
    await expect(rowOf(ctx, 'north')!.getAttribute('aria-expanded'), 'the expander opened').toBe('true');
    await userEvent.keyboard('{ArrowLeft}');
    await settle(ctx, 3);
    await expect(expandersOf(ctx)[0]!.getAttribute('aria-expanded'), 'and ArrowLeft closes it again').toBe('false');
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'focus returns to the collapsed row').toBe(liveRowOf(ctx, 'north'));
    await userEvent.keyboard('{ArrowDown}');
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'ArrowDown steps over the closed subtree').toBe(liveRowOf(ctx, 'south'));
    await userEvent.keyboard('{ArrowUp}');
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'ArrowUp steps back').toBe(liveRowOf(ctx, 'north'));
    await expect(statesOf(ctx), 'the collapsed state is carried').toContain('collapsed');
    for (const key of ['north-14', 'north-22']) {
      const row = rowOf(ctx, key)!;
      await expect(row.hasAttribute('hidden'), `${key} leaves the visible set`).toBe(true);
      await expect(row.hasAttribute('inert'), 'a hidden subtree is not a target').toBe(true);
    }
  },

  /** Cascade: a parent takes its whole subtree, and the state reaches the accessibility tree. */
  Checked: async (ctx) => {
    await settle(ctx, 3);
    await userEvent.click(indicatorOf(rootOf(ctx)!)!);
    await expect(statesOf(ctx), 'the checked state is carried').toContain('checked');
    await expect(indicatorOf(rootOf(ctx)!)!.getAttribute('aria-checked'), 'the parent is checked').toBe('true');
    for (const key of ['north-14', 'north-22']) {
      const row = rowOf(ctx, key)!;
      await waitFor(() => expect(indicatorOf(row)!.getAttribute('aria-checked'), `${key} cascaded`).toBe('true'));
    }
  },

  /** A partly selected subtree is mixed -- never rounded to either neighbour. */
  Mixed: async (ctx) => {
    await settle(ctx, 3);
    await userEvent.click(expandersOf(ctx)[0]!);
    await settle(ctx, 5);
    const child = indicatorOf(rowOf(ctx, 'north-14')!) as HTMLElement;
    await userEvent.click(child);
    await waitFor(() => expect(statesOf(ctx), 'the mixed state is carried').toContain('mixed'));
    await expect(indicatorOf(rootOf(ctx)!)!.getAttribute('aria-checked'), 'the parent reports mixed, not checked').toBe('mixed');
  },

  /** `selectionMode: single` selects one row: the row itself carries the selection, not a checkbox. */
  Selected: async (ctx) => {
    await settle(ctx, 3);
    await userEvent.click(indicatorOf(liveRowOf(ctx, 'south')!) as HTMLElement);
    await waitFor(() => expect(statesOf(ctx), 'the selected state is carried').toContain('selected'));
    await expect(liveRowOf(ctx, 'south')!.getAttribute('aria-selected'), 'the chosen row is the selected one').toBe('true');
    await expect(liveRowOf(ctx, 'north')!.getAttribute('aria-selected'), 'and no other is').toBe('false');
    // The row itself shows selection: aria-selected is invisible on screen.
    await expect(liveRowOf(ctx, 'south')!.className, 'the selected row carries the selected surface').toContain('bg-surface-selected');
    await expect(liveRowOf(ctx, 'north')!.className, 'and an unselected row does not').not.toContain('bg-surface-selected');
  },

  /** Read-only is an absence of controls, not a control that can never be enabled (D5). */
  ReadOnly: async (ctx) => {
    await settle(ctx, 3);
    await expect(statesOf(ctx), 'the read-only state is carried').toContain('read-only');
    // Read-only is about editors; the row's selection box travels with selectionMode.
    await expect(
      ctx.canvasElement.querySelectorAll('[data-part="cell"] input:not([type="checkbox"]), [data-part="cell"] textarea, [data-part="cell"] [contenteditable]').length,
      'a read-only grid mutates no row, so it authors no field',
    ).toBe(0);
  },

  /** `editable`: a leaf row's cells author its value; a parent's never -- a roll-up is not typed over. */
  Editable: async (ctx) => {
    await settle(ctx, 3);
    await expect(statesOf(ctx), 'an editable grid is not read-only').not.toContain('read-only');
    await expect(ctx.canvasElement.querySelectorAll('[data-part="cell"] input').length, 'no cell authors a value until its row is taken').toBe(0);
    liveRowOf(ctx, 'store-40')!.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(liveRowOf(ctx, 'store-40')!.querySelector('input'), 'the taken leaf row authors its cells').not.toBeNull());
    await expect(liveRowOf(ctx, 'north')!.querySelector('input'), 'a parent row authors nothing: its cell is a roll-up').toBeNull();
  },

  /** Loading keeps the header at the table's own geometry and replaces the body with the skeleton. */
  Loading: async (ctx) => {
    await expect(statesOf(ctx), 'the loading state is carried').toContain('loading');
    await expect(attr(ctx, 'root', 'aria-busy'), 'a loading grid is busy').toBe('true');
    await expect(ctx.canvasElement.querySelector('[data-part="header"]'), 'the header stays').not.toBeNull();
    await expect(ctx.canvasElement.querySelector('[data-part="body"]'), 'the body stays, holding the skeleton').not.toBeNull();
    await expect(ctx.canvasElement.querySelectorAll('[data-part="skeleton"]').length, 'the skeleton renders').toBe(5);
    await expect(ctx.canvasElement.querySelector('[data-part="row"]'), 'no row is painted from nothing').toBeNull();
  },

  /** An empty result is a state with a body, not an error: the message renders in place of the rows. */
  Empty: async (ctx) => {
    await waitFor(() => expect(statesOf(ctx), 'the empty state is carried').toContain('empty'));
    const empty = ctx.canvasElement.querySelector('[data-part="empty"]') as HTMLElement;
    await expect(empty.hasAttribute('hidden'), 'the empty part is on').toBe(false);
    await expect(empty.textContent?.trim() ?? '', 'it says why').not.toBe('');
    await expect(shownRows(ctx).length, 'there is nothing to reveal').toBe(0);
  },

  /** The error replaces the body with its message and a Retry, and announces itself. */
  Error: async (ctx) => {
    await expect(statesOf(ctx), 'the error state is carried').toContain('error');
    const error = ctx.canvasElement.querySelector('[data-part="error"]') as HTMLElement;
    await expect(error.hasAttribute('hidden'), 'the error part is on').toBe(false);
    await expect(error.getAttribute('role'), 'the message reaches the live region').toBe('alert');
    await expect(error.textContent, 'and carries the message').toContain('Could not load rows.');
    await expect(error.querySelector('[data-part="control"]')?.textContent, 'Retry is offered').toContain('Retry');
    // An error frame states no total and draws no range it cannot support.
    await expect(ctx.canvasElement.querySelector('[data-part="footer"] [data-part="total"]'), 'a failed frame states no total').toBeNull();
    await expect(ctx.canvasElement.querySelector('[data-part="range"]')?.closest('[hidden]'), 'and draws no range it cannot stand behind').not.toBeNull();
  },

  /** Geometry: two elements that must agree, banded against the token or the box they share. */
  Geometry: async (ctx) => {
    await settle(ctx, 3);
    const root = rootOf(ctx)!;
    await motionSettled(ctx);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
    await userEvent.click(expandersOf(ctx)[0]!);
    await waitFor(() => expect(shownRows(ctx).length).toBe(5));
    // The indent step is the declared token, measured as computed guide width.
    const win = ctx.canvasElement.ownerDocument.defaultView!;
    const guidesOf = (key: string) => Array.from(
      (rowOf(ctx, key)!.querySelector('[data-part="cell"] > div') as HTMLElement).querySelectorAll('[data-part="guide"]'),
    ) as HTMLElement[];
    await expect(guidesOf('north').length, 'a root row stands at no depth and draws no rule').toBe(0);
    await expect(guidesOf('north-14').length, 'a row one level down draws exactly one rule').toBe(1);
    anchored(Number.parseFloat(win.getComputedStyle(guidesOf('north-14')[0]!).width), 'component.tree.indent.step', 1, { ...ctx, label: 'the depth step' });
    // The footer band reaches the same edge as the grid root.
    const feet = Array.from((ctx.canvasElement.querySelector('[data-part="footer"]') as HTMLElement).querySelectorAll('td')) as HTMLElement[];
    anchored(feet[feet.length - 1]!.getBoundingClientRect().right, root.getBoundingClientRect().right, 1, { ...ctx, label: 'the footer band edge' });
  },
};
