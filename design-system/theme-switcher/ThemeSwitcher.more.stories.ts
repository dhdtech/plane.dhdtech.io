/** Extra ThemeSwitcher stories for the menu and inline variant frames. */
// Menu and inline variant frames the generated compact-only stories lack.
import { createElement } from 'react';
import { expect, userEvent, waitFor } from 'storybook/test';
import { ThemeSwitcher } from '../index';
import { stateArgs, calls } from './ThemeSwitcher.fixtures';

type Ctx = { canvasElement: HTMLElement };
/**
 * Return the canvas document.
 *
 * @param c - Story play context.
 * @returns The canvas document.
 */
const own = (c: Ctx) => c.canvasElement.ownerDocument;
/**
 * Return the compact control element.
 *
 * @param c - Story play context.
 * @returns The control element or null.
 */
const control = (c: Ctx) => c.canvasElement.querySelector('[data-part="control"]') as HTMLButtonElement | null;
/**
 * Return the menu panel element.
 *
 * @param c - Story play context.
 * @returns The panel element or null.
 */
const panel = (c: Ctx) => own(c).querySelector('[data-part="panel"]') as HTMLElement | null;
/**
 * Return the menu item elements.
 *
 * @param c - Story play context.
 * @returns The item elements.
 */
const items = (c: Ctx) => Array.from(own(c).querySelectorAll<HTMLElement>('[data-part="panel"] [data-part="item"]'));
/**
 * Return the inline radio control elements.
 *
 * @param c - Story play context.
 * @returns The radio elements.
 */
const radios = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll<HTMLElement>('[data-part="control"]'));

const KEY = 'ui:theme:mode';
/**
 * Snapshot the current theme attributes and stored key.
 *
 * @returns The snapshot object.
 */
const snap = () => ({
  theme: document.documentElement.dataset.theme ?? null,
  scheme: document.documentElement.style.colorScheme,
  key: (() => {
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null;
    }
  })(),
});
/**
 * Restore a previously captured theme snapshot.
 *
 * @param s - Snapshot to restore.
 * @returns Nothing.
 */
const restore = (s: ReturnType<typeof snap>) => {
  const root = document.documentElement;
  if (s.theme === null) delete root.dataset.theme;
  else root.dataset.theme = s.theme;
  root.style.colorScheme = s.scheme;
  try {
    if (s.key === null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, s.key);
  } catch {
    /* storage can be blocked; the attribute is what paints. */
  }
};

const meta = {
  title: 'Buttons & Actions/ThemeSwitcher',
  tags: ['!autodocs', 'theme:mutates'],
  parameters: { layout: 'centered' },
};
export default meta;

/** `variant="menu"`: the trigger advertises and opens an anchored menu; focus enters the checked row and
 *  Arrow/Home/End move between the three rows; Escape closes and returns focus to the trigger. */
export const Menu = {
  args: { ...stateArgs.menu },
  render: (args: Record<string, unknown>) => createElement(ThemeSwitcher, args),
  play: async (ctx: Ctx) => {
    const trigger = control(ctx);
    await expect(trigger, 'the compact control is the menu trigger').not.toBeNull();
    await expect(trigger!.getAttribute('aria-haspopup'), 'the trigger advertises the menu it opens').toBe('menu');
    await expect(trigger!.getAttribute('aria-expanded'), 'the trigger reports a closed menu at rest').toBe('false');
    await expect(panel(ctx), 'the menu is closed at rest').toBeNull();

    await userEvent.click(trigger!);
    await waitFor(() => expect(panel(ctx), 'the menu opens on the trigger').not.toBeNull());
    const rows = items(ctx);
    await expect(rows.length, 'the menu holds one row per mode').toBe(3);
    const checked = rows.find((r) => r.getAttribute('aria-checked') === 'true');
    await expect(checked, 'the current mode is a checked row').not.toBeUndefined();
    await waitFor(() => expect(own(ctx).activeElement, 'focus enters the checked row on open').toBe(checked));

    await userEvent.keyboard('{ArrowDown}');
    await expect(own(ctx).activeElement, 'ArrowDown moves focus off the checked row').not.toBe(checked);

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(panel(ctx), 'Escape closes the menu').toBeNull());
    await expect(own(ctx).activeElement, 'Escape returns focus to the trigger').toBe(trigger);
  },
};

/** `variant="inline"`: a radiogroup of three rows that is one Tab stop, with ArrowDown moving the
 *  selection and the focus together (the ARIA radiogroup pattern the contract declares). */
export const Inline = {
  args: { ...stateArgs.inline, value: 'dark' },
  render: (args: Record<string, unknown>) => createElement(ThemeSwitcher, args),
  play: async (ctx: Ctx) => {
    const s = snap();
    const root = ctx.canvasElement.querySelector('[data-part="root"]') as HTMLElement;
    await expect(root.getAttribute('role'), 'the inline variant is a radiogroup').toBe('radiogroup');
    const rows = radios(ctx);
    await expect(rows.length, 'the group holds one row per mode').toBe(3);
    await expect(rows.every((r) => r.getAttribute('role') === 'radio'), 'every row is a radio').toBe(true);

    const stops = rows.filter((r) => r.getAttribute('tabindex') === '0');
    await expect(stops.length, 'exactly one radio is the group Tab stop').toBe(1);
    const checked = rows.find((r) => r.getAttribute('aria-checked') === 'true');
    await expect(stops[0], 'the checked radio is the one Tab stop').toBe(checked);

    calls.length = 0;
    checked!.focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(calls, 'ArrowDown emits the next mode').toEqual(['system']);
    await expect(own(ctx).activeElement?.textContent, 'focus follows the arrow to the next radio').toContain('System');
    restore(s);
  },
};
