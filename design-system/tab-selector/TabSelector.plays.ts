/** Play functions for the TabSelector component stories. */
// Geometry is a band around a declared reference, never a one-sided compare.
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, ownPart, revealed, motionSettled } from '../core/_kit/visual';

/**
 * The hover state is a real pointer state, not a dispatched event: it needs the CDP-backed locator,
 *  which moves the mouse, or `:hover` never matches in headless chromium. Reached LAZILY -- a module-scope
 *  `import` of the vitest browser context makes Storybook refuse the whole story, so no assertion in the
 *  file ever runs (rule 6).
 *
 * @param el - Element to hover or unhover.
 * @param leave - True to unhover instead of hover.
 * @returns Completion promise.
 */
async function realHover(el: Element, leave = false): Promise<void> {
  if (!(globalThis as { __vitest_browser__?: unknown }).__vitest_browser__) return;
  try {
    const mod = (await import('vitest/browser')) as unknown as {
      page: { elementLocator(node: Element): { hover(o?: { force?: boolean }): Promise<void>; unhover(): Promise<void> } };
    };
    const loc = mod.page.elementLocator(el);
    if (leave) await loc.unhover();
    else await loc.hover({ force: true });
  } catch { /* off the browser mode there is no pointer to drive */ }
}

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Collect every part element by name in the canvas.
 *
 * @param ctx - Story play context.
 * @param name - The data-part name.
 * @returns Matching elements.
 */
const parts = (ctx: Ctx, name: string): HTMLElement[] =>
  Array.from(ctx.canvasElement.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
/**
 * Return the first part element by name.
 *
 * @param ctx - Story play context.
 * @param name - The data-part name.
 * @returns The first matching element.
 */
const part = (ctx: Ctx, name: string): HTMLElement => parts(ctx, name)[0];
/**
 * Resolve an element id within the canvas document.
 *
 * @param ctx - Story play context.
 * @param id - Element id or null.
 * @returns The matching element or null.
 */
const idOf = (ctx: Ctx, id: string | null): Element | null =>
  id ? ctx.canvasElement.ownerDocument.getElementById(id) : null;
/**
 * Return an element's data-state value.
 *
 * @param el - Element to read.
 * @returns The state string or empty string.
 */
const stateOf = (el: HTMLElement) => el.getAttribute('data-state') ?? '';
/**
 * Return the canvas window.
 *
 * @param ctx - Story play context.
 * @returns The canvas window object.
 */
const view = (ctx: Ctx) => ctx.canvasElement.ownerDocument.defaultView!;
/**
 * Read a computed CSS property from an element.
 *
 * @param ctx - Story play context.
 * @param el - Element to inspect.
 * @param prop - CSS property name.
 * @returns The computed property value.
 */
const look = (ctx: Ctx, el: HTMLElement, prop: string) => view(ctx).getComputedStyle(el).getPropertyValue(prop);

/**
 * The scroll form keeps the tablist and every trigger, but drops the sliding indicator and lets the
 * strip scroll horizontally; the selected tab stays scrolled into view.
 *
 * @param ctx - Story play context.
 * @returns Completion promise.
 */
const scrollPath = async (ctx: Ctx) => {
  const root = part(ctx, 'root');
  const triggers = parts(ctx, 'trigger');
  await expect(root.getAttribute('data-form'), 'the narrow frame is the scroll form').toBe('scroll');
  await expect(root.getAttribute('role'), 'the scroll form stays the tablist').toBe('tablist');
  await expect(triggers.length, 'every tab stays rendered in the scroll form').toBe(4);
  await expect(triggers.every((t) => !t.hidden), 'no tab is hidden in the scroll form').toBe(true);
  await expect(ctx.canvasElement.querySelector('[data-part="narrow-select"]'), 'the narrow-select is gone').toBeNull();
  await expect(ctx.canvasElement.querySelector('[data-part="narrow-option"]'), 'the narrow-option is gone').toBeNull();
  const indicator = ownPart(ctx.canvasElement, 'indicator', 'tab-selector')!;
  await expect(indicator.hasAttribute('hidden'), 'the sliding indicator is off in the scroll form').toBe(true);
  const selected = triggers.filter((t) => t.getAttribute('aria-selected') === 'true')[0];
  const resting = triggers.filter((t) => t !== selected)[0];
  const cue = (el: HTMLElement) => {
    const cs = view(ctx).getComputedStyle(el);
    return `${cs.fontWeight}|${cs.borderBottomWidth}|${cs.backgroundColor}`;
  };
  await expect(cue(selected), 'the current tab carries a static cue a resting tab does not').not.toBe(cue(resting));
  await expect(look(ctx, root, 'overflow-x'), 'the strip scrolls horizontally').toBe('auto');
  await expect(look(ctx, root, 'flex-wrap'), 'the strip stays on one row').toBe('nowrap');
  await expect(look(ctx, root, 'overscroll-behavior-inline'), 'the scroll does not chain inline').toBe('contain');
  await expect(look(ctx, root, 'scroll-snap-type'), 'the strip snaps by proximity').toContain('proximity');
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: a tablist, one selected tab, and each tab wired to the panel it owns. */
  Default: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root, 'the root is in the frame').not.toBeNull();
    await expect(root.getAttribute('data-ui'), 'the root carries the component hook').toBe('tab-selector');
    const form = root.getAttribute('data-form');
    if (form === 'scroll') await scrollPath(ctx);
    await expect(root.getAttribute('role'), 'the root is the tablist in every form').toBe('tablist');
    await expect(root.getAttribute('aria-label'), 'the tablist is named by its purpose').toBe('Section');
    await expect(root.getAttribute('aria-orientation'), 'the strip runs horizontally').toBe('horizontal');
    const triggers = parts(ctx, 'trigger');
    await expect(triggers.length, 'one trigger per declared item').toBe(4);
    await expect(triggers.filter((t) => t.getAttribute('aria-selected') === 'true').length, 'exactly one tab is selected').toBe(1);
    await motionSettled(ctx);
    for (const trigger of triggers) {
      await expect(trigger.tagName.toLowerCase(), 'the declared trigger element is a button').toBe('button');
      const panel = idOf(ctx, trigger.getAttribute('aria-controls'));
      await expect(panel, 'aria-controls resolves to the panel it names').not.toBeNull();
      await expect(panel!.getAttribute('aria-labelledby'), 'the panel is named by its own tab').toBe(trigger.id);
      // Touch floor is a minimum; the row grows with its label.
      anchored(trigger.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the trigger clears the touch floor' });
    }
    // The panel renders the item's content -- never the item object.
    await expect(part(ctx, 'panel').textContent, 'the selected panel renders its content').toContain('Work items in Cycle 12');
    // Arrow moves, activates and lands DOM focus on the chosen tab.
    const doc = ctx.canvasElement.ownerDocument;
    triggers[0].focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(triggers[1].getAttribute('aria-selected'), 'ArrowRight activates the next tab').toBe('true');
    await expect(triggers[1].getAttribute('tabindex'), 'the roving tabindex follows the selection').toBe('0');
    await expect(triggers[0].getAttribute('tabindex'), 'the previous tab leaves the tab order').toBe('-1');
    await expect(doc.activeElement, 'ArrowRight moves DOM focus with the selection').toBe(triggers[1]);
    await userEvent.keyboard('{End}');
    await expect(triggers[3].getAttribute('aria-selected'), 'End moves to the last tab').toBe('true');
    await expect(doc.activeElement, 'End moves DOM focus to the last tab').toBe(triggers[3]);
    if (form === 'scroll') {
      await waitFor(() => {
        const rb = root.getBoundingClientRect();
        const tb = triggers[3].getBoundingClientRect();
        const visible = Math.min(tb.right, rb.right) - Math.max(tb.left, rb.left);
        anchored(visible, tb.width, 1, { ...ctx, label: 'End scrolls the selected tab into view' });
      });
    }
    await userEvent.keyboard('{Home}');
    await expect(triggers[0].getAttribute('aria-selected'), 'Home moves to the first tab').toBe('true');
    await expect(doc.activeElement, 'Home moves DOM focus to the first tab').toBe(triggers[0]);
    // Hover reads the hover-surface token, a visible change not a faint step.
    triggers[0].blur();
    const restingBg = look(ctx, triggers[2], 'background-color');
    // force: hover triggers a translate transition; skip Playwright stability check.
    await realHover(triggers[2]);
    await waitFor(() => {
      expect(look(ctx, triggers[2], 'background-color'), `hover changes the background (rest ${restingBg})`).not.toBe(restingBg);
    });
  },

  /** `value` decides the selection, and only that trigger carries tabindex=0. */
  Selected: async (ctx) => {
    const root = part(ctx, 'root');
    const triggers = parts(ctx, 'trigger');
    const chosen = triggers.filter((t) => t.getAttribute('aria-selected') === 'true');
    await expect(chosen.length, 'exactly one tab is selected').toBe(1);
    await expect(chosen[0].textContent, 'the declared value selects its trigger').toContain('Cycles');
    await expect(chosen[0].getAttribute('tabindex'), 'the selected tab is the focus entry point').toBe('0');
    await expect(stateOf(chosen[0]), 'the selected state is on the trigger').toContain('selected');
    for (const other of triggers.filter((t) => t !== chosen[0])) {
      await expect(other.getAttribute('tabindex'), 'a resting tab stays out of the tab order').toBe('-1');
      await expect(stateOf(other), 'a resting tab carries no selected state').not.toContain('selected');
    }
    await expect(idOf(ctx, chosen[0].getAttribute('aria-controls'))!.hasAttribute('hidden'), 'the selected panel is the one shown').toBe(false);
    if (root.getAttribute('data-form') === 'scroll') {
      await waitFor(() => {
        const rb = root.getBoundingClientRect();
        const tb = chosen[0].getBoundingClientRect();
        const visible = Math.min(tb.right, rb.right) - Math.max(tb.left, rb.left);
        anchored(visible, tb.width, 1, { ...ctx, label: 'the selected tab is scrolled into view' });
      });
    }
    // The arrow moves focus onto the tab it selects, starting from the selected tab.
    const doc = ctx.canvasElement.ownerDocument;
    const index = triggers.indexOf(chosen[0]);
    const next = triggers[index >= triggers.length - 1 ? 0 : index + 1];
    chosen[0].focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(doc.activeElement, 'ArrowRight moves DOM focus with the selection').toBe(next);
  },

  /** A disabled tab renders, takes focus, and refuses to be activated. */
  Disabled: async (ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    const triggers = parts(ctx, 'trigger');
    const disabled = triggers.filter((t) => t.getAttribute('aria-disabled') === 'true');
    await expect(disabled.length, 'the declared item renders disabled').toBe(1);
    await expect(stateOf(disabled[0]), 'the disabled state is on the trigger').toContain('disabled');
    await expect(disabled[0].getAttribute('aria-selected'), 'a disabled tab is never selected').toBe('false');
    const before = triggers.filter((t) => t.getAttribute('aria-selected') === 'true')[0];
    disabled[0].focus();
    await expect(doc.activeElement, 'a disabled tab is still focusable').toBe(disabled[0]);
    await userEvent.click(disabled[0]);
    await expect(disabled[0].getAttribute('aria-selected'), 'activating a disabled tab selects nothing').toBe('false');
    await expect(
      triggers.filter((t) => t.getAttribute('aria-selected') === 'true')[0],
      'the selection does not move',
    ).toBe(before);
  },

  /** Geometry: the indicator against the trigger it must agree with, edge for edge. */
  Geometry: async (ctx) => {
    const root = part(ctx, 'root');
    const indicator = ownPart(ctx.canvasElement, 'indicator', 'tab-selector')!;
    // Wrapped or scrolled: the sliding indicator is off, so skip its box.
    await motionSettled(ctx);
    if (root.getAttribute('data-form') !== 'strip') {
      await expect(indicator.hasAttribute('hidden'), 'the indicator is off when the strip is not one row').toBe(true);
      await expect(ctx.canvasElement.querySelector('[data-part="narrow-select"]'), 'the narrow-select is gone in every form').toBeNull();
      anchored(root.getBoundingClientRect().width, ctx.canvasElement.getBoundingClientRect().width, 2, { ...ctx, label: 'the root fills the room it is given' });
      return;
    }
    const selected = parts(ctx, 'trigger').filter((t) => t.getAttribute('aria-selected') === 'true')[0];
    await expect(indicator.hasAttribute('hidden'), 'the strip form keeps its indicator').toBe(false);
    // Wait for the indicator box rather than sampling a moving frame.
    await waitFor(() => {
      const settled = indicator.getBoundingClientRect();
      anchored(settled.width, selected.getBoundingClientRect().width, 1, { ...ctx, label: 'the indicator has been placed' });
      anchored(settled.width, selected.getBoundingClientRect().width, 1, { ...ctx, label: 'the indicator is as wide as the trigger' });
    });
    // Compare indicator and trigger edges directly, never against a literal.
    const ib = indicator.getBoundingClientRect();
    const tb = selected.getBoundingClientRect();
    const where = `(indicator ${ib.left}/${ib.width} vs trigger ${tb.left}/${tb.width})`;
    anchored(ib.left + 1, tb.left + 1, 1, { ...ctx, label: `the indicator starts where the trigger starts ${where}` });
    anchored(ib.width, tb.width, 1, { ...ctx, label: `the indicator is as wide as the trigger ${where}` });
    anchored(ib.top + 1, tb.top + 1, 1, { ...ctx, label: `the indicator tops out where the trigger does ${where}` });
    await expect(ctx.canvasElement.querySelector('[data-part="narrow-select"]'), 'the narrow-select is gone in every form').toBeNull();
    anchored(root.getBoundingClientRect().width, ctx.canvasElement.getBoundingClientRect().width, 2, { ...ctx, label: 'the strip fills the room it is given' });
  },
};
