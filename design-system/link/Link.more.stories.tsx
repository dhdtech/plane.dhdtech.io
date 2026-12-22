/**
 * Extra Link stories: unexercised variants, inline mode and unwired stress args.
 */
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { anchored } from '../core/_kit/visual';
import { defaultMessage } from '../messages';
import { Link } from './Link';
import { stressArgs } from './Link.fixtures';

const meta = {
  title: 'Buttons & Actions/Link',
  component: Link,
  tags: ['!autodocs'],
  parameters: { layout: 'centered', ds: { id: 'link' } },
} satisfies Meta<typeof Link>;

export default meta;
type Story = StoryObj<typeof meta>;

const HREF = 'https://example.com/quarterly-report';
const LABEL = 'Open the quarterly report';
/** The model-filled stress fixtures, cast once so `children` reads as the string it is. */
const STRESS = stressArgs as unknown as Record<string, { children: string }>;

/**
 * Every anchor the frame painted, in DOM order -- the root carries the component's own `data-ui` hook.
 *
 * @param canvasElement - Story canvas element.
 * @returns The rendered anchor elements.
 */
const roots = (canvasElement: HTMLElement) =>
  Array.from(canvasElement.querySelectorAll<HTMLAnchorElement>('[data-ui="link"]'));

/**
 * A token's own resolved colour, read through a fresh probe, so it is never restated as a literal.
 *
 * @param doc - Document used to create the probe.
 * @param token - Token name without the leading prefix.
 * @returns The resolved colour value.
 */
function tokenColor(doc: Document, token: string): string {
  const probe = doc.createElement('span');
  probe.style.color = `var(--${token})`;
  doc.body.append(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}

/** `default` -- the component's declared DEFAULT_VARIANT, which no generated frame ever renders. */
export const VariantDefault: Story = {
  args: { href: HREF, variant: 'default', children: LABEL },
  play: async ({ canvasElement }) => {
    const doc = canvasElement.ownerDocument;
    const root = roots(canvasElement)[0];
    await expect(getComputedStyle(root).textDecorationLine, 'the default variant is underlined').toContain('underline');
    await expect(getComputedStyle(root).color, 'the default variant inks with the link token').toBe(
      tokenColor(doc, 'color-text-link'),
    );
  },
};

/** `muted` -- the quiet ink the breadcrumb and other secondary rows ask for; never rendered until now. */
export const VariantMuted: Story = {
  args: { href: HREF, variant: 'muted', children: 'Archived reports' },
  play: async ({ canvasElement }) => {
    const doc = canvasElement.ownerDocument;
    const root = roots(canvasElement)[0];
    await expect(getComputedStyle(root).textDecorationLine, 'the muted variant is still underlined').toContain('underline');
    await expect(getComputedStyle(root).color, 'the muted variant inks with the muted token').toBe(
      tokenColor(doc, 'color-text-muted'),
    );
  },
};

/** `underline-on-hover` -- the affordance the menu bar uses: no underline at rest, one on every other path. */
export const VariantUnderlineOnHover: Story = {
  args: { href: HREF, variant: 'underline-on-hover', children: 'Report archive' },
  play: async ({ canvasElement }) => {
    const root = roots(canvasElement)[0];
    await expect(getComputedStyle(root).textDecorationLine, 'the hover variant is not underlined at rest').toBe('none');
    // The variant declares pointer, keyboard and no-hover triggers in its class list.
    await expect(root.className, 'the pointer trigger is declared').toContain('hover:underline');
    await expect(root.className, 'the keyboard trigger is declared').toContain('focus-visible:underline');
    await expect(root.className, 'the touch trigger is declared').toContain('[@media(hover:none)]:underline');
  },
};

/** `external` -- the only frame with a glyph and a hint, and the only one that opens a new tab. */
export const VariantExternal: Story = {
  args: { href: HREF, variant: 'external', children: LABEL },
  play: async ({ canvasElement }) => {
    const root = roots(canvasElement)[0];
    await expect(root.getAttribute('rel'), 'an external link is safe to open in a new tab').toBe('noopener noreferrer');
    await expect(root.getAttribute('target'), 'an external link targets a new tab').toBe('_blank');
    const icon = root.querySelector('[data-part="icon"]') as SVGElement;
    // The slot is hidden by a utility class, so computed display shows it painted.
    await expect(getComputedStyle(icon).display, 'the external variant paints the icon').not.toBe('none');
    await expect(icon.getBoundingClientRect().width, 'the glyph is drawn').toBeGreaterThan(0);
    const hint = root.querySelector('[data-part="external-hint"]') as HTMLElement;
    await expect(hint.textContent, 'the hint is the catalogue message').toBe(defaultMessage('link', 'opensInNewTab'));
  },
};

/** `inline` -- the WCAG 2.5.8 exception: the stand-alone floor is dropped, and only then. */
export const Inline: Story = {
  render: () => (
    <p className="max-w-[30rem]">
      See the <Link inline href="https://example.com/a">inline link inside a sentence</Link> and then a{' '}
      <Link href="https://example.com/b">stand-alone link</Link>.
    </p>
  ),
  play: async ({ canvasElement }) => {
    const [inline, standAlone] = roots(canvasElement);
    await expect(inline, 'the inline link is in the frame').toBeTruthy();
    await expect(standAlone, 'the stand-alone link is in the frame').toBeTruthy();
    await expect(getComputedStyle(inline).display, 'the inline link sits in the running text').toBe('inline');
    await expect(inline.getBoundingClientRect().height, 'the inline link paints no 44px floor').toBeLessThan(44);
    await expect(getComputedStyle(standAlone).display, 'the stand-alone link is a flex box').toContain('flex');
    anchored(standAlone.getBoundingClientRect().height, 44, 1, {
      canvasElement,
      label: 'the stand-alone link keeps the 44px floor',
    });
  },
};

/**
 * One frame per `stressArgs` key -- the fixtures the generated file leaves unconsumed.
 *
 * @param canvasElement - Story canvas element.
 * @param want - Expected full label text.
 * @returns The assertion promise.
 */
const wholeText = (canvasElement: HTMLElement, want: string) =>
  expect(roots(canvasElement)[0].textContent, 'the label renders whole -- never cut, wrapped away or truncated').toBe(want);

export const StressLongText: Story = {
  args: { href: HREF, variant: 'default', children: STRESS['long-text'].children },
  play: async ({ canvasElement }) => {
    await wholeText(canvasElement, STRESS['long-text'].children);
  },
};

export const StressEmoji: Story = {
  args: { href: HREF, variant: 'default', children: STRESS.emoji.children },
  play: async ({ canvasElement }) => {
    await wholeText(canvasElement, STRESS.emoji.children);
  },
};

export const StressDiacritics: Story = {
  args: { href: HREF, variant: 'default', children: STRESS.diacritics.children },
  play: async ({ canvasElement }) => {
    await wholeText(canvasElement, STRESS.diacritics.children);
  },
};

export const StressRtl: Story = {
  args: { href: HREF, variant: 'external', children: STRESS.rtl.children },
  render: (args) => (
    <div dir="rtl">
      <Link {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const root = roots(canvasElement)[0];
    // The external hint renders too: textContent is label plus catalogue message.
    await expect(root.textContent, 'the RTL label renders whole').toBe(
      STRESS.rtl.children + defaultMessage('link', 'opensInNewTab'),
    );
    // The glyph mirrors under RTL: Tailwind v4 maps `-scale-x-100` to a negative scale.
    const icon = root.querySelector('[data-part="icon"]') as SVGElement;
    const scale = getComputedStyle(icon).scale.trim();
    await expect(scale !== 'none' && parseFloat(scale) < 0, 'the glyph mirrors under RTL').toBe(true);
  },
};
