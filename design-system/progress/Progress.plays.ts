/** Progress play definitions; geometry asserts a band around a declared reference. */
import { expect } from 'storybook/test';
import { anchorPx, anchored, revealed, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Query one named part inside the canvas.
 *
 * @param c - Play context carrying the canvas element.
 * @param part - Value of the data-part attribute.
 * @returns Matching element or null.
 */
const at = (c: Ctx, part: string) => c.canvasElement.querySelector(`[data-part="${part}"]`) as HTMLElement | null;
/**
 * Query the progress root element.
 *
 * @param c - Play context carrying the canvas element.
 * @returns Root element or null.
 */
const rootOf = (c: Ctx) => at(c, 'root');
/**
 * Read an element's bounding client rect.
 *
 * @param el - Element to measure.
 * @returns Bounding rectangle.
 */
const box = (el: Element) => el.getBoundingClientRect();

/**
 * The WCAG relative-luminance ratio between two resolved `rgb(...)` colours, so the inverse ink is MEASURED.
 *
 * @param a - First resolved color string.
 * @param b - Second resolved color string.
 * @returns Contrast ratio between the colors.
 */
const ratioOf = (a: string, b: string): number => {
  const channels = (v: string): [number, number, number] => {
    const n = (v.match(/-?\d+(?:\.\d+)?/g) ?? ['0', '0', '0']).map(Number);
    return [n[0] ?? 0, n[1] ?? 0, n[2] ?? 0];
  };
  const f = (c: number) => { const x = c / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  const lum = ([r, g, b]: [number, number, number]) => 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  const [hi, lo] = [lum(channels(a)), lum(channels(b))].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/**
 * The runner's own viewport, when it exposes one; the sweep and a pinned run keep their own.
 *
 * @param w - Viewport width in pixels.
 * @param h - Viewport height in pixels.
 * @returns True when the viewport was changed.
 */
async function setViewport(w: number, h: number): Promise<boolean> {
  if (!(globalThis as { __vitest_browser__?: unknown }).__vitest_browser__) return false;
  for (const spec of ['vitest/browser', '@vitest/browser/context']) {
    try {
      const mod = (await import(/* @vite-ignore */ spec)) as unknown as {
        page?: { viewport(w: number, h: number): Promise<void> };
      };
      if (!mod.page?.viewport) continue;
      await mod.page.viewport(w, h);
      return true;
    } catch { /* the runner carries no viewport API */ }
  }
  return false;
}

/**
 * §17's two forms: column below `md` (naming row above the bar), row at `md` and up (beside it).
 *
 * @param ctx - Play context.
 * @returns True when the form lays the naming row beside the bar.
 */
const wideForm = (ctx: Ctx) => getComputedStyle(rootOf(ctx)!).flexDirection.startsWith('row');
/**
 * Assert the naming row sits above the bar.
 *
 * @param labelRow - Naming row element.
 * @param track - Bar track element.
 * @returns Resolves when the assertions pass.
 */
const aboveTheBar = async (labelRow: HTMLElement, track: HTMLElement) => {
  anchored(box(labelRow).bottom, box(track).top, 0.5, { label: 'the naming row sits above the bar' });
};
/**
 * Assert the naming row sits beside the bar.
 *
 * @param labelRow - Naming row element.
 * @param track - Bar track element.
 * @returns Resolves when the assertions pass.
 */
const besideTheBar = async (labelRow: HTMLElement, track: HTMLElement) => {
  anchored(box(labelRow).right, box(track).left + 1, box(track).left + 1 - box(labelRow).right, { label: 'the naming row ends before the bar starts' });
  anchored(box(labelRow).top + box(labelRow).height / 2, box(track).top + box(track).height / 2, 1, { label: 'the naming row shares the bar\'s line' });
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** Determinate: the role states the value, and the painted fill is that same value. */
  Default: async (ctx) => {
    const root = rootOf(ctx)!;
    const indicator = at(ctx, 'indicator')!;
    const track = indicator.parentElement as HTMLElement;
    await expect(root.getAttribute('role'), 'the root is the progressbar').toBe('progressbar');
    await expect(root.getAttribute('aria-valuemin'), 'the scale starts at zero').toBe('0');
    await expect(root.getAttribute('aria-valuemax'), 'the scale ends at a hundred').toBe('100');
    await expect(root.getAttribute('aria-valuenow'), 'the entry\'s declared observable').toBe('40');
    await motionSettled(ctx);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
    anchored(box(root).width, 44, box(root).width - 44, { ...ctx, label: 'the bar clears its declared floor' });
    // The role value and the painted fill fraction must agree.
    anchored(
      (box(indicator).width / box(track).width) * 100,
      Number(root.getAttribute('aria-valuenow')),
      1,
      { ...ctx, label: 'the painted fill against aria-valuenow' },
    );
    // The label part names the bar, never the percentage aria-valuenow states.
    await expect(at(ctx, 'label')!.textContent, 'the label part carries the caller\'s name').toBe('Uploading attachment');
    await expect(at(ctx, 'value')!.textContent, 'the value part carries the percentage message').toBe('40%');
    await expect(root.textContent, 'the role does not repeat itself as text').not.toContain('aria-valuenow');
  },

  /** Loading: no value is stated, the fill sweeps, and the sweep is not a CSS animation. */
  Loading: async (ctx) => {
    const root = rootOf(ctx)!;
    const indicator = at(ctx, 'indicator')!;
    await expect(root.getAttribute('data-state'), 'the loading state is on the root').toContain('loading');
    await expect(root.hasAttribute('aria-valuenow'), 'an indeterminate bar states no value').toBe(false);
    await expect(root.getAttribute('aria-valuemin'), 'the bounds survive the indeterminate frame').toBe('0');
    await expect(root.getAttribute('aria-valuemax'), 'the bounds survive the indeterminate frame').toBe('100');
    await expect(getComputedStyle(at(ctx, 'value')!).display, 'no percentage is claimed while it sweeps').toBe('none');
    const animations = indicator.getAnimations();
    await expect(animations.length, 'the indicator animates continuously').toBe(1);
    for (const animation of animations) {
      await expect(animation.effect?.getTiming().iterations, 'the sweep never stops').toBe(Infinity);
      // No @keyframes sweep: an animationName would be killed by reduced-motion.
      await expect(
        (animation as unknown as { animationName?: string }).animationName,
        'the sweep survives the reduced-motion kill switch',
      ).toBeUndefined();
    }
  },

  /** Geometry: the fill sits inside its track, the naming row sits where §17's form puts it, nothing overflows. */
  Geometry: async (ctx) => {
    const root = rootOf(ctx)!;
    const indicator = at(ctx, 'indicator')!;
    const track = indicator.parentElement as HTMLElement;
    const labelRow = at(ctx, 'label')!.parentElement as HTMLElement;
    const value = at(ctx, 'value')!;
    // The track's thickness is the declared size step, not a number written here.
    await motionSettled(ctx);
    anchored(box(track).height, 'space.2', 1, { ...ctx, label: 'the track thickness' });
    // The fill is the track's own child and never spills past it.
    anchored(box(indicator).height, box(track).height, 1, { ...ctx, label: 'the fill height against its track' });
    anchored(box(indicator).right, box(track).right + 1, box(track).right + 1 - box(indicator).right, { ...ctx, label: 'the fill never spills past its track' });
    // Form follows runner width: column below md, row at md and up; both measured.
    if (wideForm(ctx)) await besideTheBar(labelRow, track);
    else await aboveTheBar(labelRow, track);
    await expect(getComputedStyle(value).textOverflow, 'the percentage never ellipsises').not.toBe('ellipsis');
    anchored(value.scrollWidth, value.clientWidth, 1, { ...ctx, label: 'a whole percentage is never clipped' });
    anchored(root.scrollWidth, root.clientWidth, 1, { ...ctx, label: 'the bar never scrolls sideways' });
  },

  /** Small: the track's thickness is the declared `sm` step, read off the token it names, never a number. */
  Small: async (ctx) => {
    const track = at(ctx, 'indicator')!.parentElement as HTMLElement;
    await motionSettled(ctx);
    anchored(box(track).height, 'space.1', 1, { ...ctx, label: 'the sm track thickness' });
  },

  /** Medium: the resting step, the same the Geometry play reads. */
  Medium: async (ctx) => {
    const track = at(ctx, 'indicator')!.parentElement as HTMLElement;
    await motionSettled(ctx);
    anchored(box(track).height, 'space.2', 1, { ...ctx, label: 'the md track thickness' });
  },

  /** Large: the thickest declared step. */
  Large: async (ctx) => {
    const track = at(ctx, 'indicator')!.parentElement as HTMLElement;
    await motionSettled(ctx);
    anchored(box(track).height, 'space.3', 1, { ...ctx, label: 'the lg track thickness' });
  },

  /** Inverse: the tone paints the brand ground its own ink is measured against, and both text parts clear 4.5:1 there. */
  Inverse: async (ctx) => {
    const root = rootOf(ctx)!;
    const label = at(ctx, 'label')!;
    const value = at(ctx, 'value')!;
    await expect(root.getAttribute('data-tone'), 'the inverse tone is on the root').toBe('inverse');
    // Resolve the declared pair via a probe: same values as text and root.
    const doc = ctx.canvasElement.ownerDocument;
    const probe = doc.createElement('span');
    probe.style.color = 'var(--color-text-on-brand)';
    probe.style.backgroundColor = 'var(--color-surface-brand)';
    doc.body.append(probe);
    await motionSettled(ctx);
    const cs = doc.defaultView!.getComputedStyle(probe);
    await expect(getComputedStyle(root).backgroundColor, 'the inverse root paints the brand ground it is measured on').toBe(cs.backgroundColor);
    await expect(getComputedStyle(label).color, 'the inverse label paints the on-brand ink').toBe(cs.color);
    await expect(getComputedStyle(value).color, 'the inverse value paints the same ink, never a surface tone').toBe(cs.color);
    const ratio = ratioOf(cs.color, cs.backgroundColor);
    probe.remove();
    await expect(ratio, 'the on-brand ink clears 4.5:1 on the brand ground').toBeGreaterThan(4.49);
  },

  /** Wide: at `md` the naming row sits beside the bar, below it the column form keeps it above. */
  Wide: async (ctx) => {
    const view = ctx.canvasElement.ownerDocument.defaultView!;
    const [prevW, prevH] = [view.innerWidth, view.innerHeight];
    const labelRow = at(ctx, 'label')!.parentElement as HTMLElement;
    const tracker = at(ctx, 'indicator')!.parentElement as HTMLElement;
    // Form follows the given width, measured against the breakpoint token, never 768.
    const moved = await setViewport(1440, 900);
    await motionSettled(ctx);
    const md = anchorPx({ canvasElement: ctx.canvasElement }, 'breakpoint-md');
    const wide = view.innerWidth >= md;
    await expect(
      wideForm(ctx),
      `the root's form follows the width it is given (${view.innerWidth}px against the md breakpoint ${md}px)`,
    ).toBe(wide);
    if (wide) await besideTheBar(labelRow, tracker);
    else await aboveTheBar(labelRow, tracker);
    if (moved) await setViewport(prevW, prevH);
  },

  /** LabelledBy: the caller's own naming channel reaches the root, and no empty span hijacks it. */
  LabelledBy: async (ctx) => {
    const root = rootOf(ctx)!;
    const id = root.getAttribute('aria-labelledby');
    await expect(id, 'the caller\'s own naming channel survives on the root').toBe('progress-export-name');
    const named = ctx.canvasElement.ownerDocument.getElementById(id!) as HTMLElement | null;
    await expect(named, 'the referenced node is in the frame').not.toBeNull();
    await expect(named!.textContent?.trim(), 'the referenced node carries the name').toBeTruthy();
    await expect(root.getAttribute('aria-label'), 'no aria-label is invented when the caller named it elsewhere').toBeNull();
    await expect(at(ctx, 'label')!.textContent, 'with no aria-label the label part stays empty').toBe('');
  },
};
