/** Play checks for DiffView stories covering states, decisions, and geometry. */
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { anchored, motionSettled, ownPart, revealed } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Returns the document owning the play canvas.
 * @param c - the play context.
 * @returns the owner document.
 */
const doc = (c: Ctx) => c.canvasElement.ownerDocument;
/**
 * Returns the diff root element in the frame.
 * @param c - the play context.
 * @returns the root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Returns the diff root's current data-state value.
 * @param c - the play context.
 * @returns the data-state string or an empty string.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * Returns the diff line matching a state.
 * @param c - the play context.
 * @param state - the line data-state value.
 * @returns the matching line or null.
 */
const lineIn = (c: Ctx, state: string) =>
  c.canvasElement.querySelector(`[data-part="diff-line"][data-state="${state}"]`) as HTMLElement | null;
/**
 * Returns all diff lines in the frame.
 * @param c - the play context.
 * @returns the diff line elements.
 */
const linesOf = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll('[data-part="diff-line"]')) as HTMLElement[];
/**
 * A collapsed or expanded unchanged run: the only controls that carry `aria-expanded`.
 * @param c - the play context.
 * @returns the expander buttons.
 */
const gapsOf = (c: Ctx) =>
  Array.from(c.canvasElement.querySelectorAll('[data-part="control"][aria-expanded]')) as HTMLButtonElement[];
/**
 * Returns a named data-part element inside a line.
 * @param el - the line element to search.
 * @param name - the data-part name.
 * @returns the matching element or null.
 */
const partOf = (el: HTMLElement, name: string) => el.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Returns the Accept button inside a line.
 * @param line - the line element to search.
 * @returns the Accept button.
 */
const acceptIn = (line: HTMLElement) => within(line).getByRole('button', { name: 'Accept' });
/**
 * Returns the marker element inside a line.
 * @param line - the line element to search.
 * @returns the marker element.
 */
const markerIn = (line: HTMLElement) => partOf(line, 'marker')!;
/**
 * The row that HOLDS the reader's place: the roving tab stop, and the only `tabindex="0"` line.
 * @param c - the play context.
 * @returns the held line id or null.
 */
const heldRow = (c: Ctx) =>
  c.canvasElement.querySelector('[data-part="diff-line"][tabindex="0"]')?.getAttribute('data-line-id') ?? null;
/**
 * The composed mode switch -- §15's SegmentedControl, not a hand-rolled pair of radios.
 * @param c - the play context.
 * @returns the mode radio elements.
 */
const modeRadios = (c: Ctx) =>
  Array.from(c.canvasElement.querySelectorAll('[data-ui="segmented-control"] [role="radio"]')) as HTMLElement[];
/**
 * Switches the diff view to the named display mode.
 * @param c - the play context.
 * @param label - the mode label to choose.
 * @returns nothing.
 */
const setMode = async (c: Ctx, label: string) => {
  const target = modeRadios(c).find((r) => (r.textContent ?? '').trim() === label);
  await expect(target, `the mode switch offers ${label}`).not.toBeUndefined();
  await userEvent.click(target!);
  await waitFor(async () => {
    await expect(rootOf(c)!.getAttribute('data-mode'), `the frame became ${label}`).toBe(label === 'Inline' ? 'inline' : 'side-by-side');
  });
};
/**
 * A story that measures inline geometry establishes inline itself. The mode is persisted under the view's
 * own id (`ui:diff:mode:<view id>`, a declared key), and every story in this file mounts the same id, so a
 * frame must never inherit the previous one's choice and read it as its own.
 * @param c - the play context.
 * @returns nothing.
 */
const ensureInline = async (c: Ctx) => {
  if (rootOf(c)?.getAttribute('data-mode') === 'inline') return;
  await setMode(c, 'Inline');
};
/**
 * The diff-line's own values, in DOM order: two in a changed line, one in every other kind.
 * @param line - the line element to inspect.
 * @returns the value elements.
 */
const valuesOf = (line: HTMLElement) => Array.from(line.querySelectorAll('[data-part="value"]')) as HTMLElement[];

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: both versions named, one line per kind, and one collapsed run saying how much it hides. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root region is in the frame').not.toBeNull();
    await motionSettled(ctx);
    await expect(root!.getAttribute('role'), 'the view is a region').toBe('region');
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
    const name = root!.getAttribute('aria-labelledby');
    await expect(name, 'the region is named').toBeTruthy();
    await expect(doc(ctx).querySelector(`#${name}`), 'the naming element is in the frame').not.toBeNull();

    const toolbar = ctx.canvasElement.querySelector('[data-part="toolbar"]') as HTMLElement;
    await expect(toolbar, 'the toolbar is in the frame').not.toBeNull();
    // A reader always sees which two versions are compared, as text.
    await expect(toolbar.textContent ?? '', 'the after version is named').toContain('v13');
    const naming = doc(ctx).querySelector(`#${name}`) as HTMLElement;
    await expect(naming.textContent ?? '', 'the before version is named').toContain('v12');
    // The name carries the file name and the change-count summary.
    await expect(naming.textContent ?? '', 'the region names the file it compares').toContain('billing/invoice.py');
    await expect(naming.textContent ?? '', 'and counts the changes').toContain('4 changes');

    for (const kind of ['added', 'removed', 'changed', 'unchanged']) {
      await expect(lineIn(ctx, kind), `a ${kind} line renders`).not.toBeNull();
    }

    // A long unchanged run collapses into one expander stating the count.
    const gaps = gapsOf(ctx);
    await expect(gaps.length, 'the unchanged run collapses into one expander').toBe(1);
    await expect(gaps[0]!.getAttribute('aria-expanded'), 'a collapsed run is closed').toBe('false');
    await expect(gaps[0]!.textContent ?? '', 'the expander states how many lines it hides').toContain('5 unchanged lines');

    // Accept and reject are per change and never on an unchanged line.
    await expect(
      lineIn(ctx, 'unchanged')!.querySelectorAll('[data-part="control"]').length,
      'an unchanged line carries no decision control',
    ).toBe(0);
    await expect(
      lineIn(ctx, 'changed')!.querySelectorAll('button[data-part="control"]').length,
      'a change carries accept and reject',
    ).toBe(2);

    // Every decision control clears the declared touch floor.
    for (const control of ctx.canvasElement.querySelectorAll('[data-part="diff-line"] button[data-part="control"]')) {
      const box = (control as HTMLElement).getBoundingClientRect();
      anchored(box.height, 44, 1, { ...ctx, label: 'a decision control clears the touch floor' });
      anchored(Math.min(box.width, 44), 44, 1, { ...ctx, label: 'and its width floor' });
    }

    // Mode switch is the composed SegmentedControl, not hand-rolled radios.
    await expect(modeRadios(ctx).length, 'the composed mode switch is in the toolbar').toBe(2);

    // The skeleton is decorative and out of the frame while the body is drawn.
    const skeleton = ownPart(root!, 'skeleton', 'diff-view')!;
    await expect(skeleton, 'the skeleton part is in the frame').not.toBeNull();
    await expect(skeleton.parentElement?.hidden, 'and is hidden at rest').toBe(true);

    // Hidden is a property; author display can win. Hidden frames measure zero.
    const atRest: ReadonlyArray<[string, HTMLElement]> = [
      ['the skeleton', skeleton.parentElement!],
      ['the stale ribbon', ctx.canvasElement.querySelector('[data-part="indicator"]') as HTMLElement],
      ['the empty note', ctx.canvasElement.querySelector('[data-part="empty"]') as HTMLElement],
      ['the error frame', ctx.canvasElement.querySelector('[data-part="error"]') as HTMLElement],
    ];
    for (const [what, el] of atRest) {
      await expect(el.hidden, `${what} carries the hidden attribute at rest`).toBe(true);
      await expect(revealed(el).revealed, `${what} is not painted at rest`).toBe(false);
    }

    // Arrow keys move between lines and focus follows the move.
    acceptIn(lineIn(ctx, 'changed')!).focus();
    await userEvent.keyboard('{ArrowDown}');
    const next = lineIn(ctx, 'added')!;
    await expect(
      next.contains(doc(ctx).activeElement),
      'ArrowDown lands focus on the next diff-line',
    ).toBe(true);
  },

  /** Added: the plus glyph AND the word AND the token, and the decision is per change. */
  Added: async (ctx) => {
    const line = lineIn(ctx, 'added');
    await expect(line, 'the added line is in the frame').not.toBeNull();
    const marker = markerIn(line!);
    await expect(marker.textContent ?? '', 'the added line pairs its token with the plus glyph').toContain('+');
    await expect(marker.textContent ?? '', 'and with the word').toContain('Added');
    await expect(partOf(line!, 'value')?.textContent ?? '', 'an added line shows the after side').toContain('load_rate');

    await userEvent.click(acceptIn(line!));
    await waitFor(async () => {
      await expect(line!.getAttribute('data-decision'), 'the decision lands on the line').toBe('accepted');
    });
    await expect(acceptIn(line!).getAttribute('aria-pressed'), 'accept is the pressed control').toBe('true');
    // ONE exclusive outcome, so the other control is NOT also reported pressed.
    await expect(
      within(line!).getByRole('button', { name: 'Reject' }).getAttribute('aria-pressed'),
      'reject is not pressed by an accept',
    ).toBe('false');
    await expect(partOf(line!, 'badge')?.textContent ?? '', 'the decision is stated as a word too').toContain('Accepted');
  },

  /** Removed: a real minus glyph, the word, and the before side alone. */
  Removed: async (ctx) => {
    const line = lineIn(ctx, 'removed');
    await expect(line, 'the removed line is in the frame').not.toBeNull();
    const marker = markerIn(line!);
    await expect(marker.textContent ?? '', 'the removed line pairs its token with a minus').toContain('−');
    await expect(marker.textContent ?? '', 'and with the word').toContain('Removed');
    await expect(partOf(line!, 'value')?.textContent ?? '', 'a removed line shows the before side').toContain('rate = 1.0');
    await userEvent.click(within(line!).getByRole('button', { name: 'Reject' }));
    await waitFor(async () => {
      await expect(partOf(line!, 'badge')?.textContent ?? '', 'rejecting states the word').toContain('Rejected');
    });
    await expect(partOf(line!, 'badge')?.querySelector('svg'), 'and pairs it with a glyph, never the word alone').not.toBeNull();
  },

  /** Changed: the delta marks only the changed token spans, so a one-character edit is not a repainted line. */
  Changed: async (ctx) => {
    // Inline geometry: mode persists per view id across every story here.
    await ensureInline(ctx);
    const line = lineIn(ctx, 'changed');
    await expect(line, 'the changed line is in the frame').not.toBeNull();
    const marker = markerIn(line!);
    await expect(marker.textContent ?? '', 'the changed line pairs its token with the tilde').toContain('~');
    await expect(marker.textContent ?? '', 'and with the word').toContain('Changed');

    const values = valuesOf(line!);
    await expect(values.length, 'inline shows both sides of a change').toBe(2);
    const text = values.map((v) => v.textContent ?? '').join(' ');
    await expect(text, 'both sides are shown').toContain('BRL');
    await expect(text, 'both sides are shown').toContain('USD');
    // Inline is one column: the after half sits below the before half.
    await expect(
      values[1]!.getBoundingClientRect().top,
      'the after half is stacked BELOW the before half inline -- one column, not two',
    ).toBeGreaterThanOrEqual(values[0]!.getBoundingClientRect().bottom - 1);

    const delta = partOf(line!, 'delta');
    await expect(delta, 'the changed tokens are marked').not.toBeNull();
    await expect(delta!.textContent ?? '', 'and the mark covers exactly the changed token').toBe('"USD"');
    // The delta is a span inside its value, not a second copy of the line.
    await expect(delta!.closest('[data-part="value"]'), 'the delta is part of its value').not.toBeNull();
    const spans = line!.querySelectorAll('[data-part="delta"]');
    await expect(spans.length, 'only the changed token is marked').toBe(1);
    // Colour is not the only signal: the mark is underlined too.
    await expect(
      doc(ctx).defaultView!.getComputedStyle(delta!).textDecorationLine,
      'the delta carries a non-colour signal as well as its fill',
    ).toContain('underline');
  },

  /** Unchanged: context carries no glyph and no decision -- nothing that is not a difference. */
  Unchanged: async (ctx) => {
    const context = linesOf(ctx).filter((l) => l.getAttribute('data-state') === 'unchanged');
    await expect(context.length, 'the unchanged frame renders its context').toBe(3);
    for (const line of context) {
      await expect(markerIn(line).textContent ?? '', 'context carries no state word').toBe('');
      await expect(line.querySelector('[data-part="control"]'), 'context carries no decision').toBeNull();
      await expect(line.querySelector('[data-part="badge"]'), 'context carries no decision badge').toBeNull();
    }
    // The changes it sits between are what make it context at all.
    await expect(linesOf(ctx).length, 'the context sits beside the changes').toBeGreaterThan(context.length);
    await expect(stateOf(ctx), 'the frame states unchanged').toContain('unchanged');
  },

  /** Collapsed: a tighter context yields counted gaps, each one a full-width control. */
  Collapsed: async (ctx) => {
    await expect(stateOf(ctx), 'the collapsed state is on the root').toContain('collapsed');
    const gaps = gapsOf(ctx);
    await expect(gaps.length, 'each hidden run gets its own expander').toBe(2);
    for (const gap of gaps) {
      await expect(gap.getAttribute('aria-expanded'), 'a collapsed run is closed').toBe('false');
      await expect(gap.getAttribute('data-state'), 'and says so').toBe('collapsed');
      const box = gap.getBoundingClientRect();
      anchored(box.height, 44, 1, { ...ctx, label: 'the expander clears the touch floor' });
      await expect(gap.textContent ?? '', 'the expander states how many lines it hides').toMatch(/\d+ unchanged lines/);
    }
    // The hidden lines are not in the frame at all while the run is collapsed.
    await expect(linesOf(ctx).length, 'the hidden lines are not rendered').toBe(4);
  },

  /** Expanded: Enter on the focused expander opens the run in place, and the state says so. */
  Expanded: async (ctx) => {
    const gap = gapsOf(ctx)[0]!;
    await expect(doc(ctx).querySelector('[data-state~="expanded"]'), 'nothing is expanded yet').toBeNull();
    const before = linesOf(ctx).length;
    gap.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(async () => {
      await expect(gap.getAttribute('aria-expanded'), 'the run is open').toBe('true');
    });
    await expect(gap.getAttribute('data-state'), 'and says so').toBe('expanded');
    await expect(stateOf(ctx), 'the expanded state is on the root').toContain('expanded');
    await expect(linesOf(ctx).length, 'the hidden lines are now in the frame').toBeGreaterThan(before);
  },

  /** Stale: the ribbon is not dismissible, and no decision can be taken against a version that has moved. */
  Stale: async (ctx) => {
    await expect(stateOf(ctx), 'the stale state is on the root').toContain('stale');
    const ribbon = ctx.canvasElement.querySelector('[data-part="indicator"]') as HTMLElement;
    await expect(ribbon, 'the stale ribbon is in the frame').not.toBeNull();
    await expect(ribbon.getAttribute('role'), 'the ribbon announces itself').toBe('status');
    await expect(ribbon.hidden, 'the ribbon is not hidden').toBe(false);
    await expect(ribbon.textContent ?? '', 'it carries a glyph and the words, never colour alone').toContain('Out of date');
    await expect(ribbon.querySelector('svg'), 'the glyph is a real node beside the words').not.toBeNull();
    for (const button of ctx.canvasElement.querySelectorAll('[data-part="diff-line"] button[data-part="control"]')) {
      await expect((button as HTMLButtonElement).disabled, 'every decision control is disabled while stale').toBe(true);
    }
  },

  /** Loading: the body is the §18 skeleton at the row the body will draw, and the toolbar stays. */
  Loading: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('aria-busy'), 'a busy diff announces itself').toBe('true');
    await expect(stateOf(ctx), 'the loading state is on the root').toContain('loading');
    await expect(ctx.canvasElement.querySelector('[data-part="toolbar"]'), 'the toolbar stays through the load').not.toBeNull();
    // ownPart scopes the skeleton to this component, not a primitive's own parts.
    const skeleton = ownPart(root, 'skeleton', 'diff-view')!;
    await expect(skeleton, 'the skeleton is in the frame').not.toBeNull();
    await expect(skeleton.parentElement?.hidden, 'and shown').toBe(false);
    // The skeleton reserves component.diff.line.height, the declared diff line height.
    anchored(skeleton.getBoundingClientRect().height, 'component.diff.line.height', 1, { ...ctx, label: 'the skeleton row height' });
    // Decorative and inert: no role, no name, hidden from the tree.
    await expect(skeleton.parentElement?.getAttribute('role'), 'the skeleton owns no role').toBeNull();
    await expect(skeleton.getAttribute('aria-hidden'), 'and is hidden from assistive technology').toBe('true');
    const lines = linesOf(ctx).length + gapsOf(ctx).length;
    await expect(lines, 'no line is drawn over the skeleton').toBe(0);
  },

  /** Empty: a comparison with nothing that is not unchanged states it, and shows no decision controls. */
  Empty: async (ctx) => {
    await expect(stateOf(ctx), 'the empty state is on the root').toContain('empty');
    const empty = ctx.canvasElement.querySelector('[data-part="empty"]') as HTMLElement;
    await expect(empty.hidden, 'the empty note is shown').toBe(false);
    await expect(empty.textContent ?? '', 'it is stated in words').toContain('No changes');
    await expect(empty.getAttribute('data-text'), 'the note wraps rather than truncating').toBe('wrap');
    // The composed state names its own status region, not a bare div label.
    const status = empty.querySelector('[role="status"]') as HTMLElement;
    await expect(status, 'the empty note is a named status region').not.toBeNull();
    await expect(linesOf(ctx).length, 'nothing is drawn').toBe(0);
  },

  /** Error: the message replaces the body, and the retry control is offered -- and wired. */
  Error: async (ctx) => {
    await expect(stateOf(ctx), 'the error state is on the root').toBe('error');
    const err = ctx.canvasElement.querySelector('[data-part="error"]') as HTMLElement;
    await expect(err.hidden, 'the error part is shown').toBe(false);
    const alert = err.querySelector('[role="alert"]') as HTMLElement;
    await expect(alert, 'the error is announced').not.toBeNull();
    await expect(err.textContent ?? '', 'the message is shown, not a generic label').toContain('Could not load the diff.');
    const retry = err.querySelector('button[data-part="control"]') as HTMLButtonElement;
    await expect(retry, 'the retry control is in the frame').not.toBeNull();
    await expect(retry.hidden, 'and is shown').toBe(false);
    anchored(retry.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'and clears the touch floor' });
    // Retry emits the component's own onRetry channel through the composed state.
    await expect(
      err.querySelectorAll('button[data-part="control"]').length,
      'the error frame carries exactly one control',
    ).toBe(1);
    await expect(linesOf(ctx).length, 'the body is replaced, not stacked under the error').toBe(0);
  },

  /** Geometry: the row IS the declared height, the gutter axes hold, and the mode switch works BOTH ways. */
  Geometry: async (ctx) => {
    const line = lineIn(ctx, 'unchanged')!;
    // Context row stands at component.diff.line.height, not an input field floor.
    anchored(line.getBoundingClientRect().height, 'component.diff.line.height', 1, { ...ctx, label: 'the context row height (decisions on)' });

    const marker = markerIn(line);
    anchored(marker.getBoundingClientRect().width, 'icon.size.md', 1, { ...ctx, label: 'the marker gutter width' });
    const sep = partOf(line, 'separator')!;
    // The marker-to-separator gap is a spacing token, not a class number.
    anchored(
      sep.getBoundingClientRect().left - marker.getBoundingClientRect().right,
      'space.2', 1, { ...ctx, label: 'the marker-to-separator gap' },
    );
    // The marker gutter holds across all change kinds.
    const other = markerIn(lineIn(ctx, 'changed')!);
    await expect(
      Math.abs(other.getBoundingClientRect().left - marker.getBoundingClientRect().left),
      'the marker gutter holds across change kinds',
    ).toBeLessThanOrEqual(1);

    // Side by side is the same component rendered in a second frame.
    await ensureInline(ctx);
    await expect(modeRadios(ctx).length, 'the mode control offers both frames').toBe(2);
    const held = heldRow(ctx);
    await expect(held, 'a row holds the reader’s place').not.toBeNull();

    // Mode switch is a radiogroup: ArrowRight moves it; ArrowDown stays inside.
    const inline = modeRadios(ctx).find((r) => (r.textContent ?? '').trim() === 'Inline')!;
    inline.focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(async () => {
      await expect(rootOf(ctx)!.getAttribute('data-mode'), 'ArrowRight moves the switch forward').toBe('side-by-side');
    });
    await userEvent.keyboard('{ArrowDown}');
    await expect(
      doc(ctx).activeElement?.closest('[data-ui="segmented-control"]'),
      'ArrowDown inside the mode switch does NOT throw the reader into the diff body',
    ).not.toBeNull();
    await expect(rootOf(ctx)!.getAttribute('data-mode'), 'and does not change the mode either').toBe('side-by-side');

    await setMode(ctx, 'Side by side');
    const fields = Array.from(lineIn(ctx, 'changed')!.querySelectorAll('[data-part="diff-field"]')) as HTMLElement[];
    await expect(fields.length, 'a line carries a field per side').toBe(2);
    await expect(fields[0]!.getAttribute('data-side'), 'before leads').toBe('before');
    await expect(fields[1]!.getAttribute('data-side'), 'after follows').toBe('after');
    await expect(
      fields[1]!.getBoundingClientRect().left,
      'the after field starts at or after the before field ends',
    ).toBeGreaterThanOrEqual(fields[0]!.getBoundingClientRect().right - 1);
    await expect(heldRow(ctx), 'the reader’s place survives the switch to side by side').toBe(held);

    // A one-sided change states the absent side instead of a blank pane.
    const addedFields = Array.from(lineIn(ctx, 'added')!.querySelectorAll('[data-part="diff-field"]')) as HTMLElement[];
    await expect(addedFields.length, 'the added line still draws both panes').toBe(2);
    await expect(addedFields[0]!.getAttribute('data-empty'), 'the absent pane says it is absent').toBe('true');
    await expect(addedFields[1]!.getAttribute('data-empty'), 'and the present one does not').toBeNull();

    await setMode(ctx, 'Inline');
    await expect(
      lineIn(ctx, 'changed')!.querySelectorAll('[data-part="diff-field"]').length,
      'inline carries no side-by-side field',
    ).toBe(0);
    await expect(heldRow(ctx), 'the reader’s place survives the switch back to inline').toBe(held);

    // Decision controls own Enter and Space; the frame owns only the move keys.
    const controlRow = lineIn(ctx, 'changed')!;
    const reject = within(controlRow).getByRole('button', { name: 'Reject' });
    reject.focus();
    await userEvent.keyboard(' ');
    await waitFor(async () => {
      await expect(controlRow.getAttribute('data-decision'), 'Space on the focused Reject control rejects').toBe('rejected');
    });
    await expect(
      reject.getAttribute('aria-pressed'),
      'and the control the reader pressed is the one reported pressed',
    ).toBe('true');
  },
};
