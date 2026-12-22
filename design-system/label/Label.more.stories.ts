/**
 * Hand-written Label stories for the `textCase` and `marker` axes, with the same title
 * and no autodocs tag. `textCase` is a paint decision, so the frame pins both the painted
 * glyphs and the text node the accessible name is built from. `marker` checks which glyph
 * draws the required mark and whether it is read out.
 */
import { expect } from 'storybook/test';
import { Label } from '../index';

type Ctx = { canvasElement: HTMLElement };
/**
 * Query one part in the story canvas.
 *
 * @param c - Story canvas context.
 * @param name - Declared part name.
 * @returns The part element or null.
 */
const part = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;

const meta = {
  title: 'Inputs/Label',
  component: Label,
  parameters: { layout: 'centered', ds: { id: 'label' } },
};
export default meta;

/** Forced up at paint time: the glyphs read E-MAIL, the text does not. */
export const Uppercase = {
  args: { children: 'E-mail', htmlFor: 'newsletter-email', required: true, textCase: 'uppercase' },
  play: async (ctx: Ctx) => {
    const root = part(ctx, 'root')!;
    const text = part(ctx, 'label')!;
    const indicator = part(ctx, 'indicator')!;
    await expect(root.getAttribute('data-case'), 'the row declares the case it paints').toBe('uppercase');
    await expect(getComputedStyle(text).textTransform, 'the word is painted uppercase').toBe('uppercase');
    // The marker inherits the root's case class: one class covers both parts.
    await expect(indicator.hidden, 'the required marker is in this frame').toBe(false);
    await expect(getComputedStyle(indicator).textTransform, 'the required marker inherits the same case').toBe('uppercase');
    // Paint is not content: text-transform leaves the text node unchanged.
    await expect(text.textContent, 'the text node keeps the caller\'s casing').toBe('E-mail');
    await expect(root.textContent, 'the accessible name keeps the caller\'s casing').toContain('E-mail');
  },
};

/** The field cluster's own mark: a bare asterisk instead of the catalogue's word. */
export const SymbolMarker = {
  args: { children: 'Full name', htmlFor: 'full-name', required: true, marker: 'symbol' },
  play: async (ctx: Ctx) => {
    const root = part(ctx, 'root')!;
    const text = part(ctx, 'label')!;
    const indicator = part(ctx, 'indicator')!;
    await expect(root.getAttribute('data-case'), 'the case stays the default in this frame').toBe('preserve');
    await expect(indicator.getAttribute('data-marker'), 'the row declares the mark it draws').toBe('symbol');
    await expect(indicator.hidden, 'the mark is in this frame').toBe(false);
    await expect(indicator.textContent, 'the mark is the bare asterisk, not the word').toBe('*');
    // Outside the truncating span, so the required mark is never cut.
    await expect(text.contains(indicator), 'the mark stays outside the truncating span').toBe(false);
    // Decoration, never a name: an exposed mark concatenates onto the control label.
    await expect(indicator.getAttribute('aria-hidden'), 'the mark is never read out').toBe('true');
    await expect(text.getAttribute('aria-hidden'), 'the label word itself is still exposed').toBeNull();
  },
};

/** `bare`: the frame yields the DOM to the caller -- no inner label span and no indicator slot, so the
 *  caller's own children and className are the whole row. */
export const Bare = {
  args: { children: 'E-mail', htmlFor: 'newsletter-email', bare: true, className: 'inline-flex items-center gap-1' },
  play: async (ctx: Ctx) => {
    const root = part(ctx, 'root')!;
    await expect(root, 'the root is still the label element').not.toBeNull();
    await expect(part(ctx, 'indicator'), 'the bare frame renders no indicator slot').toBeNull();
    await expect(root.querySelector('[data-part="label"]'), 'the bare frame renders no inner label span').toBeNull();
    await expect(root.textContent, 'the bare frame renders the caller children verbatim').toBe('E-mail');
    await expect(root.className, 'the caller className is the whole look').toContain('inline-flex');
  },
};

/** The row reads the caption ROLE's own weight and tracking, not the primitive weight utility: each
 *  metric is measured against a fresh probe reading the same token, never off a class string. */
export const Caption = {
  args: { children: 'E-mail', htmlFor: 'newsletter-email', required: true },
  play: async (ctx: Ctx) => {
    const root = part(ctx, 'root')!;
    const doc = ctx.canvasElement.ownerDocument;
    const cs = getComputedStyle(root);
    /** What a token resolves to, read off an element that carries nothing but that token. */
    const probe = (token: string, property: 'font-weight' | 'letter-spacing'): string => {
      const el = doc.createElement('span');
      // Tracking is em-based: the probe shares the label font size.
      el.style.fontSize = cs.fontSize;
      el.style.setProperty(property, `var(${token})`);
      doc.body.append(el);
      const value = getComputedStyle(el).getPropertyValue(property).trim();
      el.remove();
      return value;
    };
    await expect(cs.fontWeight, 'the label binds the caption role weight, not the primitive utility').toBe(
      probe('--type-caption-weight', 'font-weight'),
    );
    await expect(cs.letterSpacing, 'the label binds the caption role tracking').toBe(
      probe('--type-caption-letter-spacing', 'letter-spacing'),
    );
  },
};
