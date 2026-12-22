/** CommentThread play definitions covering states, editing, mentions, and geometry. */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, anchorPx, revealed, motionSettled } from '../core/_kit/visual';
import { editCalls } from './CommentThread.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the comment thread root element in the story canvas.
 *
 * @param c - Play context with the canvas element.
 * @returns Root element, or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Read the thread root's data-state attribute.
 *
 * @param c - Play context with the canvas element.
 * @returns State string, or empty when absent.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * Return the canvas owner document for portaled part queries.
 *
 * @param c - Play context with the canvas element.
 * @returns Owner document.
 */
const docOfCanvas = (c: Ctx) => c.canvasElement.ownerDocument;
/**
 * Find all elements for one data-part name.
 *
 * @param c - Play context with the canvas element.
 * @param name - Part name to look up.
 * @returns Matching elements.
 */
const parts = (c: Ctx, name: string) => Array.from(docOfCanvas(c).querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
/**
 * Find one named part element in the story document.
 *
 * @param c - Play context with the canvas element.
 * @param name - Part name to look up.
 * @returns Matching element, or null.
 */
const part = (c: Ctx, name: string) => docOfCanvas(c).querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Find every rendered comment entry.
 *
 * @param c - Play context with the canvas element.
 * @returns Comment elements.
 */
const commentsOf = (c: Ctx) => parts(c, 'comment');
/**
 * Get the story canvas document.
 *
 * @param c - Play context with the canvas element.
 * @returns Owner document.
 */
const doc = (c: Ctx) => c.canvasElement.ownerDocument;
/**
 * Get the currently focused element in the story document.
 *
 * @param c - Play context with the canvas element.
 * @returns Active element, or null.
 */
const activeOf = (c: Ctx) => doc(c).activeElement as HTMLElement | null;
/**
 * Find the composer block wrapping the field root.
 *
 * @param c - Play context with the canvas element.
 * @returns Composer element, or null when absent.
 */
const composerOf = (c: Ctx) => ((part(c, 'field')?.closest('div')?.parentElement) ?? null) as HTMLElement | null;
/**
 * Find a part inside the composer only, never inside a comment.
 *
 * @param c - Play context with the canvas element.
 * @param name - Part name to look up.
 * @returns Matching element inside the composer, or null.
 */
const inComposer = (c: Ctx, name: string) => composerOf(c)?.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Find the composer's send control button.
 *
 * @param c - Play context with the canvas element.
 * @returns Send button, or null.
 */
const sendOf = (c: Ctx) => composerOf(c)?.querySelector('button[data-part="control"]') as HTMLButtonElement | null;
/**
 * Read the composer field element fresh, since editing remounts it.
 *
 * @param c - Play context with the canvas element.
 * @returns Current composer textarea element.
 */
const fieldNow = (c: Ctx) => part(c, 'field') as HTMLTextAreaElement;
/**
 * Find a button by its accessible name or visible text.
 *
 * @param c - Play context with the canvas element.
 * @param name - Accessible name or text to match.
 * @returns Matching button, or undefined.
 */
const button = (c: Ctx, name: string) =>
  Array.from(c.canvasElement.querySelectorAll('button')).find((b) => (b.getAttribute('aria-label') ?? b.textContent ?? '').trim() === name) as HTMLButtonElement | undefined;
/**
 * Find a comment's own direct controls, excluding nested replies.
 *
 * @param comment - Comment entry element.
 * @returns The comment's own control buttons.
 */
const ownControls = (comment: HTMLElement) => Array.from(comment.querySelectorAll(':scope > span button')) as HTMLButtonElement[];
/**
 * Find the comment entry whose body carries the given text.
 *
 * @param c - Play context with the canvas element.
 * @param text - Body text to search for.
 * @returns Matching comment entry.
 */
const entryWith = (c: Ctx, text: string) => commentsOf(c).find((x) => (x.querySelector('[data-part="body-text"]')?.textContent ?? '').includes(text))!;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The record: author, time and body on every entry, and a composer that is a real textarea. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root list is in the frame').not.toBeNull();
    await expect(root!.getAttribute('aria-label'), 'the thread is a named region').toBeTruthy();
    await expect(root!.querySelector('ol'), 'the entries sit in a list').not.toBeNull();
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
    await expect(stateOf(ctx), 'a fully read thread carries no unread mark').not.toContain('unread');

    const comments = commentsOf(ctx);
    await expect(comments.length, 'the thread renders its entries and their replies').toBe(7);
    for (const comment of comments) {
      const text = comment.textContent ?? '';
      await expect(comment.querySelector('[data-part="author"]'), 'every entry names its author').not.toBeNull();
      await expect(comment.querySelector('[data-part="timestamp"]'), 'and its time').not.toBeNull();
      await expect(comment.querySelector('[data-part="body-text"]')?.textContent ?? '', 'and its body').not.toBe('');
      await expect(text, 'all three render, not only the body').toMatch(/\w/);
    }

    // The relative time is never hover-only: a tap reveals it.
    const stamp = comments[0]!.querySelector('[data-part="timestamp"]') as HTMLElement;
    const rel = comments[0]!.querySelector('[data-part="relative-time"]') as HTMLElement;
    await expect(rel.hidden, 'the relative time starts hidden').toBe(true);
    await userEvent.click(stamp);
    await waitFor(async () => {
      await expect(rel.hidden, 'and a tap reveals it').toBe(false);
    });

    // Only the current actor's own comments carry edit and delete.
    const mine = comments.filter((c) => c.querySelector('[data-part="author"]')?.textContent === 'Rui Pinto');
    await expect(mine.length, 'the current actor has an entry of their own').toBe(3);
    await expect(button(ctx, 'Delete')?.hidden, 'and it offers delete').toBe(false);
    const theirs = comments.find((c) => c.querySelector('[data-part="author"]')?.textContent === 'Mira Costa')!;
    await expect(ownControls(theirs).find((b) => b.getAttribute('aria-label') === 'Delete'), 'someone else’s entry offers none').toBeUndefined();
    await expect(ownControls(mine[0]!).some((b) => b.getAttribute('data-actions') === 'edit delete'), 'the own-comment controls carry the core’s action set').toBe(true);

    // The composer is a real textarea; Enter inserts a newline rather than submitting.
    const field = part(ctx, 'field') as HTMLTextAreaElement;
    await expect(field.tagName, 'the composer is a real textarea').toBe('TEXTAREA');
    await expect(field.getAttribute('placeholder'), 'with its placeholder from the catalogue').toBeTruthy();
    field.focus();
    await userEvent.keyboard('A draft line{Enter}and a second line');
    await expect(field.value, 'Enter inserts a newline').toContain('\n');
    anchored(button(ctx, 'Comment')!.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the send control clears the floor' });

    // Edit opens the composer on this entry's body and submitting emits onEdit.
    await userEvent.keyboard('{Escape}');
    const own = mine[0]!;
    const original = own.querySelector('[data-part="body-text"]')!.textContent!;
    const editControl = ownControls(own).find((b) => b.getAttribute('aria-label') === 'Edit')!;
    editCalls.length = 0;
    await userEvent.click(editControl);
    await waitFor(async () => {
      await expect(fieldNow(ctx).value, 'the composer holds the entry it is editing').toBe(original);
    });
    await expect(activeOf(ctx), 'and the composer field takes the focus').toBe(fieldNow(ctx));
    await expect(sendOf(ctx)?.textContent, 'the send control takes the word for the edit').toContain('Edit');
    await userEvent.clear(fieldNow(ctx));
    await userEvent.type(fieldNow(ctx), 'Revised after review.');
    await userEvent.click(sendOf(ctx)!);
    await waitFor(async () => {
      await expect(editCalls.length, 'submitting the edit emits onEdit').toBe(1);
    });
    await expect(editCalls[0], 'with the entry’s id and the body written over it').toEqual({ id: 'c2', body: 'Revised after review.' });
    await expect(fieldNow(ctx).value, 'and the composer lets the entry go').toBe('');

    // Reply focuses the composer and announces its target; Escape returns focus.
    const replyControl = button(ctx, 'Reply to Dana Alves')!;
    await userEvent.click(replyControl);
    await waitFor(async () => {
      await expect(activeOf(ctx), 'reply moves the focus into the composer field').toBe(fieldNow(ctx));
    });
    const target = inComposer(ctx, 'reply-to')!;
    await expect(target.textContent, 'the reply target is stated in the composer').toContain('Dana Alves');
    await expect(fieldNow(ctx).getAttribute('aria-describedby') ?? '', 'and announced on the field').toContain(target.id);
    await userEvent.keyboard('{Escape}');
    await waitFor(async () => {
      await expect(activeOf(ctx), 'Escape returns the focus to the reply control').toBe(replyControl);
    });
  },

  /** Unread: a glyph AND the count in words -- never a tint alone -- and it clears against the page's mark. */
  Unread: async (ctx) => {
    await expect(stateOf(ctx), 'the unread state is on the root').toContain('unread');
    const unread = commentsOf(ctx).filter((c) => (c.getAttribute('data-state') ?? '').includes('unread'));
    await expect(unread.length, 'every entry newer than the mark is marked').toBe(5);
    for (const comment of unread) {
      await expect(comment.querySelector('[data-part="indicator"]'), 'an unread entry carries a shape, not a hue').not.toBeNull();
    }
    await expect(part(ctx, 'toolbar')?.textContent ?? '', 'and the thread states how many in words').toContain('unread');
  },

  /** Mentioned: the mentionable name renders as the declared `mark`, and a name that is not mentionable
   *  stays plain text -- the rule wraps exactly what `mentionable` resolves, never a look-alike. */
  Mentioned: async (ctx) => {
    await expect(stateOf(ctx), 'the mentioned state is on the root').toContain('mentioned');
    const mentioning = entryWith(ctx, '@Rui Pinto');
    await expect(mentioning, 'the mentioning entry is in the frame').toBeTruthy();
    await expect(mentioning.querySelector('[data-part="indicator"]'), 'and carries an indicator').not.toBeNull();
    await expect(stateOf(ctx), 'the mention rides on the unread mark').toContain('unread');

    const marks = parts(ctx, 'mention');
    await expect(marks.length, 'only the mentionable name is a mention part').toBe(1);
    await expect(marks[0]!.tagName, 'and it renders as the declared mark').toBe('MARK');
    await expect(marks[0]!.textContent, 'carrying the mentionable name it resolved').toBe('@Mira Costa');
    await expect(mentioning.querySelector('[data-part="body-text"]')?.textContent ?? '', 'the name that is not mentionable is left as written').toContain('@Rui Pinto');
    await expect(marks[0]!.getAttribute('data-part'), 'no part is wrapped twice').toBe('mention');
  },

  /** Saving: the submitted entry holds its place as a skeleton, and the control cannot be fired twice. */
  Saving: async (ctx) => {
    await expect(stateOf(ctx), 'the saving state is on the root').toContain('saving');
    const skeleton = part(ctx, 'skeleton');
    await expect(skeleton, 'the skeleton is in the frame').not.toBeNull();
    await expect(skeleton!.hidden, 'and shown').toBe(false);
    await expect((button(ctx, 'Comment') as HTMLButtonElement | undefined)?.disabled, 'the send control is disabled while it is written').toBe(true);
  },

  /** Read-only: the composer is absent from the DOM -- nothing mounts -- and no entry carries an edit control. */
  ReadOnly: async (ctx) => {
    await expect(stateOf(ctx), 'the read-only state is on the root').toContain('read-only');
    await expect(part(ctx, 'field'), 'the field is absent from the DOM, not hidden').toBeNull();
    await expect(ctx.canvasElement.querySelector('textarea'), 'and so is its textarea').toBeNull();
    await expect(button(ctx, 'Comment'), 'the send control is gone, not a dimmed stand-in').toBeUndefined();
    await expect(ctx.canvasElement.querySelector('button[aria-label="Delete"]'), 'no entry carries a delete control').toBeNull();
    await expect(ctx.canvasElement.querySelector('button[aria-label="Edit"]'), 'and no entry carries an edit control').toBeNull();
  },

  /** Empty: a thread with no entries states it, with no hollow composer under it. */
  Empty: async (ctx) => {
    await expect(stateOf(ctx), 'the empty state is on the root').toContain('empty');
    const empty = part(ctx, 'empty')!;
    await expect(empty.hidden, 'the empty note is shown').toBe(false);
    await expect(empty.textContent ?? '', 'and is stated in words').toContain('No comments yet');
    await expect(commentsOf(ctx).length, 'with no entry invented').toBe(0);
  },

  /** Error: the failure is announced above the composer, and the composer still works. */
  Error: async (ctx) => {
    await expect(stateOf(ctx), 'the error state is on the root').toContain('error');
    const err = part(ctx, 'error')!;
    await expect(err.hidden, 'the error part is shown').toBe(false);
    await expect(err.getAttribute('role'), 'and announced').toBe('alert');
    await expect(err.textContent ?? '', 'with the page’s message').toContain('Could not load comments.');
    await expect((part(ctx, 'field') as HTMLTextAreaElement).disabled, 'the composer stays usable so the entry can be retried').toBe(false);
  },

  /** Geometry: the reply spine steps one gutter per level and stops at the ceiling, and the composer
   *  renders at a legible size. */
  Geometry: async (ctx) => {
    const comments = commentsOf(ctx);
    const root = rootOf(ctx)!;
    // Wait for finite animations; the infinite ds-nudge would hang this play.
    const settle = ctx.canvasElement.getAnimations({ subtree: true })
      .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity);
    await Promise.all(settle.map((a) => a.finished.catch(() => undefined)));
    await motionSettled(ctx);
    const left = (el: HTMLElement) => el.getBoundingClientRect().left - root.getBoundingClientRect().left;

    const reply = comments.find((c) => c.classList.contains('ms-[var(--component-thread-gutter)]'));
    await expect(reply, 'a reply is indented under its parent').toBeTruthy();
    anchored(left(reply!) - left(comments[0]!), 'component.thread.gutter', 1, { ...ctx, label: 'the reply gutter' });

    // Depth shows one gutter per level; the fourth reply flattens onto the third.
    const step = anchorPx(ctx, 'component.thread.gutter');
    const d1 = left(entryWith(ctx, 'Agreed. Filing'));
    const d2 = left(entryWith(ctx, 'Which January batch'));
    const d3 = left(entryWith(ctx, 'The reconciled one'));
    const d4 = left(entryWith(ctx, 'Closing that part'));
    await expect(Math.abs(d1 - left(comments[0]!) - step), 'the first reply steps one gutter in').toBeLessThanOrEqual(1);
    await expect(Math.abs(d2 - d1 - step), 'the second steps one more').toBeLessThanOrEqual(1);
    await expect(Math.abs(d3 - d2 - step), 'the third steps one more').toBeLessThanOrEqual(1);
    await expect(Math.abs(d4 - d3), 'and the fourth flattens onto the ceiling').toBeLessThanOrEqual(1);

    const field = part(ctx, 'field') as HTMLTextAreaElement;
    const size = parseFloat(getComputedStyle(field).fontSize);
    await expect(size, 'a field a phone will zoom into is one it does not have to').toBeGreaterThanOrEqual(anchorPx(ctx, 'font-size.base'));
    await expect(field.getAttribute('enterkeyhint'), 'and it declares what its Enter key does').toBe('enter');

    const send = button(ctx, 'Comment')!;
    anchored(send.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the send control clears the touch floor' });
  },

  /** Descending: `order=desc` puts the composer above the list, the newest entry first, and the saving
   *  skeleton in the position the new entry will occupy -- the top. */
  Descending: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('data-composer'), 'the composer is declared at the start').toBe('start');
    const composer = composerOf(ctx)!;
    const list = root.querySelector('ol')!;
    await expect(
      (composer.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
      'the composer renders above the list, so reading order follows visual order',
    ).toBe(true);
    const comments = commentsOf(ctx);
    const newest = Date.parse(comments[0]!.querySelector('[data-part="timestamp"]')!.getAttribute('datetime')!);
    const oldest = Date.parse(comments[comments.length - 1]!.querySelector('[data-part="timestamp"]')!.getAttribute('datetime')!);
    await expect(newest, 'the newest entry renders first').toBeGreaterThan(oldest);
    await expect(list.firstElementChild?.querySelector('[data-part="skeleton"]'), 'and the saving skeleton takes the first position').not.toBeNull();
  },

  /** The mention picker: typing `@` opens a named listbox, the arrows move the active option, Enter
   *  inserts the name and closes the panel, and Escape closes it and returns the focus to the field. */
  MentionPicker: async (ctx) => {
    const root = rootOf(ctx)!;
    const field = fieldNow(ctx);
    field.focus();
    await userEvent.type(field, '@');
    let panel: HTMLElement | null = null;
    await waitFor(() => {
      panel = part(ctx, 'panel');
      expect(panel, 'typing @ opens the mention panel').not.toBeNull();
      expect(panel!.hidden, 'and shows it').toBe(false);
    });
    await expect(panel!.getAttribute('role'), 'the panel is a listbox').toBe('listbox');
    await expect(panel!.getAttribute('aria-label'), 'with a name, never a bare "listbox"').toBeTruthy();
    const options = Array.from(panel!.querySelectorAll('[role="option"]')) as HTMLElement[];
    await expect(options.length, 'its choices are exactly the mentionable list').toBe(2);
    await expect(options[0]!.id, 'each option carries the id the field points at').toBe(`${root.id}-mentions-0`);
    await expect(field.getAttribute('aria-activedescendant'), 'and the field points at the active option').toBe(options[0]!.id);

    await userEvent.keyboard('{ArrowDown}');
    await waitFor(async () => {
      await expect(options[1]!.getAttribute('aria-selected'), 'the arrow moves the active option').toBe('true');
    });
    await userEvent.keyboard('{Enter}');
    await waitFor(async () => {
      await expect(fieldNow(ctx).value, 'Enter inserts the chosen name').toContain('@Mira Costa');
      await expect(part(ctx, 'panel')?.hidden, 'and closes the panel').toBe(true);
    });

    // Escape closes the panel and hands the focus back to the body field it belongs to.
    await userEvent.type(fieldNow(ctx), ' @');
    await waitFor(async () => {
      await expect(part(ctx, 'panel')?.hidden, 'the panel reopens').toBe(false);
    });
    await userEvent.keyboard('{Escape}');
    await waitFor(async () => {
      await expect(part(ctx, 'panel')?.hidden, 'Escape closes it').toBe(true);
      await expect(activeOf(ctx), 'and returns the focus to the field').toBe(fieldNow(ctx));
    });
  },
};
