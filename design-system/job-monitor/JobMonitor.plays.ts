/**
 * Play functions for JobMonitor: frames, states, actions and geometry proofs.
 * Geometry is a band around a declared reference, never a one-sided compare.
 */
import { expect, userEvent } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import { calls, resetCalls } from './JobMonitor.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the monitor root element.
 * @param c - Story context.
 * @returns The monitor root element.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Read the root's data-state attribute.
 * @param c - Story context.
 * @returns The root's data-state attribute.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * Find every run item element.
 * @param c - Story context.
 * @returns Every run item element.
 */
const itemsOf = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll('[data-part="item"]')) as HTMLElement[];
/**
 * Find every step row inside an item.
 * @param item - Run item element.
 * @returns Every step row inside an item.
 */
const rowsOf = (item: HTMLElement) => Array.from(item.querySelectorAll('[data-part="row"]')) as HTMLElement[];
/**
 * The run's state line: the header line, then the state line, then error, toolbar, steps.
 * @param item - Run item element.
 * @returns The run's state line: the header line, then the state line, then error, toolbar, steps.
 */
const stateLineOf = (item: HTMLElement) => item.children[1] as HTMLElement;
/**
 * Find the state span inside a run item.
 * @param item - Run item element.
 * @returns The state span inside a run item.
 */
const stateSpanOf = (item: HTMLElement) => stateLineOf(item).querySelector('[data-part="state"]') as HTMLElement;
/**
 * Read the run's state word.
 * @param item - Run item element.
 * @returns The run's state word.
 */
const wordOf = (item: HTMLElement) => stateSpanOf(item).textContent?.trim() ?? '';
/**
 * Find the progress cell inside a run item.
 * @param item - Run item element.
 * @returns The progress cell inside a run item.
 */
const cellOf = (item: HTMLElement) => stateLineOf(item).querySelector('[data-part="progress-cell"]') as HTMLElement | null;
/**
 * Find the toolbar inside a run item.
 * @param item - Run item element.
 * @returns The toolbar inside a run item.
 */
const toolbarOf = (item: HTMLElement) => item.querySelector('[data-part="toolbar"]') as HTMLElement | null;
/**
 * Find every control inside an item's toolbar.
 * @param item - Run item element.
 * @returns Every control inside an item's toolbar.
 */
const controlsOf = (item: HTMLElement) => {
  const bar = toolbarOf(item);
  return bar ? (Array.from(bar.querySelectorAll('[data-part="control"]')) as HTMLButtonElement[]) : [];
};
/**
 * Find a toolbar control whose text starts with a name.
 * @param item - Run item element.
 * @param name - Expected leading control text.
 * @returns The toolbar control whose text starts with a name.
 */
const controlNamed = (item: HTMLElement, name: string) =>
  controlsOf(item).find((c) => (c.textContent ?? '').trim().startsWith(name)) as HTMLButtonElement;
/**
 * The run's own failure line is a direct child of the item; a step's message is inside its row.
 * @param item - Run item element.
 * @returns The run's own failure line is a direct child of the item; a step's message is inside its row.
 */
const runErrorOf = (item: HTMLElement) => item.querySelector(':scope > [data-part="error"]') as HTMLElement;
/**
 * Find the disclosure toggle inside a run item.
 * @param item - Run item element.
 * @returns The disclosure toggle inside a run item.
 */
const toggleOf = (item: HTMLElement) => item.querySelector('[data-part="control"][aria-expanded]') as HTMLButtonElement;
/**
 * Find the state glyph inside a run item.
 * @param item - Run item element.
 * @returns The state glyph inside a run item.
 */
const glyphOf = (item: HTMLElement) => stateSpanOf(item).querySelector('svg') as SVGElement;
/**
 * Read the computed animation name of an element.
 * @param el - Element to inspect.
 * @returns The computed animation name of an element.
 */
const running = (el: SVGElement | HTMLElement) => el.ownerDocument.defaultView!.getComputedStyle(el).animationName;
/**
 * A declared token, read off the frame itself: a class name is not evidence, a computed value is.
 * @param c - Story context.
 * @param name - CSS custom property name.
 * @returns A declared token, read off the frame itself: a class name is not evidence, a computed value is.
 */
const tokenOf = (c: Ctx, name: string) =>
  c.canvasElement.ownerDocument.defaultView!.getComputedStyle(rootOf(c)!).getPropertyValue(name).trim();

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The monitor frame: a run in flight, one queued behind it, one that failed. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the monitor is in the frame').not.toBeNull();
    await expect(root!.getAttribute('role'), 'the monitor is a labelled region').toBe('region');
    // The region is named by the monitor label, never by a run that changes.
    await expect(root!.getAttribute('aria-label'), 'the region carries the monitor label').toBe(String(ctx.args?.label));
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
    const items = itemsOf(ctx);
    await expect(items.length, 'one item per run').toBe(3);
    // Every run says its state in words: removing the colour leaves the frame readable.
    for (const item of items) await expect(wordOf(item), 'a run states its state in words').not.toBe('');
    // The summary counts the set and names only the states that are in it.
    const summary = ctx.canvasElement.querySelector('[data-part="summary"]') as HTMLElement;
    await expect(summary.textContent ?? '', 'the summary states the total').toContain('3 items');
    for (const word of ['1 running', '1 queued', '1 failed']) {
      await expect(summary.textContent ?? '', `the summary counts ${word}`).toContain(word);
    }
    await expect(summary.textContent ?? '', 'and never counts a state the set does not have').not.toContain('0 ');
    // Every rendered control is usable; none is permanently dead.
    for (const item of items) {
      for (const control of controlsOf(item)) {
        await expect(control.disabled, 'a rendered control is one that can be used').toBe(false);
      }
    }
    // Every control clears the 44px floor at every width.
    for (const control of Array.from(ctx.canvasElement.querySelectorAll('[data-part="control"]')) as HTMLButtonElement[]) {
      const box = control.getBoundingClientRect();
      anchored(Math.min(box.width, 44), 44, 1, { ...ctx, label: 'a control clears the touch floor' });
      anchored(box.height, 44, 1, { ...ctx, label: 'a control clears the touch floor' });
    }
  },

  /** Queued: nothing is in flight, cancel is offered and retry is not, and the run holds a stated place. */
  Queued: async (ctx) => {
    await expect(stateOf(ctx), 'the run state is on the root').toContain('queued');
    const item = itemsOf(ctx)[0];
    await expect(wordOf(item), 'the run says Queued').toContain('Queued');
    await expect(controlsOf(item).length, 'a queued run offers exactly one action').toBe(1);
    await expect(controlNamed(item, 'Cancel').disabled, 'and it is cancel').toBe(false);
    // A queued run measures nothing, so it carries no progress cell.
    await expect(cellOf(item), 'a queued run carries no progress cell').toBeNull();
    // The position is the data the page handed over, never the run's index.
    const chip = item.querySelector('[data-part="queue-position"]') as HTMLElement;
    await expect(chip.textContent ?? '', 'the run states the place it was given').toContain('3 in queue');
  },

  /** Running: the progress cell is determinate and the ring turns while the run is live. */
  Running: async (ctx) => {
    await expect(stateOf(ctx), 'the run state is on the root').toContain('running');
    const item = itemsOf(ctx)[0];
    await expect(wordOf(item), 'the run says Running').toContain('Running');
    await expect(running(glyphOf(item)), 'a running run animates').not.toBe('none');
    await expect(cellOf(item)!.textContent ?? '', 'the progress cell carries its percentage as text').toContain('42%');
    await expect(controlsOf(item).length, 'a running run offers exactly one action').toBe(1);
    await expect(controlNamed(item, 'Cancel').disabled, 'and it is cancel').toBe(false);
  },

  /** Failed: the row says Failed, names the failed step beside it, and offers only retry. */
  Failed: async (ctx) => {
    await expect(stateOf(ctx), 'the run state is on the root').toContain('failed');
    const item = itemsOf(ctx)[0];
    // The state slot states the state; it used to carry the failing step's name.
    await expect(wordOf(item), 'a failed run says Failed, never a step name').toBe('Failed');
    await expect(runErrorOf(item).hidden, 'the cause is in the frame').toBe(false);
    await expect(runErrorOf(item).textContent ?? '', 'and it names the step that failed').toContain('Create work items in Plane failed');
    await expect(controlsOf(item).length, 'a failed run offers exactly one action').toBe(1);
    await expect(controlNamed(item, 'Retry').disabled, 'and it is retry').toBe(false);
    await expect(cellOf(item), 'a run that is not running carries no progress cell').toBeNull();
  },

  /** Succeeded: the run is done, so it measures nothing and offers nothing. */
  Succeeded: async (ctx) => {
    await expect(stateOf(ctx), 'the run state is on the root').toContain('succeeded');
    const item = itemsOf(ctx)[0];
    await expect(wordOf(item), 'a finished run says so in words').toBe('Succeeded');
    await expect(running(glyphOf(item)), 'a finished run stops animating').toBe('none');
    await expect(cellOf(item), 'a finished run has nothing to measure').toBeNull();
    // Neither promise can be honoured any more, so neither control is offered.
    await expect(toolbarOf(item), 'a succeeded run offers no action at all').toBeNull();
  },

  /** Partial: retry is a SET, not a run -- it names the count and emits only the failed steps. */
  Partial: async (ctx) => {
    await expect(stateOf(ctx), 'the run state is on the root').toContain('partial');
    const item = itemsOf(ctx)[0];
    await expect(wordOf(item), 'a partly failed run says Partly failed').toContain('Partly failed');
    // The tone is a declared token and the state line wears it, not the body colour.
    await expect(tokenOf(ctx, '--color-state-partial').length > 0, 'the partly-failed tone is a declared token').toBe(true);
    const view = ctx.canvasElement.ownerDocument.defaultView!;
    await motionSettled(ctx);
    const labelTone = view.getComputedStyle(item.children[0].querySelector('span') as HTMLElement).color;
    await expect(view.getComputedStyle(stateSpanOf(item)).color, 'and the state line wears it, not the body colour').not.toBe(labelTone);
    await expect(runErrorOf(item).textContent ?? '', 'the cause counts the steps that failed').toContain('2 of 3 steps failed');
    const retry = controlNamed(item, 'Retry');
    await expect(retry.textContent ?? '', 'retry names the failed count').toContain('Retry 2 failed steps');
    resetCalls();
    await userEvent.click(retry);
    await expect(calls.retry.length, 'retry emitted once').toBe(1);
    await expect(calls.retry[0], 'and named only the failed steps, never the whole run').toEqual(['t', 'l']);
  },

  /** On hold: polling is paused, so the run freezes, reads On hold, and measures nothing. */
  OnHold: async (ctx) => {
    await expect(stateOf(ctx), 'the paused state is on the root').toContain('on-hold');
    await expect(stateOf(ctx), 'the pause is a frame of its own').toContain('paused');
    const item = itemsOf(ctx)[0];
    await expect(wordOf(item), 'a paused run says On hold').toContain('On hold');
    await expect(running(glyphOf(item)), 'a frozen run stops turning').toBe('none');
    await expect(cellOf(item), 'a frozen run withholds its progress cell').toBeNull();
  },

  /** Paused: the monitor is held, so every run that is not terminal reads On hold and measures nothing. */
  Paused: async (ctx) => {
    await expect(stateOf(ctx), 'the paused frame is on the root').toContain('paused');
    await expect(stateOf(ctx), 'and every held run reads on-hold').toContain('on-hold');
    const item = itemsOf(ctx)[0];
    await expect(wordOf(item), 'a held run says On hold').toContain('On hold');
    await expect(running(glyphOf(item)), 'and its glyph is frozen').toBe('none');
    await expect(cellOf(item), 'a held run withholds its progress cell').toBeNull();
  },

  /** Collapsed: the disclosure closes the run to its header and opens it again. */
  Collapsed: async (ctx) => {
    const item = itemsOf(ctx)[0];
    const toggle = toggleOf(item);
    await expect(toggle.getAttribute('aria-label') ?? '', 'the toggle names the run it belongs to').toContain('Import Jira backlog');
    await expect(toggle.getAttribute('aria-label') ?? '', 'and the action it performs').toContain('Hide steps');
    await expect(toggle.getAttribute('aria-expanded'), 'the run starts expanded').toBe('true');
    await userEvent.click(toggle);
    await expect(item.getAttribute('data-state'), 'the run is collapsed').toContain('collapsed');
    await expect(toggle.getAttribute('aria-expanded'), 'and says so').toBe('false');
    await expect(toggle.getAttribute('aria-label') ?? '', 'and the action flips with it').toContain('Show steps');
    const rows = item.querySelector('ul') as HTMLElement;
    await expect(rows.hidden, 'a collapsed run hides its steps').toBe(true);
    await userEvent.click(toggle);
    await expect(item.getAttribute('data-state'), 'a second press expands it again').toContain('expanded');
  },

  /** Expanded: every run shows its steps, one row per JobStep, each stating its own state. */
  Expanded: async (ctx) => {
    await motionSettled(ctx);
    for (const item of itemsOf(ctx)) {
      await expect(item.getAttribute('data-state'), 'the run is expanded').toContain('expanded');
      const rows = rowsOf(item);
      await expect(rows.length > 0, 'an expanded run renders one row per step').toBe(true);
      for (const row of rows) {
        anchored(row.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'a step row clears the touch floor' });
        const state = row.querySelector('[data-part="state"]') as HTMLElement;
        // The glyph is aria-hidden; the word is all assistive tech reads.
        await expect((state.textContent ?? '').trim().length > 0, 'a step states its state in words').toBe(true);
      }
    }
  },

  /** Loading: the skeleton stands in at the item height, so nothing shifts when the runs land. */
  Loading: async (ctx) => {
    await expect(stateOf(ctx), 'the loading state is on the root').toContain('loading');
    const bones = Array.from(ctx.canvasElement.querySelectorAll('[data-part="skeleton"] > *')) as HTMLElement[];
    await expect(bones.length > 0, 'the skeleton renders a bone per pending run').toBe(true);
    await motionSettled(ctx);
    for (const bone of bones) {
      anchored(bone.getBoundingClientRect().height, 'component.job.item.height', 1, { ...ctx, label: 'the skeleton bone' });
    }
    await expect(itemsOf(ctx).length, 'nothing is claimed before the runs arrive').toBe(0);
  },

  /** Error: the source's message belongs to the step, the cause to the run, and each appears once. */
  Error: async (ctx) => {
    await expect(stateOf(ctx), 'the error state is on the root').toContain('error');
    const item = itemsOf(ctx)[0];
    const stepError = rowsOf(item)[0].querySelector('[data-part="error"]') as HTMLElement;
    await expect(stepError.hidden, "the failing step carries the source's message").toBe(false);
    await expect(stepError.textContent ?? '', 'and it is the message itself').toContain('upstream 502 from the import service');
    const runError = runErrorOf(item);
    await expect(runError.hidden, 'the run states a cause of its own').toBe(false);
    await expect(runError.textContent ?? '', 'which names the step').toContain('Create work items in Plane failed');
    await expect(runError.textContent ?? '', 'and never restates the message').not.toContain('upstream 502 from the import service');
    await expect(runError.textContent ?? '', 'and reports how far the run had got').toContain('50% complete');
    await expect(wordOf(item), 'while the state slot keeps saying Failed').toBe('Failed');
  },

  /** Empty: no runs at all is a frame of its own, not a blank surface. */
  Empty: async (ctx) => {
    await expect(stateOf(ctx), 'the empty state is on the root').toContain('empty');
    await expect(itemsOf(ctx).length, 'no run is claimed').toBe(0);
    const part = ctx.canvasElement.querySelector('[data-part="empty"]') as HTMLElement;
    await expect(part.hidden, 'the empty part is shown').toBe(false);
    await expect(part.textContent ?? '', 'and it says so').toContain('No runs');
    // The header keeps the monitor's name; the empty statement lives in the body.
    const title = ctx.canvasElement.querySelector('[data-part="title"]') as HTMLElement;
    await expect(title.textContent ?? '', "the header keeps the monitor's name").toBe(String(ctx.args?.label));
    await expect(title.textContent ?? '', 'and never restates the empty frame').not.toContain('No runs');
    await expect((ctx.canvasElement.querySelector('[data-part="summary"]') as HTMLElement).hidden, 'a row of zeros is not a count').toBe(true);
  },

  /** Geometry: the state glyph, its word and the progress bar sit on one line and agree. */
  Geometry: async (ctx) => {
    const item = itemsOf(ctx)[0];
    await motionSettled(ctx);
    const glyph = glyphOf(item).getBoundingClientRect();
    const word = stateSpanOf(item).getBoundingClientRect();
    anchored(glyph.top + glyph.height / 2, word.top + word.height / 2, 2, { ...ctx, label: 'the state glyph against its word' });
    const bar = (cellOf(item)!.querySelector('span') as HTMLElement).getBoundingClientRect();
    anchored(bar.top + bar.height / 2, glyph.top + glyph.height / 2, 3, { ...ctx, label: 'the progress bar against the state line' });
    // Every run in the list starts on the same edge: the two that must agree.
    const items = itemsOf(ctx);
    await expect(
      Math.abs(items[0].getBoundingClientRect().left - items[2].getBoundingClientRect().left),
      'every run starts on the same edge',
    ).toBeLessThanOrEqual(1);
  },
};
