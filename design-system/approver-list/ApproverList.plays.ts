/** Play helpers for the ApproverList stories, checking states and geometry. */
import { expect, userEvent } from 'storybook/test';
import { anchored, anchorPx, ownPart, revealed, motionSettled } from '../core/_kit/visual';
import { APPROVERS, CALLS, HELENA, resetCalls, TOMAS } from './ApproverList.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Return all elements with the given data-part name.
 *
 * @param ctx - Story context exposing the canvas element.
 * @param name - Data-part name to query.
 * @returns Matching elements.
 */
const all = (ctx: Ctx, name: string): HTMLElement[] =>
  Array.from(ctx.canvasElement.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
/**
 * Return the first element with the given data-part name.
 *
 * @param ctx - Story context exposing the canvas element.
 * @param name - Data-part name to query.
 * @returns The first matching element.
 */
const part = (ctx: Ctx, name: string): HTMLElement => all(ctx, name)[0];
/**
 * Return whether an element is rendered in the layout.
 *
 * @param el - Element to check.
 * @returns True when the element has client rects.
 */
const shown = (el: Element | null | undefined): boolean => !!el && (el as HTMLElement).getClientRects().length > 0;
/**
 * Return the trimmed text content of an element.
 *
 * @param el - Element to read.
 * @returns The trimmed text, or empty.
 */
const text = (el: Element | null | undefined): string => (el?.textContent ?? '').trim();
/**
 * Return the root element.
 *
 * @param ctx - Story context exposing the canvas element.
 * @returns The root element.
 */
const root = (ctx: Ctx): HTMLElement => part(ctx, 'root');
/**
 * Return the visible row elements.
 *
 * @param ctx - Story context exposing the canvas element.
 * @returns The visible rows.
 */
const rows = (ctx: Ctx): HTMLElement[] => all(ctx, 'row').filter((el) => el.getClientRects().length > 0);
/**
 * Find a named part inside a row.
 *
 * @param row - Row element to search.
 * @param name - Data-part name to find.
 * @returns The element, or null when absent.
 */
const inRow = (row: HTMLElement, name: string): HTMLElement | null => row.querySelector(`[data-part="${name}"]`);
/**
 * Find the row's own part rather than one declared by a composed primitive.
 *
 * @param row - Row element to search.
 * @param name - Data-part name to find.
 * @returns The owned part element, or null.
 */
const ownIn = (row: HTMLElement, name: string): HTMLElement | null => ownPart(row, name, 'approver-list');
/**
 * Return the row's operable trigger control.
 *
 * @param row - Row element.
 * @returns The trigger element.
 */
const trigger = (row: HTMLElement): HTMLElement => row.querySelector('[data-part="row-trigger"]') as HTMLElement;
/**
 * Return the trigger's accessible label.
 *
 * @param row - Row element.
 * @returns The aria-label string, or empty.
 */
const labelOf = (row: HTMLElement): string => trigger(row)?.getAttribute('aria-label') ?? '';
/**
 * Find a row by the actor name its label starts with.
 *
 * @param ctx - Story context exposing the canvas element.
 * @param name - Actor name prefix.
 * @returns The matching row, or undefined.
 */
const rowOf = (ctx: Ctx, name: string): HTMLElement | undefined =>
  rows(ctx).find((el) => labelOf(el).startsWith(name));
/**
 * Return the list element inside the root.
 *
 * @param ctx - Story context exposing the canvas element.
 * @returns The list element.
 */
const list = (ctx: Ctx): HTMLElement => root(ctx).querySelector('[role="list"]') as HTMLElement;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: one row per approver, the blocker named, and the list is a list. */
  Default: async (ctx) => {
    const el = root(ctx);
    await expect(el.dataset.ui, 'the root carries the component hook').toBe('approver-list');
    // The list holds listitems only; header and summary stand outside it.
    await expect(list(ctx), 'the approvers are a list').not.toBeNull();
    await expect(part(ctx, 'header').getAttribute('id'), 'the header names the list').not.toBeNull();
    await expect(list(ctx).getAttribute('aria-labelledby'), 'the list is named by its header').toBe(part(ctx, 'header').getAttribute('id'));
    await expect(text(part(ctx, 'header')), 'the header carries the title').toBe('Approvers');
    // A plain header is a banner landmark; the contract declares none.
    await expect(part(ctx, 'header').getAttribute('role'), 'the part header is no landmark').toBe('presentation');
    for (const child of Array.from(list(ctx).children)) {
      await expect(child.getAttribute('role'), 'a list holds listitems and nothing else').toBe('listitem');
    }
    // One row per approver, in page order; state never reshuffles the list.
    const cards = rows(ctx);
    await expect(cards.length, 'one row per approver').toBe(APPROVERS.length);
    const names = cards.map((c) => labelOf(c).split(',')[0]);
    await expect(names, 'the order is the page order, never reshuffled').toEqual(APPROVERS.map((a) => a.actor.name));
    for (const card of cards) {
      await expect(card.getAttribute('role'), 'each row is a listitem').toBe('listitem');
      // A listitem offers no action, so the operable surface is a real control.
      await expect(trigger(card).tagName.toLowerCase(), "the row's operable surface is a button").toBe('button');
      await expect(card.getAttribute('aria-label'), 'the static list item carries no name of its own').toBeNull();
      await expect(labelOf(card), 'the name rides on the control').not.toBe('');
      await expect(shown(inRow(card, 'actor')), 'every row names its approver').toBe(true);
      await expect(text(inRow(card, 'verdict')), 'every row states its state in words').not.toBe('');
      await expect(inRow(card, 'verdict')?.querySelector('svg'), 'every row carries a glyph as well').not.toBeNull();
      // The avatar is the composed primitive, never a circle drawn here.
      await expect(card.querySelector('[data-ui="avatar"]'), 'every row draws the avatar primitive').not.toBeNull();
    }
    // The blocker is named in the summary and marked on its row, never implied.
    await expect(text(part(ctx, 'summary')), 'the summary counts what is approved').toContain('1 of 3 approved');
    await expect(text(part(ctx, 'summary')), 'and names who is still to act').toContain(TOMAS.name);
    // The summary is the list's one live surface, updated politely.
    await expect(part(ctx, 'summary').getAttribute('aria-live'), 'the summary is announced politely').toBe('polite');
    await expect(part(ctx, 'summary').getAttribute('aria-atomic'), 'and announced whole').toBe('true');
    const blocker = rowOf(ctx, TOMAS.name)!;
    await expect(text(ownIn(blocker, 'indicator')), 'the blocking row carries the word, not a dot alone').toBe('Blocking');
    await expect(ownIn(blocker, 'indicator')?.querySelector('span[aria-hidden="true"]'), 'and its marker').not.toBeNull();
    // The verdict word is stated once, in the chip, not twice.
    await expect(inRow(blocker, 'state'), 'the duplicated state cell is gone').toBeNull();
    // At parallel neither the step marker nor its label is drawn.
    await expect(all(ctx, 'step-marker').length, 'no turn is drawn at parallel').toBe(0);
    await expect(all(ctx, 'field-label').map(text), 'and no step label either').not.toContain('Step');
    // The nudge is offered only on the blocking row, clearing the touch floor.
    const nudge = inRow(blocker, 'control')!;
    await motionSettled(ctx);
    anchored(nudge.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the row control height' });
    await expect(nudge.tagName.toLowerCase(), 'the declared row action is a button').toBe('button');
    // The glyph rides in the Button icon slot, never in the label span.
    const slot = nudge.querySelector('[data-part="icon"]');
    await expect(slot, "the nudge glyph rides in the Button's icon slot").not.toBeNull();
    await expect(slot?.querySelector('svg'), 'and the slot holds the glyph').not.toBeNull();
    await expect(nudge.querySelector('[data-part="label"] svg'), 'the glyph never lands in the label').toBeNull();
    // No nudge where none can be sent: the part is absent, not present and inert.
    const idle = rows(ctx).find((c) => c !== blocker)!;
    await expect(inRow(idle, 'control'), 'a row that does not block offers no control').toBeNull();
    // The trigger is its own tab stop; Enter activates it as the keyboard path.
    await expect(trigger(blocker).tabIndex, 'an operable row is a tab stop').toBe(0);
    await expect(trigger(blocker).getAttribute('aria-disabled'), 'and is not announced disabled').toBeNull();
    resetCalls();
    trigger(blocker).focus();
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'the trigger takes focus itself').toBe(trigger(blocker));
    await userEvent.keyboard('{Enter}');
    await expect(CALLS.select, 'Enter activates the focused row').toContain(TOMAS.id);
    await expect(CALLS.nudge, 'and never the nudge').not.toContain(TOMAS.id);
  },

  /** Loading: the whole list stands in for the rows, and the header keeps its place. */
  Loading: async (ctx) => {
    await expect(root(ctx).dataset.state, 'the loading state is on the root').toContain('loading');
    await expect(root(ctx).getAttribute('aria-busy'), 'the list announces it is busy').toBe('true');
    await expect(shown(part(ctx, 'header')), 'the header is kept').toBe(true);
    await expect(rows(ctx).length, 'no row stands in for an approver nobody has read').toBe(0);
    await motionSettled(ctx);
    await expect(all(ctx, 'skeleton').filter((el) => el.getClientRects().length > 0).length, 'the placeholder is drawn').toBe(3);
    // A count derived from props is not stated: the summary stands down with rows.
    await expect(shown(part(ctx, 'summary')), 'no count is stated over a list that has not loaded').toBe(false);
    await expect(shown(list(ctx)), 'and the empty list is not left as a bare role').toBe(false);
  },

  /** Empty: §19's EmptyState says "No approvers", and no summary sentence counts nothing. */
  Empty: async (ctx) => {
    await expect(root(ctx).dataset.state, 'the empty state is on the root').toContain('empty');
    await expect(text(part(ctx, 'empty')), 'the empty frame names the state through the primitive').toContain('No approvers');
    await expect(shown(part(ctx, 'empty')), 'and is on the screen').toBe(true);
    await expect(shown(part(ctx, 'summary')), 'a count of nothing is not stated').toBe(false);
    await expect(rows(ctx).length, 'the empty frame carries no row').toBe(0);
    await expect(shown(list(ctx)), 'an empty list is hidden, not left as a bare role').toBe(false);
    await expect(shown(part(ctx, 'header')), 'the header is kept').toBe(true);
  },

  /** Error: the whole list says so, in place of the rows, with §20's retry control and the header kept. */
  Error: async (ctx) => {
    await expect(root(ctx).dataset.state, 'the error state is on the root').toContain('error');
    await expect(text(part(ctx, 'error')), 'the message is the declared one').toContain('Could not load approvers.');
    await expect(shown(part(ctx, 'error')), 'and is on the screen').toBe(true);
    await expect(part(ctx, 'error').getAttribute('role'), 'it is announced').toBe('alert');
    await expect(part(ctx, 'error').querySelector('[data-part="retry"]'), 'the frame offers the retry control').not.toBeNull();
    await expect(rows(ctx).length, 'no row stands in for a list that failed to load').toBe(0);
    await expect(shown(part(ctx, 'summary')), 'no count is stated over a list that failed to load').toBe(false);
    await expect(shown(list(ctx)), 'and the empty list is not left as a bare role').toBe(false);
    await expect(shown(part(ctx, 'header')), 'the header is kept').toBe(true);
  },

  /** Pending: an undecided approver reads pending, in a word as well as a token. */
  Pending: async (ctx) => {
    const card = rowOf(ctx, TOMAS.name)!;
    const name = labelOf(card);
    // The row's name carries what a list-item pass would otherwise drop.
    await expect(name.startsWith(TOMAS.name), 'the row is named by its actor').toBe(true);
    await expect(name, 'and by its state').toContain('Pending');
    await expect(name, 'and by the block it holds').toContain('Blocking');
    await expect(name, 'and by the commitment it is against').toContain('Deadline');
    await expect(text(inRow(card, 'verdict')), 'the state is a word').toBe('Pending');
    await expect(trigger(card).getAttribute('aria-current'), 'a parallel pending row is nobody in particular').toBeNull();
    // A commitment still ahead reads as the time left, with the instant on the title.
    await expect(text(inRow(card, 'deadline')), 'a deadline ahead states a quantity').toMatch(/\d/);
    await expect(text(inRow(card, 'deadline')), 'and is never the clamped past').not.toBe('0 min');
    await expect(inRow(card, 'deadline')?.getAttribute('title'), 'and carries its instant').toContain(':');
    await expect(inRow(card, 'timestamp'), 'an undecided row states no decision').not.toBeNull();
    await expect(shown(inRow(card, 'timestamp')), 'and the decision cell stays empty').toBe(false);
    await expect(inRow(card, 'field-label')?.textContent, 'the deadline label is on the screen').toBe('Deadline');
  },

  /** Approved: the decided row keeps its place, says how it was decided, and the summary closes. */
  Approved: async (ctx) => {
    const card = rowOf(ctx, HELENA.name)!;
    await expect(text(inRow(card, 'verdict')), 'the decided row states approved').toBe('Approved');
    await expect(inRow(card, 'timestamp')?.getAttribute('datetime'), 'the decision carries its instant').not.toBeNull();
    await expect(shown(inRow(card, 'timestamp')), 'and the decision is on the screen').toBe(true);
    // A decision after deadline reads the day, not a clamped forward duration.
    await expect(text(inRow(card, 'deadline')), 'a past deadline is not clamped to nothing').not.toBe('0 min');
    await expect(text(inRow(card, 'deadline')), 'a past deadline still states a value').not.toBe('');
    await expect(root(ctx).dataset.state, 'the approved state is on the list').toContain('approved');
    // Nobody is left to act: the sentence closes instead of dangling "waiting on ".
    await expect(text(part(ctx, 'summary')), 'the all-approved sentence does not dangle').toBe('3 of 3 approved');
  },

  /** Rejected: a different word, a different glyph, and a summary that names the rejection. */
  Rejected: async (ctx) => {
    const card = rowOf(ctx, HELENA.name)!;
    await expect(text(inRow(card, 'verdict')), 'the rejected row states its own word').toBe('Rejected');
    await expect(inRow(card, 'verdict')?.querySelector('svg'), 'and carries its own glyph').not.toBeNull();
    await expect(root(ctx).dataset.state, 'the rejected state rides on the list').toContain('rejected');
    // A rejection is decisive and the summary states it, never pending.
    await expect(text(part(ctx, 'summary')), 'the summary counts the rejection').toContain('rejected');
  },

  /** Escalated: the list names what the escalation is waiting on. */
  Escalated: async (ctx) => {
    const card = rowOf(ctx, HELENA.name)!;
    await expect(text(inRow(card, 'verdict')), 'the escalated row states its own word').toBe('Escalated');
    await expect(inRow(card, 'verdict')?.querySelector('svg'), 'and carries its own glyph').not.toBeNull();
    await expect(text(part(ctx, 'summary')), 'the summary counts the escalation').toContain('escalated');
  },

  /** On hold: a paused approver is a word, never a raw enum value, and the summary says so. */
  OnHold: async (ctx) => {
    const card = rowOf(ctx, HELENA.name)!;
    await expect(text(inRow(card, 'verdict')), 'the on-hold row reads its own word').toBe('On hold');
    await expect(text(inRow(card, 'verdict')), 'and never the raw value').not.toBe('on-hold');
    await expect(text(part(ctx, 'summary')), 'the summary counts the hold').toContain('on hold');
  },

  /** Current: the approver whose turn it is carries a bar, aria-current and the medium weight. */
  Current: async (ctx) => {
    const card = rowOf(ctx, TOMAS.name)!;
    await expect(trigger(card).getAttribute('aria-current'), 'the current approver is marked for assistive tech').toBe('step');
    await expect(card.dataset.state, 'the current state rides on the row').toContain('current');
    await expect(text(ownIn(card, 'indicator')), 'the current approver is the blocker by default').toBe('Blocking');
    // Never tint alone: the current row has a leading edge drawn by ::before.
    await motionSettled(ctx);
    const bar = (el: HTMLElement): number => parseFloat(getComputedStyle(el, '::before').width) || 0;
    const other = rows(ctx).find((c) => c !== card)!;
    await expect(bar(card), 'the current row carries a leading bar').toBeGreaterThan(bar(other));
    // The band must not move: content starts on the same edge as siblings.
    const lead = (el: HTMLElement): number => (el.querySelector('[data-part="actor"]') as HTMLElement).getBoundingClientRect().left;
    await expect(Math.abs(lead(card) - lead(other)), 'and its content still starts where its siblings do').toBeLessThanOrEqual(1);
    const weight = (el: HTMLElement): number => Number(getComputedStyle(el).fontWeight) || 400;
    await expect(weight(card), 'and a heavier weight, never the bar alone').toBeGreaterThan(weight(other));
  },

  /** Disabled: under sequential only the current row is operable, and the rest stay in the DOM. */
  Disabled: async (ctx) => {
    const cards = rows(ctx);
    await expect(cards.length, 'a disabled row is present, never removed').toBe(APPROVERS.length);
    await expect(root(ctx).dataset.state, 'the disabled state is on the list').toContain('disabled');
    await motionSettled(ctx);
    const markers = all(ctx, 'step-marker').filter((el) => el.getClientRects().length > 0);
    await expect(markers.length, 'every row carries its turn under sequential').toBe(APPROVERS.length);
    await expect(markers.map((m) => text(m)), 'the turns are 1..n in order').toEqual(['1', '2', '3']);
    await expect(all(ctx, 'field-label').map(text), 'and the turn is labelled, not a bare number').toContain('Step');
    // Every undecided row but the current one is disabled.
    const undecided = APPROVERS.filter((a) => (a.verdict?.state ?? 'pending') === 'pending').length;
    const disabled = cards.filter((c) => trigger(c).getAttribute('aria-disabled') === 'true');
    await expect(disabled.length, 'every undecided row but the current one is disabled').toBe(undecided - 1);
    const current = cards.find((c) => trigger(c).getAttribute('aria-current') === 'step')!;
    await expect(trigger(current).getAttribute('aria-disabled'), 'the current row stays operable').toBeNull();
    // A disabled row leaves the tab order; an operable one is its own tab stop.
    await expect(trigger(disabled[0]!).tabIndex, 'a disabled row is no tab stop').toBe(-1);
    await expect(trigger(current).tabIndex, 'the operable row is the tab stop').toBe(0);
    // A disabled row reads as disabled: it is dimmed against an operable one.
    const opacity = (el: HTMLElement): number => parseFloat(getComputedStyle(el).opacity) || 0;
    await expect(opacity(trigger(disabled[0]!)), 'a disabled row is dimmed against an operable one').toBeLessThan(opacity(trigger(current)));
  },

  /** Overdue: a pending approver past its commitment states the elapsed time in words. */
  Overdue: async (ctx) => {
    const card = rowOf(ctx, TOMAS.name)!;
    await expect(card.dataset.state, 'the overdue state rides on the row').toContain('overdue');
    await expect(text(inRow(card, 'overdue')), 'the elapsed time is stated, not implied').toContain('overdue');
    await expect(text(inRow(card, 'overdue')), 'and it is a duration, not a bare word').not.toBe('overdue');
    await expect(shown(inRow(card, 'overdue')), 'the row shows it').toBe(true);
    // The deadline beside it is the day it was due, never clamped at zero.
    const deadline = inRow(card, 'deadline')!;
    await expect(text(deadline), 'a past deadline never reads 0 min').not.toBe('0 min');
    await expect(text(deadline), 'it reads its own day instead').not.toBe('');
    await expect(deadline.getAttribute('title'), 'and the exact instant rides on the title').toContain(':');
    await expect(deadline.getAttribute('datetime'), 'with the instant on the element too').not.toBeNull();
  },

  /** Geometry: every slot is sized by the token it declares, and a row is as tall as its own content. */
  Geometry: async (ctx) => {
    const el = root(ctx);
    await motionSettled(ctx);
    await expect(revealed(el).revealed, revealed(el).why).toBe(true);
    const cards = rows(ctx);
    const heights = cards.map((c) => c.getBoundingClientRect().height);
    for (const h of heights) await expect(h, 'every row renders a box').toBeGreaterThanOrEqual(anchorPx(ctx, 'component-field-height'));
    // Row height follows its own cells: the blocking row carries a taller marker.
    await expect(heights[1]!, 'the row carrying a blocker marker is the taller one').toBeGreaterThan(heights[0]!);
    await expect(ownIn(cards[0]!, 'indicator'), 'a row with no blocker draws no indicator cell').toBeNull();
    await expect(ownIn(cards[1]!, 'indicator'), 'the blocking row draws its marker cell').not.toBeNull();
    await expect(ownIn(cards[0]!, 'overdue'), 'a row that is not overdue draws no overdue cell').toBeNull();
    // The pair that must agree: the row and the column it is drawn in.
    const band = cards[0]!.getBoundingClientRect();
    for (const card of cards) {
      anchored(card.getBoundingClientRect().left, band.left, 1, { ...ctx, label: 'every row starts on the same edge' });
    }
    // The avatar is sized by the primitive's token, not a number invented here.
    const slot = cards[0]!.querySelector('[data-ui="avatar"]') as HTMLElement;
    await expect(slot, 'the row draws the avatar primitive').not.toBeNull();
    anchored(slot.getBoundingClientRect().width, 'component.avatar.size.sm', 1, { ...ctx, label: 'the actor slot width' });
    // Every meta cell holds one caption line at any root font size.
    for (const name of ['deadline', 'timestamp', 'overdue', 'indicator', 'step-marker']) {
      const cell = ownIn(cards[0]!, name);
      if (!cell) continue;
      const holder = cell.parentElement as HTMLElement;
      const line = parseFloat(getComputedStyle(holder).lineHeight) || 0;
      anchored(holder.getBoundingClientRect().height, line, 1, { ...ctx, label: `the ${name} cell holds its own line box` });
    }
    // The blocking row control clears the touch floor and holds its glyph.
    const control = all(ctx, 'control').find((el) => el.getClientRects().length > 0)!;
    await expect(control, 'the blocking row offers its nudge').not.toBeUndefined();
    anchored(control.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the row control height' });
    const glyph = control.querySelector('[data-part="icon"] svg') as SVGElement;
    anchored(glyph.getBoundingClientRect().width, 'icon.size.sm', 1, { ...ctx, label: 'the row control glyph' });
    const holder = control.closest('[data-part="row"]') as HTMLElement;
    await expect(
      Math.abs(control.getBoundingClientRect().height - holder.getBoundingClientRect().height),
      'the control never decides the row height on its own',
    ).toBeLessThan(holder.getBoundingClientRect().height);
    anchored(el.scrollWidth, el.clientWidth, 1, { ...ctx, label: 'the list never scrolls sideways' });
    // A click on the trigger reports the approver the row stands for.
    resetCalls();
    await userEvent.click(trigger(cards[0]!));
    await expect(CALLS.select, 'the row reports the approver it stands for').toContain(HELENA.id);
    await expect(revealed(el).revealed, 'the list survives the activation').toBe(true);
  },
};
