/**
 * Play functions for the Accordion stories.
 */
// Geometry is a band around a declared reference, never a one-sided compare.
import { expect, userEvent } from 'storybook/test';
import { anchorPx, anchored, motionSettled, revealed } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/** Return every element matching the named data part inside the canvas.
 * @param ctx - Storybook play context.
 * @param name - Data part name.
 * @returns Matching elements as an array.
 */
const parts = (ctx: Ctx, name: string): HTMLElement[] =>
  Array.from(ctx.canvasElement.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
/** Return the element matching the named data part at an index.
 * @param ctx - Storybook play context.
 * @param name - Data part name.
 * @param index - Element index to read.
 * @returns The matching element.
 */
const part = (ctx: Ctx, name: string, index = 0): HTMLElement => parts(ctx, name)[index];
/** Resolve an element id within the canvas owner document.
 * @param ctx - Storybook play context.
 * @param id - Element id to resolve.
 * @returns The element or null.
 */
const idOf = (ctx: Ctx, id: string | null): Element | null =>
  id ? ctx.canvasElement.ownerDocument.getElementById(id) : null;
/** Return the aria-expanded state of every trigger in the canvas.
 * @param ctx - Storybook play context.
 * @returns Expanded states for each trigger.
 */
const expanded = (ctx: Ctx): (string | null)[] => parts(ctx, 'trigger').map((t) => t.getAttribute('aria-expanded'));

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: every section collapsed, every trigger a button that clears the touch floor. */
  Default: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root, 'the root section is in the frame').not.toBeNull();
    await expect(root.getAttribute('data-ui'), 'the root carries the component hook').toBe('accordion');
    const triggers = parts(ctx, 'trigger');
    const panels = parts(ctx, 'panel');
    await expect(triggers.length, 'one trigger per declared section').toBe(3);
    await expect(panels.length, 'one panel per declared section').toBe(3);
    // Header is the section heading: screen-reader users move by heading.
    for (const header of parts(ctx, 'header')) {
      await expect(header.getAttribute('role'), 'the header is a heading').toBe('heading');
      await expect(header.getAttribute('aria-level'), 'the header sits at the declared level').toBe('3');
    }
    for (const trigger of triggers) {
      await expect(trigger.tagName.toLowerCase(), 'the declared trigger element is a button').toBe('button');
      await expect(trigger.getAttribute('aria-expanded'), 'a resting trigger is collapsed').toBe('false');
      // The 44 px floor is a minimum: the row grows with its title, never below it.
      const rowHeight = trigger.getBoundingClientRect().height;
      const rowWidth = trigger.getBoundingClientRect().width;
      await expect(rowHeight, 'the trigger clears the touch floor').toBeGreaterThanOrEqual(anchorPx(ctx, 'component-field-height'));
      await expect(rowWidth, 'the trigger clears the touch floor').toBeGreaterThanOrEqual(anchorPx(ctx, 'component-field-height'));
    }
    for (const panel of panels) {
      await expect(panel.getAttribute('role'), 'the declared panel element is a region').toBe('region');
      await expect(panel.hasAttribute('inert'), 'a collapsed panel leaves the tab order').toBe(true);
      await expect(idOf(ctx, panel.getAttribute('aria-labelledby')), 'the region is named by its trigger').not.toBeNull();
    }
    await userEvent.click(triggers[0]);
    await expect(triggers[0].getAttribute('aria-expanded'), 'activating the header opens its section').toBe('true');
    await expect(panels[0].hasAttribute('inert'), 'the open panel rejoins the tab order').toBe(false);

    // A second activation opens only the section it names, not via openNodes.
    await userEvent.click(triggers[2]);
    await expect(triggers[2].getAttribute('aria-expanded'), 'the activated header opens its own section').toBe('true');
    await expect(triggers[0].getAttribute('aria-expanded'), 'a header nobody activated does not open with it').toBe('false');
    await expect(panels[0].hasAttribute('inert'), 'the section that closed leaves the tab order again').toBe(true);
    await expect(panels[2].hasAttribute('inert'), 'the section that opened rejoins the tab order').toBe(false);
  },

  /** The controlled first section: open, reachable, and its region wired to the trigger by id. */
  Open: async (ctx) => {
    const triggers = parts(ctx, 'trigger');
    const panels = parts(ctx, 'panel');
    await expect(triggers[0].getAttribute('aria-expanded'), 'the controlled first section is open').toBe('true');
    await expect(panels[0].getAttribute('data-state'), 'the open panel carries the open state').toBe('open');
    await expect(panels[0].hasAttribute('inert'), 'an open panel stays in the DOM and the tab order').toBe(false);
    await expect(
      idOf(ctx, triggers[0].getAttribute('aria-controls')),
      'aria-controls resolves to the panel it names',
    ).toBe(panels[0]);
    // The declared keyboard path, on a section the `openNodes` prop does not own.
    triggers[1].focus();
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'a header takes focus').toBe(triggers[1]);
    await userEvent.keyboard('{Enter}');
    await expect(triggers[1].getAttribute('aria-expanded'), 'Enter toggles the focused header').toBe('true');
    await userEvent.keyboard(' ');
    await expect(triggers[1].getAttribute('aria-expanded'), 'Space toggles the focused header').toBe('false');
    // Re-open the controlled section to match its args (openNodes: ['scope']).
    await userEvent.click(triggers[0]);
    await expect(triggers[0].getAttribute('aria-expanded'), 'the controlled section is open again, as its args declare').toBe('true');
  },

  /** Closed: no part claims the open state, and a second activation closes what the first opened. */
  Closed: async (ctx) => {
    const triggers = parts(ctx, 'trigger');
    for (const trigger of triggers) {
      await expect(trigger.getAttribute('aria-expanded'), 'every section starts collapsed').toBe('false');
    }
    await expect(ctx.canvasElement.querySelector('[data-state~="open"]'), 'no part claims the open state').toBeNull();
    await userEvent.click(triggers[1]);
    await expect(triggers[1].getAttribute('aria-expanded'), 'a click opens the section').toBe('true');
    await expect(parts(ctx, 'panel')[1].hasAttribute('inert'), 'the opened panel rejoins the tab order').toBe(false);
    await userEvent.click(triggers[1]);
    await expect(triggers[1].getAttribute('aria-expanded'), 'the same click closes it again').toBe('false');
    await expect(parts(ctx, 'panel')[1].hasAttribute('inert'), 'the closed panel leaves the tab order').toBe(true);

    // The first activation opens only that section; openNodes must not reach section 1.
    await userEvent.click(triggers[2]);
    await expect(expanded(ctx), 'the activated section is the only one open').toEqual(['false', 'false', 'true']);
    // Close the section so the frame ends collapsed, matching args (openNodes: []).
    await userEvent.click(triggers[2]);
    await expect(ctx.canvasElement.querySelector('[data-state~="open"]'), 'no part claims the open state at the end').toBeNull();
  },

  /** Disabled: declared on the root and on every header, and activation emits nothing. */
  Disabled: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root.getAttribute('data-state'), 'the disabled state is on the root').toContain('disabled');
    for (const header of parts(ctx, 'header')) {
      await expect(header.getAttribute('aria-disabled'), 'the header announces it is disabled').toBe('true');
    }
    const triggers = parts(ctx, 'trigger');
    for (const trigger of triggers) {
      await expect(trigger.getAttribute('aria-disabled'), 'the trigger announces it is disabled').toBe('true');
    }
    await expect(triggers[1].getAttribute('aria-expanded'), 'the resting trigger is collapsed').toBe('false');
    await userEvent.click(triggers[1]);
    await expect(triggers[1].getAttribute('aria-expanded'), 'a disabled header does not toggle on tap').toBe('false');
    triggers[1].focus();
    await userEvent.keyboard('{Enter}');
    await expect(triggers[1].getAttribute('aria-expanded'), 'a disabled header does not toggle on Enter').toBe('false');
  },

  /** Geometry: the swap between the two elements that must agree -- glyph against title, inset against inset. */
  Geometry: async (ctx) => {
    const root = part(ctx, 'root');
    await motionSettled(ctx);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
    // The declared `icon` part is the svg: its own box is the glyph's box.
    const icon = part(ctx, 'icon');
    await expect(icon.tagName.toLowerCase(), 'the declared icon part is the svg itself, not a wrapper slot').toBe('svg');
    // The title is the node the trigger is named by.
    const title = idOf(ctx, part(ctx, 'trigger').getAttribute('aria-labelledby')) as HTMLElement;
    const ib = icon.getBoundingClientRect();
    const tb = title.getBoundingClientRect();
    anchored(ib.width, 'icon.size.sm', 1, { ...ctx, label: 'the glyph size' });
    anchored(ib.top + ib.height / 2, tb.top + tb.height / 2, 2, { ...ctx, label: 'the glyph centre against the title centre' });
    anchored(ib.left - tb.right, 'space.3', 1, { ...ctx, label: 'the control icon trails the title it controls' });
    // The body wraps: prose inside a closed accordion never scrolls sideways.
    const body = part(ctx, 'body');
    anchored(body.scrollWidth, body.clientWidth, 1, { ...ctx, label: 'the body never scrolls horizontally' });
    // The collapsed panel stays in the DOM; deleting it would drop the transition.
    await expect(part(ctx, 'panel'), 'the collapsed panel stays in the DOM').not.toBeNull();
    await expect(part(ctx, 'panel').getAttribute('data-state'), 'the collapsed panel carries the closed state').toBe('closed');
  },

  /** `multi`: opening one section leaves every other open section expanded. */
  Multi: async (ctx) => {
    const triggers = parts(ctx, 'trigger');
    await expect(expanded(ctx), 'every id in openNodes is expanded under multi').toEqual(['true', 'true', 'false']);
    await userEvent.click(triggers[2]);
    await expect(expanded(ctx), 'opening a third section leaves the first two open').toEqual(['true', 'true', 'true']);
    await userEvent.click(triggers[0]);
    await expect(expanded(ctx), 'closing one section leaves the rest open').toEqual(['false', 'true', 'true']);
  },

  /** A per-section `disabled`: that section refuses activation while its enabled siblings toggle. */
  SectionDisabled: async (ctx) => {
    const triggers = parts(ctx, 'trigger');
    await expect(parts(ctx, 'header')[1].getAttribute('aria-disabled'), 'the disabled section header announces it').toBe('true');
    await expect(triggers[1].getAttribute('aria-disabled'), 'the disabled section trigger announces it').toBe('true');
    await userEvent.click(triggers[1]);
    await expect(triggers[1].getAttribute('aria-expanded'), 'a disabled section does not toggle on tap').toBe('false');
    await userEvent.click(triggers[0]);
    await expect(triggers[0].getAttribute('aria-expanded'), 'the enabled sibling still toggles').toBe('true');
    await expect(triggers[1].getAttribute('aria-expanded'), 'the disabled section stays collapsed').toBe('false');
  },
};
