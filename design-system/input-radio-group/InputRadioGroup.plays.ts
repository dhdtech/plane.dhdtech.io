/**
 * Geometry is a BAND around a declared reference, never a one-sided compare.
 * Plays for the InputRadioGroup stories.
 */
import { expect, userEvent } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import { defaultMessage } from '../messages';
import { ERROR, LABEL, OPTIONS } from './InputRadioGroup.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Finds the component root in the story canvas.
 *
 * @param c - Story context carrying the canvas element.
 * @returns The root element, or null when absent.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Finds a named part in the story canvas.
 *
 * @param c - Story context carrying the canvas element.
 * @param name - Value of the data-part attribute.
 * @returns The part element, or null when absent.
 */
const partOf = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Collects the option item elements.
 *
 * @param c - Story context carrying the canvas element.
 * @returns Array of option labels.
 */
const itemsOf = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll('[data-part="item"]')) as HTMLLabelElement[];
/**
 * Collects the radio input controls.
 *
 * @param c - Story context carrying the canvas element.
 * @returns Array of radio inputs.
 */
const controlsOf = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll('[data-part="control"]')) as HTMLInputElement[];
/**
 * Reads the root element's data-state attribute.
 *
 * @param c - Story context carrying the canvas element.
 * @returns The state string, or an empty string when absent.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: a radiogroup of real radios, roving, and reachable by arrow keys. */
  Default: async (ctx) => {
    const root = rootOf(ctx)!;
    const controls = controlsOf(ctx);
    await expect(root.getAttribute('role'), 'the root is a radiogroup').toBe('radiogroup');
    await expect(root.getAttribute('aria-label'), 'the group is named by the label prop').toBe(LABEL);
    await expect(controls.length, 'one control per option').toBe(OPTIONS.length);
    await expect(itemsOf(ctx).length, 'one item per option').toBe(OPTIONS.length);
    const names = new Set(controls.map((control) => control.name));
    await expect(names.size, 'every control in the group shares one name').toBe(1);
    await expect(controls.map((control) => control.type).every((type) => type === 'radio'), 'every control is a real radio').toBe(true);
    await expect(stateOf(ctx), 'the resting frame carries no selection').toBe('');
    // Roving tabindex: the first option holds the tab stop when nothing is selected.
    await expect(controls[0]!.tabIndex, 'the first option is the tab stop').toBe(0);
    await expect(controls[1]!.tabIndex, 'the rest are out of the tab order').toBe(-1);
    controls[0]!.focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(controls[1]!.checked, 'ArrowDown selects the next option').toBe(true);
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'ArrowDown moves focus with it').toBe(controls[1]);
    await expect(controls[1]!.tabIndex, 'the tab stop follows the selection').toBe(0);
    await userEvent.keyboard('{ArrowUp}');
    await expect(controls[0]!.checked, 'ArrowUp selects the previous option').toBe(true);
    await userEvent.keyboard('{ArrowUp}');
    await expect(controls[2]!.checked, 'the group wraps from the first to the last').toBe(true);
    await expect(controls[2]!.tabIndex, 'the tab stop wraps with it').toBe(0);
  },

  /** Selected: the value puts the check, the state and the tab stop on one option. */
  Selected: async (ctx) => {
    const controls = controlsOf(ctx);
    const index = OPTIONS.findIndex((option) => option.value === 'quarterly');
    await expect(controls[index]!.checked, 'the option the value names is checked').toBe(true);
    await expect(controls[index]!.tabIndex, 'the tab stop lands on the selected option').toBe(0);
    await expect(controls.filter((control) => control.checked).length, 'exactly one option is checked').toBe(1);
    await expect(stateOf(ctx), 'the selected state is on the root').toContain('selected');
  },

  /** Disabled: no control in the group is reachable, and a click changes nothing. */
  Disabled: async (ctx) => {
    const controls = controlsOf(ctx);
    await expect(controls.every((control) => control.disabled), 'no control in the group is focusable').toBe(true);
    await expect(stateOf(ctx), 'the disabled state is on the root').toContain('disabled');
    controls[0]!.click();
    await expect(controls.some((control) => control.checked), 'a disabled group emits nothing').toBe(false);
  },

  /** Invalid: a required group with nothing selected is invalid and blocks the submit. */
  Invalid: async (ctx) => {
    const root = rootOf(ctx)!;
    const helper = partOf(ctx, 'helper')!;
    await expect(root.getAttribute('aria-invalid'), 'the group is invalid').toBe('true');
    await expect(stateOf(ctx), 'the invalid state is on the root').toContain('invalid');
    await expect(helper.hidden, 'the required message is shown').toBe(false);
    await expect(helper.textContent, 'the required message is the declared copy').toBe(defaultMessage('input-radio-group', 'required'));
    await expect(root.getAttribute('aria-describedby'), 'the message is associated with the group').toContain(helper.id);
    const parent = root.parentElement!;
    const anchor = root.nextSibling;
    const form = ctx.canvasElement.ownerDocument.createElement('form');
    let submitted = 0;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submitted += 1;
    });
    parent.insertBefore(form, root);
    form.append(root);
    form.requestSubmit();
    await expect(submitted, 'an invalid group blocks the submit handler').toBe(0);
    // Unwrap the form: a node in a React-unknown wrapper breaks the next mount.
    parent.insertBefore(root, anchor);
    form.remove();
  },

  /** Error: the page's own message wins the helper line and turns the group red. */
  Error: async (ctx) => {
    const root = rootOf(ctx)!;
    const helper = partOf(ctx, 'helper')!;
    await expect(root.getAttribute('aria-invalid'), 'an errored group is invalid').toBe('true');
    await expect(stateOf(ctx), 'the error state is on the root').toContain('error');
    await expect(helper.textContent, 'the helper renders the error the page supplied').toBe(ERROR);
    await expect(helper.getAttribute('data-tone'), 'the helper carries the error tone').toBe('error');
  },

  /** Geometry: the dot and its pupil are their tokens, and the dot rides the option's first line. */
  Geometry: async (ctx) => {
    const root = rootOf(ctx)!;
    const items = itemsOf(ctx);
    // The pupil is the dot's hole, read on the resting ring; selected scales to 0.
    await userEvent.click(controlsOf(ctx)[0]!);
    const dot = items[0]!.querySelector(':scope > span[aria-hidden="true"]') as HTMLElement;
    const resting = items[1]!.querySelector(':scope > span[aria-hidden="true"]') as HTMLElement;
    const pupil = resting.querySelector('span') as HTMLElement;
    const text = items[0]!.querySelector(':scope > span:not([aria-hidden="true"])') as HTMLElement;
    await expect(items.length, 'every option renders an item').toBe(OPTIONS.length);
    await motionSettled(ctx);
    for (const item of items) {
      anchored(item.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'every item clears the 44px floor' });
    }
    anchored(dot.getBoundingClientRect().width, 'icon.size.md', 1, { ...ctx, label: 'the dot against its token' });
    anchored(pupil.getBoundingClientRect().width, 'icon.size.sm', 1, { ...ctx, label: 'the pupil against its token' });
    // The pupil centre matches the dot centre -- the pair that must agree.
    const dotRect = dot.getBoundingClientRect();
    const restingRect = resting.getBoundingClientRect();
    const pupilRect = pupil.getBoundingClientRect();
    anchored(restingRect.top + restingRect.height / 2, pupilRect.top + pupilRect.height / 2, 1, { ...ctx, label: 'the pupil centre against the dot centre' });
    // The dot rides the option's first line, keeping a tall row's text aligned.
    const textRect = text.getBoundingClientRect();
    anchored(dotRect.top + dotRect.height / 2, textRect.top + textRect.height / 2, 2, { ...ctx, label: 'the dot centre against the text centre' });
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
  },
};
