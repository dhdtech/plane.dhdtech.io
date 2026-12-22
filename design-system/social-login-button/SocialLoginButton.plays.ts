/** Play registry for SocialLoginButton covering resting, disabled, focus, pressed and geometry. */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the root button in the play canvas.
 * @param c - Play context containing the canvas element.
 * @returns Root button element, or null when absent.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLButtonElement | null;
/**
 * Find one named part in the play canvas.
 * @param c - Play context containing the canvas element.
 * @param name - Value of the data-part attribute to find.
 * @returns Matching element, or null when absent.
 */
const partOf = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Read the root button's data-state attribute.
 * @param c - Play context containing the canvas element.
 * @returns Current data-state value, or an empty string.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
const HEIGHT = 'component.social.height';

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: enabled, named by its label, at the declared height and the touch floor. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root button is in the frame').not.toBeNull();
    await expect(root!.disabled, 'the resting button is not disabled').toBe(false);
    await expect(root!.getAttribute('data-state'), 'the resting button carries no state').toBeNull();
    await expect(root!.getAttribute('aria-disabled'), 'the resting button is not announced as disabled').toBeNull();
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
    // The declared height is a token, never a number written into a class.
    anchored(root!.getBoundingClientRect().height, HEIGHT, 1, { ...ctx, label: 'the root height' });
    anchored(root!.getBoundingClientRect().width, (() => { const h = root!.ownerDocument.querySelector('#storybook-root') ?? root!.ownerDocument.body; const s = getComputedStyle(h); return h.clientWidth - parseFloat(s.paddingLeft || '0') - parseFloat(s.paddingRight || '0'); })(), 2, { ...ctx, label: 'the root clears the touch floor' });
    // The accessible name is the label; the mark's empty alt contributes nothing.
    const label = partOf(ctx, 'label')!.textContent ?? '';
    await expect(label, 'the label carries the provider message').not.toBe('');
    await expect(root!.textContent?.trim(), 'the button is named by its label').toBe(label.trim());
    // Every provider's own file is placed, so the resting frame paints its mark.
    const mark = partOf(ctx, 'mark') as HTMLImageElement | null;
    await expect(mark, 'the provider mark renders').not.toBeNull();
    await waitFor(() => expect(mark!.naturalWidth, 'the mark file decoded').not.toBe(0));
    await expect(revealed(mark!).revealed, revealed(mark!).why).toBe(true);
  },

  /** Disabled: out of the tab order, and activation emits nothing. */
  Disabled: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root!.disabled, 'a disabled button is not focusable').toBe(true);
    await expect(stateOf(ctx), 'the disabled state is on the root').toContain('disabled');
    await motionSettled(ctx);
    anchored(root!.getBoundingClientRect().height, HEIGHT, 1, { ...ctx, label: 'the disabled height' });
    root!.focus();
    await expect(root!.ownerDocument.activeElement, 'a disabled button refuses focus').not.toBe(root);
  },

  /** Focused: no arg can express it, so the story is the gesture. */
  Focused: async (ctx) => {
    const root = rootOf(ctx)!;
    root.focus();
    await waitFor(() => expect(stateOf(ctx), 'a focused button carries the focused state').toContain('focused'));
    await expect(root.ownerDocument.activeElement, 'the focused button holds the focus').toBe(root);
    // The ring is declared with the token utilities the library's focus contract names.
    await expect(root.className, 'the focus ring is declared on the control').toMatch(/focus-visible:ring-/);
    await expect(root.className, 'the focus ring reads the token, never a literal').toContain('ring-focus-ring');
  },

  /** Pressed: the pointer-held state, which no arg can express -- the story is the gesture. */
  Pressed: async (ctx) => {
    const root = rootOf(ctx)!;
    await userEvent.pointer([{ target: root, keys: '[MouseLeft>]' }]);
    await expect(stateOf(ctx), 'a held pointer puts the button in its pressed state').toContain('pressed');
  },

  /** Geometry: the label is whole, it leads where a mark would, and the button is one row of equal height. */
  Geometry: async (ctx) => {
    const root = rootOf(ctx)!;
    const label = partOf(ctx, 'label') as HTMLElement;
    // text: whole -- one line, in full, never wrapped or ellipsised.
    await motionSettled(ctx);
    await expect(getComputedStyle(label).textOverflow, 'the label never ellipsises').not.toBe('ellipsis');
    anchored(label.scrollWidth, label.clientWidth, 1, { ...ctx, label: 'a whole label is never clipped by its own box' });
    anchored(label.scrollHeight, label.clientHeight, 1, { ...ctx, label: 'the label stays on one line' });
    // The mark leads the row, the label follows: measured against each other.
    const mark = partOf(ctx, 'mark') as HTMLImageElement | null;
    await expect(mark, 'the provider mark renders').not.toBeNull();
    await expect(mark!.tagName.toLowerCase(), 'the mark is an image').toBe('img');
    await waitFor(() => expect(mark!.naturalWidth, 'the mark file decoded').not.toBe(0));
    await expect(revealed(mark!).revealed, revealed(mark!).why).toBe(true);
    const mb = mark!.getBoundingClientRect();
    const markArea = mb.width * mb.height;
    await expect(markArea, 'the mark is drawn').not.toBe(0);
    const lb = label.getBoundingClientRect();
    const rb = root.getBoundingClientRect();
    const rs = getComputedStyle(root);
    anchored(
      mb.left,
      rb.left + parseFloat(rs.borderLeftWidth || '0') + parseFloat(rs.paddingLeft || '0'),
      1,
      { ...ctx, label: 'the mark leads the content box' },
    );
    anchored(
      lb.left,
      mb.left + mb.width + (parseFloat(rs.columnGap || '0') || 0),
      2,
      { ...ctx, label: 'the label follows the mark and its gap' },
    );
    // The root height against its token, and its width against the room it is given.
    anchored(root.getBoundingClientRect().height, HEIGHT, 1, { ...ctx, label: 'the root height' });
    const host = root.ownerDocument.querySelector('#storybook-root') ?? root.ownerDocument.body;
    const hostStyle = getComputedStyle(host);
    const given = host.clientWidth - parseFloat(hostStyle.paddingLeft || '0') - parseFloat(hostStyle.paddingRight || '0');
    anchored(root.getBoundingClientRect().width, given, 2, { ...ctx, label: 'the root against its host' });
  },

  /** Every provider's official file is placed in this template, so the optional `mark` frame renders the
   *  provider's own logo: present, decoded, visible and non-zero, with the label beside it still naming the
   *  provider. A provider whose file is absent stays a valid state in the component (the `mark` part is
   *  optional), but no provider in this template is in it. */
  WithMark: async (ctx) => {
    const mark = partOf(ctx, 'mark') as HTMLImageElement | null;
    await expect(mark, 'the provider mark renders').not.toBeNull();
    await waitFor(() => expect(mark!.naturalWidth, 'the mark file decoded').not.toBe(0));
    await expect(mark!.complete, 'the mark request completed').toBe(true);
    await motionSettled(ctx);
    const mb = mark!.getBoundingClientRect();
    const markArea = mb.width * mb.height;
    await expect(markArea, 'the mark has a non-zero box').not.toBe(0);
    await expect(revealed(mark!).revealed, revealed(mark!).why).toBe(true);
    const label = partOf(ctx, 'label') as HTMLElement | null;
    await expect(label, 'the label renders beside the mark').not.toBeNull();
    await expect(label!.textContent?.trim(), 'the label is the provider sentence').not.toBe('');
    await expect(revealed(label!).revealed, revealed(label!).why).toBe(true);
    // The mark never changes the button's declared height.
    const labelRoot = partOf(ctx, 'root') as HTMLElement | null;
    await expect(labelRoot, 'the root renders').not.toBeNull();
    anchored(labelRoot!.getBoundingClientRect().height, HEIGHT, 1, { ...ctx, label: 'the marked root height' });
  },
};
