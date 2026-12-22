/** Play assertions for the ErrorState stories.
 *  Geometry compares a band around a declared reference, never a one-sided value.
 */
import { expect, userEvent } from 'storybook/test';
import { anchored, motionSettled, revealed } from '../core/_kit/visual';
import { retries } from './ErrorState.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/** Returns the named part in the frame, or null when absent.
 *  @param ctx - the play context.
 *  @param part - the data-part name.
 *  @returns The matching element or null.
 */
const at = (ctx: Ctx, part: string) => ctx.canvasElement.querySelector(`[data-part="${part}"]`) as HTMLElement | null;
/** Returns the named part or fails when it is absent.
 *  @param ctx - the play context.
 *  @param part - the data-part name.
 *  @returns The present element.
 */
const need = (ctx: Ctx, part: string): HTMLElement => {
  const el = at(ctx, part);
  expect(el, `the ${part} part is not in the frame`).not.toBeNull();
  return el as HTMLElement;
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: an alert that carries the server's message and one retry target. */
  Default: async (ctx) => {
    const root = need(ctx, 'root');
    const body = need(ctx, 'body');
    const trigger = need(ctx, 'trigger') as HTMLButtonElement;

    await motionSettled(ctx);
    await expect(root.getAttribute('role'), 'the error state is an alert').toBe('alert');
    await expect(root.getAttribute('data-state'), 'the state is what this component IS').toBe('error');
    await expect(body.textContent, 'the body carries the message').toBe(String(ctx.args?.message ?? ''));
    // The retry label comes from the messages catalogue, never from a literal here.
    await expect(trigger.textContent?.trim(), 'the retry label is the catalogue default').toBe('Retry');
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);

    // The declared naming channel: the message names the alert.
    const labelledby = root.getAttribute('aria-labelledby');
    await expect(labelledby, 'the alert is named by its message').not.toBeNull();
    await expect(ctx.canvasElement.ownerDocument.getElementById(String(labelledby)), 'the name IS the body').toBe(body);

    // The declared effect: `payload: void` -- the handler is called with NO arguments.
    retries.length = 0;
    await userEvent.click(trigger);
    await expect(retries, 'activating the trigger calls onRetry with no arguments').toEqual([[]]);
  },

  /** `error` is the component's own state; every declared part is in the frame. */
  Error: async (ctx) => {
    const root = need(ctx, 'root');
    for (const part of ['icon', 'body', 'trigger']) {
      await expect(at(ctx, part), `the ${part} part is in the error frame`).not.toBeNull();
    }
    await expect(root.getAttribute('data-state'), 'the error frame carries the error state').toBe('error');
    await motionSettled(ctx);
    await expect(revealed(need(ctx, 'body')).revealed, 'the message is painted').toBe(true);
  },

  /** The mark is decorative and sized by a token; the message wraps and never scrolls. */
  Geometry: async (ctx) => {
    const icon = need(ctx, 'icon');
    const body = need(ctx, 'body');
    const trigger = need(ctx, 'trigger');
    const box = (el: HTMLElement) => el.getBoundingClientRect();
    const doc = ctx.canvasElement.ownerDocument;

    anchored(box(icon).width, 'icon.size.md', 1, { ...ctx, label: 'the icon size' });
    anchored(box(icon).height, 'icon.size.md', 1, { ...ctx, label: 'the icon size' });

    // Long server text wraps: an unbreakable token breaks instead of scrolling its box.
    await expect(doc.defaultView!.getComputedStyle(body).overflowWrap, 'an unbreakable token may break anywhere').toBe(
      'anywhere',
    );
    anchored(body.scrollHeight, body.clientHeight, 1, { ...ctx, label: 'the message never scrolls inside its own box' });

    anchored(box(body).top - box(icon).bottom, 'space.3', 1, { ...ctx, label: 'the icon-to-message gap' });

    // The one user target is under the thumb and full width at this frame.
    anchored(box(trigger).height, 44, 1, { ...ctx, label: 'the retry height' });
    anchored(Math.min(box(trigger).width, 44), 44, 1, { ...ctx, label: 'the retry clears the touch floor' });
    anchored(
      (box(trigger).left + box(trigger).right) / 2,
      box(need(ctx, 'root')).left + box(need(ctx, 'root')).width / 2,
      (box(need(ctx, 'root')).width - box(trigger).width) / 2,
      { ...ctx, label: 'the retry never runs wider than the message column' },
    );
  },
};
