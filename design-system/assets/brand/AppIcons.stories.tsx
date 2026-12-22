// The app icons: the same family at the sizes an application manifest wants, plus the Android adaptive
// pair. An adaptive icon is TWO layers the launcher composes, so the foreground and the background ship
// as separate files and the safe area is drawn here rather than trusted.
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Asset, Frame, assertNatural } from './Frame';
import foreground from './app-icons/android-adaptive-foreground-432.png';
import background from './app-icons/android-adaptive-background-432.png';

const SIZES: Record<string, [number, number]> = {
  'android-adaptive-foreground-432.png': [432, 432],
  'android-adaptive-background-432.png': [432, 432],
};

/**
 * The diamond's half-diagonal, measured off the FILE's own pixels. The foreground layer is 432px with the
 * mark drawn inside it, so the img box says nothing about where the mark is -- the alpha bounding box does,
 * and it is read here rather than assumed from the layer's geometry.
 */
async function markHalfDiagonal(img: HTMLImageElement) {
  const c = new OffscreenCanvas(img.naturalWidth, img.naturalHeight);
  const ctx = c.getContext('2d');
  if (!ctx) throw new globalThis.Error('no 2d context to measure the mark with');
  ctx.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight);
  const { data } = ctx.getImageData(0, 0, img.naturalWidth, img.naturalHeight);
  let minX = img.naturalWidth;
  let minY = img.naturalHeight;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < img.naturalHeight; y++) {
    for (let x = 0; x < img.naturalWidth; x++) {
      if (data[(y * img.naturalWidth + x) * 4 + 3] > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  return Math.hypot(maxX - minX + 1, maxY - minY + 1) / 2;
}

const meta = { title: 'Foundations/AppIcons', parameters: { layout: 'padded' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** The two layers as they ship, on the ground each one is cut for. */
export const Layers: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-8">
      <Frame
        name="android-adaptive-foreground-432.png"
        w={432}
        h={432}
        ground="checker"
        used="Android adaptive foreground. Transparent; the mark clears the 66% safe circle."
      >
        <Asset src={foreground} name="android-adaptive-foreground-432.png" w={432} h={432} />
      </Frame>
      <Frame
        name="android-adaptive-background-432.png"
        w={432}
        h={432}
        used="Android adaptive background. Solid brand plate; the launcher masks both layers together."
      >
        <Asset src={background} name="android-adaptive-background-432.png" w={432} h={432} />
      </Frame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await assertNatural(canvasElement, SIZES);
  },
};

/**
 * What a launcher actually draws: the two layers stacked inside the 108dp canvas, with the 72dp visible
 * shape and the 66dp safe circle over them. Anything inside the safe circle survives every mask the
 * platform applies; anything outside it does not, and the circle is the only way to see that.
 */
export const Adaptive: Story = {
  render: () => (
    <Frame
      name="android-adaptive-composition"
      w={432}
      h={432}
      used="The launcher's composition: both layers, the 72dp visible shape, the 66dp safe circle."
    >
      <div data-part="adaptive" style={{ position: 'relative', width: 432, height: 432 }}>
        <img
          data-part="asset"
          data-name="android-adaptive-background-432.png"
          src={background}
          alt=""
          width={432}
          height={432}
          style={{ position: 'absolute', inset: 0 }}
        />
        <img
          data-part="asset"
          data-name="android-adaptive-foreground-432.png"
          src={foreground}
          alt=""
          width={432}
          height={432}
          style={{ position: 'absolute', inset: 0 }}
        />
        {/* 72dp of 108dp, and the 66dp safe circle of 108dp -- both are the platform's own ratios. */}
        <div
          data-part="visible"
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: 430 * (72 / 108),
            height: 430 * (72 / 108),
            transform: 'translate(-50%, -50%)',
            border: '1px dashed var(--color-text-on-brand)',
            borderRadius: 'var(--radius-none)',
          }}
        />
        <div
          data-part="safe"
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: 430 * (66 / 108),
            height: 430 * (66 / 108),
            transform: 'translate(-50%, -50%)',
            border: '1px solid var(--color-accent-500)',
            borderRadius: 'var(--radius-full)',
          }}
        />
      </div>
    </Frame>
  ),
  play: async ({ canvasElement }) => {
    await assertNatural(canvasElement, SIZES);
    // The mark must sit inside the safe circle: the diamond's measured half-diagonal against the circle's
    // radius, both read from the frame rather than compared to a literal that would drift with the source.
    const doc = canvasElement.ownerDocument;
    const mark = canvasElement.querySelector<HTMLImageElement>('[data-name="android-adaptive-foreground-432.png"]')!;
    const safe = canvasElement.querySelector<HTMLElement>('[data-part="safe"]')!;
    await (mark.complete ? Promise.resolve() : new Promise((r) => mark.addEventListener('load', r, { once: true })));
    expect(mark.naturalWidth, 'the foreground layer is the 432px the layer box claims').toBe(432);
    const sb = safe.getBoundingClientRect();
    expect(await markHalfDiagonal(mark), 'the mark clears the safe circle').toBeLessThanOrEqual(sb.width / 2 + 1);
    expect(doc.defaultView!.getComputedStyle(safe).borderRadius, 'the safe circle is a circle').toContain('9999px');
  },
};
