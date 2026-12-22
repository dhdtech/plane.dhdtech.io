/** Extra SocialLoginGroup frames for each appearance and label fit. */
import { createElement } from 'react';
import { expect, waitFor } from 'storybook/test';
import { SocialLoginGroup } from '../index';
import type { SocialProvider } from '../types';

/**
 * The visible ink's height in px, inside the mark's own slot. A box assertion cannot see this: Apple's
 * artwork was a 56x56 canvas holding a 15x19 glyph and Google's a 40x40 tile holding a 20x20 one, so a
 * correct `size-[var(--icon-size-lg)]` box drew a logo a fraction of that size and every geometry check
 * passed. "Visible" is measured against the button's own fill -- a shape painted in it, or a pixel equal
 * to it, is not ink the reader can see. What the eye compares across providers is this height.
 *
 * @param mark - The provider mark image.
 * @returns The visible ink height in px.
 */
const markInkHeight = async (mark: HTMLImageElement): Promise<number> => {
  // Decode the current file so a mid-swap image is never measured as 0.
  if (!mark.complete) await mark.decode().catch(() => undefined);
  const slotWidth = mark.clientWidth;
  const slotHeight = mark.clientHeight;
  if (!slotWidth || !slotHeight || !mark.naturalWidth || !mark.naturalHeight) return 0;
  const doc = mark.ownerDocument;
  const view = doc.defaultView!;
  const root = mark.closest<HTMLElement>('[data-ui="social-login-button"]');
  // Resolve surface by painting ancestor layers then the button's own.
  const probe = doc.createElement('canvas');
  probe.width = probe.height = 1;
  const ctx = probe.getContext('2d')!;
  const ancestors: Element[] = [];
  for (let el = root?.parentElement ?? null; el; el = el.parentElement) ancestors.push(el);
  const layers = ['rgb(255, 255, 255)', ...ancestors.reverse().map((el) => view.getComputedStyle(el).backgroundColor)];
  if (root) layers.push(view.getComputedStyle(root).backgroundColor);
  for (const layer of layers) {
    ctx.fillStyle = layer;
    ctx.fillRect(0, 0, 1, 1);
  }
  const [sr, sg, sb] = ctx.getImageData(0, 0, 1, 1).data;
  const surface = { r: sr, g: sg, b: sb };
  const differs = (colour: string): boolean => {
    if (!colour || colour === 'none' || colour === 'transparent') return false;
    if (colour.startsWith('url(')) return true;
    // Paint the fill over the surface: any colour notation lands in sRGB.
    ctx.fillStyle = `rgb(${surface.r}, ${surface.g}, ${surface.b})`;
    ctx.fillRect(0, 0, 1, 1);
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    return Math.max(Math.abs(r - surface.r), Math.abs(g - surface.g), Math.abs(b - surface.b)) > 16;
  };
  const src = mark.currentSrc || mark.src;
  if (src.startsWith('data:image/svg') || /\.svg(\?|#|$)/.test(src)) {
    // Measure geometry, not pixels: foreignObject taints the canvas in Chromium.
    const svg = new DOMParser().parseFromString(await (await fetch(src)).text(), 'image/svg+xml').documentElement;
    const box = (svg.getAttribute('viewBox') ?? '0 0 1 1').split(/[ ,]+/).map(Number);
    const host = doc.createElement('div');
    host.style.cssText = `position:fixed;left:-99999px;top:0;width:${box[2] * 10}px;height:${box[3] * 10}px`;
    const live = doc.importNode(svg, true) as unknown as SVGElement;
    live.setAttribute('style', `width:${box[2] * 10}px;height:${box[3] * 10}px;display:block`);
    host.appendChild(live);
    doc.body.appendChild(host);
    try {
      const frame = live.getBoundingClientRect();
      let top = Infinity;
      let bottom = -Infinity;
      for (const shape of Array.from(live.querySelectorAll('path,rect,circle,ellipse,polygon,polyline,line'))) {
        const style = view.getComputedStyle(shape);
        if (!differs(style.fill) && !differs(style.stroke)) continue;
        const rect = shape.getBoundingClientRect();
        // Only what the viewBox still shows counts: a cropped shape is not ink.
        const topEdge = Math.max(rect.top, frame.top);
        const bottomEdge = Math.min(rect.bottom, frame.bottom);
        if (bottomEdge <= topEdge) continue;
        top = Math.min(top, topEdge - frame.top);
        bottom = Math.max(bottom, bottomEdge - frame.top);
      }
      if (!Number.isFinite(top)) return 0;
      const inkHeight = ((bottom - top) / frame.height) * box[3];
      const fit = Math.min(slotWidth / box[2], slotHeight / box[3]);
      return inkHeight * fit;
    } finally {
      host.remove();
    }
  }
  // Raster: re-read as a same-origin blob and draw object-contain at 4x.
  const blobUrl = URL.createObjectURL(await (await fetch(src)).blob());
  try {
    const image = new Image();
    image.src = blobUrl;
    await image.decode();
    const scale = 4;
    const canvas = doc.createElement('canvas');
    canvas.width = slotWidth * scale;
    canvas.height = slotHeight * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return 0;
    ctx.fillStyle = `rgb(${surface.r}, ${surface.g}, ${surface.b})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const fit = Math.min(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
    const drawW = image.naturalWidth * fit;
    const drawH = image.naturalHeight * fit;
    ctx.drawImage(image, (canvas.width - drawW) / 2, (canvas.height - drawH) / 2, drawW, drawH);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let top = -1;
    let bottom = -1;
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        const i = (y * canvas.width + x) * 4;
        if (Math.max(Math.abs(data[i] - surface.r), Math.abs(data[i + 1] - surface.g), Math.abs(data[i + 2] - surface.b)) > 16) {
          if (top < 0) top = y;
          bottom = y;
          break;
        }
      }
    }
    return top < 0 ? 0 : ((bottom - top + 1) / canvas.height) * slotHeight;
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
};

/**
 * §85 with every provider's official file placed: each button paints its own provider mark, present,
 * decoded, visible and non-zero, and no mark-free button is ever substituted. The files live under the
 * template's `assets/social/<provider>/` and `./social-marks` maps each provider, appearance and theme to
 * one. The theme is read the way the library writes it (`data-theme` on `<html>`) and the frame is measured
 * under both readings, because the state it must hold is the same in each.
 *
 * @param options - The play context with the canvas element.
 * @returns Nothing.
 */
const labelsPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const root = canvasElement.ownerDocument.documentElement;
  const was = root.getAttribute('data-theme');
  try {
    for (const theme of ['light', 'dark'] as const) {
      root.setAttribute('data-theme', theme);
      // The marks swap one commit later; wait two animation frames first.
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const buttons = Array.from(canvasElement.querySelectorAll<HTMLElement>('[data-ui="social-login-button"]'));
      await expect(buttons.length, 'the frame renders every provider it offers').toBe(ALL.length);
      await expect(
        canvasElement.querySelectorAll('[data-part="mark"]').length,
        `one mark per provider button in the ${theme} theme`,
      ).toBe(buttons.length);
      const inkHeights: { provider: string; height: number }[] = [];
      for (const button of buttons) {
        const provider = button.getAttribute('data-provider') ?? 'unknown';
        const mark = button.querySelector<HTMLImageElement>('[data-part="mark"]');
        await expect(mark, `${provider} paints its provider mark in the ${theme} theme`).not.toBeNull();
        await waitFor(() =>
          expect(mark!.naturalWidth, `${provider}'s mark file decoded in the ${theme} theme`).toBeGreaterThan(0),
        );
        const box = mark!.getBoundingClientRect();
        await expect(
          box.width > 0 && box.height > 0,
          `${provider}'s mark has a non-zero box in the ${theme} theme`,
        ).toBe(true);
        // A padded canvas reads tiny: visible ink fills at least 70% of the slot.
        const inkHeight = await markInkHeight(mark!);
        const share = inkHeight / mark!.clientHeight;
        await expect(
          share,
          `${provider}'s visible mark fills its slot in the ${theme} theme (${Math.round(share * 100)}% of its height; a padded viewBox or a letterboxed file reads as a shrunken logo)`,
        ).toBeGreaterThanOrEqual(0.7);
        inkHeights.push({ provider, height: inkHeight });
        await expect(
          mark!.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }),
          `${provider}'s mark is visible in the ${theme} theme`,
        ).toBe(true);
        const label = button.querySelector<HTMLElement>('[data-part="label"]');
        await expect(label, `${provider} keeps its label in the ${theme} theme`).not.toBeNull();
        await expect(
          label!.textContent?.trim() ?? '',
          `${provider} is named by a non-empty label in the ${theme} theme`,
        ).not.toBe('');
        await expect(button.textContent?.trim(), `${provider} is named by its label in the ${theme} theme`).toBe(label!.textContent?.trim());
      }
      // Optical parity: every mark reads within ±10% of the group's median.
      const heights = inkHeights.map((entry) => entry.height).sort((a, b) => a - b);
      const median = heights[Math.floor((heights.length - 1) / 2)];
      for (const { provider, height } of inkHeights) {
        await expect(
          Math.abs(height - median) / median,
          `${provider}'s visible mark reads at the group's optical size in the ${theme} theme (${height.toFixed(1)}px against a ${median.toFixed(1)}px median)`,
        ).toBeLessThanOrEqual(0.1);
      }
    }
  } finally {
    if (was === null) root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', was);
  }
};

const ALL: SocialProvider[] = [
  { id: 'google' },
  { id: 'microsoft' },
  { id: 'apple' },
  { id: 'github' },
  { id: 'linkedin' },
  { id: 'facebook' },
];

const meta = {
  title: 'Buttons & Actions/SocialLoginGroup',
  component: SocialLoginGroup,
  tags: [],
  parameters: { layout: 'padded' },
  args: { providers: ALL },
};
export default meta;

/** All six on the black-and-white palette: six label-only rows at one row height. */
export const AllSixProvidersMono = { args: { appearance: 'mono' }, play: labelsPlay };

/** All six on the library's own outline tokens, two to a row at the narrow frame. */
export const AllSixProvidersMinimal = {
  args: { appearance: 'minimal' },
  play: labelsPlay,
};

/**
 * All six in the providers' own brand palettes. Facebook's white label on #1877F2 measures 4.23:1, the
 * pair `a11y.contrastExceptions` declares (`{part: label, appearance: brand, provider: facebook, ratio:
 * 4.23}`), so this one story carries the addon's `todo` mode for it rather than the gate failing a colour
 * the provider mandates.
 */
export const AllSixProvidersBrand = {
  args: { appearance: 'brand' },
  parameters: { a11y: { test: 'todo' } },
  play: labelsPlay,
};

/** One provider is a group of one: the same row height and the same full width. */
export const SingleProvider = { args: { providers: [{ id: 'github' }] }, parameters: { a11y: { test: 'error' } } };

/** Every label at its longest published title, to prove equal prominence is not a promise that breaks. */
export const EveryProviderSignsIn = {
  args: { providers: ALL.map((p) => ({ ...p, intent: 'signIn' })), appearance: 'mono' },
};

/**
 * §86: "when any label would not fit its column, the group returns to its phone layout." The column count
 * is measured, not fixed -- this frame is deliberately narrower than the wide layout asks for, so a fixed
 * three-column grid would put three columns in it and push the longer labels past the cells that hold them.
 */
export const LabelsFitTheirColumns = {
  render: () => createElement('div', { style: { width: '560px' } }, createElement(SocialLoginGroup, { providers: ALL, appearance: 'mono' })),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const root = canvasElement.querySelector<HTMLElement>('[data-part="root"]');
    await expect(root, 'the group root is in the frame').not.toBeNull();
    const buttons = Array.from(canvasElement.querySelectorAll<HTMLElement>('[data-ui="social-login-button"]'));
    await expect(buttons.length, 'the frame renders every provider it offers').toBe(ALL.length);
    for (const button of buttons) {
      await expect(
        button.scrollWidth,
        `${button.getAttribute('data-provider')}'s label fits the column it is given`,
      ).toBeLessThanOrEqual(button.clientWidth + 1);
    }
  },
};
