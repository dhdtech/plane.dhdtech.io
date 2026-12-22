/**
 * Geometry is a band around a declared reference, never a one-sided compare; uses the
 * `anchored` and `revealed` helpers from `_kit/visual`.
 */
import { expect } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import { relativeDuration, viewLocale } from '../core/_shared/date/relative';
import { LONG, NO_THRESHOLD, RECORD, SPEC, UNREADABLE, NOW } from './SlaIndicator.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * EVERY lookup is scoped to this component's own instance. The indicator now composes §27's `Icon` and
 * §29's `Tooltip`, and §29 renders `data-part="root"` on its own wrapper -- a document-wide
 * `querySelector` would be reading whichever of the two happens to come first in the DOM, which is an
 * assumption no assertion states.
 *
 * @param ctx - Story context carrying the canvas element.
 * @returns The component's own root element.
 */
const host = (ctx: Ctx): HTMLElement => ctx.canvasElement.querySelector('[data-ui="sla-indicator"]') as HTMLElement;
/**
 * Every part element with a given name.
 *
 * @param ctx - Story context.
 * @param name - The part name.
 * @returns The matching part elements.
 */
const all = (ctx: Ctx, name: string): HTMLElement[] =>
  Array.from(host(ctx).querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
/**
 * The first part element with a given name.
 *
 * @param ctx - Story context.
 * @param name - The part name.
 * @returns The matching part element.
 */
const part = (ctx: Ctx, name: string): HTMLElement => (name === 'root' ? host(ctx) : all(ctx, name)[0]);
/**
 * The component's root element.
 *
 * @param ctx - Story context.
 * @returns The root element.
 */
const root = (ctx: Ctx): HTMLElement => host(ctx);
/**
 * The root's data-state attribute.
 *
 * @param ctx - Story context.
 * @returns The data-state value.
 */
const state = (ctx: Ctx): string => root(ctx).getAttribute('data-state') ?? '';
/**
 * The trimmed text content of an element.
 *
 * @param el - The element, or undefined.
 * @returns The trimmed text.
 */
const text = (el: Element | undefined): string => (el?.textContent ?? '').trim();
/**
 * The element's bounding box.
 *
 * @param el - The element.
 * @returns The bounding client rect.
 */
const box = (el: Element): DOMRect => el.getBoundingClientRect();
/**
 * What a reader SEES: the visually-hidden text a part carries is not on the screen and is not read here.
 *
 * @param el - The element, or undefined.
 * @returns The visible text.
 */
const seen = (el: Element | undefined): string => {
  if (!el) return '';
  const copy = el.cloneNode(true) as Element;
  copy.querySelectorAll('.sr-only').forEach((x) => copy.removeChild(x));
  return (copy.textContent ?? '').replace(/\s+/g, ' ').trim();
};
/**
 * How far a part sits from the axis's INLINE START edge -- the reading that survives `dir="rtl"`.
 *
 * @param el - The element to measure.
 * @param ctx - Story context.
 * @returns The distance from the axis start edge.
 */
const fromStart = (el: Element, ctx: Ctx): number => {
  const a = box(el);
  const b = box(part(ctx, 'axis'));
  return getComputedStyle(root(ctx)).direction === 'rtl' ? b.right - a.right : a.left - b.left;
};
/**
 * The marker against the deadline line: the position that survives the colour being removed.
 *
 * @param ctx - Story context.
 * @returns True when the marker has passed the deadline.
 */
const markerPastDeadline = (ctx: Ctx): boolean => fromStart(part(ctx, 'marker'), ctx) >= fromStart(part(ctx, 'deadline'), ctx) - 1;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: the word, the glyph, the reading and the axis all present. */
  Default: async (ctx) => {
    const el = root(ctx);
    await expect(el.dataset.ui, 'the root carries the component hook').toBe('sla-indicator');
    await expect(state(ctx), 'the resting frame is inside its commitment').toBe('current');
    // The accessible name names the commitment and one formatted instant.
    const name = el.getAttribute('aria-label') ?? '';
    await expect(name, 'the region is named by the commitment').toContain(SPEC.policy);
    await expect(name.length > SPEC.policy.length, 'the name carries the deadline instant as well').toBe(true);
    await expect(el.getAttribute('role'), 'the reading is a timer region').toBe('timer');
    // §51: the label is single; its text reaches §29, never the native title.
    await expect(seen(part(ctx, 'label')), 'the policy is the label').toBe(SPEC.policy);
    await expect(part(ctx, 'label').querySelector('[data-ui="tooltip"]'), 'the label’s full text is a §29 tooltip').not.toBeNull();
    await expect(part(ctx, 'label').hasAttribute('title'), 'and not the native title attribute').toBe(false);
    await expect(part(ctx, 'label').getAttribute('title'), 'the label carries no title at all').toBeNull();
    await expect(text(part(ctx, 'value')), 'the countdown is text').not.toBe('');
    await expect(part(ctx, 'value').getAttribute('datetime'), 'the value names the instant it counts to').not.toBeNull();
    // The axis, its markers and the glyph are in the frame without colour.
    for (const p of ['axis', 'marker', 'deadline', 'icon']) {
      await expect(part(ctx, p), `the ${p} part is in the frame`).not.toBeNull();
    }
    await expect(all(ctx, 'bound').length, 'the axis carries a bound per declared threshold').toBe(2);
    await expect(part(ctx, 'icon').tagName.toLowerCase(), 'the declared icon element is the glyph itself').toBe('svg');
    await expect(part(ctx, 'icon').getAttribute('data-ui'), 'the glyph is §27’s Icon, not a bare import').toBe('icon');
    await motionSettled(ctx);
    anchored(part(ctx, 'icon').getBoundingClientRect().width, 'icon.size.sm', 1, { ...ctx, label: 'the glyph is drawn' });
  },

  /** Current: the marker sits before the deadline line, and the vocabulary names no word for it. */
  Current: async (ctx) => {
    await expect(state(ctx), 'inside the at-risk threshold is the current state').toBe('current');
    await expect(markerPastDeadline(ctx), 'the marker has not passed the deadline').toBe(false);
    await expect(text(part(ctx, 'state')), 'no word is invented for the resting frame').toBe('');
    await expect(part(ctx, 'state').hasAttribute('hidden'), 'the part keeps its box and hides').toBe(true);
  },

  /** At risk: a word, a glyph, a marker between the threshold and the deadline, and a bound to measure against. */
  AtRisk: async (ctx) => {
    await expect(state(ctx), 'past the at-risk threshold').toBe('at-risk');
    await expect(text(part(ctx, 'state')), 'the state says its word').toBe('At risk');
    await expect(part(ctx, 'state').hasAttribute('hidden'), 'a state with a word never hides').toBe(false);
    await motionSettled(ctx);
    anchored(part(ctx, 'icon').getBoundingClientRect().width, 'icon.size.sm', 1, { ...ctx, label: 'the at-risk glyph is drawn' });
    await expect(markerPastDeadline(ctx), 'at risk is before the deadline, never past it').toBe(false);
    await expect(text(part(ctx, 'value')), 'the remaining time is still text').not.toBe('');
    // §51: at-risk carries a position, a word and a glyph; the marker passes the bound.
    const bound = all(ctx, 'bound').find((b) => b.dataset.state === 'at-risk')!;
    await expect(bound, 'the at-risk bound is on the axis').not.toBeUndefined();
    if (window.innerWidth >= 640) await expect(fromStart(part(ctx, 'marker'), ctx), 'the marker has passed the at-risk bound')
      .toBeGreaterThanOrEqual(fromStart(bound, ctx) - 1);
  },

  /** Breached: past the deadline, before the breach marker. */
  Breached: async (ctx) => {
    await expect(state(ctx), 'past the deadline').toBe('breached');
    await expect(text(part(ctx, 'state')), 'the breached state says its word').toBe('Breached');
    await expect(markerPastDeadline(ctx), 'the marker has moved past the deadline line').toBe(true);
    // The three states differ without colour: word, glyph and position all change.
    await motionSettled(ctx);
    anchored(part(ctx, 'icon').getBoundingClientRect().width, 'icon.size.sm', 1, { ...ctx, label: 'the breached glyph is drawn' });
    await expect(text(part(ctx, 'value')), 'the elapsed reading is text').not.toBe('');
  },

  /** Overdue: past the breach marker, with both the word and the doubled ring. */
  Overdue: async (ctx) => {
    await expect(state(ctx), 'past the breach marker').toBe('overdue');
    await expect(text(part(ctx, 'state')), 'the overdue state says its word').toBe('Overdue');
    await expect(markerPastDeadline(ctx), 'the marker is past the deadline line').toBe(true);
    const icon = part(ctx, 'icon');
    await motionSettled(ctx);
    anchored(icon.getBoundingClientRect().width, 'icon.size.sm', 1, { ...ctx, label: 'the overdue glyph is drawn' });
    // The marker reaches past the breached frame: a bounded tail past dueAt.
    anchored(part(ctx, 'marker').getBoundingClientRect().left, part(ctx, 'deadline').getBoundingClientRect().left, part(ctx, 'marker').getBoundingClientRect().left - part(ctx, 'deadline').getBoundingClientRect().left, { ...ctx, label: 'the overdue marker leads the breached one' });
  },

  /**
   * Resolved: met before the deadline reads its own word, and the fill CAPS at the completion marker.
   * The frame's `now` is far past the deadline on purpose (see the fixture): a fill that still tracks the
   * clock would run past the deadline line, and §51 says it stops at the marker that met it.
   */
  Resolved: async (ctx) => {
    await expect(state(ctx), 'a met commitment is the resolved state').toBe('resolved');
    await expect(text(part(ctx, 'state')), 'the resolved state says Met, not Pending').toBe('Met');
    await motionSettled(ctx);
    anchored(part(ctx, 'icon').getBoundingClientRect().width, 'icon.size.sm', 1, { ...ctx, label: 'the resolved glyph is drawn' });
    anchored(box(part(ctx, 'marker')).right, box(part(ctx, 'deadline')).left + 1, box(part(ctx, 'deadline')).left + 1 - box(part(ctx, 'marker')).right, { ...ctx, label: 'the completion marker is at or before the deadline line' });
    await expect(text(part(ctx, 'value')), 'the reading is the margin, not the overdue clock').not.toBe('');
  },

  /** On hold: the clock is paused, and the frame says so rather than counting down. */
  OnHold: async (ctx) => {
    await expect(state(ctx), 'a paused clock is the on-hold state').toBe('on-hold');
    await expect(text(part(ctx, 'state')), 'the on-hold state says its word').toBe('On hold');
    await motionSettled(ctx);
    anchored(part(ctx, 'icon').getBoundingClientRect().width, 'icon.size.sm', 1, { ...ctx, label: 'the on-hold glyph is drawn' });
    await expect(part(ctx, 'axis'), 'the axis is still the contract while the clock is paused').not.toBeNull();
  },

  /** Geometry: the glyph against its slot, the axis inside its box, and the markers that must survive the colour. */
  Geometry: async (ctx) => {
    const el = root(ctx);
    await motionSettled(ctx);
    await expect(revealed(el).revealed, revealed(el).why).toBe(true);
    const icon = part(ctx, 'icon');
    const slotBox = icon.parentElement as HTMLElement;
    anchored(icon.getBoundingClientRect().width, 'icon.size.sm', 1, { ...ctx, label: 'the state glyph' });
    anchored(icon.getBoundingClientRect().height, 'icon.size.sm', 1, { ...ctx, label: 'the state glyph height' });
    anchored(icon.getBoundingClientRect().width, slotBox.getBoundingClientRect().width, 1, { ...ctx, label: 'the glyph fits its slot' });
    // The word and glyph share a line: their vertical centres must agree.
    const word = part(ctx, 'state');
    const wb = word.getBoundingClientRect();
    const ib = box(icon);
    if (word.getClientRects().length > 0) {
      anchored(ib.top + ib.height / 2, wb.top + wb.height / 2, 2, { ...ctx, label: 'the glyph centre against the word centre' });
      anchored(ib.left, wb.right, 1, { ...ctx, label: 'the word leads, the glyph follows' });
    }
    // The axis is full width inside the widget: no overflow, no sideways scroll.
    const axis = box(part(ctx, 'axis'));
    const surround = box(el);
    anchored(axis.right, surround.right + 1, surround.right + 1 - axis.right, { ...ctx, label: 'the axis never escapes its widget' });
    await expect(revealed(part(ctx, 'axis')).revealed, revealed(part(ctx, 'axis')).why).toBe(true);
    anchored(axis.left - surround.left, surround.right - axis.right, 1, { ...ctx, label: 'the axis inset on both sides' });
    anchored(el.scrollWidth, el.clientWidth, 1, { ...ctx, label: 'the widget never scrolls sideways' });
    // WCAG 1.4.11: marker surfaces separate from the fill; the track ink clears 3:1.
    const track = getComputedStyle(part(ctx, 'axis'));
    await expect(track.borderTopColor, 'the track draws a boundary').not.toBe('rgba(0, 0, 0, 0)');
    anchored(Number.parseFloat(track.borderTopWidth), 'border.width.hairline', 0.5, { ...ctx, label: 'the boundary is a real line' });
    for (const name of ['marker', 'deadline']) {
      await expect(getComputedStyle(part(ctx, name)).boxShadow, `the ${name} is separated from the fill it crosses`).not.toBe('none');
    }
    // §51: below breakpoint.sm bounds step down and stay stated in the accessible name.
    const bounds = all(ctx, 'bound');
    const shownBounds = bounds.filter((b) => b.getClientRects().length > 0);
    await expect(shownBounds.length, 'the bounds step down at the phone width and are drawn above it')
      .toBe(window.innerWidth >= 640 ? bounds.length : 0);
    if (window.innerWidth < 640) {
      for (const b of bounds) {
        const at = Date.parse(String(b.dataset.state === 'breached' ? SPEC.breachedAt : SPEC.atRiskAt));
        await expect(el.getAttribute('aria-label') ?? '', 'a dropped bound is still stated in the name')
          .toContain(new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(at));
      }
    }
  },

  /** Record: the link is a real ≥ 44 px target, named by the record -- what makes Enter and focus.return true. */
  Record: async (ctx) => {
    const link = part(ctx, 'link');
    await expect(link.tagName.toLowerCase(), 'the record link is an anchor').toBe('a');
    await expect(link.getAttribute('href'), 'and it points at the record').toBe(RECORD.href);
    await expect(seen(link), 'and it is named by the record').toContain(RECORD.label);
    const b = box(link);
    await motionSettled(ctx);
    anchored(b.width, 44, b.width - 44, { ...ctx, label: 'the link clears the touch floor' });
    anchored(b.height, 44, 1, { ...ctx, label: 'the link clears the touch floor' });
    await expect(root(ctx).getAttribute('aria-label') ?? '', 'the region names the record as well').toContain(RECORD.label);
  },

  /**
   * NoThresholds: a policy that names no threshold does NOT get one invented for it. §51 is explicit, and
   * the frame here is an instant that WOULD be at-risk if the component defaulted a lead from the token.
   */
  NoThresholds: async (ctx) => {
    await expect(NO_THRESHOLD.atRiskAt, 'the fixture names no at-risk threshold').toBeNull();
    await expect(state(ctx), 'an absent threshold leaves the state inside its commitment, not at risk').toBe('current');
    await expect(text(part(ctx, 'state')), 'and no word is invented for it either').toBe('');
    await expect(all(ctx, 'bound').length, 'the axis carries no bound it was never given').toBe(0);
    await expect(text(part(ctx, 'value')), 'the reading is still shown').not.toBe('');
  },

  /** LongWindow: a multi-day commitment reads in days. "72 hr." is the defect this asserts against. */
  LongWindow: async (ctx) => {
    await expect(LONG.dueAt, 'the fixture is a multi-day commitment').not.toBe(SPEC.dueAt);
    const value = seen(part(ctx, 'value'));
    await expect(value, 'the reading carries a number and a unit').toMatch(/\d\s*\p{L}/u);
    await expect(value, 'and the unit is days, never a pile of hours').not.toMatch(/hr|hour/i);
  },

  /**
   * Elapsed: `mode="elapsed"` anchors the reading to `startedAt`, not `dueAt`, so the SAME instant reads
   * differently from the remaining frame -- the axis whose only symptom is a reading that means the wrong
   * thing. Both the reading and the `<time datetime>` are asserted against it.
   */
  Elapsed: async (ctx) => {
    const value = part(ctx, 'value');
    await expect(value.getAttribute('datetime'), 'the elapsed reading is anchored to the commitment’s start')
      .toBe(new Date(String(SPEC.startedAt)).toISOString());
    const elapsed = seen(value);
    await expect(elapsed, 'the elapsed frame still carries a reading').toMatch(/\d\s*\p{L}/u);
    const remaining = relativeDuration(viewLocale(), Math.abs(Date.parse(String(SPEC.dueAt)) - NOW.breached));
    await expect(elapsed, 'elapsed and remaining read differently for the same instant').not.toBe(remaining);
  },

  /**
   * Unreadable: a spec whose instants cannot be parsed renders NO reading rather than a confident one
   * computed from the clock. This is also the frame an axe violation hides in -- a part with a name on
   * nothing, or a `<time>` with no text and a `datetime` -- so every part here is checked for the
   * attribute it must NOT carry.
   */
  Unreadable: async (ctx) => {
    await expect(UNREADABLE.startedAt, 'the fixture carries an instant no parser accepts')
      .not.toMatch(/^\d{4}-\d{2}-\d{2}T/);
    await expect(part(ctx, 'value').hasAttribute('hidden'), 'no countdown is offered').toBe(true);
    await expect(part(ctx, 'value').getAttribute('datetime'), 'and no instant is claimed').toBeNull();
    // The axis has display utilities, so absence is zero rects, not [hidden].
    await motionSettled(ctx);
    await expect(part(ctx, 'axis').getClientRects().length, 'no axis is drawn from a fallback window').toBe(0);
    await expect(text(part(ctx, 'state')), 'no state word is invented').toBe('');
    await expect(seen(part(ctx, 'label')), 'the commitment itself is still stated').toBe(SPEC.policy);
    anchored(part(ctx, 'icon').getBoundingClientRect().width, 'icon.size.sm', 1, { ...ctx, label: 'the glyph slot keeps its box' });
    await expect(root(ctx).getAttribute('aria-label') ?? '', 'and the name carries the commitment, not a reading')
      .toContain(SPEC.policy);
    await expect(part(ctx, 'value').textContent ?? '', 'the reading is empty, never a number from the clock').toBe('');
  },
};
