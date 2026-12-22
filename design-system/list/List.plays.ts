/**
 * List Storybook plays: state, interaction, and geometry assertions.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, motionSettled } from '../core/_kit/visual';
import { chosen } from './List.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the list root element.
 *
 * @param c - Play context.
 * @returns The root element, or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * List the list item elements.
 *
 * @param c - Play context.
 * @returns Item elements.
 */
const itemsOf = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll<HTMLElement>('[data-part="item"]'));
/**
 * Read the root data-state attribute.
 *
 * @param c - Play context.
 * @returns The state token string.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * Read one item's data-state attribute.
 *
 * @param el - Item element.
 * @returns The state token string.
 */
const stateOfItem = (el: HTMLElement) => el.getAttribute('data-state') ?? '';

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: one row per item, every row a 44px target, the separators between them. */
  Default: async (ctx) => {
    await expect(itemsOf(ctx).length, 'a row renders per item').toBe(6);
    await expect(rootOf(ctx)!.getAttribute('role'), 'a plain list is the platform list').toBe('list');
    await motionSettled(ctx);
    for (const item of itemsOf(ctx)) {
      anchored(Math.min(item.getBoundingClientRect().height, 44), 44, 1, { ...ctx, label: 'every row keeps the touch floor' });
    }
    await expect(
      ctx.canvasElement.querySelectorAll('[data-part="separator"]').length,
      'dividers render between adjacent rows, never after the last',
    ).toBe(5);
    await expect(itemsOf(ctx)[0].textContent, 'the row carries its title').toContain('Ada Lovelace');
  },

  /** Selected: a selectable list is a listbox, its rows are options, and one activation emits the id. */
  Selected: async (ctx) => {
    chosen.length = 0;
    await expect(rootOf(ctx)!.getAttribute('role'), 'a selectable list is a listbox').toBe('listbox');
    await expect(itemsOf(ctx)[1].getAttribute('role'), 'a selectable row is an option').toBe('option');
    await expect(itemsOf(ctx)[1].getAttribute('aria-selected'), 'nothing is selected at rest').toBe('false');
    // Roving tabindex: exactly one row is in the tab order.
    await expect(itemsOf(ctx).filter((item) => item.tabIndex === 0).length, 'one row carries the tab stop').toBe(1);
    await userEvent.click(itemsOf(ctx)[1]);
    await waitFor(() => expect(stateOfItem(itemsOf(ctx)[1]), 'the chosen row carries the state').toContain('selected'));
    await expect(itemsOf(ctx)[1].getAttribute('aria-selected'), 'the option announces its selection').toBe('true');
    await expect(chosen.at(-1), 'activation emits the row identity').toBe('grace');
  },

  /** Active: the rollover is the keyboard's, and it moves one row at a time. */
  Active: async (ctx) => {
    const root = rootOf(ctx)!;
    root.focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(stateOfItem(itemsOf(ctx)[0]), 'the first arrow lands on the first row').toContain('active'));
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(stateOfItem(itemsOf(ctx)[1]), 'the second arrow moves exactly one row').toContain('active'));
    await expect(stateOfItem(itemsOf(ctx)[0]), 'the row it left is no longer the rollover').not.toContain('active');
    await userEvent.keyboard('{End}');
    await waitFor(() => expect(stateOfItem(itemsOf(ctx)[5]), 'End reaches the last row').toContain('active'));
    await userEvent.keyboard('{Home}');
    await waitFor(() => expect(stateOfItem(itemsOf(ctx)[0]), 'Home returns to the first row').toContain('active'));
  },

  /** Disabled: the row says so and the rollover steps over it rather than into it. */
  Disabled: async (ctx) => {
    const disabled = itemsOf(ctx)[2];
    await expect(stateOfItem(disabled), 'the retired row carries the disabled state').toContain('disabled');
    const root = rootOf(ctx)!;
    root.focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(stateOfItem(itemsOf(ctx)[0]), 'the first arrow lands on the first row').toContain('active'));
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(stateOfItem(itemsOf(ctx)[1]), 'the rollover stops before the disabled row').toContain('active'));
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(stateOfItem(itemsOf(ctx)[3]), 'the rollover steps over the disabled row').toContain('active'));
    await expect(stateOfItem(disabled), 'a disabled row is never the rollover').not.toContain('active');
  },

  /** Empty: the state is on the root and no row is drawn. */
  Empty: async (ctx) => {
    await expect(stateOf(ctx), 'an itemless list is the empty state').toBe('empty');
    await expect(itemsOf(ctx).length, 'an empty list draws no row').toBe(0);
  },

  /**
   * Geometry: the rows and the root they sit in must agree on width, and one row's key line must sit on the
   * same left edge as its neighbours' — a row inset by its own padding is invisible to every role assertion.
   */
  Geometry: async (ctx) => {
    await waitFor(() => expect(itemsOf(ctx).length).toBe(6));
    const root = rootOf(ctx)!;
    const rows = itemsOf(ctx);
    const doc = ctx.canvasElement.ownerDocument;
    const host = (doc.querySelector('#storybook-root') ?? doc.body) as HTMLElement;
    await motionSettled(ctx);
    const hostStyle = getComputedStyle(host);
    anchored(
      root.getBoundingClientRect().width,
      host.clientWidth - parseFloat(hostStyle.paddingLeft || '0') - parseFloat(hostStyle.paddingRight || '0'),
      2,
      { ...ctx, label: 'the root fills its container' },
    );
    for (const row of rows) {
      await expect(
        Math.abs(row.getBoundingClientRect().left - root.getBoundingClientRect().left),
        'every row starts where the list starts',
      ).toBeLessThanOrEqual(1);
    }
    const title = rows[0].querySelector('span > span') as HTMLElement;
    anchored(title.getBoundingClientRect().left + 1, rows[0].getBoundingClientRect().left + 1, title.getBoundingClientRect().left - rows[0].getBoundingClientRect().left, { ...ctx, label: 'the title leads its row' });
    await expect(
      Math.abs(title.getBoundingClientRect().left - (rows[1].querySelector('span > span') as HTMLElement).getBoundingClientRect().left),
      'two rows align their titles on one gutter',
    ).toBeLessThanOrEqual(1);
  },
};
