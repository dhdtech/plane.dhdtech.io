/** Storybook play functions for the MessagesProvider states and geometry checks. */
import { expect } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Query the root element in the story canvas.
 *
 * @param c - Storybook canvas context.
 * @returns The root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Query one sample element in the story canvas.
 *
 * @param c - Storybook canvas context.
 * @param key - Sample key.
 * @returns The sample element or null.
 */
const sample = (c: Ctx, key: string) =>
  c.canvasElement.querySelector(`[data-sample="${key}"]`) as HTMLElement | null;

/**
 * The room the story is given -- the host's own content box, read fresh rather than declared.
 *
 * @param c - Storybook canvas context.
 * @returns The host content width in CSS px.
 */
const given = (c: Ctx) => {
  const doc = c.canvasElement.ownerDocument;
  const host = doc.querySelector('#storybook-root') ?? doc.body;
  const cs = doc.defaultView!.getComputedStyle(host);
  return host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: one consumer inside the provider, rendering the one message the provider supplies. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root is in the frame').not.toBeNull();
    await expect(root!.getAttribute('data-ui'), 'the root carries the component hook').toBe('messages-provider');
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
    // Locale resolution: the prop wins, and the resolved locale is stated on the frame.
    await expect(root!.getAttribute('lang'), 'the resolved locale is declared on the root').toBe('en-US');
    // Declare the document language for portalled overlays in the resolved locale.
    await expect(ctx.canvasElement.ownerDocument.documentElement.lang, 'the document language is declared').toBe('en-US');
    // The consumer renders inside the provider with the catalogue value for that key.
    const message = sample(ctx, 'message');
    await expect(message, 'the consumer renders a message').not.toBeNull();
    await expect(message!.closest('[data-part="content"]'), 'the consumer is inside the provider content').not.toBeNull();
    await expect(message!.textContent, 'the provider supplies the message the consumer renders').toBe('Notifications');
    // The frame states what the provider did: nothing else is on screen.
    const caption = sample(ctx, 'caption');
    await expect(caption?.textContent, 'the frame names the key the provider supplied').toContain('notifications-list.title');
  },

  /** Geometry: the root fills the room it is given, and the consumer content fills the root. */
  Geometry: async (ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    const host = doc.querySelector('#storybook-root') ?? doc.body;
    const root = rootOf(ctx)!;
    await motionSettled(ctx);
    const box = (e: Element) => e.getBoundingClientRect();
    // The root's rendered width agrees with the room its host hands it.
    anchored(box(root).width, given(ctx), 2, { ...ctx, label: 'the root width against the room it is given' });
    const hostBox = box(host);
    const cs = doc.defaultView!.getComputedStyle(host);
    await expect(
      Math.abs(box(root).left - (hostBox.left + parseFloat(cs.paddingLeft || '0'))),
      'the root starts at the host content box, never before it',
    ).toBeLessThanOrEqual(1);
    // The consumer content fills the root instead of escaping it.
    const child = sample(ctx, 'message')!.parentElement as HTMLElement;
    anchored(child.getBoundingClientRect().width, root.clientWidth, 1, {
      ...ctx,
      label: 'the consumer content against the root it was given',
    });
  },
};
