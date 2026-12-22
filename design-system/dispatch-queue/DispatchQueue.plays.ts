/**
 * Play assertions for the DispatchQueue stories.
 * Geometry is a band around a declared reference, never a one-sided compare.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, motionSettled, revealed } from '../core/_kit/visual';
import { defaultMessage } from '../messages';
import { ROWS, columns, issued, reassigns, reset, retries, selections } from './DispatchQueue.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the queue root.
 *
 * @param c - Story play context.
 * @returns Root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="dispatch-queue"]') as HTMLElement | null;
/**
 * Return the play frame's document for portaled panel queries.
 *
 * @param c - Story play context.
 * @returns Owner document.
 */
const docOf = (c: Ctx) => c.canvasElement.ownerDocument;
/**
 * Find a part by name.
 *
 * @param c - Story play context.
 * @param name - Part name.
 * @returns Part element or null.
 */
const partOf = (c: Ctx, name: string) =>
  (c.canvasElement.querySelector(`[data-part="${name}"]`) ??
    c.canvasElement.ownerDocument.querySelector(`[data-part="${name}"]`)) as HTMLElement | null;
/**
 * Read the root data-state attribute.
 *
 * @param c - Story play context.
 * @returns State string, or empty when absent.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * Collect the table body rows.
 *
 * @param c - Story play context.
 * @returns Body row elements.
 */
const bodyRows = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll<HTMLElement>('tbody [data-part="row"]'));
/**
 * Return whether an element is present and visible.
 *
 * @param el - Element to check.
 * @returns True when shown.
 */
const shown = (el: HTMLElement | null) => el !== null && !el.hasAttribute('hidden');
/**
 * Read trimmed text content.
 *
 * @param el - Element to read.
 * @returns Trimmed text.
 */
const text = (el: HTMLElement | null) => (el?.textContent ?? '').trim();
/**
 * Collect the control elements.
 *
 * @param c - Story play context.
 * @returns Control elements.
 */
const controls = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll<HTMLElement>('[data-part="control"]'));
/**
 * Find a control by its text label.
 *
 * @param c - Story play context.
 * @param label - Label text.
 * @returns Matching control or null.
 */
const byLabel = (c: Ctx, label: string) => controls(c).find((el) => text(el) === label) ?? null;
/**
 * The catalogue string, read through the catalogue rather than restated here.
 *
 * @param key - Message key.
 * @param params - Message parameters.
 * @returns Resolved message string.
 */
const say = (key: string, params?: Record<string, string | number>) => defaultMessage('dispatch-queue', key, params);
/**
 * §11 draws the frame, states and pager, so their copy is §11's catalogue.
 *
 * @param key - Message key.
 * @param params - Message parameters.
 * @returns Resolved message string.
 */
const sayTable = (key: string, params?: Record<string, string | number>) =>
  defaultMessage('paginated-table', key, params);
/**
 * The failure frame's own retry control, named by its declared copy.
 *
 * @param c - Story play context.
 * @returns Retry button or null.
 */
const retryButton = (c: Ctx) =>
  Array.from(c.canvasElement.querySelectorAll<HTMLElement>('[data-part="error"] button')).find(
    (el) => text(el) === sayTable('retry'),
  ) ?? null;

/**
 * The queue's OWN panel, scoped to its root. `data-part="panel"` is not unique in the frame: §11 draws a
 * persistent one inside every `InputSelect` it owns -- `input-select/InputSelect.tsx` renders it with
 * `hidden={!open}` rather than conditionally -- so an unscoped query finds the pager's closed select
 * panel first and every assertion about this panel reads a hidden node.
 *
 * @param c - Story play context.
 * @returns The queue's own panel or null.
 */
const panelOf = (c: Ctx) => docOf(c).querySelector('[data-part="panel"]:has([data-part="target-name"])') as HTMLElement | null;
/**
 * §11's own filter panel: the one panel stamping `data-column`, a sibling of the toolbar.
 *
 * @param c - Story play context.
 * @returns The filter panel or null.
 */
const framePanel = (c: Ctx) => docOf(c).querySelector('[data-part="panel"][data-column]') as HTMLElement | null;

/**
 * The picker's own candidate controls, in order; empty while closed.
 *
 * @param c - Story play context.
 * @returns Candidate control buttons.
 */
const candidates = (c: Ctx) =>
  Array.from(panelOf(c)?.querySelectorAll<HTMLButtonElement>('ul [data-part="control"]') ?? []);
/**
 * Wait until the queue settles with the expected row count.
 *
 * @param c - Story play context.
 * @param expected - Expected body row count.
 * @returns Resolves when the row count matches.
 */
const settled = async (c: Ctx, expected: number) => {
  await waitFor(() => expect(bodyRows(c).length, 'the queue settles on a first page of rows').toBe(expected));
};
/**
 * §11's header funnel IS the filter control: a trigger part named `Filter <column>`.
 *
 * @param c - Story play context.
 * @param header - Column header label.
 * @returns Funnel control or null.
 */
const funnelFor = (c: Ctx, header: string) =>
  Array.from(c.canvasElement.querySelectorAll<HTMLElement>('th [data-part="trigger"]')).find(
    (el) => el.getAttribute('aria-label') === `${sayTable('filter')} ${header}`,
  ) ?? null;
/**
 * Find the checkbox within a row.
 *
 * @param row - Row element.
 * @returns Checkbox input.
 */
const boxIn = (row: Element) => row.querySelector('input[type="checkbox"]') as HTMLInputElement;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: the first page of the queue, its totals band, and a pager that counts them. */
  Default: async (ctx) => {
    // No reset here: the mount fetch IS the query under test.
    await settled(ctx, 10);
    await expect(rootOf(ctx)!.getAttribute('aria-busy'), 'a settled queue is not busy').toBeNull();
    await expect(stateOf(ctx), 'the settled frame carries no loading state').not.toContain('loading');
    await expect(text(partOf(ctx, 'range')), 'the range names the page against the filtered total').toContain('12');
    await expect(text(partOf(ctx, 'page-indicator')), 'the pager counts the pages of ten').toBe(
      sayTable('pageIndicatorShort', { page: 1, pages: 2 }),
    );
    await expect(shown(partOf(ctx, 'empty')), 'the empty body is not in the frame').toBe(false);
    // The table's aggregate sums the rows it shows -- the page, never the whole set.
    const onScreen = ROWS.slice(0, 10).reduce((sum, row) => sum + Number(row.minutes), 0);
    const table = ctx.canvasElement.querySelector('table[data-part="table"]') as HTMLElement;
    const band = table.querySelector('tfoot') as HTMLElement;
    await expect(text(band), 'the totals band carries the page it is drawn under').toContain(String(onScreen));
    // The footer band reaches the edge the header reaches, at the declared row height.
    const head = table.querySelector('thead') as HTMLElement;
    const edge = (scope: HTMLElement) =>
      Math.max(...Array.from(scope.querySelectorAll('th, td')).map((el) => el.getBoundingClientRect().right));
    anchored(edge(band), edge(head), 1, { ...ctx, label: 'the totals band edge against the header band edge' });
    anchored(bodyRows(ctx)[0].getBoundingClientRect().height, 'component.table.row-height', 1, {
      ...ctx,
      label: 'the body row height',
    });
    // Focus enters the picker's first target; the opening control takes it back.
    const opener = bodyRows(ctx)[0].querySelector('[data-part="control"]') as HTMLElement;
    await expect(opener, 'the assignee cell carries the owner control').not.toBeNull();
    await userEvent.click(opener);
    await waitFor(() => expect(shown(panelOf(ctx)), 'the picker opens').toBe(true));
    await waitFor(() => expect(ctx.canvasElement.ownerDocument.activeElement, 'focus enters at the first target').toBe(candidates(ctx)[0]));
    await userEvent.keyboard('{Escape}');
    await expect(shown(panelOf(ctx)), 'Escape closes the picker').toBe(false);
    await waitFor(() => expect(ctx.canvasElement.ownerDocument.activeElement, 'focus returns to the control that opened it').toBe(opener));
  },

  /** Loading replaces the body with §11's skeleton and announces the region busy; no row of the last result stays. */
  Loading: async (ctx) => {
    await waitFor(() => expect(stateOf(ctx), 'the in-flight frame is loading').toContain('loading'));
    await expect(rootOf(ctx)!.getAttribute('aria-busy'), 'a loading queue announces itself').toBe('true');
    await expect(bodyRows(ctx).length, 'the body reserves the rows of the grid it will draw').toBe(4);
    await expect(
      ctx.canvasElement.querySelectorAll('tbody [data-part="skeleton"]').length,
      'every cell of those rows is a placeholder, one per column and the selection column',
    ).toBe(4 * (columns.length + 1));
    await expect(
      ctx.canvasElement.querySelectorAll('tbody [data-part="cell"] span').length,
      'no value of a previous result is left in the frame',
    ).toBe(0);
  },

  /** Empty is §11's own frame: the message, and no rows behind it. */
  Empty: async (ctx) => {
    await waitFor(() => expect(stateOf(ctx), 'a queue with nothing to dispatch is empty').toContain('empty'));
    await expect(shown(partOf(ctx, 'empty')), 'the empty body is in the frame').toBe(true);
    // Empty composes §19's EmptyState; read its composed header node.
    await expect(
      text(partOf(ctx, 'empty')!.querySelector('[data-part="header"]')),
      "the empty message is the frame component's own copy",
    ).toBe('Nothing to assign');
    await expect(bodyRows(ctx).length, 'an empty queue draws no rows').toBe(0);
    await expect(text(partOf(ctx, 'range')), 'the range counts nothing').toContain('0');
    // A retry belongs to failure, not an empty folder; the empty frame offers none.
    await expect(retryButton(ctx), 'the empty frame offers no retry').toBeNull();
    await expect(shown(partOf(ctx, 'error')), 'the error body is not in the frame').toBe(false);
  },

  /** Error is §11's own, with Retry; and Retry re-issues the query that failed. */
  Error: async (ctx) => {
    reset();
    await waitFor(() => expect(stateOf(ctx), 'a failed fetch is the error state').toContain('error'));
    await expect(text(partOf(ctx, 'error')), 'the failure message is in the error body').toContain(say('error'));
    const retry = retryButton(ctx);
    await expect(shown(retry), 'the error frame offers Retry').toBe(true);
    const before = issued.length;
    await userEvent.click(retry!);
    await waitFor(() => expect(issued.length, 'Retry re-issues the query').toBeGreaterThan(before));
    await expect(retries.count, 'the retry is reported to the page').toBe(1);
  },

  /** Filtered marks the active column filter with a dot AND a count, and the client filters nothing itself. */
  Filtered: async (ctx) => {
    await settled(ctx, 10);
    const funnel = funnelFor(ctx, 'Customer');
    await expect(funnel, 'the Customer column carries its filter control').not.toBeNull();
    await userEvent.click(funnel!);
    await expect(funnel!.getAttribute('aria-expanded'), 'the filter control states that its panel is open').toBe('true');
    await expect(text(framePanel(ctx)), 'the filter panel carries the filtered column').toContain('Customer');
    const field = framePanel(ctx)!.querySelector('input') as HTMLInputElement;
    await expect(field, 'the panel holds the Customer field').not.toBeNull();
    // §11's panel commits on its own Apply, never on the field's Enter.
    await userEvent.type(field, 'Reis');
    const apply = framePanel(ctx)!.querySelector('[data-part="action"][aria-label="Apply"]') as HTMLElement;
    await userEvent.click(apply);
    await waitFor(() => expect(stateOf(ctx), 'an applied filter marks the frame filtered').toContain('filtered'));
    await waitFor(() => expect(bodyRows(ctx).length, 'the server returns only the matching rows').toBe(2));
    await expect(text(partOf(ctx, 'filter-count')), 'the filter control carries the count the dot alone cannot').toBe('1');
    const query = issued.at(-1);
    await expect(query?.filters.length, 'the filter travelled in the query, not in the client').toBe(1);
    await expect(query?.filters[0].field, 'the query names the filtered column').toBe('customer');
    await userEvent.click(funnel!);
    await waitFor(() => expect(shown(framePanel(ctx)), 'the filter panel opens again').toBe(true));
    await userEvent.keyboard('{Escape}');
    await expect(shown(framePanel(ctx)), 'Escape closes the filter panel').toBe(false);
    await waitFor(() => expect(ctx.canvasElement.ownerDocument.activeElement, 'focus returns to the filter control').toBe(funnel));
  },

  /** Selected shows the count on the toolbar rather than a tinted row, and selects nothing by itself. */
  Selected: async (ctx) => {
    reset();
    await settled(ctx, 10);
    await expect(shown(partOf(ctx, 'summary')), 'the summary is silent while nothing is selected').toBe(false);
    const box = boxIn(bodyRows(ctx)[0]);
    await userEvent.click(box);
    await expect(box.checked, 'the row is selected').toBe(true);
    await expect(stateOf(ctx), 'the frame is in its selected state').toContain('selected');
    await expect(stateOf(ctx), 'a single owner is not a split set').not.toContain('partial');
    await expect(selections.at(-1), 'the selection is emitted to the page').toEqual({ ids: ['TKT-0001'], all: false, query: null });
    await expect(text(partOf(ctx, 'toolbar')), 'the toolbar carries the selected count').toContain(say('selected', { count: 1 }));
    await expect(shown(partOf(ctx, 'summary')), 'the summary states the set while it exists').toBe(true);
  },

  /** Partial is a state of the set: the summary counts it and the unassigned row stays selected. */
  Partial: async (ctx) => {
    reset();
    await settled(ctx, 10);
    await userEvent.click(boxIn(bodyRows(ctx)[0]));
    await userEvent.click(boxIn(bodyRows(ctx)[6]));
    await waitFor(() => expect(stateOf(ctx), 'a set split across owners is partial').toContain('partial'));
    await expect(text(partOf(ctx, 'summary')), 'the summary states the assigned and the unassigned counts').toBe(
      say('counts', { assigned: 1, unassigned: 1 }),
    );
    await expect(boxIn(bodyRows(ctx)[6]).checked, 'the unassigned row stays selected -- a set is never reported as assigned').toBe(true);
    await expect(selections.at(-1)?.ids?.length, 'both rows are in the emitted set').toBe(2);
  },

  /** At-risk is the picker's projection: the hatched bar AND the words, and the target is not selectable. */
  AtRisk: async (ctx) => {
    reset();
    await settled(ctx, 10);
    await userEvent.click(boxIn(bodyRows(ctx)[0]));
    await userEvent.click(boxIn(bodyRows(ctx)[1]));
    await userEvent.click(byLabel(ctx, say('assignSelected'))!);
    await waitFor(() => expect(shown(panelOf(ctx)), 'the picker opens over the selected set').toBe(true));
    const risky = candidates(ctx).find((el) => el.getAttribute('data-state') === 'at-risk') ?? null;
    await expect(risky, 'the target the set would take past the ceiling renders at-risk').not.toBeNull();
    await expect(text(risky), 'the projection is carried by the words, not the hatch alone').toContain(say('overCapacity'));
    await expect(risky!.disabled, 'an over-ceiling target is not selectable').toBe(true);
    const bar = risky!.querySelector('[data-part="capacity-bar"]') as HTMLElement;
    await expect(bar, 'the at-risk candidate draws its capacity bar').not.toBeNull();
    anchored(bar.getBoundingClientRect().height, 'component.capacity-bar-height', 1, { ...ctx, label: 'the capacity bar height' });
    const safe = candidates(ctx).find((el) => el.getAttribute('data-state') === null && !el.disabled) ?? null;
    await expect(safe, 'a target with room stays selectable').not.toBeNull();
  },

  /** Disabled is the page's absence: the away target carries its reason and its return date, and the
   *  toolbar moves its whole row set in one act. */
  Disabled: async (ctx) => {
    reset();
    await settled(ctx, 10);
    await expect(stateOf(ctx), 'an away target puts the frame in its disabled state').toContain('disabled');
    // Reason and return date are the page's: available false plus absentUntil.
    await expect(text(partOf(ctx, 'absent-reason')), 'the away target carries its reason from the catalogue').toContain(
      say('absentUntil', { date: 'Oct 14, 2026' }),
    );
    await expect(partOf(ctx, 'return-date')!.getAttribute('datetime'), 'the return date is machine-readable').toBe('2026-10-14');
    const awayRow = bodyRows(ctx).find((row) => text(row).includes('Érica Belmonte')) ?? null;
    await expect(awayRow, 'the away target still owns rows in the queue').not.toBeNull();
    const reassignAll = byLabel(ctx, say('reassignAll'));
    await expect(shown(reassignAll), 'the toolbar offers Reassign all over that target rows').toBe(true);
    // Reassign all is one act over the set and opens the picker for a new owner.
    await userEvent.click(reassignAll!);
    await expect(reassigns.at(-1)?.fromTargetId, 'the act names the absent owner it moves work off').toBe('erica');
    await expect(reassigns.at(-1)?.rowIds?.length, 'one act covers the whole row set, not one row at a time').toBe(3);
    await waitFor(() => expect(shown(panelOf(ctx)), 'the act opens the picker for the new owner').toBe(true));
    await expect(text(partOf(ctx, 'count')), 'the panel states the count the target will receive').toBe(say('willReceive', { count: 3 }));
    const away = candidates(ctx).find((el) => el.getAttribute('data-state') === 'disabled') ?? null;
    await expect(away, 'the away target is in the picker though no row of it is missing').not.toBeNull();
    // The panel is the frame: the away candidate is inside it, disabled, never dropped.
    await motionSettled(ctx);
    await expect(revealed(panelOf(ctx)!).revealed, revealed(panelOf(ctx)!).why).toBe(true);
    await expect(away!.disabled, 'the away target is not selectable').toBe(true);
    await expect(text(away), 'the candidate states the same reason the panel does').toContain('Oct 14, 2026');
  },

  /** Geometry: the band, the declared reservations, and the bar's fill against the load it states. */
  Geometry: async (ctx) => {
    await settled(ctx, 10);
    const table = ctx.canvasElement.querySelector('table[data-part="table"]') as HTMLElement;
    const band = table.querySelector('tfoot') as HTMLElement;
    const head = table.querySelector('thead') as HTMLElement;
    const edge = (scope: HTMLElement) =>
      Math.max(...Array.from(scope.querySelectorAll('th, td')).map((el) => el.getBoundingClientRect().right));
    anchored(edge(band), edge(head), 1, { ...ctx, label: 'the totals band edge against the header band edge' });
    await expect(
      Math.abs((band.querySelector('th, td') as HTMLElement).getBoundingClientRect().left - (head.querySelector('th, td') as HTMLElement).getBoundingClientRect().left),
      'the totals band starts where the header band starts',
    ).toBeLessThanOrEqual(1);
    // The declared reservations, read off the elements that must sit in them.
    anchored(
      (ctx.canvasElement.querySelector('thead [data-part="column-header"]') as HTMLElement).getBoundingClientRect().height,
      'component.table.row-height',
      1,
      { ...ctx, label: 'the column header height' },
    );
    anchored(
      (byLabel(ctx, say('assignSelected')) as HTMLElement).getBoundingClientRect().height,
      'component.table.row-height',
      1,
      { ...ctx, label: 'the toolbar control height' },
    );
    // The bar draws the load beside it: two rendered values that must agree.
    await userEvent.click(bodyRows(ctx)[0].querySelector('[data-part="control"]') as HTMLElement);
    await waitFor(() => expect(shown(panelOf(ctx)), 'the picker opens').toBe(true));
    const bar = ctx.canvasElement.ownerDocument.querySelector('[data-part="capacity-bar"]') as HTMLElement;
    const stated = text(ctx.canvasElement.ownerDocument.querySelector('[data-part="candidate-load"]')).split('/').map((x) => Number(x.trim()));
    anchored(
      (bar.firstElementChild as HTMLElement).getBoundingClientRect().width,
      bar.getBoundingClientRect().width * (stated[0] / stated[1]),
      1,
      { ...ctx, label: 'the capacity bar fill against the load it states' },
    );
  },
};
