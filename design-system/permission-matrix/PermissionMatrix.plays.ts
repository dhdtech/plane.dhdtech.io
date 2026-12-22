/**
 * Geometry is a BAND around a declared reference, never a one-sided compare.
 * Plays for the PermissionMatrix stories.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, ownPart, revealed, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * The component's OWN root: every cell box composes `InputCheckbox`, whose root carries `root` too.
 *
 * @param c - Story context carrying the canvas element.
 * @returns The permission-matrix root element.
 */
const rootOf = (c: Ctx) => ownPart(c.canvasElement, 'root', 'permission-matrix');
/**
 * Reads the matrix root's data-state attribute.
 *
 * @param c - Story context carrying the canvas element.
 * @returns The state string, or an empty string when absent.
 */
const statesOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * The cell's real checkbox, addressed by the pair the grid is about: permission on resource.
 *
 * @param c - Story context carrying the canvas element.
 * @param permission - Permission key of the cell.
 * @param resource - Resource key of the cell.
 * @returns The cell's checkbox input, or null when absent.
 */
const boxOf = (c: Ctx, permission: string, resource = 'invoices') =>
  rootOf(c)?.querySelector(`[data-cell="${resource}|${permission}"] input`) as HTMLInputElement | null;
/**
 * The name a cell's own labelling channel resolves to: the row header and the column header the DOM joins,
 * never a string the component assembled.
 *
 * @param el - Element whose aria-labelledby name is resolved.
 * @returns The joined accessible label text.
 */
const nameOf = (el: HTMLElement | null): string => {
  if (!el) return '';
  const ids = (el.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(Boolean);
  return ids.map((id) => (el.ownerDocument.getElementById(id)?.textContent ?? '').trim()).filter(Boolean).join(' ');
};
/**
 * A footer action, addressed by the word the button carries -- Save and Discard are both `control`.
 *
 * @param c - Story context carrying the canvas element.
 * @param word - Visible button text to match.
 * @returns The matching footer button, or undefined.
 */
const actionOf = (c: Ctx, word: string) => Array.from(c.canvasElement.querySelectorAll('[data-part="footer"] [data-part="control"]'))
  .find((b) => (b.textContent ?? '').trim() === word) as HTMLButtonElement | undefined;
/**
 * Finds the footer Save action.
 *
 * @param c - Story context carrying the canvas element.
 * @returns The Save button, or undefined.
 */
const saveOf = (c: Ctx) => actionOf(c, 'Save');
/**
 * Finds the footer Discard action.
 *
 * @param c - Story context carrying the canvas element.
 * @returns The Discard button, or undefined.
 */
const discardOf = (c: Ctx) => actionOf(c, 'Discard');
/**
 * Reads the footer's visible text.
 *
 * @param c - Story context carrying the canvas element.
 * @returns Trimmed footer text, or an empty string.
 */
const footerText = (c: Ctx) => c.canvasElement.querySelector('[data-part="footer"]')?.textContent ?? '';
/**
 * Reports whether an element is present and not hidden.
 *
 * @param el - Element to check.
 * @returns True when the element is present and not hidden.
 */
const visible = (el: Element | null) => !!el && !el.hasAttribute('hidden');

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: a real checkbox per cell, named by the permission and the resource it grants. */
  Default: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('role'), 'the matrix is a grid').toBe('grid');
    await expect(ctx.canvasElement.querySelector('[data-part="header"]')?.textContent, 'the header names the role').toContain('Editor');
    const box = boxOf(ctx, 'view')!;
    await expect(box.tagName, 'a cell is a real checkbox, never a glyph').toBe('INPUT');
    await expect(box.type).toBe('checkbox');
    await expect(nameOf(box), 'and its name is the row header and the column header, not a string built here').toBe('View Invoices');
    await expect(box.checked, 'the grant renders as checked').toBe(true);
    await expect(boxOf(ctx, 'create')!.checked, 'a denied grant renders unchecked').toBe(false);
    const held = boxOf(ctx, 'update')!;
    await expect(held.disabled, 'an inherited grant is not editable in place').toBe(true);
    await expect(held.checked, 'but it still shows the access the row set returned').toBe(true);
    await expect(nameOf(held), 'and its name carries where the grant came from').toContain('Records group');
    const control = rootOf(ctx)!.querySelector('[data-cell="invoices|update"] > [data-ui="input-checkbox"]') as HTMLElement | null;
    await motionSettled(ctx);
    await expect(control ? getComputedStyle(control).outlineStyle : '', 'the inherited control is a dashed outline, not opacity alone').toBe('dashed');
    const indicator = rootOf(ctx)!.querySelector('[data-part="cell"] [data-part="indicator"]') as HTMLElement | null;
    await expect(indicator?.textContent?.trim(), 'the inherited cell names its source on screen').toContain('Records group');
    await expect(footerText(ctx), 'the footer opens on none pending').toContain('No changes');
    await expect(saveOf(ctx)!.disabled, 'so Save is withheld').toBe(true);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
  },

  /** Loading is §18 at the matrix's own cell geometry, so nothing shifts when the grants arrive. */
  Loading: async (ctx) => {
    await expect(statesOf(ctx), 'the loading state is carried').toContain('loading');
    const skeleton = ctx.canvasElement.querySelector('[data-part="skeleton"]') as HTMLElement;
    await expect(visible(skeleton), 'the skeleton is on').toBe(true);
    const box = skeleton.firstElementChild as HTMLElement;
    await motionSettled(ctx);
    anchored(box.getBoundingClientRect().height, 'component.matrix.cell.size', 1, { ...ctx, label: 'the skeleton cell box' });
  },

  /** No resources and no permissions is an empty scope, not an error. */
  Empty: async (ctx) => {
    await expect(statesOf(ctx), 'the empty state is carried').toContain('empty');
    // empty sits outside the matrix grid, so its part name is unique in the frame.
    await expect(visible(ctx.canvasElement.querySelector('[data-part="empty"]')), 'the empty part is on').toBe(true);
    await expect(rootOf(ctx)!.querySelectorAll('[data-part="cell"]').length, 'and no cell is rendered').toBe(0);
    await expect(rootOf(ctx)!.querySelectorAll('[data-part="row"]').length, 'and no grid scaffolding is drawn beside the panel').toBe(0);
  },

  /** The error is announced and the matrix offers no write. */
  Error: async (ctx) => {
    await expect(statesOf(ctx), 'the error state is carried').toContain('error');
    const error = ctx.canvasElement.querySelector('[data-part="error"]') as HTMLElement;
    await expect(visible(error), 'the error part is on').toBe(true);
    await expect(error.getAttribute('role'), 'the message reaches the live region').toBe('alert');
    await expect(error.textContent?.trim(), 'and says what went wrong').toBeTruthy();
  },

  /** A granted cell is checked -- and the matrix says so in the accessibility tree, not by colour. */
  Checked: async (ctx) => {
    await expect(statesOf(ctx), 'the checked state is carried').toContain('checked');
    const box = boxOf(ctx, 'view')!;
    await expect(box.checked, 'the grant is checked').toBe(true);
    await expect(box.getAttribute('aria-checked'), 'and says so to assistive tech').toBe('true');
  },

  /** A row whose explicit cells disagree is mixed -- never rounded to either neighbour. */
  Mixed: async (ctx) => {
    await expect(statesOf(ctx), 'the mixed state is carried').toContain('mixed');
    // Create is granted on Reports and denied on both others: the row is mixed.
    await expect(boxOf(ctx, 'create', 'reports')!.checked, 'one cell of the row is granted').toBe(true);
    await expect(boxOf(ctx, 'create', 'customers')!.checked, 'another is denied').toBe(false);
  },

  /** Toggling a cell is a draft, not a write: the diff is reviewed before saving. */
  Dirty: async (ctx) => {
    await userEvent.click(boxOf(ctx, 'create')!);
    await waitFor(() => expect(statesOf(ctx), 'the dirty state is carried').toContain('dirty'));
    await expect(statesOf(ctx), 'and the change is an addition').toContain('added');
    await expect(footerText(ctx), 'the footer counts what is pending').toContain('1 change');
    await expect(saveOf(ctx)!.disabled, 'Save is live while the diff is open').toBe(false);
    await expect(discardOf(ctx)!.disabled, 'and so is Discard').toBe(false);
  },

  /** Saving: the footer is busy and every control is out of reach. */
  Saving: async (ctx) => {
    await userEvent.click(boxOf(ctx, 'create')!);
    await waitFor(() => expect(saveOf(ctx)).toBeDefined());
    await userEvent.click(saveOf(ctx)!);
    await waitFor(() => expect(statesOf(ctx), 'the saving state is carried').toContain('saving'));
    await expect(ctx.canvasElement.querySelector('[data-part="footer"]')?.getAttribute('aria-busy'), 'the footer is busy').toBe('true');
    await expect(boxOf(ctx, 'view')!.disabled, 'and no control takes an edit mid-save').toBe(true);
  },

  /** Committed: the diff clears and the changed cells keep the committed value. */
  Committed: async (ctx) => {
    await userEvent.click(boxOf(ctx, 'create')!);
    await waitFor(() => expect(saveOf(ctx)).toBeDefined());
    await userEvent.click(saveOf(ctx)!);
    await waitFor(() => expect(statesOf(ctx), 'the committed state is carried').toContain('committed'));
    await expect(statesOf(ctx), 'the diff is gone').not.toContain('dirty');
    await expect(boxOf(ctx, 'create')!.checked, 'the change holds').toBe(true);
    await expect(footerText(ctx), 'and nothing is pending').toContain('No changes');
    await expect(saveOf(ctx)!.disabled, 'so Save is withheld again').toBe(true);
  },

  /** Conflicted: another session moved the same grant, so the frame refuses to flatten it. */
  Conflicted: async (ctx) => {
    await expect(statesOf(ctx), 'the conflicted state is carried').toContain('conflicted');
    await expect(ctx.canvasElement.querySelector('[data-part="footer"]'), 'the footer offers the save that is withheld').not.toBeNull();
    await expect(saveOf(ctx)!.disabled, 'Save is withheld while the choice is open').toBe(true);
  },

  /** A REAL conflict (.more.stories): the draft is opened, the page moves the same grant under it, and the
   *  cell renders the line and the two choices -- the state word never appears without their carriers. */
  ConflictedLive: async (ctx) => {
    await userEvent.click(boxOf(ctx, 'create')!);
    await waitFor(() => expect(statesOf(ctx), 'the page moved the grant, so the frame is conflicted').toContain('conflicted'));
    await expect(ctx.canvasElement.querySelectorAll('[data-part="conflict-label"]').length, 'both choices are rendered').toBe(2);
    await expect(footerText(ctx), 'and the footer names what blocks the save, not "No changes"').not.toContain('No changes');
  },

  /** The same conflict resolved as "mine": it overrides the moved server value, so the diff line is a
   *  change rather than an addition or a removal. */
  ChangedLive: async (ctx) => {
    await userEvent.click(boxOf(ctx, 'create')!);
    await waitFor(() => expect(statesOf(ctx), 'the frame is conflicted').toContain('conflicted'));
    // The reader states their own value, then keeps it over the server's.
    await userEvent.click(boxOf(ctx, 'create')!);
    const choices = Array.from(ctx.canvasElement.querySelectorAll('[data-part="control"]'))
      .filter((b) => b.querySelector('[data-part="conflict-label"]')) as HTMLButtonElement[];
    await userEvent.click(choices[1]!);
    await waitFor(() => expect(statesOf(ctx), 'the conflict is resolved away').not.toContain('conflicted'));
    await expect(statesOf(ctx), 'and the override is a change').toContain('changed');
  },

  /** An addition is a draft the footer counts. */
  Added: async (ctx) => {
    await userEvent.click(boxOf(ctx, 'create')!);
    await waitFor(() => expect(statesOf(ctx), 'the added state is carried').toContain('added'));
    await expect(boxOf(ctx, 'create')!.checked, 'and the cell is checked').toBe(true);
  },

  /** A removal revokes a granted cell. */
  Removed: async (ctx) => {
    await userEvent.click(boxOf(ctx, 'view')!);
    await waitFor(() => expect(statesOf(ctx), 'the removed state is carried').toContain('removed'));
    await expect(boxOf(ctx, 'view')!.checked, 'the revoked cell is unchecked').toBe(false);
  },

  /** `changed` is what a conflict resolved as "Yours" produces -- reported on the frame, never guessed. */
  Changed: async (ctx) => {
    await expect(statesOf(ctx), 'the changed state is carried').toContain('changed');
    await expect(ctx.canvasElement.querySelector('[data-part="footer"]'), 'the footer carries the pending write').not.toBeNull();
  },

  /** The resting frame is unchanged, and Save is withheld while it is. */
  Unchanged: async (ctx) => {
    await expect(statesOf(ctx), 'the unchanged state is carried').toContain('unchanged');
    await expect(saveOf(ctx)!.disabled, 'so Save is disabled').toBe(true);
  },

  /** Read-only: every control is disabled and out of the tab order (D12). */
  ReadOnly: async (ctx) => {
    await expect(statesOf(ctx), 'the read-only state is carried').toContain('read-only');
    await expect(rootOf(ctx)!.getAttribute('aria-readonly'), 'the grid says so').toBe('true');
    for (const p of ['view', 'create', 'delete']) await expect(boxOf(ctx, p)!.disabled, `${p} is not operable`).toBe(true);
    await expect(boxOf(ctx, 'view')!.tabIndex, 'and out of the tab order').toBe(-1);
    // One reachable tab stop remains when every control is locked: the cell.
    await expect(rootOf(ctx)!.querySelectorAll('[data-part="cell"][tabindex="0"]').length, 'the grid is still reachable by Tab').toBe(1);
  },

  /** Disabled is the same absence, reported by the host rather than the contract. */
  Disabled: async (ctx) => {
    await expect(statesOf(ctx), 'the disabled state is carried').toContain('disabled');
    await expect(boxOf(ctx, 'create')!.disabled, 'no control takes an edit').toBe(true);
    await expect(saveOf(ctx)!.disabled, 'and Save is withheld').toBe(true);
  },

  /** The roving tabindex sits on exactly one cell: Tab moves between rows, not through every box. */
  Selected: async (ctx) => {
    await expect(statesOf(ctx), 'the selected state is carried').toContain('selected');
    const focusable = rootOf(ctx)!.querySelectorAll('[data-part="cell"] input[tabindex="0"]');
    await expect(focusable.length, 'exactly one cell is the tab stop').toBe(1);
    await expect(nameOf(focusable[0] as HTMLElement), 'and it is a named grant').toBe('View Invoices');
  },

  /** Geometry: two elements that must agree, banded against each other. */
  Geometry: async (ctx) => {
    const root = rootOf(ctx)!;
    await motionSettled(ctx);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
    // Header and footer are the two full-width bands; both must reach the same width.
    const header = ctx.canvasElement.querySelector('[data-part="header"]') as HTMLElement;
    const footer = ctx.canvasElement.querySelector('[data-part="footer"]') as HTMLElement;
    anchored(header.getBoundingClientRect().width, footer.getBoundingClientRect().width, 1, { ...ctx, label: 'the header band against the footer band' });
    // Every cell is the declared square: compare the cell box to its size token.
    const cell = root.querySelector('[data-part="cell"]') as HTMLElement;
    anchored(cell.getBoundingClientRect().height, 'component.matrix.cell.size', 1, { ...ctx, label: 'the cell box' });
  },
};
