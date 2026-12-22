/** InlineAlert play definitions covering states, actions, and geometry. */
import { expect, userEvent } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import { defaultMessage } from '../messages';
import { actions, dismissals } from './InlineAlert.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the alert root element in the story canvas.
 *
 * @param c - Play context with the canvas element.
 * @returns Root element, or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Find a named alert part in the story canvas.
 *
 * @param c - Play context with the canvas element.
 * @param n - Part name to look up.
 * @returns Matching element, or null.
 */
const partOf = (c: Ctx, n: string) => c.canvasElement.querySelector(`[data-part="${n}"]`) as HTMLElement | null;
/**
 * Read the alert root's data-state attribute.
 *
 * @param c - Play context with the canvas element.
 * @returns State string, or empty when absent.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * Get the story canvas window.
 *
 * @param c - Play context with the canvas element.
 * @returns Owner window.
 */
const view = (c: Ctx) => c.canvasElement.ownerDocument.defaultView!;
/**
 * Compute the content width available to the story host.
 *
 * @param c - Play context with the canvas element.
 * @returns Available content width in pixels.
 */
const given = (c: Ctx) => {
  const doc = c.canvasElement.ownerDocument;
  const host = doc.querySelector('#storybook-root') ?? doc.body;
  const cs = doc.defaultView!.getComputedStyle(host);
  return host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
};
/**
 * Resolve CSS custom properties through a temporary probe element.
 *
 * @param c - Play context with the canvas element.
 * @param css - Property-to-token map to resolve.
 * @returns Resolved computed values joined by `|`.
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
  /** The resting frame: an urgent tone announces itself, on the pair the contract declares, with no controls. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root is in the frame').not.toBeNull();
    await expect(root!.getAttribute('data-ui'), 'the root carries the component hook').toBe('inline-alert');
    await expect(stateOf(ctx), 'a resting alert is open').toBe('open');
    await expect(root!.getAttribute('role'), 'an urgent tone interrupts').toBe('alert');
    await expect(root!.getAttribute('aria-label'), 'the alert is named by its title').toBe(
      'Could not save work item',
    );
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);

    // The declared contrast pair is the one actually painted on the alert.
    const css = view(ctx).getComputedStyle(root!);
    const pair = probe(ctx, { color: 'var(--color-text-body)', 'background-color': 'var(--color-surface-alert)' });
    await expect(`${css.color}|${css.backgroundColor}`, 'the alert paints the declared pair').toBe(pair);

    const header = partOf(ctx, 'header')!;
    const body = partOf(ctx, 'body')!;
    await expect(header.tagName.toLowerCase(), 'the header is the declared heading element').toBe('h3');
    await expect(body.tagName.toLowerCase(), 'the body is the declared paragraph').toBe('p');
    await expect(header.textContent, 'the header renders the title prop').toBe('Could not save work item');
    await expect(body.textContent, 'the body renders the description prop').toContain('was not saved because your session expired');
    await expect(view(ctx).getComputedStyle(header).textOverflow, 'a wrapped header never ellipsises').not.toBe(
      'ellipsis',
    );

    // Neither control was supplied, so neither renders.
    await expect(partOf(ctx, 'close')!.hidden, 'no dismissible, no close control').toBe(true);
    await expect(partOf(ctx, 'trigger')!.hidden, 'no action, no action control').toBe(true);
  },

  /** Both controls on: each is a real, named, 44px target, and the action emits. */
  Open: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(stateOf(ctx), 'the open state is on the root').toBe('open');
    await expect(root.textContent, 'the warning copy renders').toContain('Could not save work item');

    const close = partOf(ctx, 'close')!;
    await expect(close.hidden, 'a dismissible alert offers its close control').toBe(false);
    await expect(close.getAttribute('aria-label'), 'the close control is named from the catalogue').toBe(
      defaultMessage('inline-alert', 'dismiss'),
    );
    await motionSettled(ctx);
    anchored(close.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the close height' });
    anchored(close.getBoundingClientRect().width, 44, 1, { ...ctx, label: 'the close width' });

    const trigger = partOf(ctx, 'trigger')!;
    await expect(trigger.hidden, 'an action alert offers its action control').toBe(false);
    await expect(trigger.textContent, 'the action is named from the catalogue').toBe(
      defaultMessage('inline-alert', 'action'),
    );
    await expect(trigger.tagName.toLowerCase(), 'the action is a real button').toBe('button');
    await expect(view(ctx).getComputedStyle(trigger).textOverflow, 'a whole label never ellipsises').not.toBe(
      'ellipsis',
    );
    anchored(trigger.scrollWidth, trigger.clientWidth, 1, { ...ctx, label: 'the whole label against its own box' });
    anchored(trigger.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the action height' });

    const before = actions.length;
    await userEvent.click(trigger);
    await expect(actions.length, 'activating the action emits it').toBe(before + 1);
    // An action is not a dismissal; the alert stays in flow until dismissed.
    await expect(stateOf(ctx), 'the action leaves the alert in place').toBe('open');
  },

  /** Closed: dismissal is a gesture reaction, emitted once, and the frame left behind carries `closed`. */
  Closed: async (ctx) => {
    const before = dismissals.length;
    await userEvent.click(partOf(ctx, 'close')!);
    await expect(dismissals.length, 'the close control emits onDismiss').toBe(before + 1);
    await expect(stateOf(ctx), 'the dismissed frame carries the closed state').toContain('closed');
    const root = rootOf(ctx)!;
    await motionSettled(ctx);
    await expect(revealed(root).revealed, 'a dismissed alert is out of the way').toBe(false);
    await expect(root.isConnected, 'the root a `one` part declares stays in the frame').toBe(true);
  },

  /** Geometry: the header and the body share one column, the glyph fills its token slot, and the root fills its room. */
  Geometry: async (ctx) => {
    const root = rootOf(ctx)!;
    const header = partOf(ctx, 'header')!;
    const body = partOf(ctx, 'body')!;
    // Header and body share one column start; an icon must not shove either.
    await motionSettled(ctx);
    anchored(header.getBoundingClientRect().left, body.getBoundingClientRect().left, 1, {
      ...ctx,
      label: 'the header inset against the body',
    });
    const glyph = partOf(ctx, 'icon')!;
    const slot = glyph.parentElement as HTMLElement;
    anchored(slot.getBoundingClientRect().width, 'icon.size.md', 1, {
      ...ctx,
      label: 'the icon slot against the icon size token',
    });
    anchored(glyph.getBoundingClientRect().width, slot.getBoundingClientRect().width, 1, {
      ...ctx,
      label: 'the glyph width against its slot',
    });
    anchored(glyph.getBoundingClientRect().height, slot.getBoundingClientRect().height, 1, {
      ...ctx,
      label: 'the glyph height against its slot',
    });
    // An in-flow alert is never fixed or sticky, so it needs no safe-area inset.
    anchored(body.scrollHeight, body.clientHeight, 1, { ...ctx, label: 'the body against its own box' });
    await expect(view(ctx).getComputedStyle(root).position, 'the alert stays in the content flow').toBe('static');
    // The root's rendered width against the room its host hands it.
    anchored(root.getBoundingClientRect().width, given(ctx), 2, {
      ...ctx,
      label: 'the root width against the room it is given',
    });
  },
};
