// Geometry is a BAND around a declared reference, never a one-sided compare: import { anchored, revealed } from '../core/_kit/visual';
import { expect, waitFor } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import type { LogoTone } from './Logo';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

const part = (ctx: Ctx, name: string): HTMLElement | null =>
  ctx.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
const imageOf = (ctx: Ctx): HTMLImageElement | null => part(ctx, 'image') as HTMLImageElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: the full form, the run's own mark at the medium height, the name beside it. */
  Default: async (ctx) => {
    const alt = String(ctx.args?.alt ?? '');
    const view = ctx.canvasElement.ownerDocument.defaultView!;
    const root = part(ctx, 'root');
    await expect(root, 'the root part is in the frame').not.toBeNull();
    await expect(root!.tagName.toLowerCase()).toBe('span');
    await expect(root!.getAttribute('role'), 'the logo is one image, named by alt').toBe('img');
    await expect(root!.getAttribute('aria-label')).toBe(alt);
    await expect(root!.getAttribute('data-variant'), 'an unset variant is the full form').toBe('full');
    await expect(root!.getAttribute('data-size'), 'an unset size is the medium mark').toBe('md');
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);

    const image = imageOf(ctx);
    await expect(image, 'the run supplied a mark, so every frame draws one').not.toBeNull();
    // The root carries the name, so the mark is drawn as decoration: one accessible name, never two.
    await expect(image!.getAttribute('alt')).toBe('');
    await waitFor(() => anchored(image!.naturalWidth, 1, image!.naturalWidth - 1, { ...ctx, label: 'the mark is a real image' }));
    const src = image!.getAttribute('src') ?? '';
    // Whichever way the bundler hands it over: a file URL for anything over its inline limit, a `data:`
    // URI for a mark small enough to carry inline. Both are the asset.
    await expect(
      src.includes('mark') || src.startsWith('data:image/'),
      'the image renders a cut from the registry, never a placeholder',
    ).toBe(true);
    // sized by height, keeping its intrinsic aspect ratio: never stretched, never letterboxed
    anchored(image!.getBoundingClientRect().height, 'component-logo-size-md', 1, {
      ...ctx,
      label: 'the mark height against component.logo.size.md',
    });

    const title = part(ctx, 'title')!;
    await expect(title.textContent, 'the full form draws the app name beside the mark').toBe(alt);
    anchored(parseFloat(view.getComputedStyle(title).fontSize), 'type-heading-size', 1, {
      ...ctx,
      label: 'the title size against type.heading.size',
    });
    // one line, and the root never clips it: an ellipsised brand name is the defect §79 names
    anchored(root!.scrollWidth, root!.clientWidth, 1, { ...ctx, label: 'a brand name is never cut or ellipsised' });
    anchored(root!.getBoundingClientRect().height, Math.max(image!.getBoundingClientRect().height, title.getBoundingClientRect().height), 1, { ...ctx, label: 'the root box against its taller part' });
  },

  /** The title frame: the full form -- the mark, and the name as a part of its own. */
  WithTitle: async (ctx) => {
    const alt = String(ctx.args?.alt ?? '');
    const root = part(ctx, 'root')!;
    await expect(root.getAttribute('data-variant')).toBe('full');
    await expect(imageOf(ctx), 'the full form is a mark with a title, never a title alone').not.toBeNull();
    await expect(part(ctx, 'title'), 'the full form carries the title part').not.toBeNull();
    await expect(root.textContent, 'the title is the app name').toBe(alt);
  },

  /** The frame that supplies no title is the mark alone: it draws the mark and nothing else. */
  WithoutTitle: async (ctx) => {
    const root = part(ctx, 'root')!;
    await expect(root.getAttribute('data-variant'), 'the title-less frame is the mark form').toBe('mark');
    await expect(imageOf(ctx), 'the mark form still draws the mark').not.toBeNull();
    await expect(part(ctx, 'title'), 'there is no title-only form, so no frame draws text without a mark').toBeNull();
    await expect(root.textContent, 'the mark form renders no text at all').toBe('');
  },

  /** Geometry: the full form fits the room it is given, and its two parts share one line. */
  Geometry: async (ctx) => {
    const root = part(ctx, 'root')!;
    const image = imageOf(ctx)!;
    const title = part(ctx, 'title')!;
    await motionSettled(ctx);
    const rootBox = root.getBoundingClientRect();
    const parent = root.parentElement!;

    anchored(rootBox.width, (parent.getBoundingClientRect().width + 1) / 2, (parent.getBoundingClientRect().width + 1) / 2, { ...ctx, label: 'the full form fits the room it is given' });
    // The root is as tall as the TALLER of its two parts -- the mark at 24px, or the title's line box
    // above it -- so neither part is clipped and neither is centred out of the box it is drawn in.
    const tallest = Math.max(image.getBoundingClientRect().height, title.getBoundingClientRect().height);
    anchored(rootBox.height, tallest, 1, { ...ctx, label: 'the root is as tall as its taller part' });
    anchored(title.getBoundingClientRect().bottom, rootBox.bottom + 1, rootBox.bottom + 1 - title.getBoundingClientRect().bottom, { ...ctx, label: 'the title bottom within the root' });
    anchored(image.getBoundingClientRect().bottom, (rootBox.bottom + 1) / 2, (rootBox.bottom + 1) / 2, { ...ctx, label: 'the mark bottom against the root bottom' });
    // the two parts are on one line: the title starts to the end of the mark, never under it
    anchored(title.getBoundingClientRect().left - image.getBoundingClientRect().right, 'space.2', 1, { ...ctx, label: 'the title starts to the end of the mark' });
    anchored(title.getBoundingClientRect().top + title.getBoundingClientRect().height / 2, image.getBoundingClientRect().top + image.getBoundingClientRect().height / 2, 2, { ...ctx, label: 'the two parts share one line' });
    anchored(title.scrollWidth, title.clientWidth, 1, { ...ctx, label: 'a brand name is never cut or ellipsised' });
  },

  /** The tone axis, swept over the theme: an explicit tone reads its own cut whatever the active theme is,
   *  and only `auto` follows the theme -- the one thing that re-resolves which asset a frame reads. */
  Tones: async (ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    const rootOf = (tone: LogoTone) =>
      doc.querySelector(`[data-part="root"][data-tone="${tone}"]`) as HTMLElement | null;
    const srcOf = (tone: LogoTone) =>
      (rootOf(tone)?.querySelector('[data-part="image"]') as HTMLImageElement | null)?.getAttribute('src') ?? '';
    const theme = (t: 'light' | 'dark') => {
      doc.documentElement.dataset.theme = t;
    };

    for (const tone of ['auto', 'light', 'dark'] as LogoTone[]) {
      await expect(rootOf(tone), `the ${tone} tone renders a frame`).not.toBeNull();
      await expect(rootOf(tone)!.getAttribute('data-tone'), 'the frame states its tone').toBe(tone);
    }

    // The `auto` row is the reference: it reads that theme's own cut, and the two cuts DIFFER -- so `light`
    // and `dark` name two assets, never one file under two names.
    theme('light');
    await waitFor(() => expect(srcOf('auto'), 'the auto tone resolves a cut').not.toBe(''));
    const lightCut = srcOf('auto');
    theme('dark');
    await waitFor(() => expect(srcOf('auto'), 'the auto tone follows the dark theme').not.toBe(lightCut));
    const darkCut = srcOf('auto');

    // An explicit tone ignores the active theme: light reads the light cut while the page is dark, dark the
    // dark cut while the page is light. A swapped light/dark mapping of the registry fails here.
    await expect(srcOf('light'), 'tone=light reads the light cut under the dark theme').toBe(lightCut);
    await expect(srcOf('dark'), 'tone=dark reads the dark cut under the dark theme').toBe(darkCut);
    theme('light');
    await waitFor(() => expect(srcOf('auto'), 'the auto tone returns with the light theme').toBe(lightCut));
    await expect(srcOf('light'), 'tone=light reads the light cut under the light theme').toBe(lightCut);
    await expect(srcOf('dark'), 'tone=dark reads the dark cut under the light theme').toBe(darkCut);
  },

  /** The chain end to end: with no asset for any form the name alone renders -- no image, no broken icon, no
   *  placeholder -- and the root states the `fallback` state. */
  Fallback: async (ctx) => {
    const alt = String(ctx.args?.alt ?? '');
    const roots = Array.from(ctx.canvasElement.querySelectorAll('[data-part="root"]')) as HTMLElement[];
    await expect(roots.length, 'every variant renders a fallback frame').toBe(3);
    for (const root of roots) {
      await expect(root.getAttribute('data-state'), 'a frame with no asset is the fallback state').toBe('fallback');
      await expect(root.getAttribute('aria-label'), 'the fallback is still named by alt').toBe(alt);
      await expect(root.querySelector('[data-part="image"]'), 'the fallback omits the image, never a broken one').toBeNull();
      const title = root.querySelector('[data-part="title"]');
      await expect(title, 'the fallback renders the name as its own part').not.toBeNull();
      await expect(title!.textContent, 'the fallback renders the app name as plain text').toBe(alt);
    }
  },
};
