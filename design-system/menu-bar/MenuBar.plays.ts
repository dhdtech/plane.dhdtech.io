/** MenuBar story plays: resting bar, open, closed, current, disabled, active and geometry checks. */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import { translatorFor } from '../messages';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Return the first part with the given name in the canvas.
 *
 * @param ctx - The play context.
 * @param name - The part name.
 * @returns The part element or null.
 */
const part = (ctx: Ctx, name: string): HTMLElement | null =>
  ctx.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Return every part with the given name in the canvas.
 *
 * @param ctx - The play context.
 * @param name - The part name.
 * @returns The part elements.
 */
const parts = (ctx: Ctx, name: string): HTMLElement[] =>
  Array.from(ctx.canvasElement.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
/**
 * Panels are portalled to the body, so their parts are read from the document.
 *
 * @param ctx - The play context.
 * @returns The canvas owner document.
 */
const doc = (ctx: Ctx) => ctx.canvasElement.ownerDocument;
/**
 * Return every part with the given name in the document.
 *
 * @param ctx - The play context.
 * @param name - The part name.
 * @returns The part elements.
 */
const inDoc = (ctx: Ctx, name: string): HTMLElement[] =>
  Array.from(doc(ctx).querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
/**
 * Return an element's bounding box.
 *
 * @param el - The element to measure.
 * @returns The bounding rectangle.
 */
const box = (el: HTMLElement) => el.getBoundingClientRect();
/**
 * Return the centre point of an element.
 *
 * @param el - The element to measure.
 * @returns The centre coordinates.
 */
const centre = (el: HTMLElement) => {
  const b = box(el);
  return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
};
/**
 * Return the root part's state attribute.
 *
 * @param ctx - The play context.
 * @returns The data-state string.
 */
const rootStates = (ctx: Ctx): string => part(ctx, 'root')?.getAttribute('data-state') ?? '';
/**
 * Return whether the viewport is wider than the mobile breakpoint.
 *
 * @param ctx - The play context.
 * @returns True when wide.
 */
const wide = (ctx: Ctx) => doc(ctx).defaultView!.innerWidth > 640;
/**
 * The collapsed trigger the sheet opens from, and the surface every dismissal returns focus to.
 *
 * @param ctx - The play context.
 * @returns The collapsed trigger element.
 */
const collapsed = (ctx: Ctx) => part(ctx, 'overflow')!;

/**
 * Open the collapsed sheet and assert its rows render.
 *
 * @param ctx - The play context.
 * @returns Nothing.
 */
const openSheet = async (ctx: Ctx) => {
  await userEvent.click(collapsed(ctx));
  await expect(doc(ctx).querySelector('[data-part="parent-item"], [data-part="label"]'), 'the sheet renders its rows').not.toBeNull();
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting bar: one landmark, its items in a row, nothing open and nothing stray. */
  Default: async (ctx) => {
    const t = translatorFor('menu-bar');
    const view = doc(ctx).defaultView!;
    const root = part(ctx, 'root');
    await expect(root, 'the root part is in the frame').not.toBeNull();
    await expect(root!.tagName.toLowerCase(), 'the bar is a navigation landmark').toBe('nav');
    await expect(root!.getAttribute('role') ?? 'navigation').toBe('navigation');
    await expect(root!.getAttribute('aria-label')).toBe(String(ctx.args?.['aria-label'] ?? ''));
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);

    // Section 41 is not an application menu: no menubar, menuitem or aria-haspopup.
    await expect(doc(ctx).querySelectorAll('[role="menubar"]').length).toBe(0);
    await expect(doc(ctx).querySelectorAll('[role="menuitem"]').length).toBe(0);
    await expect(doc(ctx).querySelectorAll('[aria-haspopup]').length).toBe(0);

    if (wide(ctx)) {
      // Wide: each disclosure button is a 44px target that never shrinks.
      const items = parts(ctx, 'trigger');
      await expect(items.length, 'the bar renders its top-level items in a row').toBe(2);
      for (const item of items) {
        await expect(item.tagName.toLowerCase()).toBe('button');
        await expect(item.getAttribute('aria-label') ?? (item.textContent ?? '').trim().length > 0).toBeTruthy();
        anchored(Math.min(box(item).width, 44), 44, 1, { ...ctx, label: 'a bar item clears the touch floor' });
        anchored(Math.min(box(item).height, 44), 44, 1, { ...ctx, label: 'a bar item clears the touch floor in height' });
      }
      // Every label is whole: one line, in full, never ellipsised.
      for (const label of parts(ctx, 'label')) {
        anchored(label.scrollWidth, label.clientWidth, 1, { ...ctx, label: 'a whole label is never clipped by its own box' });
        await expect(doc(ctx).defaultView!.getComputedStyle(label).textOverflow).not.toBe('ellipsis');
      }
      // The overflow trigger holds exactly the items the row had no room for.
      const overflow = part(ctx, 'overflow');
      await expect(overflow, 'the overflow trigger renders while items do not fit').not.toBeNull();
      anchored(box(overflow!).width, 44, 1, { ...ctx, label: 'the overflow trigger clears the touch floor' });
      await expect(doc(ctx).querySelectorAll('[data-part="label"]').length > 0).toBe(true);
      const lastFits = Array.from(doc(ctx).querySelectorAll('[data-part="label"]')).length;
      await userEvent.click(overflow!);
      const labels = Array.from(doc(ctx).querySelectorAll('[data-part="label"]')) as HTMLElement[];
      await expect(labels.length, 'the overflow panel adds the rows the row could not hold').toBeGreaterThan(lastFits);
      // The row still holds the items that fit, and only those moved.
      await expect(parts(ctx, 'trigger').length, 'the row keeps the items that fit').toBe(2);

      // A parent opens its own panel and never navigates (D42) on the routed event.
      const view = doc(ctx).defaultView!;
      const url = view.location.pathname;
      const parent = items[0];
      await userEvent.click(parent);
      await expect(parent.getAttribute('aria-expanded'), 'activating a parent opens its panel').toBe('true');
      await expect(inDoc(ctx, 'parent-item').length, 'the panel it opened renders its rows').toBe(1);
      await expect(view.location.pathname, 'opening a panel never changes the URL').toBe(url);

      // Hover opens the same panel; a tap on the open panel keeps it open.
      if (view.matchMedia('(hover: hover)').matches) {
        await userEvent.unhover(parent);
        await waitFor(() => expect(parent.getAttribute('aria-expanded'), 'the pointer leaving the bar closes the panel it left').toBe('false'));
        await userEvent.hover(parent);
        await waitFor(() => expect(parent.getAttribute('aria-expanded'), 'hover opens the panel after the open delay').toBe('true'));
        await userEvent.click(parent);
        await expect(parent.getAttribute('aria-expanded'), 'the tap that confirms a hovered panel keeps it open').toBe('true');
        await expect(view.location.pathname, 'the tap still never changes the URL').toBe(url);
      }

      // Escape returns focus to the trigger owning the closed panel, not overflow.
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(parent.getAttribute('aria-expanded'), 'Escape closes the panel the caret is in').toBe('false'));
      await expect(doc(ctx).activeElement, 'focus returns to the trigger that owns the closed panel').toBe(parent);
      return;
    }

    // Phone: the collapsed trigger IS the bar -- icon-only, named from messages, 44x44.
    const trigger = collapsed(ctx);
    await expect(trigger, 'the phone frame collapses the bar to one trigger').not.toBeNull();
    await expect(trigger.tagName.toLowerCase()).toBe('button');
    // The collapsed trigger is the bar: named from the forwarded label.
    await expect(trigger.getAttribute('aria-label')).toBe(String(ctx.args?.['aria-label'] ?? t('more')));
    await expect(trigger.getAttribute('aria-expanded')).toBe('false');
    anchored(box(trigger).width, 44, 1, { ...ctx, label: 'the collapsed trigger clears the touch floor in width' });
    anchored(box(trigger).height, 44, 1, { ...ctx, label: 'the collapsed trigger clears the touch floor in height' });

    // A tap opens the item set -- never a hover-only path, and no URL change.
    const before = view.location.pathname;
    await openSheet(ctx);
    await expect(view.location.pathname, 'opening a panel never changes the URL').toBe(before);
    // Non-modal sheet owned by the collapsed trigger: no scrim, no page lock.
    const dialog = doc(ctx).querySelector('[role="dialog"]') as HTMLElement | null;
    await expect(dialog, 'the sheet renders as a dialog').not.toBeNull();
    await expect(dialog!.getAttribute('aria-labelledby'), 'the sheet is labelled by its owning trigger').toBe(trigger.id);
    await expect(doc(ctx).documentElement.style.overflow, 'the sheet does not lock the page').not.toBe('hidden');
    // Escape closes it and hands focus back to the trigger that owns it.
    await userEvent.keyboard('{Escape}');
    await expect(doc(ctx).querySelector('[data-part="parent-item"]'), 'Escape closes the sheet').toBeNull();
    await expect(doc(ctx).activeElement, 'focus returns to the collapsed trigger').toBe(trigger);
    // A press outside closes the sheet -- a press, not a scrim tap.
    await userEvent.click(trigger);
    await expect(doc(ctx).querySelector('[role="dialog"]'), 'a tap reopens the sheet').not.toBeNull();
    doc(ctx).body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await expect(doc(ctx).querySelector('[role="dialog"]'), 'a press outside closes the sheet').toBeNull();
  },

  /** A panel left open: the owning trigger says so, and the panel renders its rows. */
  Open: async (ctx) => {
    const root = part(ctx, 'root')!;
    await expect(rootStates(ctx), 'the bar carries its open state').toContain('open');
    // The trigger owning the open panel reports it: collapsed on phone, item wide.
    const owner = parts(ctx, 'trigger').find((tr) => tr.getAttribute('data-item') === 'work');
    if (wide(ctx)) {
      await expect(owner, 'the item that is open is a trigger in the bar').not.toBeUndefined();
      await expect(owner!.getAttribute('aria-expanded'), 'the owning trigger reports its panel').toBe('true');
      await expect(owner!.getAttribute('aria-controls'), 'a disclosure names the region it controls').toBeTruthy();
    } else {
      await expect(collapsed(ctx), 'the collapsed bar IS the bar at this width').not.toBeNull();
      await expect(collapsed(ctx).getAttribute('aria-expanded'), 'the collapsed trigger reports its sheet').toBe('true');
    }
    const parentRow = inDoc(ctx, 'parent-item')[0];
    await expect(parentRow, "the panel's first row is the parent's own destination").not.toBeUndefined();
    await expect(parentRow.tagName.toLowerCase()).toBe('a');
    await expect(inDoc(ctx, 'label').map((l) => l.textContent)).toContain('Projects');
    if (wide(ctx)) {
      const panel = doc(ctx).getElementById(owner!.getAttribute('aria-controls')!);
      await expect(panel, 'the region it names is the open panel').not.toBeNull();
      await expect(panel!.contains(parentRow), 'the panel it names holds the rows').toBe(true);
    }
    // The panel's box stays inside the viewport.
    const sheet = parentRow.parentElement as HTMLElement;
    const b = box(sheet);
    await motionSettled(ctx);
    anchored((b.left + b.right) / 2, doc(ctx).defaultView!.innerWidth / 2, (doc(ctx).defaultView!.innerWidth - b.width) / 2, {
      ...ctx,
      label: 'the panel starts and ends inside the viewport',
    });
  },

  /** Nothing open: the bar carries `closed` and no panel renders. */
  Closed: async (ctx) => {
    await expect(rootStates(ctx), 'a bar with nothing open is closed').toContain('closed');
    const carriers = wide(ctx) ? parts(ctx, 'trigger') : [collapsed(ctx)];
    await expect(carriers.length, 'the bar renders the carriers it holds').toBe(wide(ctx) ? 2 : 1);
    for (const carrier of carriers) await expect(carrier.getAttribute('aria-expanded')).toBe('false');
    await expect(inDoc(ctx, 'parent-item'), 'no panel renders while the bar is closed').toEqual([]);
    await expect(doc(ctx).querySelector('[data-state~="open"]'), 'no carrier holds the open state').toBeNull();
  },

  /** The route signals: the leaf at the live route is `current`, on a real link. */
  Current: async (ctx) => {
    const view = doc(ctx).defaultView!;
    await expect(rootStates(ctx), 'the bar reports the route it holds').toContain('current');
    const carriers = Array.from(doc(ctx).querySelectorAll('[data-state~="current"]')) as HTMLElement[];
    const rows = carriers.filter((el) => el.tagName.toLowerCase() === 'a');
    await expect(rows.length, 'exactly one row is the current route').toBe(1);
    await expect(rows[0].getAttribute('aria-current'), 'the current route says so to a screen reader').toBe('page');
    // two things that must agree: the live route and the destination the row carries
    await expect(new URL(rows[0].getAttribute('href') ?? '', view.location.href).pathname).toBe(
      new URL(view.location.pathname, view.location.href).pathname,
    );
  },

  /** The ancestor marker is its own carrier, distinct from the leaf's. */
  ContainsCurrent: async (ctx) => {
    const root = part(ctx, 'root')!;
    const view = doc(ctx).defaultView!;
    await expect(rootStates(ctx), 'the bar reports that it holds the current route').toContain('contains-current');
    await expect(rootStates(ctx), 'and it holds the route itself').toContain('current');
    // The two markers are different carriers: the ancestor is not the leaf.
    const rows = (Array.from(doc(ctx).querySelectorAll('[data-state]')) as HTMLElement[]).filter(
      (el) => el.tagName.toLowerCase() === 'a',
    );
    const current = rows.filter((el) => (el.getAttribute('data-state') ?? '').includes('current'));
    await expect(current.length).toBe(1);
    await expect(current[0].getAttribute('data-state'), 'the leaf is current, not an ancestor').not.toContain('contains-current');
    // The ancestor carrier is visually distinct: the row weights up (ux.2 / ui.3).
    const carriers = Array.from(doc(ctx).querySelectorAll<HTMLElement>('[data-part="trigger"], [data-part="root"] a'));
    const ancestor = carriers.find((el) => (el.getAttribute('data-state') ?? '').includes('contains-current'));
    const plain = carriers.find((el) => !(el.getAttribute('data-state') ?? '').includes('contains-current'));
    await expect(ancestor, 'the ancestor of the live route is a rendered row').not.toBeUndefined();
    await expect(plain, 'a non-ancestor row is in the frame to compare against').not.toBeUndefined();
    // The cue exists at all -- a shape before colour -- and the sibling row has none.
    await motionSettled(ctx);
    await expect(
      view.getComputedStyle(ancestor!).borderInlineStartWidth,
      'the ancestor of the live route carries a leading bar, a cue beyond colour alone',
    ).not.toBe('0px');
    await expect(
      view.getComputedStyle(plain!).borderInlineStartWidth,
      'a row that is not an ancestor carries no leading bar',
    ).toBe('0px');
  },

  /** A disabled item is rendered, announced, and inert. */
  Disabled: async (ctx) => {
    if (!wide(ctx)) await openSheet(ctx);
    const row = inDoc(ctx, 'label')
      .map((l) => l.closest('[data-state~="disabled"]') as HTMLElement | null)
      .find((el): el is HTMLElement => el != null);
    await expect(row, 'the disabled item carries its state').not.toBeUndefined();
    await expect(row!.getAttribute('aria-disabled')).toBe('true');
    await expect(row!.getAttribute('href'), 'a disabled leaf carries no destination').toBeNull();
    // The state has a visual carrier too: it dims and refuses the pointer (ux.1).
    const view = doc(ctx).defaultView!;
    await motionSettled(ctx);
    await expect(Number(view.getComputedStyle(row!).opacity), 'a disabled row is dimmed').toBeLessThan(1);
    await expect(view.getComputedStyle(row!).cursor, 'a disabled row never points as a destination').toBe('not-allowed');
    const before = view.location.pathname;
    await userEvent.click(row!);
    await expect(view.location.pathname, 'a disabled row never navigates').toBe(before);
  },

  /** The focused item is the bar's active state. */
  Active: async (ctx) => {
    if (!wide(ctx)) await openSheet(ctx);
    const branch = inDoc(ctx, 'trigger')[0];
    await expect(branch, 'the sheet carries the level it drilled into').not.toBeUndefined();
    await userEvent.click(branch);
    await expect(rootStates(ctx), 'the item the bar is standing on is active').toContain('active');
  },

  /** Geometry: the glyph fills its slot, the bar fills its room and never scrolls itself. */
  Geometry: async (ctx) => {
    const root = part(ctx, 'root')!;
    const slots = parts(ctx, 'icon');
    const barItems = ctx.canvasElement.querySelectorAll('[data-bar-item]').length;
    await expect(slots.length, 'the bar declares an icon slot per item it draws').toBeGreaterThanOrEqual(barItems);
    // The icon part is the glyph where the pack renders the svg, else it wraps.
    const own = slots[0].tagName.toLowerCase() === 'svg';
    const wrapper = own ? (slots[0].parentElement as HTMLElement) : slots[0];
    const glyph = (own ? slots[0] : slots[0].querySelector('svg')) as Element | null;
    await expect(glyph, 'the icon slot holds a glyph').not.toBeNull();
    await motionSettled(ctx);
    const glyphBox = glyph!.getBoundingClientRect();
    anchored(glyphBox.width, 'icon.size.md', 1, { ...ctx, label: 'the glyph is drawn at its declared size' });
    anchored((glyphBox.left + glyphBox.right) / 2, box(wrapper).left + box(wrapper).width / 2, (box(wrapper).width - glyphBox.width) / 2, { ...ctx, label: 'the glyph sits inside its slot, horizontally' });
    anchored((glyphBox.top + glyphBox.bottom) / 2, box(wrapper).top + box(wrapper).height / 2, (box(wrapper).height - glyphBox.height) / 2, { ...ctx, label: 'the glyph sits inside its slot, vertically' });

    // The glyph's control keeps the 44px floor, and the glyph sits on its centre line.
    const control = slots[0].closest('button, a') as HTMLElement;
    await expect(control, 'the glyph is drawn in a control').not.toBeNull();
    anchored(box(control).height, 44, 1, { ...ctx, label: 'the control clears the touch floor' });
    anchored(glyphBox.top + glyphBox.height / 2, centre(control).y, 2, {
      ...ctx,
      label: 'the glyph centre against its control centre',
    });

    // The bar fills its room and never scrolls inside itself: it reshapes instead.
    const parent = root.parentElement!;
    anchored(box(root).width, box(parent).width, 1, { ...ctx, label: 'the bar fills its container' });
    anchored(root.scrollWidth, root.clientWidth, 1, { ...ctx, label: 'the bar never scrolls sideways (M2)' });
    anchored(root.scrollHeight, root.clientHeight, 1, { ...ctx, label: 'the bar never scrolls inside itself' });
  },
};
