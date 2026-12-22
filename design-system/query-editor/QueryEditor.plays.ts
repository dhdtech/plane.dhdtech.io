/**
 * Play functions for QueryEditor: editing, run, draft, confirm and result states.
 * Geometry is a band around a declared reference, never a one-sided compare.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, ownPart, revealed, motionSettled } from '../core/_kit/visual';
import { SELECT, errors, reset, resets, results, runs } from './QueryEditor.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find one element by data-part inside the canvas.
 *
 * @param c - Canvas context.
 * @param part - Data-part name.
 * @returns Matching element or null.
 */
const q = (c: Ctx, part: string) => c.canvasElement.querySelector(`[data-part="${part}"]`) as HTMLElement | null;
/**
 * Return the component root element.
 *
 * @param c - Canvas context.
 * @returns Root element.
 */
const rootOf = (c: Ctx) => q(c, 'root')!;
/**
 * Return the root data-state attribute value.
 *
 * @param c - Canvas context.
 * @returns State string.
 */
const stateOf = (c: Ctx) => rootOf(c).getAttribute('data-state') ?? '';
/**
 * This component's own part, never one of the same name the composed result table renders inside it.
 *
 * @param c - Canvas context.
 * @param part - Data-part name.
 * @returns Matching part element or null.
 */
const own = (c: Ctx, part: string) => ownPart(rootOf(c), part, 'query-editor');
/**
 * The editing surface of the composed code-editor: a `div[contenteditable=true]`, never a textarea.
 *
 * @param c - Canvas context.
 * @returns Surface element.
 */
const surfaceOf = (c: Ctx) => q(c, 'surface') as HTMLElement;
/**
 * Return the run control button.
 *
 * @param c - Canvas context.
 * @returns Control element or null.
 */
const controlOf = (c: Ctx) => q(c, 'control') as HTMLButtonElement | null;
/**
 * Return the result-set region element.
 *
 * @param c - Canvas context.
 * @returns Region element.
 */
const regionOf = (c: Ctx) => q(c, 'result-set')!;
/**
 * Count elements by data-part inside the canvas.
 *
 * @param c - Canvas context.
 * @param part - Data-part name.
 * @returns Element count.
 */
const count = (c: Ctx, part: string) => c.canvasElement.querySelectorAll(`[data-part="${part}"]`).length;
/**
 * The rows the result grid draws, never the header band or totals band.
 *
 * @param c - Canvas context.
 * @returns Row count.
 */
const bodyRows = (c: Ctx) => c.canvasElement.querySelectorAll('[data-part="body"] [data-part="row"]').length;

// CodeMirror resolves Mod from the platform: on macOS the chord uses Meta.
/**
 * Return whether the platform is macOS.
 *
 * @returns True on macOS.
 */
const isMac = () => /Mac/.test((typeof navigator !== 'undefined' && navigator.platform) || '');
// The key needs its own braces: {Meta>}{Enter}{/Meta}, not {Meta>}Enter{/Meta}.
/**
 * Build the platform's modified keystroke chord.
 *
 * @param key - Key name inside the chord.
 * @returns Keyboard chord string.
 */
const chord = (key: string) => {
  const mod = isMac() ? 'Meta' : 'Control';
  return `{${mod}>}{${key}}{/${mod}}`;
};

/**
 * Select the statement, clear it and type the given statement.
 *
 * @param c - Canvas context.
 * @param statement - Statement text to type.
 * @returns Promise that resolves when typing completes.
 */
const typeStatement = async (c: Ctx, statement: string) => {
  const surface = surfaceOf(c);
  surface.focus();
  await userEvent.keyboard(chord('a'));
  await userEvent.keyboard('{Backspace}');
  await userEvent.keyboard(statement);
};
/**
 * Click the run control.
 *
 * @param c - Canvas context.
 * @returns Promise that resolves when the click completes.
 */
const run = async (c: Ctx) => {
  await userEvent.click(controlOf(c)!);
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: the surface is a real editable div, the result region is empty, and no control is dead. */
  Default: async (ctx) => {
    reset();
    const root = rootOf(ctx);
    await motionSettled(ctx);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
    const surface = surfaceOf(ctx);
    await expect(surface.tagName, 'the statement surface is a div, never a textarea').toBe('DIV');
    await expect(surface.isContentEditable, 'and it is the contenteditable element').toBe(true);
    await expect(count(ctx, 'query'), 'the textarea the contract used to declare is gone').toBe(0);
    await expect(ctx.canvasElement.querySelectorAll('[contenteditable="true"]').length, 'exactly one editable surface').toBe(1);
    await expect(surface.getAttribute('role'), 'announced as a textbox').toBe('textbox');
    await expect(surface.getAttribute('aria-multiline')).toBe('true');
    await expect(surface.getAttribute('autocapitalize'), 'the phone keyboard never rewrites a keyword').toBe('off');
    await expect(surface.getAttribute('autocorrect')).toBe('off');
    await expect(surface.getAttribute('spellcheck')).toBe('false');
    anchored(parseFloat(getComputedStyle(surface).fontSize), 'type.mono.size', 0.5, { ...ctx, label: 'the statement face size' });
    await expect(getComputedStyle(surface).fontFamily, 'in a monospace face').toContain('mono');
    await expect(getComputedStyle(ctx.canvasElement.querySelector('.cm-scroller')!).scrollbarWidth, 'the scroller carries the styled bar').toBe('thin');
    const control = controlOf(ctx)!;
    await expect(control.tagName).toBe('BUTTON');
    await expect(control.getAttribute('aria-label'), 'the run control names its action').toBe('Run');
    anchored(control.getBoundingClientRect().height, 44, 0.5, { ...ctx, label: 'the run control height' });
    await expect(regionOf(ctx).getAttribute('role'), 'the result region is a region').toBe('region');
    await expect(regionOf(ctx).getAttribute('aria-busy'), 'and it is not busy at rest').toBeNull();
    for (const part of ['header', 'toolbar', 'panel', 'result-set', 'footer', 'empty', 'error', 'notice', 'position', 'code']) {
      await expect(own(ctx, part), `the ${part} part is in every frame`).not.toBeNull();
    }
    await expect(own(ctx, 'empty')!.hidden, 'nothing ran, so there is nothing to report').toBe(true);
    await expect(own(ctx, 'error')!.hidden).toBe(true);
    await expect(own(ctx, 'badge')!.hidden, 'a select is not destructive').toBe(true);
    // Format and Row limit are gone; Run is the toolbar's only control.
    const labels = [...own(ctx, 'toolbar')!.querySelectorAll('button')].map((b) => b.textContent ?? '');
    await expect(labels.some((l) => /format|row limit/i.test(l)), 'no dead control survives in the toolbar').toBe(false);

    // Enter adds a newline in CodeMirror; Mod-Enter runs and adds nothing.
    await typeStatement(ctx, 'select 1');
    await run(ctx);
    await waitFor(() => expect(runs[0], 'the runner received what the page typed').toBe('select 1'));
    // Wait for the focus hand-back before typing again, or focus moves underneath.
    await waitFor(() => expect(ctx.canvasElement.ownerDocument.activeElement, 'a landed answer returns focus to the run control').toBe(controlOf(ctx)));
    surface.focus();
    await userEvent.keyboard('{Enter}');
    await expect(runs.length, 'Enter runs nothing').toBe(1);
    await userEvent.keyboard(chord('Enter'));
    await waitFor(() => expect(runs.length, 'Mod-Enter runs the statement').toBe(2));
    await expect(runs[1], 'the newline came from Enter and Mod-Enter added nothing').toBe('select 1\n');
  },

  /** Draft: an unrun edit is dirty, and the last result stays on screen behind it, dimmed. */
  Draft: async (ctx) => {
    reset();
    await typeStatement(ctx, SELECT);
    await run(ctx);
    await waitFor(() => expect(bodyRows(ctx), 'the run answered with rows').toBe(3));
    await expect(stateOf(ctx)).toContain('succeeded');
    // The edit makes it a draft; wait for focus hand-back before typing again.
    await waitFor(() => expect(ctx.canvasElement.ownerDocument.activeElement, 'a landed answer returns focus to the run control').toBe(controlOf(ctx)));
    surfaceOf(ctx).focus();
    await userEvent.keyboard(' limit 10');
    await expect(stateOf(ctx), 'an unrun edited statement is dirty').toContain('dirty');
    await expect(stateOf(ctx), 'and it is the draft of a statement that ran').toContain('draft');
    await expect(regionOf(ctx).getAttribute('data-dimmed'), 'the last result stays visible behind it').toBe('true');
    await expect(bodyRows(ctx), 'and keeps its rows').toBe(3);
    await expect(own(ctx, 'indicator')!.hidden, 'the dirty indicator renders').toBe(false);
  },

  /** Dirty: the engine's own classifier turns the run control into a two-press confirm. */
  Dirty: async (ctx) => {
    reset();
    await typeStatement(ctx, 'delete from projects where id = 1042');
    await expect(stateOf(ctx), 'the edit is unrun').toContain('dirty');
    const control = controlOf(ctx)!;
    await expect(own(ctx, 'badge')!.hidden, 'the classification is shown as text').toBe(false);
    await expect(own(ctx, 'badge')!.textContent).toBe('This statement changes data.');
    await userEvent.click(control);
    await expect(runs.length, 'the first press only asks').toBe(0);
    await expect(control.textContent, 'the control changes action, not colour').toBe('Run anyway');
    await expect(control.getAttribute('aria-label'), 'and states the effect in its accessible name').toContain('This statement changes data.');
    // The confirm can be left by pointer too, so touch readers are never locked in.
    const leave = ctx.canvasElement.querySelectorAll('[data-part="control"]')[1] as HTMLButtonElement;
    await expect(leave, 'the confirm renders a control that leaves it without a hardware key').toBeDefined();
    await userEvent.click(leave);
    await expect(runs.length, 'leaving the confirm runs nothing').toBe(0);
    await expect(control.textContent, 'and the run control goes back to asking to run').toBe('Run');
    // Back into the confirm: now the second press is the one that runs.
    await userEvent.click(control);
    await userEvent.click(control);
    await waitFor(() => expect(runs.length, 'the second press is the one that runs').toBe(1));
    await expect(runs[0]).toContain('delete from projects');
  },

  /** Running: the region is busy with the table's own skeleton, and the run control has become Cancel. */
  Running: async (ctx) => {
    reset();
    await typeStatement(ctx, SELECT);
    await run(ctx);
    await expect(regionOf(ctx).getAttribute('aria-busy'), 'a running region announces itself').toBe('true');
    await expect(stateOf(ctx)).toContain('running');
    await expect(count(ctx, 'skeleton'), 'the region shows a skeleton while the statement is in flight').toBe(9);
    await expect(count(ctx, 'body'), 'and no stale result is drawn under it').toBe(0);
    await expect(controlOf(ctx)!.textContent, 'the run control is one control with two states').toBe('Cancel');
    reset();
    await userEvent.click(controlOf(ctx)!);
    await expect(resets.cancels, 'cancel stops the request through the runner').toBe(1);
    await waitFor(() => expect(regionOf(ctx).getAttribute('aria-busy'), 'and the region stops being busy').toBeNull());
    await expect(stateOf(ctx)).not.toContain('running');
  },

  /** Succeeded: the grid, the column headers and the count in the footer. */
  Succeeded: async (ctx) => {
    reset();
    await typeStatement(ctx, SELECT);
    await run(ctx);
    await waitFor(() => expect(bodyRows(ctx), 'the rows render').toBe(3));
    await expect(stateOf(ctx)).toContain('succeeded');
    await expect(own(ctx, 'indicator')!.hidden, 'the statement that ran is no longer unsaved').toBe(true);
    await expect(runs[0], 'the runner received the statement').toBe(SELECT);
    await expect(count(ctx, 'column-header'), 'one column header per column').toBe(3);
    await expect(bodyRows(ctx)).toBe(3);
    await expect(own(ctx, 'footer')!.textContent, 'the footer counts the rows').toContain('3 rows');
    await expect(own(ctx, 'notice')!.hidden, 'nothing was capped').toBe(true);
    await expect(results.length, 'the result is reported to the page').toBe(1);
    await expect(results[0].rowCount).toBe(3);
  },

  /** Failed: the engine's message and its position, in place of the grid the failure replaced. */
  Failed: async (ctx) => {
    reset();
    await typeStatement(ctx, SELECT);
    await run(ctx);
    await waitFor(() => expect(stateOf(ctx), 'a refusal is a state of this component').toContain('failed'));
    const error = own(ctx, 'error')!;
    await expect(error.hidden, 'the failure renders in the body').toBe(false);
    await expect(error.textContent, "the engine's own message, never a generic one").toContain('syntax error at or near "SELCT"');
    await expect(error.getAttribute('role'), 'and it is announced').toBe('alert');
    await expect(own(ctx, 'position')!.textContent, 'the failing position is stated').toBe('Line 1, column 8');
    await expect(count(ctx, 'error-action'), 'with a copy and a retry').toBe(2);
    // Check the table root: ErrorState also declares a body part.
    await expect(ctx.canvasElement.querySelectorAll('[data-ui="paginated-table"]').length, 'a failure is not a table state: the grid is not rendered in it').toBe(0);
    await expect(results.length, 'a failure is not reported as a result').toBe(0);
    await expect(errors[0], 'but as a failure').toContain('syntax error');
    // Retry is ErrorState's error-action control, selected by frame, not index.
    await userEvent.click(ctx.canvasElement.querySelector('[data-ui="error-state"] [data-part="error-action"]') as HTMLButtonElement);
    await waitFor(() => expect(runs.length, 'retry asks the runner again').toBe(2));
    await expect(own(ctx, 'notice')!.hidden, 'and never as a toast').toBe(true);
  },

  /** Empty: a query that ran and matched nothing is a result, not a failure. */
  Empty: async (ctx) => {
    reset();
    await typeStatement(ctx, 'select id from projects where false');
    await run(ctx);
    await waitFor(() => expect(stateOf(ctx), 'a matched-nothing run is empty').toContain('empty'));
    await expect(own(ctx, 'empty')!.hidden, 'the empty state renders').toBe(false);
    // Read EmptyState's own header part; the frame text also carries a hidden action.
    await expect(own(ctx, 'empty')!.querySelector('[data-part="header"]')!.textContent, 'the empty state names the state').toBe('No results');
    await expect(own(ctx, 'error')!.hidden, 'and it is not a failure').toBe(true);
    await expect(own(ctx, 'footer')!.textContent, 'the count says zero').toContain('0 rows');
    await expect(ctx.canvasElement.querySelectorAll('[data-ui="paginated-table"]').length, 'and the grid is not drawn for a set with no rows').toBe(0);
  },

  /** Loading: the table's own skeleton stands in for the rows while the run is in flight. */
  Loading: async (ctx) => {
    reset();
    await typeStatement(ctx, SELECT);
    await run(ctx);
    await expect(regionOf(ctx).getAttribute('aria-busy')).toBe('true');
    await expect(count(ctx, 'skeleton'), 'the region shows the result table placeholder').toBe(9);
    await waitFor(() => expect(bodyRows(ctx), 'the rows land').toBe(3), { timeout: 3000 });
    await expect(regionOf(ctx).getAttribute('aria-busy'), 'and the region stops being busy').toBeNull();
    await expect(count(ctx, 'skeleton')).toBe(0);
  },

  /** Error: a runner that fails reports its own message, not a generic one. */
  Error: async (ctx) => {
    reset();
    await typeStatement(ctx, SELECT);
    await run(ctx);
    await waitFor(() => expect(stateOf(ctx)).toContain('failed'));
    await expect(own(ctx, 'error')!.textContent, "the runner's own message").toContain('connection reset by peer');
    await expect(errors[0], 'and it reaches the page').toBe('connection reset by peer');
    await expect(count(ctx, 'error-action'), 'with a way out of the failure').toBe(2);
  },

  /** Read-only: the statement is shown and cannot be run. */
  ReadOnly: async (ctx) => {
    await expect(stateOf(ctx), 'the read-only state is on the root').toContain('read-only');
    await expect(controlOf(ctx), 'the run control is absent from the DOM').toBeNull();
    const surface = surfaceOf(ctx);
    await expect(surface.tagName, 'the surface is still the editable element the contract declares').toBe('DIV');
    await expect(surface.getAttribute('contenteditable')).toBe('true');
    await expect(surface.getAttribute('aria-readonly'), 'and it announces itself read-only').toBe('true');
  },

  /** Geometry: the statement and its toolbar are one column, at the declared height. */
  Geometry: async (ctx) => {
    await motionSettled(ctx);
    const code = own(ctx, 'code')!.getBoundingClientRect();
    const bar = own(ctx, 'toolbar')!.getBoundingClientRect();
    const head = own(ctx, 'header')!.getBoundingClientRect();
    const control = controlOf(ctx)!.getBoundingClientRect();
    anchored(code.width, bar.width, 1, { ...ctx, label: 'the statement has extent' });
    anchored(code.width, bar.width, 1, { ...ctx, label: 'the statement width against the toolbar width' });
    anchored(code.height, 'component.code.editor.height', 1, { ...ctx, label: 'the statement height' });
    anchored(head.width, code.width, 1, { ...ctx, label: 'the header width against the statement width' });
    anchored(control.height, bar.height, 1, { ...ctx, label: 'the run control height against the toolbar height' });
    anchored(q(ctx, 'separator')!.getBoundingClientRect().width, bar.width, 1, { ...ctx, label: 'the separator spans the column' });
  },
};
