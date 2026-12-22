/** Plays for ThemeSwitcher: rest, selected cycle, pressed state and geometry. */
import { expect, userEvent } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import { calls } from './ThemeSwitcher.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const KEY = 'ui:theme:mode';
const WORD: Record<string, string> = { light: 'Light', dark: 'Dark', system: 'System' };

/**
 * Find the switcher root in the play frame.
 *
 * @param c - The play context.
 * @returns The root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Find the switcher control in the play frame.
 *
 * @param c - The play context.
 * @returns The control button or null.
 */
const controlOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="control"]') as HTMLButtonElement | null;
/**
 * Find a named part in the play frame.
 *
 * @param c - The play context.
 * @param part - The data-part name.
 * @returns The part element or null.
 */
const partOf = (c: Ctx, part: string) => c.canvasElement.querySelector(`[data-part="${part}"]`) as HTMLElement | null;
/**
 * Read the stored theme mode.
 *
 * @returns The stored mode, or null when absent or blocked.
 */
const stored = (): string | null => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};
/**
 * Resolve the system colour scheme.
 *
 * @returns The resolved light or dark mode.
 */
const systemMode = (): string => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

/**
 * The story the switcher is: it mutates `data-theme`, so every play leaves the frame it found.
 *
 * @returns A snapshot of the document theme, scheme and stored key.
 */
const snapshot = () => ({ theme: document.documentElement.dataset.theme ?? null, scheme: document.documentElement.style.colorScheme, key: stored() });
/**
 * Restore the document theme, scheme and stored key after a play.
 *
 * @param s - The snapshot to restore.
 * @returns Nothing.
 */
const restore = (s: ReturnType<typeof snapshot>) => {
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

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: one control, one glyph, the mode word in its accessible name at 320. */
  Default: async (ctx) => {
    const before = snapshot();
    const root = rootOf(ctx);
    const control = controlOf(ctx);
    await expect(root, 'the root is in the frame').not.toBeNull();
    await expect(control, 'the control is in the frame').not.toBeNull();
    await expect(partOf(ctx, 'icon'), 'the icon is in the frame').not.toBeNull();
    await motionSettled(ctx);
    await expect(revealed(control!).revealed, revealed(control!).why).toBe(true);
    await expect(control!.tagName.toLowerCase(), 'the control is a button').toBe('button');
    await expect(control!.getAttribute('aria-label'), 'the accessible name is the current mode word').toBe(WORD[before.theme ?? systemMode()]);
    anchored(control!.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the control height' });
    await expect(root!.getAttribute('data-ui'), 'the root carries the component id').toBe('theme-switcher');
    restore(before);
  },

  /** Selected: the control names the mode the `value` prop declares, and activation writes the theme. */
  Selected: async (ctx) => {
    const before = snapshot();
    const doc = ctx.canvasElement.ownerDocument;
    const control = controlOf(ctx)!;
    await expect(control.getAttribute('aria-label'), 'the control names the mode it is in').toBe('Dark');
    await expect(control.getAttribute('data-state'), 'the selected state is on the control').toContain('selected');
    // Activating advances the cycle: the key is the source; the document follows.
    calls.length = 0;
    await userEvent.click(control);
    await expect(calls, 'the control emits the mode it advanced to').toEqual(['system']);
    await expect(stored(), 'the key now holds the chosen mode, not the resolved value').toBe('system');
    await expect(doc.documentElement.dataset.theme, 'the document follows the key').toBe(systemMode());
    await expect(doc.documentElement.style.colorScheme, 'color-scheme follows the theme').toBe(systemMode());
    restore(before);
  },

  /** Pressed: the pointer-held state, which no arg can express -- the story is the gesture. */
  Active: async (ctx) => {
    const before = snapshot();
    const control = controlOf(ctx)!;
    await userEvent.pointer([{ target: control, keys: '[MouseLeft>]' }]);
    await expect(control.getAttribute('data-state'), 'a held pointer puts the control in its pressed state').toContain('active');
    restore(before);
  },

  /** Geometry: the glyph fills its slot, the mode word sits beside it, and both stay whole. */
  Geometry: async (ctx) => {
    const before = snapshot();
    const control = controlOf(ctx)!;
    const icon = partOf(ctx, 'icon')!;
    // The declared icon part is the glyph svg; its slot is the box it must fill.
    const isSvg = icon.tagName.toLowerCase() === 'svg';
    const slot = (isSvg ? icon.parentElement : icon) as HTMLElement;
    const glyph = (isSvg ? icon : icon.querySelector('svg')) as SVGElement;
    // The pair that must agree: the slot's measured box and the glyph drawn inside it.
    await motionSettled(ctx);
    anchored(glyph.getBoundingClientRect().width, slot.getBoundingClientRect().width, 1, { ...ctx, label: 'the glyph width' });
    anchored(glyph.getBoundingClientRect().height, slot.getBoundingClientRect().height, 1, { ...ctx, label: 'the glyph height' });
    // Use the slot's layout box: offsetWidth carries no transform, the pop does.
    anchored(slot.offsetWidth, 'icon-size-md', 1, { ...ctx, label: 'the icon slot width' });
    // text: whole -- the mode word is one line, in full, matching the name.
    const view = ctx.canvasElement.ownerDocument.defaultView!;
    // The word span is the child that is neither the icon part nor the glyph box.
    const word = Array.from(control.children).find((el) => el.getAttribute('data-part') === null && el.querySelector('svg') === null) as HTMLElement;
    await expect(word, 'the mode word renders beside the icon at a wide width').not.toBeNull();
    await expect(view.getComputedStyle(word).textOverflow, 'the mode word never ellipsises').not.toBe('ellipsis');
    anchored(word.scrollWidth, word.clientWidth, 1, { ...ctx, label: 'a whole mode word is never clipped by its own box' });
    anchored(word.getBoundingClientRect().left - slot.getBoundingClientRect().right, 'space.2', 1, { ...ctx, label: 'the icon leads, never trails' });
    anchored(control.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the control clears the touch floor' });
    restore(before);
  },
};
