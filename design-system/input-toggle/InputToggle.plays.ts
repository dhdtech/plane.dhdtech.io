/** Play handlers for the InputToggle component. */
// Geometry is a BAND around a declared reference, never a one-sided compare.
import { expect, userEvent } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import { defaultMessage } from '../messages';
import { ERROR, LABEL } from './InputToggle.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the root part element in the canvas.
 * @param c - Story context with the canvas element.
 * @returns Root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Find a named part element in the canvas.
 * @param c - Story context with the canvas element.
 * @param name - Data-part name to query.
 * @returns Matching element or null.
 */
const partOf = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Find the control part button element in the canvas.
 * @param c - Story context with the canvas element.
 * @returns Control button element.
 */
const controlOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="control"]') as HTMLButtonElement;
/**
 * Read the root element's data-state attribute.
 * @param c - Story context with the canvas element.
 * @returns State string or empty string.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';

/**
 * Parse a computed colour's channels and alpha, `1` when it carries none.
 * @param css - Computed CSS colour string.
 * @returns RGBA channel values.
 */
const channels = (css: string): [number, number, number, number] => {
  const p = (css.match(/rgba?\(([^)]+)\)/)?.[1] ?? '').split(',').map((v) => parseFloat(v));
  return [p[0] ?? 0, p[1] ?? 0, p[2] ?? 0, p.length > 3 ? p[3] ?? 1 : 1];
};
/**
 * Convert an sRGB channel value to linear light.
 * @param v - Channel value in the 0-255 range.
 * @returns Linear-light value.
 */
const linear = (v: number): number => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
/**
 * Compute relative luminance from an RGB triple.
 * @param props - Destructured RGB channel tuple.
 * @returns Relative luminance value.
 */
const luminance = ([r, g, b]: [number, number, number]): number => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
/**
 * Compute the contrast ratio between two RGB triples.
 * @param a - First RGB triple.
 * @param b - Second RGB triple.
 * @returns Contrast ratio.
 */
const ratio = (a: [number, number, number], b: [number, number, number]): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
/**
 * Composite a fill's alpha over the colour behind it.
 * @param fill - RGBA fill colour.
 * @param back - RGB background colour.
 * @returns Composited RGB colour.
 */
const over = (fill: [number, number, number, number], back: [number, number, number]): [number, number, number] =>
  [0, 1, 2].map((i) => Math.round(fill[i] * fill[3] + back[i] * (1 - fill[3]))) as [number, number, number];
/**
 * Read the alpha a computed colour carries, `1` when it carries none.
 * @param css - Computed CSS colour string.
 * @returns Alpha value.
 */
const alphaOf = (css: string): number => {
  const slash = /\/\s*([\d.]+)\s*\)\s*$/.exec(css);
  if (slash) return parseFloat(slash[1]);
  const parts = (css.match(/rgba?\(([^)]+)\)/)?.[1] ?? '').split(',');
  return parts.length > 3 ? parseFloat(parts[3].trim()) : 1;
};
/**
 * Read a token's rendered colour for a theme through a fresh probe element.
 * @param ctx - Story context with the canvas element.
 * @param token - CSS custom property name.
 * @param theme - Theme name applied to the probe.
 * @returns RGBA colour channels.
 */
const tokenOf = (ctx: Ctx, token: string, theme: string): [number, number, number, number] => {
  const probe = ctx.canvasElement.ownerDocument.createElement('span');
  probe.setAttribute('data-theme', theme);
  probe.style.backgroundColor = `var(--${token})`;
  ctx.canvasElement.append(probe);
  const value = channels(getComputedStyle(probe).backgroundColor);
  probe.remove();
  return value;
};

/** The knob must INVERT against the track it rides in, in BOTH themes -- measured, never restated. The
 *  theme is set on the canvas, never on `documentElement`: Storybook owns that attribute, and a story whose
 *  play re-themes the document is a story the sweep has to tag for it.
 * @param ctx - Story context with the canvas element.
 */
const knobReadsAgainstTrack = async (ctx: Ctx): Promise<void> => {
  const control = controlOf(ctx);
  const track = control.querySelector('span[aria-hidden="true"]') as HTMLElement;
  const knob = track.querySelector('span') as HTMLElement;
  const had = ctx.canvasElement.getAttribute('data-theme');
  for (const theme of ['light', 'dark']) {
    ctx.canvasElement.setAttribute('data-theme', theme);
    const knobFill = channels(getComputedStyle(knob).backgroundColor);
    const raw = getComputedStyle(track).backgroundColor;
    const own = channels(raw);
    const ground = tokenOf(ctx, 'color-surface-default', theme);
    const base = tokenOf(ctx, 'color-surface-raised', theme);
    // Tailwind's /70 serialises as oklab, so the track is its token over the page.
    const landed: [number, number, number] = Number.isFinite(own[0])
      ? [own[0], own[1], own[2]]
      : over([base[0], base[1], base[2], alphaOf(raw)], [ground[0], ground[1], ground[2]]);
    const read = ratio([knobFill[0], knobFill[1], knobFill[2]], landed);
    await expect(Number.isFinite(read) ? +read.toFixed(2) : 0, `the knob reads against its track in ${theme} (knob ${knobFill.slice(0, 3).join()}, track ${landed.join()})`).toBeGreaterThan(2.99);
  }
  if (had === null) ctx.canvasElement.removeAttribute('data-theme');
  else ctx.canvasElement.setAttribute('data-theme', had);
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: a real switch, off, named by its label, with the off word rendered. */
  Default: async (ctx) => {
    const root = rootOf(ctx)!;
    const control = controlOf(ctx);
    await expect(control.getAttribute('role'), 'the control is a switch').toBe('switch');
    await expect(control.disabled, 'the resting switch is not disabled').toBe(false);
    await expect(control.getAttribute('aria-checked'), 'the resting switch is off').toBe('false');
    await expect(stateOf(ctx), 'the resting frame carries no state').toBe('');
    await expect(control.getAttribute('aria-label'), 'the control is named by the label prop').toBe(LABEL);
    await expect(control.textContent, "the control's WHOLE text is the off word: the busy word is not in the resting frame").toBe(defaultMessage('input-toggle', 'off'));
    await motionSettled(ctx);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
    // The indicator's box is reserved, so entering loading cannot reflow the row.
    const reserved = (control.querySelector('[data-part="indicator"]') as HTMLElement).getBoundingClientRect();
    anchored(reserved.width, 'icon.size.sm', 1, { ...ctx, label: 'the indicator reserves its box at rest' });
    // The switch is its own 44x44 target, and the row it sits in is at least as tall.
    const target = control.getBoundingClientRect();
    anchored(target.height, 44, 1, { ...ctx, label: 'the switch clears the 44px floor' });
    anchored(Math.min(target.width, 44), 44, 1, { ...ctx, label: 'the switch clears the 44px floor' });
    await userEvent.click(control);
    await expect(control.getAttribute('aria-checked'), 'a click turns the switch on').toBe('true');
    await expect(stateOf(ctx), 'the toggled frame is checked').toContain('checked');
    await expect(control.textContent, "the control's whole text is the on word too").toBe(defaultMessage('input-toggle', 'on'));
  },

  /** Checked: aria-checked and the rendered state follow the value together. */
  Checked: async (ctx) => {
    await expect(controlOf(ctx).getAttribute('aria-checked'), 'the checked frame is on').toBe('true');
    await expect(stateOf(ctx), 'the checked state is on the root').toContain('checked');
    await knobReadsAgainstTrack(ctx);
  },

  /** Disabled: out of the tab order, and a click changes nothing. */
  Disabled: async (ctx) => {
    const control = controlOf(ctx);
    await expect(control.disabled, 'a disabled switch is not focusable').toBe(true);
    await expect(stateOf(ctx), 'the disabled state is on the root').toContain('disabled');
    control.focus();
    await expect(control.ownerDocument.activeElement, 'a disabled switch refuses focus').not.toBe(control);
    control.click();
    await expect(control.getAttribute('aria-checked'), 'a disabled switch emits nothing').toBe('false');
  },

  /** Loading: busy is announced, the indicator takes the frame, and nothing toggles underneath it. */
  Loading: async (ctx) => {
    const control = controlOf(ctx);
    await expect(control.getAttribute('aria-busy'), 'a busy switch announces itself').toBe('true');
    await expect(control.disabled, 'a busy switch is not activatable').toBe(true);
    await expect(stateOf(ctx), 'the loading state is on the root').toContain('loading');
    // The composed label declares its indicator; the switch's sits in the control.
    const indicator = control.querySelector('[data-part="indicator"]') as HTMLElement;
    await motionSettled(ctx);
    await expect(getComputedStyle(indicator).visibility, 'the indicator is drawn while busy').toBe('visible');
    anchored(indicator.getBoundingClientRect().width, 'icon.size.sm', 1, { ...ctx, label: 'and keeps the box it reserves at rest' });
    await expect(control.getAttribute('aria-checked'), 'a busy switch does not toggle').toBe('false');
  },

  /** Invalid: a required switch left off is invalid, shows the required message, and blocks the submit. */
  Invalid: async (ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    const root = rootOf(ctx)!;
    const control = controlOf(ctx);
    const helper = partOf(ctx, 'helper')!;
    await expect(control.getAttribute('aria-invalid'), 'the switch is invalid').toBe('true');
    await expect(stateOf(ctx), 'the invalid state is on the root').toContain('invalid');
    await expect(helper.textContent, 'the required message is the declared copy').toBe(defaultMessage('input-toggle', 'required'));
    await expect(control.getAttribute('aria-describedby'), 'the message is associated with the control').toContain(helper.id);
    const parent = root.parentElement!;
    const anchor = root.nextSibling;
    const form = doc.createElement('form');
    let submitted = 0;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submitted += 1;
    });
    parent.insertBefore(form, root);
    form.append(root);
    form.requestSubmit();
    await expect(submitted, 'an invalid switch blocks the submit handler').toBe(0);
    // The form is unwrapped again; a wrapper React did not create breaks the mount.
    parent.insertBefore(root, anchor);
    form.remove();
  },

  /** Error: the page's own message wins the helper line and turns the field red. */
  Error: async (ctx) => {
    const control = controlOf(ctx);
    const helper = partOf(ctx, 'helper')!;
    await expect(control.getAttribute('aria-invalid'), 'an errored switch is invalid').toBe('true');
    await expect(stateOf(ctx), 'the error state is on the root').toContain('error');
    await expect(helper.textContent, 'the helper renders the error the page supplied').toBe(ERROR);
    await expect(helper.getAttribute('data-tone'), 'the helper carries the error tone').toBe('error');
  },

  /** Geometry: the track is its tokens, the knob rides inside it, and the row is the target. */
  Geometry: async (ctx) => {
    const root = rootOf(ctx)!;
    const control = controlOf(ctx);
    const track = control.querySelector('span[aria-hidden="true"]') as HTMLElement;
    const knob = track.querySelector('span') as HTMLElement;
    // The knob is drawn inside the track it rides in -- the pair that must agree.
    await motionSettled(ctx);
    anchored(knob.getBoundingClientRect().height, 'icon.size.sm', 1, { ...ctx, label: 'the knob against its token' });
    const trackRect = track.getBoundingClientRect();
    const knobRect = knob.getBoundingClientRect();
    anchored(knobRect.left + knobRect.width / 2, trackRect.left + trackRect.width / 2, (trackRect.width - knobRect.width) / 2, { ...ctx, label: 'the knob never leaves the track' });
    // The switch is centred in the 44px target it owns, keeping it tappable.
    const target = control.getBoundingClientRect();
    anchored(trackRect.top + trackRect.height / 2, target.top + target.height / 2, 2, { ...ctx, label: 'the track centre against the target centre' });
    anchored(target.height, 44, 1, { ...ctx, label: 'the switch clears the 44px floor' });
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
    // The resting frame is the one the off knob has to read in, in both themes.
    await knobReadsAgainstTrack(ctx);
  },
};
