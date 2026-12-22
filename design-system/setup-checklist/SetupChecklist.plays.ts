/**
 * Play functions for SetupChecklist: frames, states, geometry and deep links.
 * Geometry is a band around a declared reference, never a one-sided compare.
 */
import { expect, userEvent } from 'storybook/test';
import { anchorPx, anchored, ownPart, revealed, motionSettled } from '../core/_kit/visual';
import type { ChecklistItem } from '../types';
import { completions, deepLinks, reset, retries } from './SetupChecklist.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find one named part element.
 * @param c - Story context.
 * @param part - Part name.
 * @returns The named part element.
 */
const q = (c: Ctx, part: string) => c.canvasElement.querySelector(`[data-part="${part}"]`) as HTMLElement | null;
/**
 * Find the checklist root element.
 * @param c - Story context.
 * @returns The checklist root element.
 */
const rootOf = (c: Ctx) => q(c, 'root')!;
/** This component's own part of that name: the composed InputCheckbox renders `icon`, `helper`, `label`
 *  and `status` under its own `data-ui`, and it precedes this component's in document order.
 * @param c - Story context.
 * @param part - Part name.
 * @returns The component own part element.
 */
const own = (c: Ctx, part: string) => ownPart(ctxRoot(c), part, 'setup-checklist');
/**
 * Find this component's own root element.
 * @param c - Story context.
 * @returns The this component's own root element.
 */
const ctxRoot = (c: Ctx) => c.canvasElement.querySelector('[data-ui="setup-checklist"]') as HTMLElement;
/**
 * Read the root's data-state attribute.
 * @param c - Story context.
 * @returns The root's data-state attribute.
 */
const stateOf = (c: Ctx) => rootOf(c).getAttribute('data-state') ?? '';
/**
 * Find every checklist item element.
 * @param c - Story context.
 * @returns Every checklist item element.
 */
const itemsOf = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll('[data-part="checklist-item"]')) as HTMLElement[];
/**
 * Find every item control element.
 * @param c - Story context.
 * @returns Every item control element.
 */
const controlsOf = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll('[data-part="control"]')) as HTMLInputElement[];
/**
 * Read the checklist items from the story args.
 * @param c - Story context.
 * @returns The checklist items from the story args.
 */
const rowsOf = (c: Ctx) => (c.args?.items ?? []) as ChecklistItem[];

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: a titled region, one row per item, and progress computed from the items themselves. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await motionSettled(ctx);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
    await expect(root.getAttribute('role'), 'the checklist is a region').toBe('region');
    const title = q(ctx, 'title')!;
    await expect(title.textContent, 'the title is the region name').toBe(String(ctx.args?.title));
    await expect(root.getAttribute('aria-labelledby'), 'named by its own title').toBe(title.id);
    const rows = rowsOf(ctx);
    await expect(itemsOf(ctx).length, 'one row per item').toBe(rows.length);
    await expect(controlsOf(ctx).length, 'one control per item').toBe(rows.length);
    // Progress is computed from the items' own completion, never supplied.
    const done = rows.filter((item) => item.status === 'succeeded').length;
    await expect(q(ctx, 'progress-count')!.textContent, 'the count is the items’ own').toBe(`${done} of ${rows.length} complete`);
    await expect(q(ctx, 'indicator')!.hidden, 'nothing is running').toBe(true);
    await expect(q(ctx, 'empty')!.hidden, 'there are steps').toBe(true);
    await expect(q(ctx, 'error')!.hidden).toBe(true);
    await expect(q(ctx, 'footer'), 'the summary is in the frame').not.toBeNull();
    await expect(q(ctx, 'reset'), 'and so is the reset').not.toBeNull();
    for (const control of controlsOf(ctx)) {
      await expect(control.getAttribute('type'), 'each item is a real checkbox').toBe('checkbox');
      await expect(control.getAttribute('aria-labelledby'), 'named by its own label').not.toBeNull();
      await expect(control.getAttribute('aria-describedby'), 'and described by its helper').not.toBeNull();
      const size = control.getBoundingClientRect();
      anchored(size.height, 44, 0.5, { ...ctx, label: 'the control height' });
      anchored(size.width, 44, 1, { ...ctx, label: 'the control clears the touch floor' });
    }
    // The deep link clears the same floor the control does.
    for (const link of Array.from(ctx.canvasElement.querySelectorAll('[data-part="link"]')) as HTMLElement[]) {
      anchored(link.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the deep link clears the touch floor' });
    }
    // The first item is done; the second is first incomplete and takes focus.
    await expect(controlsOf(ctx)[0].checked, 'a verified item renders checked').toBe(true);
    await expect(controlsOf(ctx)[1].checked).toBe(false);
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'focus.entry is the first incomplete control').toBe(controlsOf(ctx)[1]);
    // The deep link opens configuration without navigating away.
    reset();
    const href = String(rows[1].href);
    const link = ctx.canvasElement.querySelectorAll('[data-part="link"]')[1] as HTMLAnchorElement;
    await expect(link.getAttribute('href'), 'the link is a real destination').toBe(href);
    await expect(link.textContent, 'whose name is a label, not the raw route').not.toBe(href);
    await expect(link.getAttribute('title'), 'the route lives in the title').toBe(href);
    const before = ctx.canvasElement.ownerDocument.location.href;
    await userEvent.click(link);
    await expect(deepLinks, 'the page is asked to configure it').toEqual([href]);
    await expect(ctx.canvasElement.ownerDocument.location.href, 'and the checklist stays where it is').toBe(before);
    await expect(itemsOf(ctx).length, 'with its rows still on screen').toBe(rows.length);
  },

  /** Pending: every row is an open ring and an empty control -- no glyph claims an outcome. */
  Pending: async (ctx) => {
    const rows = itemsOf(ctx);
    await expect(rows.length).toBeGreaterThan(1);
    for (const [index, row] of rows.entries()) {
      await expect(row.getAttribute('data-status'), `row ${index} is pending`).toBe('pending');
      await expect(row.getAttribute('data-state'), `row ${index} is not checked`).not.toContain('checked');
      await expect(ownPart(row, 'icon', 'setup-checklist')!.querySelector('svg'), `row ${index} carries the open ring, not a glyph`).toBeNull();
      await expect(ownPart(row, 'icon', 'setup-checklist')!.querySelector('span'), `row ${index} carries the open ring`).not.toBeNull();
    }
    await expect(controlsOf(ctx).every((control) => !control.checked), 'nothing is checked').toBe(true);
    await expect(q(ctx, 'progress-count')!.textContent).toBe(`0 of ${rows.length} complete`);
    await expect(q(ctx, 'indicator')!.hidden).toBe(true);
    // The open ring uses the same icon size token as every status glyph.
    const ring = ownPart(rows[0], 'icon', 'setup-checklist')!.querySelector('span') as HTMLElement;
    await motionSettled(ctx);
    const iconSm = parseFloat(getComputedStyle(ctx.canvasElement.ownerDocument.documentElement).getPropertyValue('--icon-size-sm'));
    anchored(ring.getBoundingClientRect().width, iconSm, 0.5, { ...ctx, label: 'the open ring binds the icon token' });
    // Completion is verified: checking a row runs it and asks the page to verify.
    const bodyTop = q(ctx, 'body')!.getBoundingClientRect().top;
    reset();
    await userEvent.click(controlsOf(ctx)[0]);
    await expect(completions.length, 'the page is asked to verify the item').toBe(1);
    await expect(completions[0].id).toBe(rowsOf(ctx)[0].id);
    await expect(itemsOf(ctx)[0].getAttribute('data-status'), 'and the row is in flight until it answers').toBe('running');
    await expect(q(ctx, 'indicator')!.hidden, 'which the indicator states in words').toBe(false);
    await expect(controlsOf(ctx)[0].checked, 'a running row is not yet checked').toBe(false);
    anchored(q(ctx, 'body')!.getBoundingClientRect().top, bodyTop, 1, { ...ctx, label: 'the indicator does not shift the list' });
  },

  /** Running: the word Checking beside the spinner, the row in flight, and a control that stays focusable. */
  Running: async (ctx) => {
    await expect(stateOf(ctx), 'the checklist reports running').toContain('running');
    const indicator = q(ctx, 'indicator')!;
    await expect(indicator.hidden, 'the indicator renders').toBe(false);
    await expect(indicator.textContent, 'the word is the signal, never the animation alone').toContain('Checking');
    await expect(indicator.querySelector('svg'), 'beside a spinner').not.toBeNull();
    const row = itemsOf(ctx).find((el) => el.getAttribute('data-status') === 'running')!;
    await expect(row, 'the row in flight is marked').not.toBeUndefined();
    await expect(row.getAttribute('data-state'), 'and carries the running state').toContain('running');
    const control = row.querySelector('[data-part="control"]') as HTMLInputElement;
    // A running control stays focusable: aria-disabled, not removed.
    await expect(control.getAttribute('aria-disabled'), 'aria-disabled, not disabled').toBe('true');
    control.focus();
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'so it can still take focus').toBe(control);
  },

  /** Succeeded: every item done, the summary states it, and the control mirrors the row. */
  Succeeded: async (ctx) => {
    const rows = itemsOf(ctx);
    await expect(q(ctx, 'progress-count')!.textContent, 'every item is counted').toBe(`${rows.length} of ${rows.length} complete`);
    await expect(q(ctx, 'footer')!.textContent, 'the summary says so').toContain('Setup complete');
    await expect(stateOf(ctx), 'the checklist reports checked').toContain('checked');
    for (const [index, row] of rows.entries()) {
      await expect(row.getAttribute('data-status'), `row ${index} is succeeded`).toBe('succeeded');
      await expect(row.getAttribute('data-state'), `row ${index} mirrors it`).toContain('checked');
      const stamp = row.querySelector('[data-part="timestamp"]') as HTMLElement;
      await expect(stamp, `row ${index} states when it was verified`).not.toBeNull();
      await expect(stamp.textContent, `row ${index} prints a locale instant, not the raw ISO string`).not.toMatch(/T\d\d:\d\d/);
    }
    await expect(controlsOf(ctx).every((control) => control.checked), 'every control is checked').toBe(true);
    await expect(q(ctx, 'indicator')!.hidden).toBe(true);
  },

  /** Failed: the row says what failed, and a retry is offered. */
  Failed: async (ctx) => {
    reset();
    const row = itemsOf(ctx).find((el) => el.getAttribute('data-status') === 'failed')!;
    await expect(row, 'the failed row is marked').not.toBeUndefined();
    await expect(row.getAttribute('data-state')).toContain('failed');
    const helper = ownPart(row, 'helper', 'setup-checklist')!;
    await expect(helper.hidden, 'the helper states the failure').toBe(false);
    await expect(helper!.textContent, 'naming what failed').toContain('Add the DNS record we hand you.');
    await expect(own(ctx, 'icon')!.querySelector('svg'), 'with a cross glyph').not.toBeNull();
    const retry = q(ctx, 'retry')!;
    await expect(retry.hidden, 'and a retry beside it').toBe(false);
    await userEvent.click(retry);
    await expect(retries.count, 'which asks the page to check again').toBe(1);
  },

  /** Checked: the persisted item is checked, and the row's aria-checked mirrors it. */
  Checked: async (ctx) => {
    const row = itemsOf(ctx).find((el) => el.getAttribute('data-state')?.includes('checked'))!;
    await expect(row, 'a checked row renders').not.toBeUndefined();
    const control = row.querySelector('[data-part="control"]') as HTMLInputElement;
    await expect(control.checked, 'the control is checked').toBe(true);
    await expect(control.getAttribute('aria-checked'), 'and the row mirrors it').toBe('true');
    await expect(row.getAttribute('data-status')).toBe('succeeded');
    // Nothing the reader has undone yet: the reset is dead until something is undoable.
    await expect((q(ctx, 'reset') as HTMLButtonElement).disabled, 'a reset over an untouched list is disabled').toBe(true);
    // A host-verified item is evidence: its control is barred, clicks are no-ops.
    await expect(control.getAttribute('aria-disabled'), 'a verified control is barred').toBe('true');
    await userEvent.click(control);
    await expect(control.checked, 'clicking a verified control does not un-check it').toBe(true);
    // A row in flight is something undoable, so the reset comes alive.
    await userEvent.click(controlsOf(ctx)[1]);
    await expect((q(ctx, 'reset') as HTMLButtonElement).disabled, 'a reset is live once something is in flight').toBe(false);
  },

  /** Skipped: the row carries its own state and glyph, and it does not count toward progress. */
  Skipped: async (ctx) => {
    const rows = rowsOf(ctx);
    const row = itemsOf(ctx).find((el) => el.getAttribute('data-status') === 'skipped')!;
    await expect(row, 'the skipped row renders').not.toBeUndefined();
    await expect(row.getAttribute('data-state'), 'and carries the skipped state').toContain('skipped');
    await expect(ownPart(row, 'icon', 'setup-checklist')!.querySelector('svg'), 'with its own glyph, not the empty ring').not.toBeNull();
    const done = rows.filter((item) => item.status === 'succeeded').length;
    await expect(q(ctx, 'progress-count')!.textContent, 'a skipped item is not counted as done').toBe(`${done} of ${rows.length} complete`);
  },

  /** Disabled: the checklist cannot complete while a dependency is unfinished, and names the blocker. */
  Disabled: async (ctx) => {
    await expect(stateOf(ctx), 'the disabled state is on the root').toContain('disabled');
    for (const row of itemsOf(ctx)) {
      await expect(row.getAttribute('data-state'), 'every row is barred with it').toContain('disabled');
      const control = row.querySelector('[data-part="control"]') as HTMLInputElement;
      await expect(control.disabled, 'and its control refuses').toBe(true);
    }
    const blocked = itemsOf(ctx).find((row) => !row.getAttribute('data-state')?.includes('checked'))!;
    const helper = ownPart(blocked, 'helper', 'setup-checklist')!;
    await expect(helper.hidden, 'the helper names what is holding it up').toBe(false);
    await expect(helper.textContent, 'by its own label').toContain('Verify the email domain');
  },

  /** Loading: skeleton rows at the item geometry, and no body to read yet. */
  Loading: async (ctx) => {
    await expect(stateOf(ctx), 'the loading state is on the root').toContain('loading');
    await expect(ctx.canvasElement.querySelectorAll('[data-part="skeleton"]').length, 'skeleton rows').toBe(3);
    // The skeleton uses the item geometry so the frame does not grow on load.
    const skeleton = ctx.canvasElement.querySelector('[data-part="skeleton"]') as HTMLElement;
    await motionSettled(ctx);
    anchored(
      skeleton.getBoundingClientRect().height,
      Array.from(skeleton.children).reduce((sum, bar) => sum + bar.getBoundingClientRect().height, 0) + 2 * anchorPx(ctx, 'space.1'),
      2,
      { ...ctx, label: 'the skeleton is at the item geometry' },
    );
    await expect(q(ctx, 'body')!.hidden, 'the body waits').toBe(true);
    await expect(q(ctx, 'footer')!.hidden, 'and so does the summary').toBe(true);
  },

  /** Empty: nothing to check, and the region says so rather than showing a bare frame. */
  Empty: async (ctx) => {
    await expect(stateOf(ctx), 'the empty state is on the root').toContain('empty');
    await expect(itemsOf(ctx).length, 'no rows').toBe(0);
    const empty = q(ctx, 'empty')!;
    await expect(empty.hidden, 'the empty state renders').toBe(false);
    await expect(empty.textContent).toBe('No steps');
    await expect(q(ctx, 'progress-count')!.textContent).toBe('0 of 0 complete');
  },

  /** Error: the whole checklist could not load, and there is a way back. */
  Error: async (ctx) => {
    reset();
    await expect(stateOf(ctx), 'the error state is on the root').toContain('error');
    const error = q(ctx, 'error')!;
    await expect(error.hidden, 'the error renders').toBe(false);
    await expect(error.textContent).toBe('Could not load the checklist.');
    await expect(error.getAttribute('role'), 'and is announced').toBe('alert');
    await expect(q(ctx, 'body')!.hidden, 'there is no checklist to read').toBe(true);
    await expect(q(ctx, 'footer')!.hidden).toBe(true);
    const retry = q(ctx, 'retry')!;
    await expect(retry.hidden, 'with a retry').toBe(false);
    await userEvent.click(retry);
    await expect(retries.count).toBe(1);
  },

  /** Geometry: the rows share the column, the declared row gap holds, and the glyph fits its slot. */
  Geometry: async (ctx) => {
    await motionSettled(ctx);
    const head = q(ctx, 'header')!.getBoundingClientRect();
    const body = q(ctx, 'body')!.getBoundingClientRect();
    await expect(revealed(q(ctx, 'body')!).revealed, 'the body has extent').toBe(true);
    anchored(body.width, head.width, 1, { ...ctx, label: 'the body width against the header width' });
    // The declared row gap, read off the token rather than a literal.
    anchored(parseFloat(getComputedStyle(q(ctx, 'body')!).rowGap), 'component-checklist-row-gap', 0.5, { ...ctx, label: 'the row gap' });
    const rows = itemsOf(ctx);
    await expect(rows.length).toBeGreaterThan(1);
    anchored(rows[1].getBoundingClientRect().top - rows[0].getBoundingClientRect().bottom, 'component-checklist-row-gap', 1, {
      ...ctx, label: 'the measured gap between two rows',
    });
    // The glyph's box and the slot that holds it agree.
    const glyph = own(ctx, 'icon')!;
    const svg = glyph.querySelector('svg')!;
    anchored(svg.getBoundingClientRect().width, glyph.getBoundingClientRect().width, 1, { ...ctx, label: 'the glyph width against its slot' });
    await expect(q(ctx, 'separator'), 'the rows are divided').not.toBeNull();
  },
};
