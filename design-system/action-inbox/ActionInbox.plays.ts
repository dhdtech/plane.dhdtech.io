/**
 * ActionInbox Storybook plays: state, geometry, and interaction assertions.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchorPx, anchored, motionSettled, ownPart, revealed } from '../core/_kit/visual';
import { calls, resetCalls } from './ActionInbox.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the inbox root element.
 *
 * @param c - Play context.
 * @returns The root element, or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Read the root data-state attribute.
 *
 * @param c - Play context.
 * @returns The state token string.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * List the row's own item elements, not composed skeleton items.
 *
 * @param c - Play context.
 * @returns The inbox item elements.
 */
const itemsOf = (c: Ctx) =>
  (Array.from(c.canvasElement.querySelectorAll('[data-part="item"]')) as HTMLElement[]).filter(
    (el) => el.closest('[data-ui]')?.getAttribute('data-ui') === 'action-inbox',
  );
/**
 * Find a named part inside a row.
 *
 * @param row - Row element.
 * @param name - Part name.
 * @returns The part element, or null.
 */
const partIn = (row: HTMLElement, name: string) => row.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Find a row's own part, scoped to the action-inbox data-ui.
 *
 * @param row - Row element.
 * @param name - Part name.
 * @returns The row's own part, or null.
 */
const ownIn = (row: HTMLElement, name: string) => ownPart(row, name, 'action-inbox');
/**
 * Find a row trigger button by its label.
 *
 * @param row - Row element.
 * @param label - Trigger label.
 * @returns The button, or undefined.
 */
const triggerIn = (row: HTMLElement, label: string) =>
  Array.from(row.querySelectorAll('[data-part="trigger"]')).find((b) => (b.textContent ?? '').trim() === label) as HTMLButtonElement | undefined;
/**
 * Open the row action menu when actions are not inline.
 *
 * @param row - Row element.
 * @returns Resolves when the menu is open.
 */
const openRowMenu = async (row: HTMLElement) => {
  if (triggerIn(row, 'Approve')) return;
  await userEvent.click(row.querySelector('button[aria-expanded]') as HTMLButtonElement);
};
/**
 * Wait for the source to answer with the expected row count.
 *
 * @param c - Play context.
 * @param expected - Expected row count.
 * @returns Resolves when the rows match.
 */
const settled = async (c: Ctx, expected: number) => {
  await waitFor(() => expect(itemsOf(c).length, 'the source answered with its rows').toBe(expected));
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The working frame: rows from the source, a backlog badge, and a working toolbar. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the inbox is in the frame').not.toBeNull();
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
    await settled(ctx, 4);
    // The badge is a backlog of work outstanding, announced politely.
    const badge = ctx.canvasElement.querySelector('[data-part="badge"]') as HTMLElement;
    await expect(badge.getAttribute('aria-live'), 'the backlog is announced politely').toBe('polite');
    await expect(badge.textContent ?? '', 'and it counts the backlog').toContain('3');
    // The toolbar carries the filter chips that fit, each one a whole label.
    await expect(ctx.canvasElement.querySelectorAll('[data-part="filter-chip"]').length, 'the chips are in the toolbar').toBe(2);
    // A moved record's action is disabled; on phones open the row menu first.
    const moved = itemsOf(ctx).find((r) => {
      const word = ownIn(r, 'state');
      return word !== null && !word.hidden && (word.textContent ?? '').trim() === 'Stale';
    });
    await expect(moved, 'a stale record names its state on its own row').not.toBeUndefined();
    await openRowMenu(moved!);
    const blocked = triggerIn(moved!, 'Approve')!;
    await expect(blocked.getAttribute('aria-disabled'), 'and says its verdict action is not available').toBe('true');
    await expect(blocked.getAttribute('aria-description'), "with the record's current state").toBe('closed');
    // A record still in the state it expects may act from the row.
    const live = itemsOf(ctx).find((r) => r.getAttribute('data-state')?.includes('unread'))!;
    resetCalls();
    await openRowMenu(live);
    await userEvent.click(triggerIn(live, 'Approve')!);
    await expect(calls.approve, 'a reachable verdict fires from the row').toBe(1);
  },

  /** Unread: the indicator dot and the heavier title, never a tint alone. */
  Unread: async (ctx) => {
    await settled(ctx, 1);
    await expect(stateOf(ctx), 'the unread state is on the root').toContain('unread');
    const row = itemsOf(ctx)[0];
    const dot = ownIn(row, 'indicator') as HTMLElement;
    await expect(dot.hidden, 'the unread row carries its indicator').toBe(false);
    const title = partIn(row, 'summary') as HTMLElement;
    await expect(title.className, 'and a heavier title beside it').toContain('font-medium');
  },

  /** Pending: the default working row, with both verdict actions allowed. */
  Pending: async (ctx) => {
    await settled(ctx, 1);
    const row = itemsOf(ctx)[0];
    await expect(row.getAttribute('data-state') ?? '', 'the row is pending').toContain('pending');
    await expect(row.getAttribute('data-state') ?? '', 'and is not held or overdue').not.toContain('overdue');
    await expect(partIn(row, 'state')!.hidden, 'no state word is owed').toBe(true);
    await expect(triggerIn(row, 'Approve')!.disabled, 'a fresh record may be approved').toBe(false);
    await expect(triggerIn(row, 'Done')!.disabled, 'and done').toBe(false);
  },

  /** On hold: the held row is dimmed AND says so in words, with its wake time in the deadline. */
  OnHold: async (ctx) => {
    await settled(ctx, 1);
    const row = itemsOf(ctx)[0];
    await expect(row.getAttribute('data-state') ?? '', 'the row is on hold').toContain('on-hold');
    // Dimmed by a surface tint, never opacity that would drop text contrast.
    await expect(row.className, 'and is dimmed beside the word').toContain('bg-surface-default');
    const state = partIn(row, 'state') as HTMLElement;
    await expect(state.hidden, 'the state word is shown').toBe(false);
    await expect(state.textContent ?? '', 'and it is a word').toContain('On hold');
  },

  /** Overdue: a glyph AND the elapsed text AND the token -- never the colour alone. */
  Overdue: async (ctx) => {
    await settled(ctx, 1);
    const row = itemsOf(ctx)[0];
    await expect(row.getAttribute('data-state') ?? '', 'the row is overdue').toContain('overdue');
    const deadline = partIn(row, 'deadline') as HTMLElement;
    // Elapsed time is a locale duration, never a hand-built template.
    const hours = new Intl.NumberFormat(undefined, { style: 'unit', unit: 'hour', unitDisplay: 'short' });
    await expect(deadline.textContent ?? '', 'the deadline carries the elapsed time as text').toContain(hours.format(3));
    await expect(deadline.querySelector('svg'), 'and a glyph beside it').not.toBeNull();
    await expect(deadline.className, 'and its own token').toContain('text-state-overdue');
  },

  /** Selected: bulk selection works, and the toolbar reflects what would be acted on. */
  Selected: async (ctx) => {
    await settled(ctx, 4);
    const row = itemsOf(ctx)[0];
    const control = row.querySelector('input[type="checkbox"]') as HTMLInputElement;
    await userEvent.click(control);
    await expect(row.getAttribute('data-state') ?? '', 'the row is selected').toContain('selected');
    await expect(control.checked, 'and its control is checked').toBe(true);
    const toolbar = ctx.canvasElement.querySelector('[data-part="toolbar"]') as HTMLElement;
    await expect(toolbar.textContent ?? '', 'the toolbar reflects the selection').toContain('Approve (1)');
    await expect(toolbar.textContent ?? '', 'for every action it can bulk').toContain('Snooze (1)');
    await userEvent.click(control);
    await expect(toolbar.textContent ?? '', 'and drops back when the selection is cleared').not.toContain('Approve (');
  },

  /** Loading: skeleton rows at the row height, and the list region is busy. */
  Loading: async (ctx) => {
    await expect(stateOf(ctx), 'the loading state is on the root').toContain('loading');
    const body = ctx.canvasElement.querySelector('[data-part="body"]') as HTMLElement;
    await expect(body.getAttribute('aria-busy'), 'the list region is busy').toBe('true');
    const bones = Array.from(ctx.canvasElement.querySelectorAll('[data-part="skeleton"] > *')) as HTMLElement[];
    await expect(bones.length > 0, 'the skeleton holds the frame').toBe(true);
    for (const bone of bones) {
      anchored(bone.getBoundingClientRect().height, 'component.inbox.row.height', 1, { ...ctx, label: 'the skeleton row' });
    }
  },

  /** Empty: its own copy, and clear-filters while a filter is still narrowing the list. */
  Empty: async (ctx) => {
    await waitFor(() => expect(stateOf(ctx), 'the empty state is on the root').toContain('empty'));
    const part = ctx.canvasElement.querySelector('[data-part="empty"]') as HTMLElement;
    await expect(part.hidden, 'the empty part is shown').toBe(false);
    await expect(part.textContent ?? '', 'and it says so').toContain('Nothing needs you');
    const clear = ctx.canvasElement.querySelector('[data-part="clear-filters"]') as HTMLButtonElement;
    await expect(clear.hidden, 'clear-filters is offered while a filter is active').toBe(false);
    await userEvent.click(clear);
    await expect(ctx.canvasElement.querySelectorAll('[data-part="filter-chip"][aria-pressed="true"]').length, 'and it clears them').toBe(0);
  },

  /** Error: the failure renders where the rows would have been, with retry beside it. */
  Error: async (ctx) => {
    await waitFor(() => expect(stateOf(ctx), 'the error state is on the root').toContain('error'));
    const error = ctx.canvasElement.querySelector('[data-part="error"]') as HTMLElement;
    await expect(error.hidden, 'the failure is stated in the frame').toBe(false);
    await expect(error.textContent ?? '', 'and it names the failure').toContain('Could not load the inbox');
    const retry = ctx.canvasElement.querySelector('[data-part="retry"]') as HTMLButtonElement;
    await expect(retry.hidden, 'retry is beside it').toBe(false);
    const retryWidth = retry.getBoundingClientRect().width;
    await expect(retryWidth, 'and clears the touch floor').toBeGreaterThanOrEqual(anchorPx(ctx, 'component-field-height'));
  },

  /** Geometry: the row's second line agrees with itself, and every row starts on one edge. */
  Geometry: async (ctx) => {
    await settled(ctx, 4);
    await motionSettled(ctx);
    const row = itemsOf(ctx)[0];
    const centre = (el: HTMLElement) => { const b = el.getBoundingClientRect(); return b.top + b.height / 2; };
    anchored(centre(partIn(row, 'actor')!), centre(partIn(row, 'deadline')!), 2, { ...ctx, label: 'the actor against the deadline' });
    anchored(centre(partIn(row, 'timestamp')!), centre(partIn(row, 'deadline')!), 2, { ...ctx, label: 'the timestamp against the deadline' });
    // The leading control and the indicator share the row's opening edge across rows.
    const rows = itemsOf(ctx);
    await expect(
      Math.abs(rows[0].getBoundingClientRect().left - rows[3].getBoundingClientRect().left),
      'every row opens on the same edge',
    ).toBeLessThanOrEqual(1);
  },
};
