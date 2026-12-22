/** Menu story plays: frame queries, keyboard map, dismissal and geometry checks. */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Get the story document.
 *
 * @param c - The story context.
 * @returns The document element.
 */
const doc = (c: Ctx) => c.canvasElement.ownerDocument;
/**
 * Find one part by name.
 *
 * @param c - The story context.
 * @param name - The `data-part` name.
 * @returns The element, or null.
 */
const at = (c: Ctx, name: string) => doc(c).querySelector<HTMLElement>(`[data-part="${name}"]`);
/**
 * Find every part of a given name.
 *
 * @param c - The story context.
 * @param name - The `data-part` name.
 * @returns The matching elements.
 */
const every = (c: Ctx, name: string) => Array.from(doc(c).querySelectorAll<HTMLElement>(`[data-part="${name}"]`));
/**
 * Find the menu root.
 *
 * @param c - The story context.
 * @returns The root element.
 */
const root = (c: Ctx) => at(c, 'root') as HTMLElement;
/**
 * Find the menu panel.
 *
 * @param c - The story context.
 * @returns The panel element, or null.
 */
const panel = (c: Ctx) => at(c, 'panel');
/**
 * Find every item element.
 *
 * @param c - The story context.
 * @returns The item elements.
 */
const items = (c: Ctx) => every(c, 'item');
/**
 * Read the root data-state value.
 *
 * @param c - The story context.
 * @returns The state string.
 */
const stateOf = (c: Ctx) => (root(c)?.getAttribute('data-state') ?? '');
/**
 * Find the active item in the panel.
 *
 * @param c - The story context.
 * @returns The active item, or null.
 */
const activeItem = (c: Ctx) => panel(c)?.querySelector<HTMLElement>('[data-part="item"][data-active]') ?? null;
/**
 * Whether the page scroll is locked.
 *
 * @param c - The story context.
 * @returns True when body overflow is hidden.
 */
const locked = (c: Ctx) => doc(c).body.style.overflow === 'hidden';

/** The panel's entry transition is finite; a box read mid-flight is the scaled one.
 *
 * @param el - The panel element.
 * @returns Resolves when the panel is settled.
 */
const settled = async (el: HTMLElement | null) => {
  await waitFor(() => expect(el && getComputedStyle(el).opacity).toBe('1'));
};

/**
 * Assert a value is present and narrow it.
 *
 * @param value - The value to check.
 * @returns The non-null value.
 */
const need = <T,>(value: T | null | undefined): NonNullable<T> => {
  if (value === null || value === undefined) throw new Error('expected the part to be rendered');
  return value as NonNullable<T>;
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The open frame: role, the active descendant, focus entry, and the whole keyboard map. */
  Default: async (c) => {
    const trigger = at(c, 'trigger') as HTMLButtonElement;
    const surface = need(panel(c));
    await settled(surface);
    await expect(surface.getAttribute('role'), 'the panel is a menu').toBe('menu');
    await expect(stateOf(c), 'the open state is on the root').toContain('open');
    await expect(trigger.getAttribute('aria-haspopup'), 'the trigger opens a menu').toBe('menu');
    await expect(trigger.getAttribute('aria-expanded')).toBe('true');
    await expect(surface.getAttribute('aria-labelledby'), 'the owning trigger names the menu').toBe(trigger.id);
    // focus.entry is the first item, and the panel names it as its active descendant.
    const first = need(items(c)[0]);
    await expect(surface.getAttribute('aria-activedescendant')).toBe(first.id);
    await waitFor(() => expect(doc(c).activeElement).toBe(first));
    // ArrowDown / Home / End move the active row (contract.js menu.keyboard).
    await userEvent.keyboard('{ArrowDown}');
    await expect(surface.getAttribute('aria-activedescendant')).toBe(items(c)[1]!.id);
    await userEvent.keyboard('{End}');
    const selectable = items(c).filter((el) => el.getAttribute('aria-disabled') !== 'true');
    await expect(surface.getAttribute('aria-activedescendant')).toBe(selectable.at(-1)!.id);
    await userEvent.keyboard('{Home}');
    await expect(surface.getAttribute('aria-activedescendant')).toBe(selectable[0]!.id);
    // ArrowRight drills into the submenu; the back control names its parent.
    const parentRow = need(items(c).find((el) => el.getAttribute('aria-haspopup') === 'menu'));
    await userEvent.hover(parentRow);
    await waitFor(() => expect(activeItem(c), 'the submenu row is the focused one').toBe(parentRow));
    await expect(activeItem(c)!.getAttribute('aria-haspopup'), 'the focused row owns the submenu').toBe('menu');
    await userEvent.keyboard('{ArrowRight}');
    await expect(need(at(c, 'back')).getAttribute('aria-label'), 'the back control names its parent').toBe('Move to…');
    await expect(items(c).some((el) => el.textContent?.includes('To a project')), 'the submenu is the level shown').toBe(true);
    // ArrowLeft returns to the parent level, whose own frame carries no back row.
    await userEvent.keyboard('{ArrowLeft}');
    await expect(items(c).some((el) => el.textContent?.includes('Archive')), 'ArrowLeft returns to the parent level').toBe(true);
    await expect(at(c, 'back'), 'the root level carries no back control').toBeNull();
    // Escape closes the menu and returns focus to the trigger.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(panel(c), 'Escape closes the panel').toBeNull());
    await waitFor(() => expect(doc(c).activeElement, 'focus returns to the trigger').toBe(trigger));
    await expect(trigger.getAttribute('aria-expanded')).toBe('false');
    // The trigger opens it again, and the page scroll is released at every width.
    await userEvent.click(trigger);
    await waitFor(() => expect(panel(c), 'the trigger opens it again').not.toBeNull());
    await expect(locked(c), 'the page scroll is released on close').toBe(false);
  },

  /** The nested frame: a submenu row leads it, and the shortcut column is the row's trailing hint. */
  Open: async (c) => {
    const trigger = at(c, 'trigger') as HTMLButtonElement;
    const surface = need(panel(c));
    await expect(surface.getAttribute('role')).toBe('menu');
    const parent = items(c)[0]!;
    await expect(parent.getAttribute('aria-haspopup'), 'a parent row opens a submenu').toBe('menu');
    await expect(parent.getAttribute('href'), 'a parent never navigates, so it carries no href').toBeNull();
    await expect(at(c, 'back'), 'the root level carries no back control').toBeNull();
    await userEvent.keyboard('{ArrowRight}');
    await expect(stateOf(c), 'the open state survives the drill-down').toContain('open');
    await expect(items(c)[0]!.textContent, 'the leaf level renders its rows').toContain('To a project');
    // Escape closes from any depth.
    await userEvent.keyboard('{Escape}');
    await expect(items(c)[0]!.textContent, 'Escape at a deep level steps back first').toContain('Move to…');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(panel(c)).toBeNull());
    await waitFor(() => expect(doc(c).activeElement).toBe(trigger));
    // The trigger opens it again, so the frame matches the state its args declare.
    await userEvent.click(trigger);
    await waitFor(() => expect(panel(c), 'the trigger opens it again').not.toBeNull());
  },

  /** Closed: the panel is unmounted, and a click on the trigger opens it. */
  Closed: async (c) => {
    const trigger = at(c, 'trigger') as HTMLButtonElement;
    await expect(panel(c), 'a closed menu renders no panel').toBeNull();
    await expect(stateOf(c), 'the closed state is on the root').toContain('closed');
    await expect(trigger.getAttribute('aria-expanded')).toBe('false');
    await userEvent.click(trigger);
    await waitFor(() => expect(panel(c), 'the trigger opens it').not.toBeNull());
    // A real pointer press outside every box the layer owns detaches it...
    const surface = need(panel(c));
    await motionSettled(c);
    const box = surface.getBoundingClientRect();
    await waitFor(() => expect(revealed(surface).revealed, revealed(surface).why).toBe(true));
    doc(c).body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    await waitFor(() => expect(panel(c), 'an outside pointer press detaches it').toBeNull());
    // ...and a press on the trigger never does.
    await userEvent.click(trigger);
    await waitFor(() => expect(panel(c)).not.toBeNull());
    trigger.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    await expect(panel(c), 'a pointerdown on the trigger does not detach it').not.toBeNull();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(panel(c)).toBeNull());
  },

  /** A disabled row is announced and never activates; the root carries the state while it is the active one. */
  Disabled: async (c) => {
    const row = need(items(c).find((el) => el.getAttribute('aria-disabled') === 'true'));
    await expect(row.getAttribute('aria-disabled')).toBe('true');
    await expect(stateOf(c), 'the disabled state is on the root').toContain('open');
    await userEvent.click(row);
    await expect(panel(c), 'a disabled row never activates, so the menu stays open').not.toBeNull();
    await userEvent.hover(row);
    await waitFor(() => expect(stateOf(c), 'a rollover on it is the disabled state').toContain('disabled'));
    // The keyboard skips it: the first selectable row is the second one.
    await userEvent.keyboard('{Home}');
    await expect(activeItem(c)).not.toBe(row);
  },

  /** A checked row is a menuitemcheckbox, and the root carries the selected state. */
  Selected: async (c) => {
    const checked = need(every(c, 'item').find((el) => el.getAttribute('aria-checked') === 'true'));
    await expect(checked.getAttribute('role'), 'a checked row is a checkbox item').toBe('menuitemcheckbox');
    await expect(stateOf(c), 'the selected state is on the root').toContain('selected');
    const unchecked = need(every(c, 'item').find((el) => el.getAttribute('aria-checked') === 'false'));
    await expect(unchecked.getAttribute('role')).toBe('menuitemcheckbox');
  },

  /** Exactly one row is active at a time, and a pointer rollover moves it. */
  Active: async (c) => {
    const before = need(activeItem(c));
    await expect(stateOf(c), 'the active state is on the root').toContain('active');
    await expect(doc(c).querySelectorAll('[data-part="item"][data-active]').length, 'one row is active').toBe(1);
    const next = need(items(c)[3]);
    await userEvent.hover(next);
    await waitFor(() => expect(next.getAttribute('data-active')).not.toBeNull());
    await expect(before.getAttribute('data-active'), 'the previous row gives it up').toBeNull();
    await expect(doc(c).querySelectorAll('[data-part="item"][data-active]').length).toBe(1);
  },

  /** Geometry: the glyph in its slot, whole labels, the touch floor, and no sideways document. */
  Geometry: async (c) => {
    const win = doc(c).defaultView as Window;
    await settled(panel(c));
    const trigger = at(c, 'trigger') as HTMLButtonElement;
    await motionSettled(c);
    anchored(trigger.getBoundingClientRect().height, 44, 1, { ...c, label: 'the trigger clears the touch floor' });
    anchored(Math.min(trigger.getBoundingClientRect().width, 44), 44, 1, { ...c, label: 'the trigger width clears the touch floor' });
    const glyph = doc(c).querySelector<SVGElement>('[data-part="icon"]');
    await expect(glyph, 'the icon part is in the frame').not.toBeNull();
    const slot = glyph!.parentElement as HTMLElement;
    const gb = glyph!.getBoundingClientRect();
    const sb = slot.getBoundingClientRect();
    anchored(gb.width, 'icon.size.md', 1, { ...c, label: 'the glyph is drawn' });
    anchored(gb.width, sb.width + 1, sb.width + 1 - gb.width, { ...c, label: 'the glyph fits its slot' });
    anchored(gb.height, sb.height + 1, sb.height + 1 - gb.height, { ...c, label: 'the glyph fits its slot' });
    for (const row of items(c)) {
      anchored(row.getBoundingClientRect().height, 44, 1, { ...c, label: 'every row clears the touch floor' });
      for (const label of Array.from(row.querySelectorAll<HTMLElement>('[data-part="label"]'))) {
        await expect(
          getComputedStyle(label).textOverflow,
          'a whole label never ellipsises',
        ).not.toBe('ellipsis');
        anchored(label.scrollWidth, label.clientWidth, 1, { ...c, label: 'a label is never clipped by its own box' });
      }
    }
    // The document never scrolls sideways at any viewport.
    anchored(doc(c).documentElement.scrollWidth, doc(c).documentElement.clientWidth, 1, { ...c, label: 'the document does not scroll sideways' });
  },
};
