/** Play assertions for the InputCheckbox stories.
 *  Geometry compares a band around a declared reference, never a one-sided value.
 */
import { expect, userEvent } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import { defaultMessage } from '../messages';
import { ERROR, HELPER, LABEL } from './InputCheckbox.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/** Returns the root part in the frame.
 *  @param c - the play context.
 *  @returns The root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/** Returns the named part in the frame.
 *  @param c - the play context.
 *  @param name - the data-part name.
 *  @returns The matching element or null.
 */
const partOf = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/** Returns the checkbox input control.
 *  @param c - the play context.
 *  @returns The input control.
 */
const controlOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="control"]') as HTMLInputElement;
/** Reads the root data-state value.
 *  @param c - the play context.
 *  @returns The state string or an empty string.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/** Returns the composed label element.
 *  @param c - the play context.
 *  @returns The label element.
 */
const labelOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="label"]') as HTMLLabelElement;

/** A token resolved the way the browser resolves it -- a computed value read off a probe, so a re-skin
 *  moves the assertion with the token instead of being restated as a hex.
 *  @param doc - the owner document.
 *  @param name - the CSS custom property.
 *  @returns The resolved colour value.
 */
const token = (doc: Document, name: string): string => {
  const probe = doc.createElement('span');
  probe.style.color = `var(${name})`;
  doc.body.append(probe);
  const resolved = getComputedStyle(probe).color;
  probe.remove();
  return resolved;
};
/** Resolves a numeric custom property through a live probe.
 *  @param doc - the owner document.
 *  @param name - the CSS custom property.
 *  @returns The resolved number.
 */
const tokenNumber = (doc: Document, name: string): number => {
  const probe = doc.createElement('span');
  probe.style.opacity = `var(${name})`;
  doc.body.append(probe);
  const resolved = Number(getComputedStyle(probe).opacity);
  probe.remove();
  return resolved;
};

/** The form a page would put this field in, so "invalid blocks submission" is measured, not asserted.
 *  It is unwrapped again before the play ends: a node left inside a wrapper React did not create is a
 *  node React cannot remove, and the next story's mount is what breaks.
 *  @param ctx - the play context.
 *  @returns The form, submit events, and restore helper.
 */
const formAround = (ctx: Ctx) => {
  const doc = ctx.canvasElement.ownerDocument;
  const root = rootOf(ctx)!;
  const parent = root.parentElement!;
  const anchor = root.nextSibling;
  const form = doc.createElement('form');
  const seen: Array<Event> = [];
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    seen.push(event);
  });
  parent.insertBefore(form, root);
  form.append(root);
  return {
    form,
    seen,
    restore: () => {
      parent.insertBefore(root, anchor);
      form.remove();
    },
  };
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: a real checkbox, no state, and a label that names it and toggles it. */
  Default: async (ctx) => {
    const root = rootOf(ctx)!;
    const control = controlOf(ctx);
    await expect(control.tagName, 'the control is a real form control').toBe('INPUT');
    await expect(control.type, 'the control is a checkbox').toBe('checkbox');
    await expect(control.disabled, 'the resting control is not disabled').toBe(false);
    await expect(stateOf(ctx), 'the resting frame carries no state').toBe('');
    await motionSettled(ctx);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
    await expect(labelOf(ctx).getAttribute('for'), 'the label points at the control').toBe(control.id);
    // The choice part renders the short label copy inside the composed label root.
    await expect(partOf(ctx, 'choice')!.textContent, 'the choice renders the label prop').toBe(LABEL);
    // The whole row is the target -- never the 20px box alone.
    anchored(control.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the row clears the 44px floor' });
    await userEvent.click(labelOf(ctx));
    await expect(control.checked, 'a click on the label toggles the control').toBe(true);
    await expect(control.getAttribute('aria-checked'), 'aria-checked follows the value').toBe('true');
    await expect(stateOf(ctx), 'the toggled frame is checked').toContain('checked');
  },

  /** Checked: the value drives the box, the tick and aria-checked together. */
  Checked: async (ctx) => {
    const control = controlOf(ctx);
    await expect(control.checked, 'the checked frame is checked').toBe(true);
    await expect(control.getAttribute('aria-checked'), 'a checked control announces itself').toBe('true');
    await expect(stateOf(ctx), 'the checked state is on the root').toContain('checked');
    const icon = partOf(ctx, 'icon')!;
    await motionSettled(ctx);
    await expect(Number(getComputedStyle(icon).opacity), 'the tick is drawn in the checked frame').toBeGreaterThan(0.9);
    await userEvent.click(control);
    await expect(control.checked, 'a controlled field reports the click without moving itself').toBe(true);
  },

  /** Mixed: indeterminate is a property, not an attribute, and it is announced as mixed. */
  Mixed: async (ctx) => {
    const control = controlOf(ctx);
    await expect(control.indeterminate, 'the control is indeterminate').toBe(true);
    await expect(control.getAttribute('aria-checked'), 'a mixed control announces mixed').toBe('mixed');
    await expect(stateOf(ctx), 'the mixed state is on the root').toContain('mixed');
    const icon = partOf(ctx, 'icon')!;
    await expect(icon.querySelectorAll('path').length, 'the mixed glyph is drawn').toBe(1);
  },

  /** Disabled: out of the tab order, a click changes nothing, and the whole row dims -- box and label
   *  together, so a dimmed box beside full-strength text is not what a disabled field looks like. */
  Disabled: async (ctx) => {
    const control = controlOf(ctx);
    await expect(control.disabled, 'a disabled control is not focusable').toBe(true);
    await expect(stateOf(ctx), 'the disabled state is on the root').toContain('disabled');
    control.focus();
    await expect(control.ownerDocument.activeElement, 'a disabled control refuses focus').not.toBe(control);
    const before = control.checked;
    control.click();
    await expect(control.checked, 'a disabled control emits nothing').toBe(before);
    const row = control.parentElement as HTMLElement;
    await motionSettled(ctx);
    await expect(Number(getComputedStyle(row).opacity), 'the row dims to the disabled token, not the box alone').toBeCloseTo(tokenNumber(control.ownerDocument, '--opacity-disabled'), 2);
    const choice = partOf(ctx, 'choice')!;
    await expect(getComputedStyle(choice).color, 'the label dims with the box').toBe(token(control.ownerDocument, '--color-text-muted'));
  },

  /** Invalid: a required field is NOT invalid on first paint -- the value decides once the reader has
   *  been past the field (or the form submitted), and from then on it blocks the submit. */
  Invalid: async (ctx) => {
    const control = controlOf(ctx);
    const helper = partOf(ctx, 'helper')!;
    await expect(control.getAttribute('aria-invalid'), 'a pristine required field is not yet invalid').toBeNull();
    await expect(stateOf(ctx), 'no invalid state on the pristine frame').not.toContain('invalid');
    // The helper shows plain copy; the required message waits until the field is left.
    await expect(helper.textContent, 'the plain helper shows at rest, not the required message').toBe(HELPER);
    control.focus();
    await expect(control.ownerDocument.activeElement, 'the control can take focus').toBe(control);
    await userEvent.tab();
    await expect(control.getAttribute('aria-invalid'), 'the field is invalid once it has been left').toBe('true');
    await expect(stateOf(ctx), 'the invalid state is on the root').toContain('invalid');
    await expect(helper.hidden, 'the required message is shown').toBe(false);
    await expect(helper.textContent, 'the required message is the declared copy').toBe(defaultMessage('input-checkbox', 'required'));
    await expect(control.getAttribute('aria-describedby'), 'the message is associated with the control').toContain(helper.id);
    const { form, seen, restore } = formAround(ctx);
    form.requestSubmit();
    await expect(seen.length, 'an invalid field blocks the submit handler').toBe(0);
    restore();
  },

  /** Error: the page's own message wins the helper line and turns the field red. */
  Error: async (ctx) => {
    const control = controlOf(ctx);
    const helper = partOf(ctx, 'helper')!;
    await expect(control.getAttribute('aria-invalid'), 'an errored control is invalid').toBe('true');
    await expect(stateOf(ctx), 'the error state is on the root').toContain('error');
    await expect(helper.textContent, 'the helper renders the error the page supplied').toBe(ERROR);
    await expect(helper.getAttribute('data-tone'), 'the helper carries the error tone').toBe('error');
  },

  /** Geometry: the tick fills its slot exactly, the box is its token, and the row is the target. */
  Geometry: async (ctx) => {
    const root = rootOf(ctx)!;
    const icon = partOf(ctx, 'icon')!;
    const slot = icon.parentElement as HTMLElement;
    const box = slot.parentElement as HTMLElement;
    const choice = partOf(ctx, 'choice')!;
    await motionSettled(ctx);
    const boxRect = box.getBoundingClientRect();
    const choiceRect = choice.getBoundingClientRect();
    // The glyph against the slot it is drawn in -- the pair that must agree.
    anchored(icon.getBoundingClientRect().width, slot.getBoundingClientRect().width, 1, { ...ctx, label: 'the tick against its slot' });
    anchored(slot.getBoundingClientRect().width, 'icon.size.sm', 1, { ...ctx, label: 'the slot against its token' });
    anchored(boxRect.width, 'icon.size.md', 1, { ...ctx, label: 'the drawn box against its token' });
    // The box and choice share one centre line, so a short label stays centred.
    anchored(boxRect.top + boxRect.height / 2, choiceRect.top + choiceRect.height / 2, 2, { ...ctx, label: 'the box centre against the choice centre' });
    anchored((choice.parentElement as HTMLElement).scrollWidth, (choice.parentElement as HTMLElement).clientWidth, 1, { ...ctx, label: 'a whole choice is never clipped by its own box' });
    anchored(controlOf(ctx).getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the row clears the 44px floor' });
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
  },
};
