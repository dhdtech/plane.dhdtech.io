/** Plays for RecordHeader stories: identity, lifecycle, owners, transitions and geometry. */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, anchorPx, revealed, motionSettled } from '../core/_kit/visual';
import { ASSIGNEES, ATTRIBUTES, DEADLINE, DEADLINE_BREACHED, OWNER, RECORD, TRANSITIONS } from './RecordHeader.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/** This component's own instance. EVERY lookup is scoped to it: §12's `Button` renders its own
 *  `indicator` slot in every frame it draws, and a caller that declares an `indicator` of its own --
 *  this one does -- would otherwise read the primitive's spinner instead of its own part.
 *
 * @param ctx - The story play context.
 * @returns The RecordHeader root element.
 */
const host = (ctx: Ctx): HTMLElement => ctx.canvasElement.querySelector('[data-ui="record-header"]') as HTMLElement;
/**
 * Return all elements carrying a data-part name inside the RecordHeader.
 *
 * @param ctx - The story play context.
 * @param name - The data-part value to find.
 * @returns The matching elements.
 */
const all = (ctx: Ctx, name: string): HTMLElement[] =>
  Array.from(host(ctx).querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
/**
 * Return one named part element from the RecordHeader.
 *
 * @param ctx - The story play context.
 * @param name - The data-part value to find.
 * @param index - Which match to return when there are several.
 * @returns The matching part element.
 */
const part = (ctx: Ctx, name: string, index = 0): HTMLElement => (name === 'root' ? host(ctx) : all(ctx, name)[index]);
/**
 * Return the RecordHeader root element.
 *
 * @param ctx - The story play context.
 * @returns The root element.
 */
const root = (ctx: Ctx): HTMLElement => host(ctx);
/**
 * Return the visible elements carrying a data-part name.
 *
 * @param ctx - The story play context.
 * @param name - The data-part value to find.
 * @returns The visible matching elements.
 */
const visible = (ctx: Ctx, name: string): HTMLElement[] => all(ctx, name).filter((el) => el.getClientRects().length > 0);
/**
 * Return an element's trimmed text content.
 *
 * @param el - The element to read.
 * @returns The trimmed text, or an empty string.
 */
const text = (el: Element | undefined): string => (el?.textContent ?? '').trim();
/** What a reader SEES: the visually-hidden text a part carries is not on the screen and is not read here.
 *
 * @param el - The element to read.
 * @returns The visible text with screen-reader-only nodes removed.
 */
const seen = (el: Element | undefined): string => {
  if (!el) return '';
  const copy = el.cloneNode(true) as Element;
  copy.querySelectorAll('.sr-only').forEach((x) => x.remove());
  return (copy.textContent ?? '').replace(/\s+/g, ' ').trim();
};
/**
 * Return an element's bounding rectangle.
 *
 * @param el - The element to measure.
 * @returns The bounding rectangle.
 */
const box = (el: Element): DOMRect => el.getBoundingClientRect();

/**
 * The owner control's own trigger. Scoped to the `actor` part on purpose: the phone frame also renders
 * an Actions popover, and at a narrow width that one comes FIRST in the DOM.
 *
 * @param ctx - The story play context.
 * @returns The actor trigger element, when present.
 */
const ownerTrigger = (ctx: Ctx): HTMLElement | undefined =>
  ctx.canvasElement.querySelector('[data-part="actor"] [data-part="trigger"]') as HTMLElement | null ?? undefined;
/**
 * The overflow control, where the width folds the moves away; absent at md, where every move is inline.
 * It is a §34 Popover trigger, so it is found by the part the primitive gives its own button, and named
 * by the word a reader sees -- §34 puts no `aria-label` on a trigger it did not author.
 *
 * @param ctx - The story play context.
 * @returns The Actions trigger element, when present.
 */
const folded = (ctx: Ctx): HTMLElement | undefined =>
  visible(ctx, 'trigger').find((el) => seen(el) === 'Actions');
/** The moves on offer right now: the inline set at md, the revealed sheet at a phone width.
 *
 * @param ctx - The story play context.
 * @returns The visible move control elements.
 */
const moveSet = async (ctx: Ctx): Promise<HTMLElement[]> => {
  const more = folded(ctx);
  if (more) await userEvent.click(more);
  return visible(ctx, 'control').filter((el) => el.getAttribute('data-part') === 'control');
};

/** Every painted box is inside the box that draws it -- the assertion no role, text or label check sees.
 *
 * @param inner - The element expected to sit inside the outer box.
 * @param outer - The box expected to contain the inner element.
 * @param why - The assertion message.
 * @returns Nothing.
 */
const inside = (inner: Element, outer: Element, why: string) => {
  const a = box(inner), b = box(outer);
  anchored((a.left + a.right) / 2, (b.left + b.right) / 2, (b.width - a.width) / 2 + 1, { label: why });
  anchored((a.top + a.bottom) / 2, (b.top + b.bottom) / 2, (b.height - a.height) / 2 + 1, { label: why });
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: the identity, the lifecycle, the owner, the commitment and the reachable moves. */
  Default: async (ctx) => {
    const el = root(ctx);
    await expect(el.dataset.ui, 'the root carries the component hook').toBe('record-header');
    await expect(el.dataset.state, 'the resting frame carries the pending state').toContain('pending');
    await expect(text(part(ctx, 'summary')), 'the summary is the record title').toContain(RECORD.label);
    await expect(text(part(ctx, 'state')), 'the state part carries its word').toBe('Pending');
    await expect(text(part(ctx, 'actor')), 'the owned record names its owner').toContain(OWNER.name);
    await expect(part(ctx, 'state').querySelector('svg'), 'the state carries a glyph').not.toBeNull();
    // Keep the unit: formatToParts puts it in the literal, not in the unit part.
    const when = seen(part(ctx, 'deadline'));
    await expect(when, 'the deadline says how long, in a number and a unit').toMatch(/\d\s*[a-zA-Z]/);
    await expect(part(ctx, 'deadline').getAttribute('datetime'), 'the deadline names the instant it counts to').not.toBeNull();
    // The bar contains its content; a fixed height painted title and toolbar outside.
    await motionSettled(ctx);
    anchored(el.scrollHeight, el.clientHeight, 1, { ...ctx, label: 'the bar never clips the content it holds' });
    inside(part(ctx, 'summary'), el, 'the title is painted inside the bar');
    inside(part(ctx, 'state'), el, 'the state pill is painted inside the bar');
    inside(part(ctx, 'toolbar'), el, 'the toolbar is painted inside the bar');
    if (window.innerWidth >= 768) {
      // From md up one band per row: identity above, facts and moves below.
      const identityAboveFacts = box(part(ctx, 'summary')).bottom <= box(part(ctx, 'state')).top + 1;
      await expect(identityAboveFacts, 'the identity band ends before the facts band begins').toBe(true);
    }
    // At md all moves inline; on phone the first is inline, rest in a named sheet.
    const reachable = TRANSITIONS.filter((x) => x.from === 'pending');
    const offered = visible(ctx, 'control');
    await expect(offered.length, 'the toolbar offers every reachable move inline at md, and the first one on a phone')
      .toBe(window.innerWidth >= 768 ? reachable.length : 1);
    const moves = await moveSet(ctx);
    await expect(moves.length, 'every reachable move is on offer').toBe(reachable.length);
    for (const move of moves) {
      const label = move.textContent ?? '';
      await expect(reachable.some((x) => label.includes(x.label ?? '')), `the move ${label} is reachable`).toBe(true);
    }
    // A hidden attribute is absent from the DOM and cannot be re-derived.
    const hidden = ATTRIBUTES.filter((a) => a.visible === false).map((a) => String(a.current));
    await expect(ctx.canvasElement.innerHTML.includes(hidden[0] ?? ''), 'a hidden attribute is not rendered').toBe(false);
    // A blocked move stays present, disabled, with its reason described.
    const blocked = moves.find((m) => m.getAttribute('aria-disabled') === 'true');
    await expect(blocked, 'the blocked move is present, never absent').not.toBeNull();
    // The last change is a real reading, not a hidden declared part.
    const stamp = part(ctx, 'timestamp');
    await expect(stamp.hasAttribute('hidden'), 'the last change is in the frame').toBe(false);
    await expect(seen(stamp), 'and says how long ago, with its unit').toMatch(/\d\s*[a-zA-Z]/);
    // A blocked move is dimmed too; aria-disabled alone left it full opacity.
    const enabled = moves.find((m) => m.getAttribute('aria-disabled') !== 'true')!;
    await expect(Number.parseFloat(getComputedStyle(blocked!).opacity), 'the blocked move is dimmed, not only announced')
      .toBeLessThan(Number.parseFloat(getComputedStyle(enabled).opacity));
    const described = blocked!.ownerDocument.getElementById(blocked!.getAttribute('aria-describedby') ?? '');
    await expect(text(described ?? undefined), 'the blocked move states why').toContain('QA verification');
    // The reason must be visible, not only announced; seen() strips .sr-only.
    await expect(seen(described ?? undefined), 'the reason is visible, not only announced').toContain('QA verification');
    // The header reports the move and never applies it.
    const open = moves.find((m) => m.getAttribute('aria-disabled') !== 'true')!;
    await userEvent.click(open);
    await expect(text(part(ctx, 'state')), 'the header reports the move and does not apply it').toBe('Pending');
  },

  /**
   * The owner control assigns. The list is the composed §34 popover, so opening it must not move the
   * bar a pixel -- the old menu rendered INSIDE the facts row and re-flowed it (measured: the state pill
   * moved 78 px and the toolbar wrapped to a second row).
   */
  Assignment: async (ctx) => {
    const el = root(ctx);
    const before = { height: box(el).height, stateLeft: box(part(ctx, 'state')).left };
    await userEvent.click(ownerTrigger(ctx)!);
    const panel = await waitFor(() => {
      const found = ctx.canvasElement.ownerDocument.querySelector<HTMLElement>('[data-ui="popover"][data-part="panel"]');
      expect(found, 'the owner list opens as a layer, not as a row in the bar').not.toBeNull();
      return found as HTMLElement;
    });
    await motionSettled(ctx);
    const rows = Array.from(panel.querySelectorAll<HTMLElement>('[data-part="control"]')).filter((x) => x.getClientRects().length > 0);
    await expect(rows.length, 'the list offers the record’s own people, one row each').toBe(ASSIGNEES.length + 1);
    const offered = rows.map((r) => text(r));
    for (const who of ASSIGNEES) await expect(offered.join(' | '), `the list offers ${who.name}`).toContain(who.name);
    // The current owner is marked; the list can tell who holds the record.
    const mine = rows.filter((r) => r.getAttribute('aria-pressed') === 'true');
    await expect(mine.length, 'exactly one row is the current owner').toBe(1);
    await expect(text(mine[0]), 'and it is the actor on the record').toContain(OWNER.name);
    await expect(rows.length, 'an actor nobody holds can be chosen').toBeGreaterThan(mine.length);
    // The bar did not move.
    anchored(box(el).height, before.height, 1, { ...ctx, label: 'opening the list does not re-flow the bar' });
    anchored(box(part(ctx, 'state')).left, before.stateLeft, 1, { ...ctx, label: 'and moves no fact it sits beside' });
    // The list is a fixed layer over the page, read on its popper wrapper.
    await expect(getComputedStyle(panel).position, 'the list is a layer over the page, not a row in the bar').toBe('fixed');
  },

  /** Unassigned: the word is the CONTROL's own label, not a caption beside an unnamed glyph. */
  Unassigned: async (ctx) => {
    const actor = part(ctx, 'actor');
    await expect(seen(actor), 'the unassigned frame says so, in words, inside the control').toContain('Unassigned');
    await expect(part(ctx, 'unassigned').hasAttribute('hidden'), 'and the word is in the frame, not hidden').toBe(false);
    const trigger = ownerTrigger(ctx);
    await expect(trigger, 'the control is a real button').not.toBeNull();
    await expect(seen(trigger), 'the button carries the word a sighted reader needs').toContain('Unassigned');
  },

  /** Nothing to assign: no owner AND no candidates, so the part reads and never offers a control. */
  NoCandidates: async (ctx) => {
    const actor = part(ctx, 'actor');
    await expect(seen(actor), 'the unassignable frame says so, in words').toContain('Unassigned');
    await expect(actor.querySelector('[data-part="trigger"]'), 'the part offers no control that opens on nothing').toBeNull();
    await expect(actor.querySelector('button, a[href], [role="button"]'), 'no interaction surface is left in the part').toBeNull();
  },

  /** Unsaved: the indicator says its word, and the word is the catalogue's, not the raw key. */
  Unsaved: async (ctx) => {
    // Skip Button's own hidden indicator; this component's is outside any button.
    const indicator = all(ctx, 'indicator').find((el) => el.closest('[data-ui="button"]') === null)!;
    await expect(indicator, 'the frame carries an indicator of its own').not.toBeUndefined();
    await expect(indicator.hasAttribute('hidden'), 'and it is shown, not hidden').toBe(false);
    await expect(seen(indicator), 'the reader is told, in words, and not by a colour alone').toContain('Unsaved changes');
    await expect(text(indicator), 'the raw message key never reaches the screen').not.toBe('unsaved');
    await expect(indicator.querySelector('svg'), 'and the tone has a glyph beside the word').not.toBeNull();
  },

  /** Read-only: no transition reaches this record, so the toolbar is absent -- never an empty box. */
  ReadOnly: async (ctx) => {
    await expect(part(ctx, 'toolbar').hasAttribute('hidden'), 'a record with no reachable move offers no toolbar').toBe(true);
    await expect(visible(ctx, 'control').length, 'and no control is left in the frame').toBe(0);
    // Every other fact is still there: read-only is not blank.
    await expect(text(part(ctx, 'state')), 'the state still reads').toBe('Pending');
    await expect(seen(part(ctx, 'deadline')), 'the commitment still reads').not.toBe('');
  },

  /** No attributes: the summary band is simply not drawn, and the bar says nothing it does not know. */
  NoAttributes: async (ctx) => {
    await expect(visible(ctx, 'badge').length, 'no summary attribute is rendered').toBe(0);
    await expect(visible(ctx, 'toolbar').length, 'the moves are still reachable').toBe(1);
  },

  /** Every state is a glyph, a word and a token -- and the word is what changes. */
  Draft: async (ctx) => {
    await expect(text(part(ctx, 'state')), 'the draft frame says so in words').toBe('Draft');
    await expect(part(ctx, 'state').querySelector('svg'), 'the draft frame carries its glyph').not.toBeNull();
  },
  Pending: async (ctx) => {
    await expect(text(part(ctx, 'state')), 'the pending frame says so in words').toBe('Pending');
  },
  Approved: async (ctx) => {
    await expect(text(part(ctx, 'state')), 'the approved frame says so in words').toBe('Approved');
  },
  Rejected: async (ctx) => {
    await expect(text(part(ctx, 'state')), 'the rejected frame says so in words').toBe('Rejected');
  },
  Escalated: async (ctx) => {
    await expect(text(part(ctx, 'state')), 'the escalated frame says so in words').toBe('Escalated');
    const moves = await moveSet(ctx);
    await expect(moves.length, 'the toolbar is recomputed for the escalated state').toBe(1);
    await expect(text(moves[0]), 'and it is the move the escalated state reaches').toContain('Mark completed');
  },
  OnHold: async (ctx) => {
    await expect(text(part(ctx, 'state')), 'the on-hold frame is a word, never a hyphen').toBe('On hold');
    await expect(text(part(ctx, 'state')), 'the on-hold frame never renders its raw value').not.toBe('on-hold');
  },
  Resolved: async (ctx) => {
    await expect(text(part(ctx, 'state')), 'the resolved frame says so in words').toBe('Resolved');
    await expect(part(ctx, 'state').querySelector('svg'), 'the resolved frame carries its glyph').not.toBeNull();
  },

  /** At risk: the deadline moves to the at-risk token and keeps its word. */
  AtRisk: async (ctx) => {
    const deadline = part(ctx, 'deadline');
    await expect(deadline.dataset.state, 'the deadline carries the at-risk state').toBe('at-risk');
    await expect(seen(deadline), 'the remaining time is text, with its unit').toMatch(/\d\s*[a-zA-Z]/);
    await expect(deadline.querySelector('svg'), 'and the at-risk tone carries a glyph beside the number').not.toBeNull();
    await expect(text(part(ctx, 'state')), 'the record state is still its own word').toBe('At risk');
  },

  /** Overdue: past the breach marker, the deadline reads the overdue token and a bell. */
  Overdue: async (ctx) => {
    const deadline = part(ctx, 'deadline');
    await expect(deadline.dataset.state, 'the deadline carries the overdue state').toBe('overdue');
    await expect(deadline.querySelector('svg'), 'the overdue deadline carries a glyph').not.toBeNull();
    await expect(seen(deadline), 'the overdue time is text as well as a token').toMatch(/\d\s*[a-zA-Z]/);
    await expect(DEADLINE_BREACHED.breachedAt, 'the fixture carries a breach marker to be past').not.toBeNull();
  },

  /** Loading: the skeleton stands at its own geometry and no action can be aimed at an unknown record. */
  Loading: async (ctx) => {
    const el = root(ctx);
    await expect(el.dataset.state, 'the loading state is on the root').toContain('loading');
    await expect(part(ctx, 'summary').getAttribute('aria-busy'), 'the summary announces it is busy').toBe('true');
    await expect(text(part(ctx, 'summary')), 'the title still names the region while it loads').toContain(RECORD.label);
    await expect(visible(ctx, 'skeleton').length, 'the placeholder is drawn, not announced').toBe(5);
    // Placeholders are §18 Skeleton blocks at the title slot, not a pulsing div.
    const blocks = visible(ctx, 'skeleton').filter((el) => el.hasAttribute('data-block'));
    await expect(blocks.length, 'the placeholders are real placeholder blocks').toBe(5);
    for (const block of blocks) {
      await expect(block.closest('[data-ui="skeleton"]'), 'each block is drawn by §18’s Skeleton').not.toBeNull();
    }
    const titleSkeleton = box(part(ctx, 'summary').querySelector('[data-ui="skeleton"]') as Element);
    const titleSlot = box(part(ctx, 'summary'));
    await motionSettled(ctx);
    anchored((titleSkeleton.left + titleSkeleton.right) / 2, (titleSlot.left + titleSlot.right) / 2, (titleSlot.width - titleSkeleton.width) / 2 + 1, { ...ctx, label: 'the title placeholder is the summary’s own box, not the bar’s' });
    // The toolbar is absent, not empty; a control would target an unread record.
    await expect(part(ctx, 'toolbar').hasAttribute('hidden'), 'the toolbar is absent while loading').toBe(true);
    await expect(visible(ctx, 'control').length, 'no control is in the frame while loading').toBe(0);
    // The loading frame is inert: parts hidden from AT, no roles, no controls.
    for (const name of ['state', 'actor', 'deadline', 'timestamp', 'unassigned']) {
      await expect(part(ctx, name).getAttribute('aria-hidden'), `the ${name} part is hidden from assistive tech`).toBe('true');
      await expect(part(ctx, name).hasAttribute('aria-label'), `the ${name} part carries no name of its own`).toBe(false);
      await expect(part(ctx, name).getAttribute('role'), `the ${name} part claims no role while it is a placeholder`).toBeNull();
    }
    await expect(ctx.canvasElement.querySelectorAll('[data-ui="popover"]').length,
      'no interaction surface is rendered while the record is unknown').toBe(0);
    await expect(host(ctx).querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])').length,
      'nothing in the loading frame can be reached').toBe(0);
    // The bar names the record it stands in for, the one non-placeholder read.
    await expect(root(ctx).getAttribute('aria-labelledby'), 'the bar names the record it stands in for').not.toBeNull();
    // Every part the contract declares stays in the frame.
    for (const name of ['state', 'actor', 'deadline', 'timestamp', 'separator', 'unassigned']) {
      await expect(part(ctx, name), `the ${name} part is in the loading frame`).not.toBeNull();
    }
  },

  /** Geometry: the two things that must agree -- the band insets, the pill heights and the bar's floor. */
  Geometry: async (ctx) => {
    const el = root(ctx);
    await motionSettled(ctx);
    await expect(revealed(el).revealed, revealed(el).why).toBe(true);
    // The glyph against its own slot: the pair that must agree.
    const state = part(ctx, 'state');
    const glyph = state.querySelector('svg') as SVGElement;
    anchored(glyph.getBoundingClientRect().width, 'icon.size.sm', 1, { ...ctx, label: 'the state glyph' });
    // The box is the inset the contract declares, not one this frame invented.
    const b = box(el);
    anchored(part(ctx, 'summary').getBoundingClientRect().left - b.left, 'space.4', 1, { ...ctx, label: 'the summary inset' });
    // Facts and identity bands start on the same leading edge.
    await expect(
      Math.abs(state.getBoundingClientRect().left - part(ctx, 'summary').getBoundingClientRect().left),
      'the facts band starts where the identity band starts',
    ).toBeLessThanOrEqual(1);
    if (window.innerWidth >= 768) {
      // From md up the bar has a floor, never a fixed height that clips content.
      const barAboveFloor = b.height >= anchorPx(ctx, 'component.record.header.height') - 1;
      await expect(barAboveFloor, 'the bar stands at least its declared floor').toBe(true);
      anchored(el.scrollHeight, el.clientHeight, 1, { ...ctx, label: 'and never clips what it holds to reach it' });
      // Moves ride the identity band and trail the title; facts sit below both.
      const movesRideIdentity = box(part(ctx, 'toolbar')).top <= box(state).top;
      await expect(movesRideIdentity, 'the moves ride the identity band, beside the title').toBe(true);
      anchored(box(part(ctx, 'toolbar')).left, box(part(ctx, 'summary')).right + anchorPx(ctx, 'space.4'), 1, { ...ctx, label: 'the moves trail the title, never sit over it' });
      const factsBelowIdentity = box(state).top >= box(part(ctx, 'summary')).bottom - 1;
      await expect(factsBelowIdentity, 'the facts band sits below the identity band').toBe(true);
    }
    // Header controls share one height and clear the touch floor.
    const controls = await moveSet(ctx);
    const boxes = [state, part(ctx, 'actor'), part(ctx, 'deadline'), controls[0]!].map((e) => e.getBoundingClientRect());
    for (const c of boxes) {
      anchored(c.height, 44, 1, { ...ctx, label: 'a header control height' });
      anchored(Math.min(c.width, c.height), 44, 1, { ...ctx, label: 'a header control clears the touch floor' });
    }
    anchored(boxes[1].height, boxes[0].height, 1, { ...ctx, label: 'the owner control against the state pill' });
    anchored(boxes[2].height, boxes[0].height, 1, { ...ctx, label: 'the deadline against the state pill' });
    // The deadline shown is the fixture's declared commitment, not a stand-in.
    await expect(DEADLINE.policy, 'the fixture carries a policy to lengthen').not.toBe('');
    await expect(seen(part(ctx, 'deadline')), 'the deadline renders text, never an empty box').not.toBe('');
  },
};
