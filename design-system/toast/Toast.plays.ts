/**
 * Play functions for the Toast story, asserting states, painting and geometry.
 */
import { expect, userEvent } from 'storybook/test';
import { anchorPx, anchored, motionSettled, revealed } from '../core/_kit/visual';
import { defaultMessage } from '../messages';
import { actions } from './Toast.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
// The stack is portalled to the layer root; read parts from the document.
/**
 * Find the toast root element in the document.
 *
 * @param c - The play context.
 * @returns The root element, or null.
 */
const rootOf = (c: Ctx) =>
  c.canvasElement.ownerDocument.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Find a toast part element in the document.
 *
 * @param c - The play context.
 * @param n - The data-part name.
 * @returns The matching element, or null.
 */
const partOf = (c: Ctx, n: string) =>
  c.canvasElement.ownerDocument.querySelector(`[data-part="${n}"]`) as HTMLElement | null;
/**
 * Read the root element's data-state attribute.
 *
 * @param c - The play context.
 * @returns The state string, or an empty string.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * Return the document's default view.
 *
 * @param c - The play context.
 * @returns The window object for the story document.
 */
const view = (c: Ctx) => c.canvasElement.ownerDocument.defaultView!;

/**
 * What a token resolves to once painted -- the reference a token comparison is banded against.
 *
 * @param c - The play context.
 * @param css - CSS property to token mappings.
 * @returns The resolved computed values joined by a pipe.
 */
const probe = (c: Ctx, css: Record<string, string>): string => {
  const doc = c.canvasElement.ownerDocument;
  const el = doc.createElement('div');
  for (const [property, token] of Object.entries(css)) el.style.setProperty(property, token);
  doc.body.append(el);
  const read = doc.defaultView!.getComputedStyle(el);
  const out = Object.keys(css).map((property) => read.getPropertyValue(property)).join('|');
  el.remove();
  return out;
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: open, announced politely, and painted with the pair the contract declares. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root is in the frame').not.toBeNull();
    // The entrance transform moves the box; measure rects at rest.
    await motionSettled(ctx);
    await expect(root!.getAttribute('data-ui'), 'the root carries the component hook').toBe('toast');
    await expect(stateOf(ctx), 'a resting toast is open').toBe('open');
    await expect(root!.getAttribute('role'), 'the toast announces itself as a status').toBe('status');
    await expect(root!.getAttribute('aria-live'), 'and politely').toBe('polite');
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);

    // The toast paints the declared pair and follows the theme, not inverting it.
    const css = view(ctx).getComputedStyle(root!);
    const pair = probe(ctx, {
      color: 'var(--color-text-body)',
      'background-color': 'var(--component-toast-bg)',
    }).split('|');
    await expect(`${css.color}|${css.backgroundColor}`, 'the toast paints the declared pair').toBe(
      `${pair[0]}|${pair[1]}`,
    );
    await expect(css.zIndex, 'the toast renders at the layer.toast layer').toBe(
      probe(ctx, { 'z-index': 'var(--layer-toast)' }),
    );

    const body = partOf(ctx, 'body')!;
    await expect(body.textContent, 'the message is the one the page handed in').toBe(
      'Work item updated.',
    );
    anchored(body.scrollWidth, body.clientWidth, 1, { ...ctx, label: 'the message against its own box' });

    // The action control: a real target, named from the catalogue, one line in full.
    const trigger = partOf(ctx, 'trigger')!;
    await expect(trigger.tagName.toLowerCase(), 'the action is a real button').toBe('button');
    await expect(trigger.textContent, 'the action is named from the catalogue').toBe(defaultMessage('toast', 'action'));
    await expect(view(ctx).getComputedStyle(trigger).textOverflow, 'a whole label never ellipsises').not.toBe('ellipsis');
    anchored(trigger.scrollWidth, trigger.clientWidth, 1, { ...ctx, label: 'the whole label against its own box' });
    anchored(trigger.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the action height' });
    // The action runs the caller's own effect, not a second dismissal.
    await userEvent.click(trigger);
    await expect(actions, 'the action runs the effect the caller supplied').toContain('action');

    // `close` is icon-only: its name is the built-in word, and it is a 44x44 target.
    const close = partOf(ctx, 'close')!;
    await expect(close.getAttribute('aria-label'), 'the close control is named from the catalogue').toBe(
      defaultMessage('toast', 'dismiss'),
    );
    await expect(close.textContent, 'close is icon-only, so it carries no visible text').toBe('');
    anchored(close.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the close height' });
    anchored(close.getBoundingClientRect().width, 44, 1, { ...ctx, label: 'the close width' });

    // bottom-right clears the pinned footer, and the corner sits space.4 inside.
    const vw = view(ctx);
    anchored(vw.innerWidth - root!.getBoundingClientRect().right, 'space.4', 1, {
      ...ctx,
      label: 'the inset from the viewport edge',
    });
    anchored(
      vw.innerHeight - root!.getBoundingClientRect().bottom,
      anchorPx(ctx, 'component.footer.height') + anchorPx(ctx, 'space.4'),
      1,
      { ...ctx, label: 'the gap above the pinned footer' },
    );
  },

  /** `top-left`, the error tone: the corner moves and the root is backed by the error token, not the info one. */
  Open: async (ctx) => {
    const root = rootOf(ctx)!;
    // Same as Default: read the box at rest, after the entrance transform.
    await motionSettled(ctx);
    await expect(stateOf(ctx), 'the open state is on the root').toBe('open');
    await expect(root.getAttribute('role'), 'an error toast interrupts as an alert').toBe('alert');
    await expect(root.getAttribute('aria-live'), 'and assertively').toBe('assertive');
    await expect(root.textContent, 'the error message renders').toContain('The import failed');
    const glyph = partOf(ctx, 'icon')!;
    await expect(glyph.tagName.toLowerCase(), 'the icon part is the glyph itself').toBe('svg');
    const css = view(ctx).getComputedStyle(root);
    await expect(css.borderInlineStartColor, 'the error tone backs the root').toBe(
      probe(ctx, { 'border-inline-start-color': 'var(--color-error)' }),
    );
    // top-left: the toast sits space.4 from the top and inline start edges.
    anchored(root.getBoundingClientRect().left, anchorPx(ctx, 'space.4'), 1, {
      ...ctx,
      label: 'the inset from the viewport edge',
    });
    anchored(root.getBoundingClientRect().top, anchorPx(ctx, 'space.4'), 1, {
      ...ctx,
      label: 'the inset from the top edge',
    });
  },

  /** Closed: dismissal is a gesture reaction, and the frame a dismissed toast leaves carries `closed`. */
  Closed: async (ctx) => {
    const close = partOf(ctx, 'close')!;
    await userEvent.click(close);
    await expect(stateOf(ctx), 'the dismissed frame carries the closed state').toContain('closed');
    const root = rootOf(ctx)!;
    await expect(revealed(root).revealed, 'a dismissed toast is out of the way').toBe(false);
    await expect(revealed(root).why, 'and it left by leaving the flow').toContain('no box');
    await expect(root.isConnected, 'the root a `one` part declares stays in the frame').toBe(true);
  },

  /** Geometry: the glyph fills its token slot, the body does not scroll, and the wrapper has extent. */
  /** Loading: the busy tone carries aria-busy, a spinning loader and its loading label. */
  Loading: async (ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    const root = doc.querySelector('[data-ui="toast"][data-part="root"]') as HTMLElement | null;
    await expect(root, 'the loading toast renders').not.toBeNull();
    await expect(root!.getAttribute('data-state'), 'the loading state is carried').toContain('loading');
    await expect(root!.getAttribute('aria-busy'), 'the toast is announced busy').toBe('true');
    await expect(root!.getAttribute('role'), 'the loading toast is a polite status').toBe('status');
    await expect(doc.querySelector('[data-part="body"]')?.textContent, 'the loading label renders').toBe('Uploading work items…');
  },

  Geometry: async (ctx) => {
    const glyph = partOf(ctx, 'icon')!;
    const slot = glyph.parentElement as HTMLElement;
    anchored(glyph.getBoundingClientRect().width, slot.getBoundingClientRect().width, 1, {
      ...ctx,
      label: 'the glyph width against its slot',
    });
    anchored(glyph.getBoundingClientRect().height, slot.getBoundingClientRect().height, 1, {
      ...ctx,
      label: 'the glyph height against its slot',
    });
    anchored(slot.getBoundingClientRect().width, 'icon.size.md', 1, {
      ...ctx,
      label: 'the slot against the icon size token',
    });
    const body = partOf(ctx, 'body')!;
    anchored(body.scrollHeight, body.clientHeight, 1, { ...ctx, label: 'the body against its own box' });
    const root = rootOf(ctx)!;
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
    // A pinned root resolves against its wrapper; a collapsed wrapper loses it.
    anchored(root.parentElement!.getBoundingClientRect().width, view(ctx).innerWidth, 1, {
      ...ctx,
      label: 'the containing block against the viewport',
    });
  },
};
