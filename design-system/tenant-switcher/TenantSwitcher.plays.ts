/** Storybook play functions for the TenantSwitcher states and geometry checks. */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import type { TenantScope } from '../types';
import { changes, reset } from './TenantSwitcher.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Return the play frame's document for portaled part queries.
 *
 * @param c - Storybook canvas context.
 * @returns The owner document.
 */
const docOf = (c: Ctx) => c.canvasElement.ownerDocument;
/**
 * Query one page part by name.
 *
 * @param c - Storybook canvas context.
 * @param part - Declared part name.
 * @returns The part element or null.
 */
const q = (c: Ctx, part: string) => docOf(c).querySelector(`[data-part="${part}"]`) as HTMLElement | null;
/**
 * Query the root element.
 *
 * @param c - Storybook canvas context.
 * @returns The root element.
 */
const rootOf = (c: Ctx) => q(c, 'root')!;
/**
 * Read the root's state attribute.
 *
 * @param c - Storybook canvas context.
 * @returns The root data-state text.
 */
const stateOf = (c: Ctx) => rootOf(c).getAttribute('data-state') ?? '';
/**
 * Query the trigger button.
 *
 * @param c - Storybook canvas context.
 * @returns The trigger button element.
 */
const triggerOf = (c: Ctx) => q(c, 'trigger') as HTMLButtonElement;
/**
 * Read the scopes passed through story args.
 *
 * @param c - Storybook canvas context.
 * @returns The granted tenant scopes.
 */
const scopesOf = (c: Ctx) => (c.args?.scopes ?? []) as TenantScope[];
/**
 * Query every scope item in the canvas.
 *
 * @param c - Storybook canvas context.
 * @returns All item elements.
 */
const itemsOf = (c: Ctx) => Array.from(docOf(c).querySelectorAll('[data-part="panel"] [data-part="item"]')) as HTMLElement[];
/**
 * Find the currently checked scope item.
 *
 * @param c - Storybook canvas context.
 * @returns The checked item or null.
 */
const checkedOf = (c: Ctx) => itemsOf(c).find((el) => el.getAttribute('aria-checked') === 'true') ?? null;
/**
 * Click the trigger and wait for the panel to open.
 *
 * @param c - Storybook canvas context.
 * @returns The rendered item elements.
 */
const open = async (c: Ctx) => {
  await userEvent.click(triggerOf(c));
  await waitFor(() => expect(q(c, 'panel')!.hidden, 'the trigger opens the panel').toBe(false));
  return itemsOf(c);
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: closed, tappable, and carrying the environment marker in words. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await motionSettled(ctx);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
    await expect(stateOf(ctx), 'the panel starts closed').toBe('closed');
    const trigger = triggerOf(ctx);
    await expect(trigger.tagName).toBe('BUTTON');
    await expect(trigger.getAttribute('aria-haspopup'), 'the trigger is the popup control').toBe('menu');
    await expect(trigger.getAttribute('aria-expanded')).toBe('false');
    await expect(trigger.getAttribute('aria-label'), "the trigger's accessible name is the acting scope").toBe('Acme Industries — Staging');
    await expect(q(ctx, 'panel')!.hidden, 'no panel while closed').toBe(true);
    anchored(trigger.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the trigger height' });
    anchored(Math.min(trigger.getBoundingClientRect().width, 44), 44, 1, { ...ctx, label: 'the trigger clears the touch floor' });
    // The marker is text plus a glyph, never colour alone, and readable while closed.
    const marker = q(ctx, 'state')!;
    await expect(marker.hidden, 'a non-production scope renders its marker').toBe(false);
    await expect(marker.textContent, 'as the environment name in words').toContain('STAGING');
    await expect(marker.querySelector('svg'), 'beside a glyph, never colour alone').not.toBeNull();
  },

  /** Open: the granted set is the panel's content, and focus enters at the first item. */
  Open: async (ctx) => {
    await expect(stateOf(ctx), 'the open state is on the root').toBe('open');
    const panel = q(ctx, 'panel')!;
    await expect(panel.hidden).toBe(false);
    await expect(panel.getAttribute('role'), 'the panel is a menu').toBe('menu');
    const granted = scopesOf(ctx);
    const items = itemsOf(ctx);
    await expect(items.length, 'one item per granted scope, and never one more').toBe(granted.length);
    await motionSettled(ctx);
    for (const [index, el] of items.entries()) {
      await expect(el.getAttribute('role'), `item ${index} is a radio`).toBe('menuitemradio');
      await expect(el.textContent, `item ${index} renders its scope`).toContain(granted[index].name);
      anchored(el.getBoundingClientRect().height, 44, 1, { ...ctx, label: `item ${index} height` });
    }
    // focus.entry: the first item, whatever the acting scope is.
    await waitFor(() => expect(ctx.canvasElement.ownerDocument.activeElement, 'focus enters at the first item').toBe(items[0]));
    await expect(items.filter((el) => el.getAttribute('aria-checked') === 'true').length, 'exactly one scope is checked').toBe(1);
  },

  /** Closed: the trigger toggles the panel, and Escape closes it and returns focus to the trigger. */
  Closed: async (ctx) => {
    reset();
    await expect(stateOf(ctx)).toBe('closed');
    await expect(q(ctx, 'panel')!.hidden).toBe(true);
    await expect(triggerOf(ctx).getAttribute('aria-expanded')).toBe('false');
    await userEvent.click(triggerOf(ctx));
    await waitFor(() => expect(q(ctx, 'panel')!.hidden, 'the trigger opens it').toBe(false));
    await expect(stateOf(ctx)).toBe('open');
    // Escape closes the panel and focus.return is the trigger.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(q(ctx, 'panel')!.hidden, 'Escape closes it').toBe(true));
    await expect(stateOf(ctx)).toBe('closed');
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'focus returns to the trigger').toBe(triggerOf(ctx));
  },

  /** Selected: the acting scope is the marked one, and choosing another one emits it. */
  Selected: async (ctx) => {
    reset();
    const items = await open(ctx);
    const acting = checkedOf(ctx);
    await expect(acting, 'the acting scope is marked').not.toBeNull();
    await expect(acting!.textContent).toContain('Acme Industries — Staging');
    await expect(acting!.getAttribute('data-state'), 'selected marks the scope that will be acted in').toContain('selected');
    // The glyph is the second signal beside the tint, never the tint alone.
    await expect(acting!.querySelector('svg'), 'the marked scope carries its check glyph').not.toBeNull();
    await userEvent.click(items[2]);
    await expect(changes.length, 'choosing emits onScopeChange').toBe(1);
    await expect(changes[0].id).toBe('northwind');
    await waitFor(() => expect(q(ctx, 'panel')!.hidden, 'and the panel closes behind the choice').toBe(true));
    await expect(checkedOf(ctx)?.textContent, 'the choice becomes the acting scope').toContain('Northwind Traders');
  },

  /** Disabled: a barred scope is listed and never entered, and the trigger is never the disabled one. */
  Disabled: async (ctx) => {
    reset();
    await expect(triggerOf(ctx).disabled, 'disabled is per-item, never on the trigger').toBe(false);
    const items = await open(ctx);
    const barred = items.find((el) => el.getAttribute('aria-disabled') === 'true') ?? null;
    await expect(barred, 'a scope the user may see but not enter is declared, not inferred').not.toBeNull();
    await expect(barred!.getAttribute('data-state'), 'and it renders disabled').toContain('disabled');
    await expect(barred!.getAttribute('aria-label'), 'carrying its reason').toContain('degraded');
    await expect(barred!.textContent).toContain('Globex — Training');
    await userEvent.click(barred!);
    await expect(changes.length, 'a barred scope never becomes the acting one').toBe(0);
    await expect(q(ctx, 'panel')!.hidden, 'and the panel stays open on it').toBe(false);
    // Keyboard skips it: ArrowUp from the first item wraps past the barred one.
    items[0].focus();
    await userEvent.keyboard('{ArrowUp}');
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'the keyboard skips the barred scope').toBe(items[items.length - 2]);
  },

  /** Geometry: the marker sits on the trigger's own line, and the trigger is never under the floor. */
  Geometry: async (ctx) => {
    await motionSettled(ctx);
    const trigger = triggerOf(ctx).getBoundingClientRect();
    const marker = q(ctx, 'state')!.getBoundingClientRect();
    const icon = q(ctx, 'icon')!.getBoundingClientRect();
    await expect(revealed(triggerOf(ctx)).revealed, 'the trigger is drawn').toBe(true);
    anchored(trigger.height, 44, 1, { ...ctx, label: 'the trigger height' });
    // The two boxes that must agree: the trigger's centre line and the marker's.
    anchored(trigger.top + trigger.height / 2, marker.top + marker.height / 2, 2, { ...ctx, label: 'the trigger centre against the marker centre' });
    anchored(marker.left - trigger.right, 'space.2', 1, { ...ctx, label: 'the trigger leads the marker' });
    await expect(revealed(q(ctx, 'icon')!).revealed, 'the organisation glyph is drawn').toBe(true);
    const panel = q(ctx, 'panel')!;
    anchored(panel.scrollWidth + 1, panel.clientWidth + 1, 1, { ...ctx, label: 'the panel never scrolls sideways inside itself' });
  },
};
