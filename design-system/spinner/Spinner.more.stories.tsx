/** The two declared props the generated stories do not vary: `size` and `tone`. */
import { expect } from 'storybook/test';
import { anchored } from '../core/_kit/visual';
import { Spinner } from './Spinner';

const meta = {
  title: 'Feedback & States/Spinner',
  component: Spinner,
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
};
export default meta;

/**
 * Narrow an element to its SVG ring type.
 *
 * @param el - The queried element.
 * @returns The element as an SVG element, or null.
 */
const ringOf = (el: Element | null) => el as SVGSVGElement | null;

/** `size` picks one of the `icon.size.*` steps and the ring is drawn at it. */
export const Sizes = {
  render: () => (
    <div className="flex items-center gap-4">
      <Spinner size="sm" aria-label="Loading, small" />
      <Spinner size="md" aria-label="Loading, medium" />
      <Spinner size="lg" aria-label="Loading, large" />
    </div>
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const rings = Array.from(canvasElement.querySelectorAll('[data-part="indicator"]')).map(ringOf);
    await expect(rings.length, 'one frame per declared size').toBe(3);
    const steps = ['icon.size.sm', 'icon.size.md', 'icon.size.lg'];
    for (let i = 0; i < rings.length; i++) {
      anchored(rings[i]!.getBoundingClientRect().width, steps[i], 1, { canvasElement, label: `the ${steps[i]} ring` });
      anchored(rings[i]!.getBoundingClientRect().height, steps[i], 1, { canvasElement, label: `the ${steps[i]} ring height` });
    }
  },
};

/** `tone` is the ink the ring is painted with; the default is the pair the entry declares. */
export const Tones = {
  render: () => (
    <div className="flex items-center gap-4">
      <Spinner aria-label="Loading, brand" />
      <Spinner tone="current" aria-label="Loading, current colour" className="text-warning" />
      <div className="bg-surface-inverse p-2">
        <Spinner tone="inverse" aria-label="Loading, inverse" />
      </div>
    </div>
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const doc = canvasElement.ownerDocument;
    const rings = Array.from(canvasElement.querySelectorAll('[data-part="indicator"]')) as SVGSVGElement[];
    await expect(rings.length, 'one frame per declared tone').toBe(3);
    // Default tone paints with `color.surface.brand` unless the caller names another.
    await expect(getComputedStyle(rings[0]).color, 'the default tone is the declared brand pair').toBe(tokenColor(doc, 'color-surface-brand'));
    // `current` inherits: the ring is the colour of the surface it lands on.
    await expect(getComputedStyle(rings[1]).color, 'the current tone inherits its host').toBe(tokenColor(doc, 'color-warning'));
    await expect(getComputedStyle(rings[2]).color, 'the inverse tone is the inverse ink').toBe(tokenColor(doc, 'color-text-inverse'));
    // A ring is an ink owner: every tone must clear the 3:1 graphic contrast floor.
    const pairs = [
      comparison(doc, 'color-surface-brand', 'color-surface-default'),
      comparison(doc, 'color-text-inverse', 'color-surface-inverse'),
    ];
    for (const [ink, back, ratio] of pairs) await expect(ratio, `${ink} on ${back} clears 3:1`).toBeGreaterThan(3);
  },
};

/**
 * Resolve a token colour on a probe so the test never restates a literal.
 *
 * @param doc - The story document.
 * @param token - The CSS token name.
 * @returns The resolved colour string.
 */
function tokenColor(doc: Document, token: string): string {
  const probe = doc.createElement('span');
  probe.style.color = `var(--${token})`;
  doc.body.append(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}

/**
 * Compute the contrast ratio of one token pair in the running theme.
 *
 * @param doc - The story document.
 * @param ink - The foreground token name.
 * @param back - The background token name.
 * @returns The ink name, background name and contrast ratio.
 */
function comparison(doc: Document, ink: string, back: string): [string, string, number] {
  const lin = (c: number) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const lum = (rgb: string) => {
    const [r, g, b] = rgb.match(/\d+/g)!.map(Number);
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  };
  const [a, b] = [lum(tokenColor(doc, ink)), lum(tokenColor(doc, back))].sort((x, y) => y - x);
  return [ink, back, (a + 0.05) / (b + 0.05)];
}
