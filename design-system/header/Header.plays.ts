/**
 * Header play tests: landmarks, brand, controls, menu toggle and geometry.
 */
import { expect, userEvent } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import { translatorFor } from '../messages';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Finds one data-part element within the canvas.
 *
 * @param ctx - The play context.
 * @param name - The data-part name.
 * @returns The element or null.
 */
const part = (ctx: Ctx, name: string): HTMLElement | null =>
  ctx.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Finds all elements with a data-part within the canvas.
 *
 * @param ctx - The play context.
 * @param name - The data-part name.
 * @returns The matching elements.
 */
const parts = (ctx: Ctx, name: string): HTMLElement[] =>
  Array.from(ctx.canvasElement.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
/**
 * Returns the bounding box of an element.
 *
 * @param el - The element to measure.
 * @returns Its bounding rect.
 */
const box = (el: HTMLElement) => el.getBoundingClientRect();
/**
 * Returns the horizontal and vertical centre of an element.
 *
 * @param el - The element to measure.
 * @returns The centre point.
 */
const centre = (el: HTMLElement) => {
  const b = box(el);
  return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The phone frame: the brand, the notifications control with its badge, and nothing that overflows. */
  Default: async (ctx) => {
    const t = translatorFor('header');
    const doc = ctx.canvasElement.ownerDocument;
    const view = doc.defaultView!;
    const root = part(ctx, 'root');
    await expect(root, 'the root part is in the frame').not.toBeNull();
    await expect(root!.tagName.toLowerCase(), 'the header is the banner landmark').toBe('header');
    await expect(root!.getAttribute('role')).toBe('banner');
    await expect(root!.getAttribute('aria-label'), "the landmark carries the page's own name").toBe(
      String(ctx.args?.['aria-label'] ?? ''),
    );
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);

    // Sticky one row; measured against its containing block's content box.
    await expect(view.getComputedStyle(root!).position).toBe('sticky');
    const host = (doc.querySelector('#storybook-root') as HTMLElement | null) ?? (root!.parentElement as HTMLElement);
    const restingTop = box(host).top + Number.parseFloat(view.getComputedStyle(host).paddingTop || '0');
    anchored(box(root!).top - restingTop + 1, 1, 1, { ...ctx, label: 'the sticky row is pinned to the top edge' });
    anchored(box(root!).height, 'component.header.height', 2, { ...ctx, label: 'the header height' });
    anchored(box(root!).width, host.clientWidth - Number.parseFloat(view.getComputedStyle(host).paddingLeft || '0') - Number.parseFloat(view.getComputedStyle(host).paddingRight || '0'), 2, { ...ctx, label: 'the header fills the room it is given' });

    // The brand: a real link to `/` carrying §79's logo, and never an empty link.
    const brand = part(ctx, 'brand');
    await expect(brand, 'the brand part is in the frame').not.toBeNull();
    await expect(brand!.tagName.toLowerCase()).toBe('a');
    await expect(brand!.getAttribute('href')).toBe('/');
    await expect(brand!.querySelector('[data-ui="logo"]'), 'the brand composes the library logo').not.toBeNull();
    await expect((brand!.textContent ?? '').trim(), 'the brand is never an empty link').not.toBe('');
    anchored(box(brand!).height, 44, 1, { ...ctx, label: 'the brand keeps the 44px target' });

    // The composed §41 bar at top placement is the only navigation landmark.
    await expect(part(ctx, 'group')!.tagName.toLowerCase()).toBe('div');
    const navs = Array.from(ctx.canvasElement.querySelectorAll('nav'));
    await expect(navs.length, 'one navigation landmark, not a nav inside a nav').toBe(1);
    await expect(navs[0].getAttribute('data-ui'), 'the nav IS the menu bar').toBe('menu-bar');

    // The controls: icon-only at this width, named from messages, 44x44 and 8px apart.
    const triggers = parts(ctx, 'trigger');
    await expect(triggers.length, 'the actions slot carries the declared controls').toBe(2);
    await expect(part(ctx, 'icon')).not.toBeNull();
    for (const control of [...triggers, part(ctx, 'brand')!]) {
      anchored(box(control).width, box(control).height + box(control.querySelector('[data-part="icon"], [data-ui="logo"]') as HTMLElement).width, box(control.querySelector('[data-part="icon"], [data-ui="logo"]') as HTMLElement).width, { ...ctx, label: `${control.getAttribute('aria-label')} clears the touch floor` });
      anchored(box(control).height, 44, 1, { ...ctx, label: `${control.getAttribute('aria-label')} clears the touch floor` });
      await expect(control.getAttribute('aria-label') ?? '', 'every control is named').not.toBe('');
    }
    for (let i = 1; i < triggers.length; i++) {
      const gap = box(triggers[i]).left - box(triggers[i - 1]).right;
      await expect(gap, 'adjacent controls sit at least 8px apart').toBeGreaterThanOrEqual(8 - 1);
    }
    const names = triggers.map((c) => c.getAttribute('aria-label'));
    await expect(names.some((n) => n?.startsWith(t('notifications'))), 'the notifications control is named').toBe(true);
    await expect(names.includes(t('more')), 'the overflow control is named from messages').toBe(true);

    // Unread badge tracks the count; every frame carries it, hidden when empty.
    const badge = part(ctx, 'badge');
    await expect(badge, 'the badge is a real node in every frame').not.toBeNull();
    await expect(badge!.hasAttribute('hidden')).toBe(true);

    // One row: nothing overflows the header sideways at the narrow frame.
    anchored(root!.scrollWidth, root!.clientWidth, 1, { ...ctx, label: 'the header never scrolls sideways' });
  },

  /** The held state: a control under the pointer carries it. */
  Active: async (ctx) => {
    const trigger = parts(ctx, 'trigger')[0];
    await expect(trigger).not.toBeUndefined();
    await userEvent.pointer([{ target: trigger, keys: '[MouseLeft>]' }]);
    await expect(trigger.getAttribute('data-state'), 'a held control is the active state').toBe('active');
    await userEvent.pointer([{ target: trigger, keys: '[/MouseLeft]' }]);
  },

  /** With `menuToggle`: the hamburger leads the header and opens the sidebar through the emit. */
  WithMenuToggle: async (ctx) => {
    const t = translatorFor('header');
    const doc = ctx.canvasElement.ownerDocument;
    const toggle = part(ctx, 'menu-toggle');
    const brand = part(ctx, 'brand');
    await expect(toggle, 'the toggle part renders when the page asks for it').not.toBeNull();
    await expect(toggle!.tagName.toLowerCase()).toBe('button');
    await expect(toggle!.getAttribute('aria-label')).toBe(t('menu'));
    // First in the reading order, before the brand, on both frames.
    await expect(toggle!.compareDocumentPosition(brand!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await motionSettled(ctx);
    anchored(box(toggle!).width, box(toggle!).height + box(toggle!.querySelector('[data-part="icon"]') as HTMLElement).width, box(toggle!.querySelector('[data-part="icon"]') as HTMLElement).width, { ...ctx, label: 'the menu toggle keeps the touch floor in width' });
    anchored(box(toggle!).height, 44, 1, { ...ctx, label: 'the menu toggle keeps the touch floor in height' });
    const controls = toggle!.getAttribute('aria-controls');
    await expect(controls, 'the toggle names the region it opens').toBeTruthy();
    await expect(doc.getElementById(controls!), 'the region it names is a real node').not.toBeNull();
    await expect(toggle!.getAttribute('aria-expanded')).toBe('false');
    await userEvent.click(toggle!);
    await expect(toggle!.getAttribute('aria-expanded'), 'the toggle reports the state it put the menu in').toBe('true');
    await userEvent.click(toggle!);
    await expect(toggle!.getAttribute('aria-expanded')).toBe('false');
  },

  /** Without it the toggle is absent, and the brand leads. */
  WithoutMenuToggle: async (ctx) => {
    await expect(part(ctx, 'menu-toggle'), 'no toggle without the prop').toBeNull();
    const brand = part(ctx, 'brand')!;
    const body = part(ctx, 'body')!;
    await expect(brand.parentElement === body || body.contains(brand), 'the brand leads the body').toBe(true);
  },

  /** Geometry: the glyph fills its slot, the body never scrolls and the root fills its room. */
  Geometry: async (ctx) => {
    const root = part(ctx, 'root')!;
    const body = part(ctx, 'body')!;
    // Read icon slots scoped to the actions, not the first icon in the document.
    const slots = Array.from(part(ctx, 'actions')!.querySelectorAll('[data-part="icon"]')) as HTMLElement[];
    await expect(slots.length, 'the actions draw one glyph slot per control').toBe(2);
    // The icon part is the svg itself, or wraps it when not rendered here.
    const own = slots[0].tagName.toLowerCase() === 'svg';
    const glyph = (own ? slots[0] : slots[0].querySelector('svg')) as Element | null;
    await expect(glyph, 'every declared icon slot holds a glyph').not.toBeNull();

    // glyph vs slot, and slot vs its holding control
    const slot = own ? box(slots[0].parentElement as HTMLElement) : box(slots[0]);
    await motionSettled(ctx);
    const glyphBox = glyph!.getBoundingClientRect();
    anchored(glyphBox.left + glyphBox.width / 2, slot.left + slot.width / 2, (slot.width - glyphBox.width) / 2, { ...ctx, label: 'the glyph inside its slot, in width' });
    anchored(glyphBox.top + glyphBox.height / 2, slot.top + slot.height / 2, (slot.height - glyphBox.height) / 2, { ...ctx, label: 'the glyph inside its slot, in height' });
    const control = slots[0].closest('[data-part="trigger"]') as HTMLElement;
    anchored((glyphBox.top + glyphBox.height / 2), centre(control).y, 2, {
      ...ctx,
      label: 'the glyph centre against its control centre',
    });

    anchored(box(root).height, 'component.header.height', 2, { ...ctx, label: 'the header height' });
    anchored(body.scrollHeight, body.clientHeight, 1, { ...ctx, label: 'the body never scrolls inside its own box' });
    anchored(root.scrollWidth, root.clientWidth, 1, { ...ctx, label: 'the header never scrolls sideways' });
    // icon rule: a slot never falls below the 44px touch floor
    anchored(slot.width, 'size.6', 1, { ...ctx, label: 'the icon slot keeps the touch floor' });
    anchored(box(part(ctx, 'brand')!).height, 44, 1, { ...ctx, label: 'the brand keeps the 44px target' });
  },
};
