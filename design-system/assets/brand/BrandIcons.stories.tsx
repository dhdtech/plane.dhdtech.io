// The icon set: the supplied mark composed onto a token plate, at the sizes a browser and an installable
// PWA ask for. Nothing here draws a mark -- every diamond is a copy of `assets/mark.svg`.
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Asset, Frame, assertNatural } from './Frame';
import favicon16 from './icons/favicon-16.png';
import favicon32 from './icons/favicon-32.png';
import favicon48 from './icons/favicon-48.png';
import faviconIco from './icons/favicon.ico';
import appleTouch from './icons/apple-touch-icon-180.png';
import pwa192 from './icons/pwa-192.png';
import pwa512 from './icons/pwa-512.png';
import maskable512 from './icons/maskable-512.png';

/** The web icons this story frames, at the size their bytes actually decode to. The two masked cuts are
 *  the `Masked` story's, and their sizes are declared there. */
const SIZES: Record<string, [number, number]> = {
  'favicon-16.png': [16, 16],
  'favicon-32.png': [32, 32],
  'favicon-48.png': [48, 48],
  'pwa-192.png': [192, 192],
  'pwa-512.png': [512, 512],
};

const meta = { title: 'Foundations/BrandIcons', parameters: { layout: 'padded' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The web icons, at the size each one ships at, on a token checker so the transparent ground is visible.
 * The plate is `--color-surface-brand` and its corner is `--radius-lg`; the mark is the supplied cut,
 * because a mark drawn in any other ink would be a redraw.
 */
export const Set: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-8">
      <Frame name="favicon-16.png" w={16} h={16} ground="checker" used="Browser tab, history, bookmarks.">
        <Asset src={favicon16} name="favicon-16.png" w={16} h={16} />
      </Frame>
      <Frame name="favicon-32.png" w={32} h={32} ground="checker" used="Taskbar shortcut, retina tab.">
        <Asset src={favicon32} name="favicon-32.png" w={32} h={32} />
      </Frame>
      <Frame name="favicon-48.png" w={48} h={48} ground="checker" used="Windows site icon, desktop shortcut.">
        <Asset src={favicon48} name="favicon-48.png" w={48} h={48} />
      </Frame>
      <Frame name="favicon.ico" w={48} h={48} ground="checker" used="The multi-size container: 16, 32 and 48 in one file.">
        <img data-part="ico" src={faviconIco} alt="" width={48} height={48} style={{ display: 'block' }} />
      </Frame>
      <Frame name="pwa-192.png" w={192} h={192} ground="checker" used="Android home screen, web app manifest 192.">
        <Asset src={pwa192} name="pwa-192.png" w={192} h={192} />
      </Frame>
      <Frame name="pwa-512.png" w={512} h={512} ground="checker" used="Splash screen and store listing, manifest 512.">
        <Asset src={pwa512} name="pwa-512.png" w={512} h={512} />
      </Frame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await assertNatural(canvasElement, SIZES);
    // The ICO is a container, not a raster: Chromium picks the frame that fits the slot it is drawn in,
    // so the honest assertion is that it decodes to a square at one of the three sizes it declares.
    const ico = canvasElement.querySelector<HTMLImageElement>('[data-part="ico"]');
    expect(ico, 'the .ico is framed').not.toBeNull();
    await (ico!.complete ? Promise.resolve() : new Promise((r) => ico!.addEventListener('load', r, { once: true })));
    expect([16, 32, 48], `the .ico frame Chromium decoded (${ico!.naturalWidth})`).toContain(ico!.naturalWidth);
    expect(ico!.naturalHeight, 'the .ico frame is square').toBe(ico!.naturalWidth);
  },
};

/**
 * The platform-masked cuts. iOS, Android and the maskable PWA slot draw the shape themselves, so these
 * ship FULL-BLEED and OPAQUE -- a pre-rounded plate inside a platform mask would show its own corners.
 */
export const Masked: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-8">
      <Frame name="apple-touch-icon-180.png" w={180} h={180} used="iOS home screen; iOS applies the rounded mask.">
        <Asset src={appleTouch} name="apple-touch-icon-180.png" w={180} h={180} />
      </Frame>
      <Frame
        name="maskable-512.png"
        w={512}
        h={512}
        used="Maskable manifest icon; the mark sits inside the platform's 80% safe circle."
      >
        <Asset src={maskable512} name="maskable-512.png" w={512} h={512} />
      </Frame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await assertNatural(canvasElement, {
      'apple-touch-icon-180.png': [180, 180],
      'maskable-512.png': [512, 512],
    });
  },
};
