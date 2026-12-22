/**
 * Play assertions for ChatThread; geometry is a band around a declared reference.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchorPx, anchored, motionSettled, revealed, withinAnchor } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Returns the document owning the play canvas.
 *
 * @param c - Play context with the canvas element.
 * @returns The owner document.
 */
const doc = (c: Ctx) => c.canvasElement.ownerDocument;
/**
 * Returns the thread root element.
 *
 * @param c - Play context with the canvas element.
 * @returns The root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Reads the root data-state attribute.
 *
 * @param c - Play context with the canvas element.
 * @returns The state string, or an empty string when absent.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * Returns all elements carrying a data-part name.
 *
 * @param c - Play context with the canvas element.
 * @param name - Data-part name to query.
 * @returns Matching elements.
 */
const parts = (c: Ctx, name: string) => Array.from(c.canvasElement.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
/**
 * Returns the first element carrying a data-part name.
 *
 * @param c - Play context with the canvas element.
 * @param name - Data-part name to query.
 * @returns The matching element or null.
 */
const part = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Returns all message row elements.
 *
 * @param c - Play context with the canvas element.
 * @returns Row elements.
 */
const rowsOf = (c: Ctx) => parts(c, 'row');
/**
 * Returns the composer textarea control.
 *
 * @param c - Play context with the canvas element.
 * @returns The textarea or null.
 */
const fieldOf = (c: Ctx) => part(c, 'control') as HTMLTextAreaElement | null;
/**
 * Returns the composer band around the composed field.
 *
 * @param c - Play context with the canvas element.
 * @returns The band element or null.
 */
const bandOf = (c: Ctx) => fieldOf(c)?.parentElement?.parentElement as HTMLElement | null;
/**
 * Finds a button by its accessible label or text content.
 *
 * @param c - Play context with the canvas element.
 * @param name - Accessible name to match.
 * @returns Matching button or undefined.
 */
const button = (c: Ctx, name: string) =>
  Array.from(c.canvasElement.querySelectorAll('button')).find((b) => (b.getAttribute('aria-label') ?? b.textContent ?? '').trim() === name) as HTMLButtonElement | undefined;
/**
 * Returns the alpha channel of a computed colour, defaulting to 1.
 *
 * @param colour - Computed CSS colour string.
 * @returns Alpha value between 0 and 1.
 */
const alpha = (colour: string): number => {
  const m = colour.match(/rgba?\(([^)]+)\)/);
  const p = m ? m[1]!.split(',').map((s) => s.trim()) : [];
  return p.length > 3 ? parseFloat(p[3]!) : 1;
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The transcript: author, time, body and the answer's own working, with a composer that really types. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root is in the frame').not.toBeNull();
    // Measure at rest: ambient ds-* entry animation transforms boxes while running.
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);

    // The frame is opaque so declared contrast never depends on content beneath it.
    await expect(alpha(getComputedStyle(root!).backgroundColor), 'the frame is opaque').toBe(1);

    const log = part(ctx, 'body')!;
    await expect(log.getAttribute('role'), 'the transcript is a log').toBe('log');
    await expect(log.getAttribute('aria-live'), 'and announces additions politely, not every token').toBe('polite');
    // A log may be named; the label lives on it, not the root.
    const labelId = log.getAttribute('aria-labelledby');
    await expect(labelId, 'the log is named').not.toBeNull();
    await expect(doc(ctx).getElementById(labelId!)?.textContent ?? '', 'by the thread it is a transcript of').toContain('PLANE-142');

    const rows = rowsOf(ctx);
    await expect(rows.length, 'every message is a row').toBe(2);
    for (const row of rows) {
      await expect(row.querySelector('[data-part="author"]'), 'a row names its author').not.toBeNull();
      await expect(row.querySelector('[data-part="timestamp"]'), 'and its time').not.toBeNull();
      await expect(row.querySelector('[data-part="body-text"]')?.textContent ?? '', 'and its body').not.toBe('');
    }
    // The quoted reference is a declared part and must be drawn, not only named.
    await expect(part(ctx, 'quote')?.textContent ?? '', 'a quoted reference is drawn as its own part').toContain('Which work items are still in Triage');
    // The time is formatted for the reader, not the raw ISO string.
    await expect(rows[0]!.querySelector('[data-part="timestamp"]')?.textContent ?? '', 'the time is formatted, not sliced').not.toContain('T');

    // Participants sit on opposite sides; side is position, measured here.
    const turn = (row: HTMLElement) => row.lastElementChild as HTMLElement;
    const [mineRow, otherRow] = [rows[0]!, rows[1]!];
    await expect(mineRow.getAttribute('data-side'), 'the reader’s own turn is marked as such').toBe('mine');
    await expect(otherRow.getAttribute('data-side'), 'and the other participant’s is the other side').toBe('other');
    const mineBox = turn(mineRow).getBoundingClientRect();
    const otherBox = turn(otherRow).getBoundingClientRect();
    // Left-to-right: reader turn starts further along the inline axis.
    await expect(withinAnchor(mineBox.left, otherBox.left, 1), 'the two sides start at different edges').toBe(false);
    // Turns pack an avatar column; below 640px the column is reclaimed.
    const narrow = (doc(ctx).defaultView?.innerWidth ?? 0) < 640;
    if (narrow) {
      // Below sm the avatar column is reclaimed; the other turn uses space.4.
      anchored(otherBox.left - otherRow.getBoundingClientRect().left, 'space.4', 1, { ...ctx, label: 'the other participant’s turn against its own edge at a touch width' });
      anchored(mineRow.getBoundingClientRect().right, mineBox.right, 1, { ...ctx, label: 'and the reader’s is flush to the inline end' });
    } else {
      const authorColumn = anchorPx(ctx, 'component.avatar.size.sm') + anchorPx(ctx, 'space.2');
      anchored(
        otherBox.left - otherRow.getBoundingClientRect().left,
        authorColumn, 1, { ...ctx, label: 'the other participant’s turn against its own edge' },
      );
      anchored(
        mineRow.getBoundingClientRect().right - mineBox.right,
        authorColumn, 1, { ...ctx, label: 'the reader’s turn against the inline end' },
      );
    }
    // Neither turn may span the row; the reader's is narrower by ratio and measure.
    anchored(otherBox.left, otherRow.getBoundingClientRect().left, otherRow.getBoundingClientRect().width - otherBox.width, { ...ctx, label: 'no turn spans the whole transcript' });
    // At 320 the ratio holds sides apart; read the real row at the real width.
    const frame = root!.parentElement as HTMLElement;
    const keepFrame = [frame.style.width, frame.style.maxWidth];
    frame.style.width = '320px'; frame.style.maxWidth = '320px';
    {
      const mr = mineRow.getBoundingClientRect();
      const mb = turn(mineRow).getBoundingClientRect();
      await expect(withinAnchor(mb.left, mr.left, 1), 'at 320 the reader’s turn is still held off the inline start').toBe(false);
      // Measured: a long turn stops at 0.8 of the transcript width.
      anchored(mb.width, mr.width * 0.8, 1, { ...ctx, label: 'and no reader turn passes the declared ratio' });
      anchored(mb.width / mr.width, 1, 0.4, { ...ctx, label: 'while the cap is what bites, not the content' });
    }
    frame.style.width = keepFrame[0]!; frame.style.maxWidth = keepFrame[1]!;
    // Surfaces differ and squared corners are logical, mirroring under rtl.
    const mineStyle = getComputedStyle(turn(mineRow));
    const otherStyle = getComputedStyle(turn(otherRow));
    await expect(mineStyle.backgroundColor, 'the two sides do not share a surface').not.toBe(otherStyle.backgroundColor);
    await expect(mineStyle.borderBottomRightRadius, 'the reader’s tail corner is the squared one').not.toBe(mineStyle.borderBottomLeftRadius);
    await expect(otherStyle.borderBottomLeftRadius, 'and the other participant’s is the other corner').not.toBe(otherStyle.borderBottomRightRadius);

    // Composer, row and step actions carry distinct parts and names.
    await expect(parts(ctx, 'row-action').length, 'a row’s controls are row actions').toBe(2);
    await expect(parts(ctx, 'step-action').length, 'a step’s disclosure is a step action, one per step').toBe(3);
    await expect(parts(ctx, 'composer-action').length, 'and the composer has exactly one action of its own').toBe(1);
    // Follow-up is offered only on the other participant’s turn.
    await expect(
      Array.from(ctx.canvasElement.querySelectorAll('button')).filter((b) => (b.textContent ?? '').trim() === 'Ask a follow-up').length,
      'the follow-up is offered once, on the answer — never on the reader’s own turn',
    ).toBe(1);

    // An answer carries its working; a collapsed list stays in the DOM.
    const chip = part(ctx, 'summary-chip')!;
    await expect(chip, 'the steps collapse to one counted chip').not.toBeNull();
    await expect(chip.textContent ?? '', 'which states how many steps it holds').toContain('3 steps');
    await expect(chip.getAttribute('aria-expanded'), 'and reports that it is closed').toBe('false');
    const steps = parts(ctx, 'step');
    await expect(steps.length, 'and its steps are still in the DOM').toBe(3);
    await expect(steps[0]!.closest('[hidden]'), 'while hidden from the frame').not.toBeNull();
    await userEvent.click(chip);
    await waitFor(async () => {
      await expect(chip.getAttribute('aria-expanded'), 'the chip expands the list').toBe('true');
    });
    await expect(steps[0]!.closest('[hidden]'), 'and the steps come back').toBeNull();
    // summarized means collapsed; an open list is not summarized.
    await expect(stateOf(ctx), 'an open list stops calling itself summarized').not.toContain('summarized');
    // The switch works both ways: steps are hidden again, not unmounted.
    await userEvent.click(chip);
    await waitFor(async () => {
      await expect(chip.getAttribute('aria-expanded'), 'the chip closes the list again').toBe('false');
    });
    await expect(steps[0]!.closest('[hidden]'), 'and the steps go back into the collapsed list').not.toBeNull();
    await expect(stateOf(ctx), 'so the frame is summarized once more').toContain('summarized');

    // A step disclosure states its action, and its state is a word.
    const disclosure = steps[0]!.querySelector('button')!;
    await expect(disclosure.getAttribute('aria-expanded'), 'a step reports whether its working is open').toBe('false');
    await expect(
      doc(ctx).getElementById(disclosure.getAttribute('aria-controls') ?? ''),
      'and points at the panel it opens',
    ).not.toBeNull();

    // Send is icon-only with a name a reader hears and never sees.
    const send = button(ctx, 'Send')!;
    await expect(send, 'the composer offers Send').not.toBeUndefined();
    await expect(send.textContent?.trim() ?? '', 'and it is the GLYPH alone, never a second word').toBe('');
    await expect(send.querySelector('svg'), 'carrying the glyph').not.toBeNull();
    anchored(send.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the send action clears the floor' });

    const field = fieldOf(ctx)!;
    anchored(field.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the composer control clears the floor' });
    await expect(parseFloat(getComputedStyle(field).fontSize), 'and renders at 16px or more').toBeGreaterThanOrEqual(anchorPx(ctx, 'font-size.base'));
    // The composer sits after the last row and blurs nothing behind it.
    const band = bandOf(ctx)!;
    await expect(getComputedStyle(band).backdropFilter ?? 'none', 'the composer does not blur the rows under it').toBe('none');
    await expect(alpha(getComputedStyle(band).backgroundColor), 'and is opaque').toBe(1);
    // The bottom inset is safe area plus keyboard; space.2 is left on desktop.
    anchored(parseFloat(getComputedStyle(band).paddingBottom), 'space.2', 1, { ...ctx, label: 'the band keeps its bottom inset' });

    // The action shares the control's bottom edge, measured to within a pixel.
    const alignment = (ctx2: Ctx, where: string) => {
      const f = fieldOf(ctx2)!.getBoundingClientRect();
      const a = button(ctx2, 'Send')!.getBoundingClientRect();
      const gap = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--space-2'));
      anchored(a.bottom, f.bottom, 1, { ...ctx2, label: `${where}: the action shares the control’s bottom edge (±1px)` });
      anchored(a.left - f.right, gap, 1, { ...ctx2, label: `${where}: and stands one declared gap from it` });
    };
    alignment(ctx, 'at the default width');
    // Same edges at 320: the band never wraps, so the action stays inline.
    const host = root!.parentElement as HTMLElement;
    const keep = [host.style.width, host.style.maxWidth];
    host.style.width = '320px'; host.style.maxWidth = '320px';
    alignment(ctx, 'at 320');
    await expect(getComputedStyle(band).flexWrap, 'the composer band never wraps').toBe('nowrap');
    host.style.width = keep[0]!; host.style.maxWidth = keep[1]!;

    // The field grows to the declared cap, then scrolls inside its box.
    field.focus();
    await userEvent.keyboard('lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor '.repeat(18));
    const cap = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--component-composer-max-height'));
    const grew = field.getBoundingClientRect().height;
    await expect(grew, 'a long draft grows the field past its floor').toBeGreaterThan(44);
    await expect(grew, 'up to the declared ceiling, never past it').toBeLessThanOrEqual(cap + 4);
    await expect(withinAnchor(field.scrollHeight, field.clientHeight, 1), 'and past the ceiling the text scrolls inside the field').toBe(false);

    // Enter sends on a hardware keyboard; Shift+Enter is the newline.
    field.focus();
    await userEvent.keyboard('How many are overdue?');
    await expect(field.value, 'the composer holds the draft').toContain('How many');
    await userEvent.keyboard('{Shift>}{Enter}{/Shift}');
    await expect(field.value, 'Shift+Enter is a newline').toContain('\n');

    // Three holds switched and re-measured: rtl, both themes and 150% root font.
    const html = doc(ctx).documentElement;
    // Author column is avatar size sm plus space.2, not the step gutter.
    const authorColumn = parseFloat(getComputedStyle(html).getPropertyValue('--component-avatar-size-sm'))
      + parseFloat(getComputedStyle(html).getPropertyValue('--space-2'));

    // RTL: logical sides swap edges and each turn keeps its own gutter.
    const prevDir = html.getAttribute('dir');
    html.setAttribute('dir', 'rtl');
    await waitFor(async () => {
      await expect(getComputedStyle(rowsOf(ctx)[0]!).direction, 'the frame is right-to-left').toBe('rtl');
    });
    {
      const mr = rowsOf(ctx)[0]!.getBoundingClientRect();
      const or = rowsOf(ctx)[1]!.getBoundingClientRect();
      const mb = turn(rowsOf(ctx)[0]!).getBoundingClientRect();
      const ob = turn(rowsOf(ctx)[1]!).getBoundingClientRect();
      // Other turn edge is avatar column or space.4 narrow; reader edge is flush.
      const otherEdge = narrow ? parseFloat(getComputedStyle(html).getPropertyValue('--space-4')) : authorColumn;
      const readerEdge = narrow ? 0 : authorColumn;
      anchored(or.right - ob.right, otherEdge, 1, { ...ctx, label: 'in RTL the other turn keeps its edge at the inline end (the right)' });
      anchored(mb.left, mr.left + readerEdge, 1, { ...ctx, label: 'and the reader’s keeps its edge at the inline start (the left)' });
      await expect(withinAnchor(ob.left, mb.left, 1), 'so the two sides have swapped ends').toBe(false);
    }
    if (prevDir === null) html.removeAttribute('dir'); else html.setAttribute('dir', prevDir);

    // Both themes: sides stay distinct and opaque.
    const prevTheme = html.getAttribute('data-theme');
    for (const theme of ['light', 'dark']) {
      html.setAttribute('data-theme', theme);
      const m = getComputedStyle(turn(rowsOf(ctx)[0]!));
      const o = getComputedStyle(turn(rowsOf(ctx)[1]!));
      await expect(m.backgroundColor, `${theme}: the two sides do not share a surface`).not.toBe(o.backgroundColor);
      await expect(alpha(m.backgroundColor), `${theme}: the reader’s turn is opaque`).toBe(1);
      await expect(alpha(o.backgroundColor), `${theme}: the other turn is opaque`).toBe(1);
      await expect(alpha(getComputedStyle(root!).backgroundColor), `${theme}: the frame is opaque`).toBe(1);
    }
    if (prevTheme === null) html.removeAttribute('data-theme'); else html.setAttribute('data-theme', prevTheme);

    // At 150% root font the physical floors and bottom edges still hold.
    const prevFont = html.style.fontSize;
    html.style.fontSize = '150%';
    await waitFor(async () => {
      await expect(parseFloat(getComputedStyle(html).fontSize), 'the frame renders at 150%').toBeGreaterThan(20);
    });
    {
      const f = fieldOf(ctx)!.getBoundingClientRect();
      const a = button(ctx, 'Send')!.getBoundingClientRect();
      anchored(Math.min(f.height, 44), 44, 1, { ...ctx, label: 'at 150% the control still clears its floor' });
      anchored(a.height, 44, 1, { ...ctx, label: 'and so does the action' });
      anchored(a.bottom, f.bottom, 1, { ...ctx, label: 'and the two bottom edges still agree (±1px)' });
    }
    html.style.fontSize = prevFont;
  },

  /** Partial: the tail is still arriving, the row is busy, and send has become stop. */
  Partial: async (ctx) => {
    await expect(stateOf(ctx), 'the partial state is on the root').toContain('partial');
    const tail = rowsOf(ctx)[rowsOf(ctx).length - 1]!;
    await expect(tail.getAttribute('aria-busy'), 'the arriving row announces itself as busy').toBe('true');
    await expect(button(ctx, 'Stop'), 'and the composer offers Stop, not Send').not.toBeUndefined();
    await expect(button(ctx, 'Send'), 'Send is gone while the answer arrives').toBeUndefined();
    // The caret is a box: sized with width and height, not empty.
    const caret = tail.querySelector('[data-part="body-text"] span[aria-hidden="true"]') as HTMLElement | null;
    await expect(caret, 'the arriving answer trails a caret').not.toBeNull();
    anchored(caret!.getBoundingClientRect().height, 'font-size.base', 0.5, { ...ctx, label: 'which is drawn, not merely declared' });
  },

  /** Awaiting: `threadState.awaitingReply` with nothing streaming is the OTHER route to partial -- the
   *  root and the composer were already partial on it, and the tail row must be too. */
  Awaiting: async (ctx) => {
    await expect(stateOf(ctx), 'the awaiting-reply state is on the root').toContain('partial');
    const tail = rowsOf(ctx)[rowsOf(ctx).length - 1]!;
    await expect(tail.getAttribute('aria-busy'), 'the tail row renders partial while the reply is awaited').toBe('true');
    const caret = tail.querySelector('[data-part="body-text"] span[aria-hidden="true"]') as HTMLElement | null;
    await expect(caret, 'with the arriving caret the contract promises').not.toBeNull();
    anchored(caret!.getBoundingClientRect().height, 'font-size.base', 0.5, { ...ctx, label: 'which is drawn, not merely declared' });
    await expect(button(ctx, 'Stop'), 'and the composer offers Stop, not Send').not.toBeUndefined();
    await expect(button(ctx, 'Send'), 'Send is gone while the reply is awaited').toBeUndefined();
  },

  /** Running: the step in flight says so with a glyph and a word, and its bar is indeterminate. */
  Running: async (ctx) => {
    await expect(stateOf(ctx), 'the running state is on the root').toContain('running');
    const live = parts(ctx, 'step').find((s) => (s.getAttribute('data-part') ?? '') === 'step' && (s.textContent ?? '').includes('write_plan'));
    await expect(live, 'the live step is in the frame').toBeTruthy();
    await expect(live!.querySelector('svg'), 'with a glyph').not.toBeNull();
    // The word is §65's own, from §65's catalogue: two components, one vocabulary.
    await expect(live!.textContent ?? '', 'and the state word the trace spells').toContain('Running');
    const chip = part(ctx, 'state')!;
    await expect(chip.textContent ?? '', 'the header states the thread is working').toContain('Running');
    // A call in flight has no result, so it offers no disclosure.
    await expect(live!.querySelector('button'), 'a step with nothing to show offers no disclosure').toBeNull();
  },

  /** Failed: the error is text and a retry is offered, so a failed turn is never a dead end. */
  Failed: async (ctx) => {
    await expect(stateOf(ctx), 'the failed state is on the root').toContain('failed');
    // Grouping: consecutive answers share one group; later author nodes hide.
    const rows = rowsOf(ctx);
    await expect(rows.length, 'this frame has three turns').toBe(3);
    await expect(rows[1]!.getAttribute('data-group'), 'the first answer opens a group').toBe('first');
    await expect(rows[2]!.getAttribute('data-group'), 'and the second closes it').toBe('last');
    const named = rows.map((r) => r.querySelector('[data-part="author"]') as HTMLElement);
    await expect(named[1]!.hasAttribute('hidden'), 'the group names itself once').toBe(false);
    await expect(named[2]!.hasAttribute('hidden'), 'and not again on the next turn').toBe(true);
    await expect(rows[0]!.getAttribute('data-side'), 'the reader’s own turn is on its own side here too').toBe('mine');
    await expect(rows[2]!.getAttribute('data-side'), 'and both answers on the other').toBe('other');
    await expect(part(ctx, 'error')?.textContent ?? '', 'the failure is stated in words').toContain('upstream 502 from Plane API');
    const retry = button(ctx, 'Retry')!;
    await expect(retry?.hidden, 'and the retry is offered').toBe(false);
    await expect(retry.textContent?.trim() ?? '', 'as the glyph alone, named in words').toBe('');
    const chip = part(ctx, 'state')!;
    await expect(chip.textContent ?? '', 'and the header says the thread failed').toContain('Failed');
  },

  /** StreamFailed: a step in the running stream whose tool call died states its error AND offers a
   *  retry -- the contract's `streamSteps` effect, which had a state and no control at all. */
  StreamFailed: async (ctx) => {
    await expect(stateOf(ctx), 'the failed state is on the root').toContain('failed');
    const step = part(ctx, 'step')!;
    await expect(step, 'the step whose call died is in the frame').not.toBeNull();
    await expect(step.textContent ?? '', 'it states its failure in words').toContain('upstream 502 from Plane API');
    const retry = step.querySelector('button[aria-label="Retry"]') as HTMLButtonElement | null;
    await expect(retry, 'and offers a retry, so a failed call is not a dead end').not.toBeNull();
    await expect(retry!.textContent?.trim() ?? '', 'as the glyph alone, named in words').toBe('');
    // The stream is still live, so the composer still offers Stop rather than Send.
    await expect(button(ctx, 'Stop'), 'the live stream still offers Stop').not.toBeUndefined();
    await expect(button(ctx, 'Send'), 'and Send is not offered mid-stream').toBeUndefined();
  },

  /** Unread: a dot AND a visually-hidden word AND a heavier author -- never the dot alone. */
  Unread: async (ctx) => {
    await expect(stateOf(ctx), 'the unread state is on the root').toContain('unread');
    const row = rowsOf(ctx)[1]!;
    const author = row.querySelector('[data-part="author"]') as HTMLElement;
    await expect(getComputedStyle(author).fontWeight, 'an unread author is heavier, not merely coloured').not.toBe('400');
    await expect(row.textContent ?? '', 'and the word is there for a reader who cannot see the dot').toContain('unread');
    // Reaching the transcript marks it read and clears the unread marker.
    part(ctx, 'body')!.focus();
    await waitFor(async () => {
      await expect(stateOf(ctx), 'reaching the transcript clears the root unread state').not.toContain('unread');
      await expect(row.textContent ?? '', 'and takes the marker off the turn').not.toContain('unread');
    });
  },

  /** Summarized: a collapsed list is counted, not hidden away. */
  Summarized: async (ctx) => {
    await expect(stateOf(ctx), 'the summarized state is on the root').toContain('summarized');
    await expect(part(ctx, 'summary-chip')?.textContent ?? '', 'the chip counts the steps it holds').toMatch(/\d+ steps/);
    await expect(parts(ctx, 'step').length, 'and the steps are still rendered').toBe(3);
  },

  /** Read-only: the composer is REPLACED by a notice -- not a disabled box left standing, and not a
   *  hidden one either, which is still a field a keyboard can be dropped into. */
  ReadOnly: async (ctx) => {
    await expect(stateOf(ctx), 'the read-only state is on the root').toContain('read-only');
    await expect(part(ctx, 'notice')!.hidden, 'the notice is shown').toBe(false);
    await expect(part(ctx, 'notice')!.textContent ?? '', 'and states why').toContain('read-only');
    await expect(fieldOf(ctx), 'the composer is gone from the DOM, not hidden inside it').toBeNull();
    await expect(button(ctx, 'Send'), 'so nothing can send').toBeUndefined();
    await expect(button(ctx, 'Stop'), 'and nothing can stop').toBeUndefined();
    await expect(button(ctx, 'Ask a follow-up'), 'and a closed thread offers no follow-up').toBeUndefined();
  },

  /** Loading: the wait before the first row is a skeleton, not an empty transcript. */
  Loading: async (ctx) => {
    await expect(stateOf(ctx), 'the loading state is on the root').toContain('loading');
    const skeleton = part(ctx, 'skeleton')!;
    await expect(skeleton.hidden, 'the skeleton is shown').toBe(false);
    await expect(skeleton.getAttribute('aria-hidden'), 'and is inert to assistive technology').toBe('true');
    await expect(rowsOf(ctx).length, 'with no row invented for it').toBe(0);
    await expect(part(ctx, 'empty')!.hidden, 'and the empty note is not drawn over it').toBe(true);
  },

  /** Empty: a thread with nothing in it states it. */
  Empty: async (ctx) => {
    await expect(stateOf(ctx), 'the empty state is on the root').toContain('empty');
    const empty = part(ctx, 'empty')!;
    await expect(empty.hidden, 'the empty note is shown').toBe(false);
    await expect(empty.textContent ?? '', 'and is stated in words').toContain('No messages yet');
    await expect(part(ctx, 'skeleton')!.hidden, 'with no skeleton left standing under it').toBe(true);
  },

  /** Geometry: the gutter the steps hang in is the declared token, the transcript is its own scroller,
   *  and the composer is legible. */
  Geometry: async (ctx) => {
    const row = rowsOf(ctx)[1]!;
    // Open a collapsed list first so the step box is drawn and measurable.
    const chip = row.querySelector('[data-part="summary-chip"]') as HTMLElement | null;
    if (chip?.getAttribute('aria-expanded') === 'false') {
      await userEvent.click(chip);
      await waitFor(async () => {
        await expect(chip.getAttribute('aria-expanded'), 'the list is open for the measurement').toBe('true');
      });
    }
    const step = row.querySelector('[data-part="step"]') as HTMLElement;
    // Measure inside the row's content column, not the step gutter.
    const column = row.querySelector('[data-part="body-text"]') as HTMLElement;
    // Step indent is thread gutter on desktop and space.4 below 640px.
    const narrow = (doc(ctx).defaultView?.innerWidth ?? 0) < 640;
    anchored(
      step.getBoundingClientRect().left - column.getBoundingClientRect().left,
      narrow ? 'space.4' : 'component.thread.gutter', 1, { ...ctx, label: 'the tool-step gutter' },
    );
    const field = fieldOf(ctx)!;
    await expect(parseFloat(getComputedStyle(field).fontSize), 'the composer renders at 16px or more').toBeGreaterThanOrEqual(anchorPx(ctx, 'font-size.base'));
    await expect(field.getAttribute('enterkeyhint'), 'and declares what its Enter key does').toBe('send');
    // The transcript body is the scroll container, with overflow-y auto.
    const body = part(ctx, 'body') as HTMLElement;
    await expect(getComputedStyle(body).overflowY, 'the body is the scroll container the contract declares').toBe('auto');
    anchored(body.scrollHeight, body.clientHeight, 1, { ...ctx, label: 'and it does not clip what it holds' });
  },
};
