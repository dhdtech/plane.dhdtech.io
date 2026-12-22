/** Play helpers for the PiiField stories, checking masking, reveal and geometry. */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchorPx, anchored, revealed, motionSettled } from '../core/_kit/visual';
import { copies, reset, reveals } from './PiiField.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find a part element in the story canvas.
 *
 * @param c - Story context exposing the canvas element.
 * @param part - Data-part name to query.
 * @returns The part element, or null when absent.
 */
const q = (c: Ctx, part: string) => c.canvasElement.querySelector(`[data-part="${part}"]`) as HTMLElement | null;
/**
 * Return the required root element.
 *
 * @param c - Story context exposing the canvas element.
 * @returns The root element.
 */
const rootOf = (c: Ctx) => q(c, 'root')!;
/**
 * Read the root data-state attribute.
 *
 * @param c - Story context exposing the canvas element.
 * @returns The current state string, or empty.
 */
const stateOf = (c: Ctx) => rootOf(c).getAttribute('data-state') ?? '';
/**
 * Return the reveal button part.
 *
 * @param c - Story context exposing the canvas element.
 * @returns The reveal button element.
 */
const revealOf = (c: Ctx) => q(c, 'reveal') as HTMLButtonElement;
/**
 * Return the copy button part.
 *
 * @param c - Story context exposing the canvas element.
 * @returns The copy button element.
 */
const copyOf = (c: Ctx) => q(c, 'copy') as HTMLButtonElement;
/**
 * Return the required control part.
 *
 * @param c - Story context exposing the canvas element.
 * @returns The control element.
 */
const controlOf = (c: Ctx) => q(c, 'control')!;
/**
 * Return the required mask part.
 *
 * @param c - Story context exposing the canvas element.
 * @returns The mask element.
 */
const maskOfPart = (c: Ctx) => q(c, 'mask')!;
/**
 * Read the raw value from the story args.
 *
 * @param c - Story context exposing the args.
 * @returns The raw value as a string.
 */
const rawOf = (c: Ctx) => String(c.args?.value ?? '');
/**
 * Check whether the rendered subtree contains the given text.
 *
 * @param c - Story context exposing the canvas element.
 * @param text - Text to search for in the root outer HTML.
 * @returns True when the non-empty text is present.
 */
const holds = (c: Ctx, text: string) => text.length > 0 && rootOf(c).outerHTML.includes(text);
/**
 * Read the computed background color of a part.
 *
 * @param c - Story context exposing the canvas element.
 * @param part - Data-part name to read.
 * @returns The computed background color string.
 */
const colourOf = (c: Ctx, part: string) => getComputedStyle(q(c, part)!).backgroundColor;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: collapsed, read-only, the mask in place and the raw value nowhere in the DOM. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root is in the frame').not.toBeNull();
    await motionSettled(ctx);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
    await expect(stateOf(ctx), 'the resting state is collapsed').toContain('collapsed');
    await expect(stateOf(ctx), 'read-only is the resting state').toContain('read-only');
    await expect(controlOf(ctx).getAttribute('role'), 'the control is a textbox').toBe('textbox');
    await expect(controlOf(ctx).getAttribute('aria-readonly'), 'and it is read-only').toBe('true');
    await expect(holds(ctx, rawOf(ctx)), 'the collapsed DOM holds no character of the raw value').toBe(false);
    await expect(maskOfPart(ctx).textContent, 'the mask is what the control shows').toContain('•');
    await expect(copyOf(ctx).disabled, 'copy is gated with reveal').toBe(true);
    await expect(revealOf(ctx).getAttribute('aria-expanded'), 'the reveal control reports collapsed').toBe('false');
    anchored(revealOf(ctx).getBoundingClientRect().height, 44, 0.5, { ...ctx, label: 'the reveal height' });
    anchored(copyOf(ctx).getBoundingClientRect().height, 44, 0.5, { ...ctx, label: 'the copy height' });
    const copyWidth = copyOf(ctx).getBoundingClientRect().width;
    const touchFloor = anchorPx(ctx, 'component.field.height');
    await expect(copyWidth, 'copy clears the touch floor').toBeGreaterThanOrEqual(touchFloor);
  },

  /** Collapsed: the mask sits on its OWN surface, distinct from the surface it sits on. */
  Collapsed: async (ctx) => {
    const mask = maskOfPart(ctx);
    await expect(stateOf(ctx), 'the collapsed state is on the root').toContain('collapsed');
    await expect(mask.hidden, 'the mask is the thing on screen').toBe(false);
    await expect(controlOf(ctx).textContent, 'the control shows the mask band').toContain('•');
    await expect(holds(ctx, rawOf(ctx)), 'the value is not painted and not in the DOM').toBe(false);
    const maskBg = colourOf(ctx, 'mask');
    const controlBg = colourOf(ctx, 'control');
    await expect(maskBg, 'the mask carries a surface of its own').not.toBe(controlBg);
    await expect(maskBg, 'and it is not transparent').not.toBe('rgba(0, 0, 0, 0)');
    await expect(controlBg, 'and neither is the surface it sits on').not.toBe('rgba(0, 0, 0, 0)');
  },

  /** Expanded: the raw value renders, the mask stands down, and there is a way back. */
  Expanded: async (ctx) => {
    await expect(stateOf(ctx), 'the expanded state is on the root').toContain('expanded');
    await expect(holds(ctx, rawOf(ctx)), 'the revealed value is the rendered value').toBe(true);
    await expect(maskOfPart(ctx).hidden, 'the mask is hidden while the value is shown').toBe(true);
    await expect(revealOf(ctx).getAttribute('aria-expanded'), 'the revealed state is announced').toBe('true');
    await expect(copyOf(ctx).disabled, 'an expanded value is copyable, and its copy is recorded').toBe(false);
    reset();
    await userEvent.click(copyOf(ctx));
    await expect(copies.length, 'copying emits the same trace').toBe(1);
    await expect(copies[0].revealed, 'and the trace says the value was revealed').toBe(true);
    // The way back: the reveal control returns the field to masked.
    await userEvent.click(revealOf(ctx));
    await waitFor(() => expect(holds(ctx, rawOf(ctx)), 'the reveal control is the way back to masked').toBe(false));
    await expect(stateOf(ctx), 'and the field is collapsed again').toContain('collapsed');
    await expect(revealOf(ctx).getAttribute('aria-expanded')).toBe('false');
  },

  /** Read-only: the control is an output, not an editable input -- this component gates reading only. */
  ReadOnly: async (ctx) => {
    await expect(stateOf(ctx), 'read-only is on the root').toContain('read-only');
    await expect(controlOf(ctx).tagName, 'the control is an output, never an input').toBe('OUTPUT');
    await expect(controlOf(ctx).getAttribute('aria-readonly')).toBe('true');
    await expect(ctx.canvasElement.querySelector('input[data-part="control"]'), 'no editable control is offered').toBeNull();
    await expect(holds(ctx, rawOf(ctx)), 'and nothing is revealed without a justification').toBe(false);
  },

  /** Disabled: every control refuses, and the mask stays where it is. */
  Disabled: async (ctx) => {
    await expect(stateOf(ctx), 'the disabled state is on the root').toContain('disabled');
    await expect(revealOf(ctx).disabled, 'a disabled field does not reveal').toBe(true);
    await expect(copyOf(ctx).disabled, 'a disabled field does not copy').toBe(true);
    revealOf(ctx).focus();
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'a disabled control refuses focus').not.toBe(revealOf(ctx));
  },

  /** Error: a failed read leaves the mask in place and says so in the error tone. */
  Error: async (ctx) => {
    await expect(stateOf(ctx), 'the error state is on the root').toContain('error');
    await expect(holds(ctx, rawOf(ctx)), 'a failed read never falls back to the value').toBe(false);
    await expect(maskOfPart(ctx).hidden).toBe(false);
    await expect(q(ctx, 'helper')!.getAttribute('data-tone'), 'the helper carries the error tone').toBe('error');
    await expect(q(ctx, 'helper')!.textContent, 'and it renders the message it was given').toContain(String(ctx.args?.error));
  },

  /** Invalid: the justification gates the reveal, and a PRISTINE form is not a fault -- the reader has typed
   *  nothing yet, so the field is neither invalid nor red. The error appears with a NON-EMPTY short reason. */
  Invalid: async (ctx) => {
    reset();
    await userEvent.click(revealOf(ctx));
    const input = await waitFor(() => {
      const el = q(ctx, 'justification') as HTMLInputElement | null;
      expect(el, 'the reveal control opens the justification input').not.toBeNull();
      return el!;
    });
    const confirm = q(ctx, 'confirm') as HTMLButtonElement;
    await expect(confirm, 'and its confirm').not.toBeNull();
    await expect(confirm.disabled, 'an empty justification cannot confirm').toBe(true);
    // Pristine open form: no fault, and the minimum rides the helper tone.
    await expect(stateOf(ctx), 'a freshly-opened form is not invalid').not.toContain('invalid');
    await expect(q(ctx, 'helper')!.getAttribute('data-tone'), 'and it carries no error tone').not.toBe('error');
    await expect(q(ctx, 'helper')!.textContent, 'the helper still states the minimum').toContain('At least 10 characters');
    await userEvent.type(input, 'short');
    await expect(confirm.disabled, 'a short justification cannot confirm').toBe(true);
    await expect(stateOf(ctx), 'the field reports invalid').toContain('invalid');
    await expect(q(ctx, 'helper')!.getAttribute('data-tone'), 'a non-empty reason below the minimum is the error tone').toBe('error');
    await expect(q(ctx, 'helper')!.textContent, 'and the helper states the minimum').toContain('At least 10 characters');
    await expect(holds(ctx, rawOf(ctx)), 'nothing is revealed while the reason is too short').toBe(false);
    await userEvent.type(input, '-enough');
    await expect(confirm.disabled, 'a reason at the minimum can confirm').toBe(false);
    await expect(stateOf(ctx), 'and the field stops reporting invalid').not.toContain('invalid');
    // Escape cancels the form and returns focus to the reveal control.
    await userEvent.keyboard('{Escape}');
    await expect(q(ctx, 'justification'), 'Escape cancels the justification input').toBeNull();
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'and focus returns to the reveal control').toBe(revealOf(ctx));
    await expect(holds(ctx, rawOf(ctx)), 'a cancelled reveal reveals nothing').toBe(false);
  },

  /** Geometry: the value line and its copy control are one row, and the mask sits inside its control. */
  Geometry: async (ctx) => {
    const control = controlOf(ctx);
    const copy = copyOf(ctx);
    const mask = maskOfPart(ctx);
    await motionSettled(ctx);
    const cb = copy.getBoundingClientRect();
    const bb = control.getBoundingClientRect();
    const mb = mask.getBoundingClientRect();
    anchored(cb.height, bb.height, 1, { ...ctx, label: 'the copy height against the value line height' });
    anchored(cb.top, bb.top, 1, { ...ctx, label: 'the copy top against the value line top' });
    anchored((mb.left + mb.right) / 2, (bb.left + bb.right) / 2, (bb.width - mb.width) / 2, { ...ctx, label: 'the mask sits inside the control it masks' });
    anchored((mb.top + mb.bottom) / 2, (bb.top + bb.bottom) / 2, (bb.height - mb.height) / 2, { ...ctx, label: 'and never spills past it' });
    // Text is whole: the mask is one line, never ellipsised or clipped by its box.
    await expect(getComputedStyle(mask).textOverflow, 'the mask never ellipsises').not.toBe('ellipsis');
    anchored(mask.scrollWidth, mask.clientWidth, 1, { ...ctx, label: 'a whole mask is never clipped by its own box' });
  },

  /** WithJustification: the optional surface the page turned on renders, and the reveal is not done. */
  WithJustification: async (ctx) => {
    await expect(q(ctx, 'justification'), 'no justification input before it is asked for').toBeNull();
    await userEvent.click(revealOf(ctx));
    await waitFor(() => expect(q(ctx, 'justification'), 'the reveal control opens it in flow').not.toBeNull());
    await expect(q(ctx, 'justification')!.tagName).toBe('INPUT');
    await expect(revealOf(ctx).getAttribute('aria-expanded'), 'and nothing is revealed yet').toBe('false');
    await expect(holds(ctx, rawOf(ctx)), 'the value stays out of the DOM').toBe(false);
  },

  /** WithoutJustification: no justification surface at all, and the reveal completes on the press. */
  WithoutJustification: async (ctx) => {
    await expect(q(ctx, 'justification'), 'the page turned the form off').toBeNull();
    reset();
    await userEvent.click(revealOf(ctx));
    await waitFor(() => expect(holds(ctx, rawOf(ctx)), 'the reveal completes without a reason').toBe(true));
    await expect(q(ctx, 'justification'), 'and no justification input is ever rendered').toBeNull();
    await expect(q(ctx, 'confirm'), 'nor a confirm').toBeNull();
    await expect(reveals.length, 'the trace is still emitted').toBe(1);
    await expect(reveals[0].justification, 'with no reason recorded').toBeNull();
    await expect(reveals[0].actor, 'and the acting user on it').toEqual(ctx.args?.actor);
  },

  /** WithConfirm: the confirm is the second press, and only a reason at the minimum enables it. */
  WithConfirm: async (ctx) => {
    reset();
    await userEvent.click(revealOf(ctx));
    const input = await waitFor(() => q(ctx, 'justification') as HTMLInputElement);
    const confirm = q(ctx, 'confirm') as HTMLButtonElement;
    await expect(confirm.disabled, 'the confirm starts disabled').toBe(true);
    await userEvent.type(input, 'Audit review of the account');
    await expect(confirm.disabled).toBe(false);
    await userEvent.click(confirm);
    await waitFor(() => expect(holds(ctx, rawOf(ctx)), 'the confirm is what reveals').toBe(true));
    await expect(q(ctx, 'confirm'), 'and the form closes behind it').toBeNull();
    await expect(reveals.length, 'the reveal is recorded').toBe(1);
    await expect(reveals[0].justification, 'with the typed reason on the trace').toBe('Audit review of the account');
    await expect(reveals[0].at, 'and a timestamp').not.toBeNull();
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'focus returns to the reveal control').toBe(revealOf(ctx));
  },

  /** WithoutConfirm: no confirm part in the frame -- the reveal is the single press. */
  WithoutConfirm: async (ctx) => {
    await expect(q(ctx, 'confirm'), 'no confirm is declared when there is no reason to give').toBeNull();
    await userEvent.click(revealOf(ctx));
    await waitFor(() => expect(holds(ctx, rawOf(ctx)), 'the single press reveals').toBe(true));
    await expect(q(ctx, 'confirm')).toBeNull();
    await expect(q(ctx, 'justification')).toBeNull();
  },
};
