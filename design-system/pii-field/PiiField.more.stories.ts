/**
 * The frames the generated file cannot emit: the generator writes PiiField.stories.ts from contract.json
 * and its own header sends every other story here. Same title as the generated file, no autodocs tag, and
 * names the generated file does not use.
 *
 * Three claims, each the fix it guards:
 * LongValue -- a long revealed value BREAKS rather than clips, in a container narrow enough to force it.
 * HideLabel -- the reveal control names what it will do: "Hide" while revealed, and pressing it masks.
 * CopySays -- Copy announces its outcome in the helper's polite live region, a refusal as well as a hit.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { PiiField } from '../index';
import { anchored, revealed } from '../core/_kit/visual';
import { ACTOR, NO_ACTOR, REQUIRED_EMPTY, reset, reveals, VALUE } from './PiiField.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Query one labeled part in the canvas.
 *
 * @param c - Storybook play context.
 * @param part - Part name to query.
 * @returns The matched element, or null.
 */
const q = (c: Ctx, part: string) => c.canvasElement.querySelector(`[data-part="${part}"]`) as HTMLElement | null;
/**
 * Query the PiiField root element.
 *
 * @param c - Storybook play context.
 * @returns The root element.
 */
const rootOf = (c: Ctx) => q(c, 'root')!;
/**
 * Query the reveal button element.
 *
 * @param c - Storybook play context.
 * @returns The reveal button.
 */
const revealOf = (c: Ctx) => q(c, 'reveal') as HTMLButtonElement;
/**
 * Query the copy button element.
 *
 * @param c - Storybook play context.
 * @returns The copy button.
 */
const copyOf = (c: Ctx) => q(c, 'copy') as HTMLButtonElement;
/**
 * The revealed value's own span: the control's span that is not the mask band.
 *
 * @param c - Storybook play context.
 * @returns The value span element.
 */
const valueOf = (c: Ctx) => q(c, 'control')!.querySelector<HTMLElement>('span:not([data-part="mask"])')!;
/**
 * The component's polite live region: the helper, the one element here that ever carries `aria-live`.
 *
 * @param c - Storybook play context.
 * @returns The live region element, or null.
 */
const liveOf = (c: Ctx) => rootOf(c).querySelector<HTMLElement>('[aria-live="polite"]');
/**
 * The whole subtree, attributes included: a collapsed field holds no character of the raw value.
 *
 * @param c - Storybook play context.
 * @param text - Raw text to look for.
 * @returns True when the text appears in the root markup.
 */
const holds = (c: Ctx, text: string) => text.length > 0 && rootOf(c).outerHTML.includes(text);

/** Thirty-four characters, one unbroken run, so only `overflow-wrap: anywhere` can fit it in 300 px. */
const LONG = 'A1B2C3D4E5F6G7H8I9J0K1L2M3N4O5P6Q7';

const meta = {
  title: 'Console/PiiField',
  component: PiiField,
  parameters: { layout: 'centered', ds: { id: 'pii-field' } },
};
export default meta;

/** A long revealed value must not clip. At a definite 300 px container the whole value is in the DOM and
 *  none of it is elided: the span breaks inside the identifier and its own box never scrolls. */
export const LongValue = {
  args: { value: LONG, revealed: true, actor: ACTOR, label: 'National identifier', style: { width: 300 } },
  parameters: { layout: 'centered', ds: { id: 'pii-field' } },
  play: async (ctx: Ctx) => {
    const el = rootOf(ctx);
    anchored(el.getBoundingClientRect().width, 300, 4, { ...ctx, label: 'the container under test is the narrow one' });
    const value = valueOf(ctx);
    await expect(revealed(value).revealed, revealed(value).why).toBe(true);
    // The full value is the span's text; no box hides any part of it.
    await expect(value.textContent, 'the full value is present in the DOM').toBe(LONG);
    await expect(getComputedStyle(value).textOverflow, 'the value never ellipsises').not.toBe('ellipsis');
    anchored(value.scrollWidth, value.clientWidth, 1, { ...ctx, label: 'the value is never clipped sideways' });
    anchored(value.scrollHeight, value.clientHeight, 1, { ...ctx, label: 'the value is never clipped vertically' });
  },
};

/** The control names the action, not the state: "Hide" while the value is revealed, "Reveal" while it is
 *  masked. Pressing it while revealed puts the mask back and leaves no character of the value in the DOM. */
export const HideLabel = {
  args: { value: VALUE, revealed: true, actor: ACTOR, label: 'National identifier' },
  parameters: { layout: 'centered', ds: { id: 'pii-field' } },
  play: async (ctx: Ctx) => {
    const control = revealOf(ctx);
    await expect(control.textContent?.trim(), 'the revealed control names the hide it offers').toBe('Hide');
    await expect(control.getAttribute('aria-expanded'), 'and reports the value is expanded').toBe('true');
    await expect(holds(ctx, VALUE), 'the revealed value is in the DOM').toBe(true);
    await userEvent.click(control);
    await waitFor(() => expect(holds(ctx, VALUE), 'pressing it masks the value').toBe(false));
    await expect(control.textContent?.trim(), 'and the control names the reveal it now offers').toBe('Reveal');
    await expect(control.getAttribute('aria-expanded'), 'reporting collapsed').toBe('false');
  },
};

/** Copy announces its outcome in the helper's polite live region: `copied` when the write lands,
 *  `copyFailed` when the clipboard rejects or is unavailable. */
export const CopySays = {
  args: { value: VALUE, revealed: true, actor: ACTOR, label: 'National identifier' },
  parameters: { layout: 'centered', ds: { id: 'pii-field' } },
  play: async (ctx: Ctx) => {
    const stub = (writeText: () => Promise<void>) =>
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });

    stub(() => Promise.resolve());
    await userEvent.click(copyOf(ctx));
    await waitFor(() => expect(liveOf(ctx)?.textContent, 'a landed copy is announced').toContain('Copied'));
    await expect(liveOf(ctx)?.getAttribute('aria-live'), 'the announcement rides a polite region').toBe('polite');

    stub(() => Promise.reject(new Error('clipboard blocked')));
    await userEvent.click(copyOf(ctx));
    await waitFor(() => expect(liveOf(ctx)?.textContent, 'a refused copy is announced').toContain('Could not copy'));
  },
};

/** ActorMissing -- an unset actor is a GATE, not a look: the reveal control is disabled, the helper says why,
 *  the root reports `invalid`, and pressing the control emits no reveal at all. */
export const ActorMissing = {
  args: { value: VALUE, actor: NO_ACTOR, label: 'National identifier', requiresJustification: false },
  parameters: { layout: 'centered', ds: { id: 'pii-field' } },
  play: async (ctx: Ctx) => {
    await expect(revealOf(ctx).disabled, 'an unset actor disables the reveal control').toBe(true);
    await expect(rootOf(ctx).getAttribute('data-state'), 'and the field reports invalid').toContain('invalid');
    await expect(q(ctx, 'helper')!.getAttribute('data-tone'), 'the helper carries the error tone').toBe('error');
    await expect(q(ctx, 'helper')!.textContent, 'and names the missing actor').toContain('No signed-in user');
    reset();
    await userEvent.click(revealOf(ctx));
    await expect(reveals.length, 'a blocked reveal emits no trace').toBe(0);
    await expect(holds(ctx, VALUE), 'and reveals nothing').toBe(false);
  },
};

/** RequiredEmpty -- the required gate on a value that never loaded: the root reports `invalid`, the control
 *  is both `aria-required` and `aria-invalid`, and the helper states the fault. */
export const RequiredEmpty = {
  args: { ...REQUIRED_EMPTY },
  parameters: { layout: 'centered', ds: { id: 'pii-field' } },
  play: async (ctx: Ctx) => {
    const control = q(ctx, 'control')!;
    await expect(rootOf(ctx).getAttribute('data-state'), 'a required field with no value reports invalid').toContain('invalid');
    await expect(control.getAttribute('aria-required'), 'the control is required').toBe('true');
    await expect(control.getAttribute('aria-invalid'), 'and reports the fault').toBe('true');
    await expect(q(ctx, 'helper')!.getAttribute('data-tone'), 'the helper carries the error tone').toBe('error');
    await expect(q(ctx, 'helper')!.textContent, 'and states the fault').toContain('This field is required');
  },
};
