/**
 * Extra Divider stories for label, subtle variant and inset values.
 */
import { expect } from 'storybook/test';
import { anchored, motionSettled } from '../core/_kit/visual';
import { Divider } from './Divider';

const meta = {
  title: 'Foundations/Divider',
  component: Divider,
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
};
export default meta;

/**
 * Returns the computed style of the rule pseudo-element.
 *
 * @param el - Divider root element.
 * @returns Computed style for the ::before pseudo-element.
 */
const ruleOf = (el: Element) => getComputedStyle(el, '::before');
/**
 * Reads a pixel value from the rule pseudo-element style.
 *
 * @param el - Divider root element.
 * @param prop - Style property to parse as pixels.
 * @returns Parsed numeric pixel value.
 */
const rulePx = (el: Element, prop: 'width' | 'top' | 'left') => parseFloat(ruleOf(el)[prop]);

/** The declared effect of `label`: the word renders between the two rule segments and names the separator. */
export const WithLabel = {
  args: { label: 'or' },
  // Parent is a gap flex column; one frame keeps both parts together.
  render: (args: { label?: string | null }) => (
    <div className="flex flex-col gap-4">
      <Divider {...args} />
    </div>
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    // ds-link-enter translates the box 8px on entry; measure the frame at rest.
    await motionSettled({ canvasElement });
    const root = canvasElement.querySelector('[data-part="root"]') as HTMLHRElement;
    const label = canvasElement.querySelector('[data-part="label"]') as HTMLElement;
    await expect(label.hidden, 'the label part is in the frame, not hidden').toBe(false);
    await expect(label.textContent, 'the label renders the string it was given').toBe('or');
    // The separator is named by the label text via aria-labelledby.
    await expect(root.getAttribute('aria-labelledby'), 'the label names the separator through the root').toBe(label.id);
    // single: the whole word stays readable through the part's title.
    await expect(label.getAttribute('title'), 'the whole word is carried by the label part').toBe('or');
    // The word rides the rule: label centre and rule centre must agree.
    const lb = label.getBoundingClientRect(), rb = root.getBoundingClientRect();
    anchored(lb.top + lb.height / 2, rb.top + rb.height / 2, 1, { canvasElement, label: 'the label centre against the rule centre' });
    // The rule is split by the word but still spans the root.
    anchored(rulePx(root, 'width'), rb.width, 2, { canvasElement, label: 'the rule span against the root' });
  },
};

/** `subtle` is DASHED, never fainter: both variants carry the same declared colour, and only the dash differs. */
export const Subtle = {
  render: () => (
    <div className="flex flex-col gap-4">
      <Divider label="default" />
      <Divider variant="subtle" label="subtle" />
    </div>
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const roots = Array.from(canvasElement.querySelectorAll('[data-part="root"]')) as HTMLHRElement[];
    await expect(roots.length, 'both variants are in the frame').toBe(2);
    const [plain, subtle] = roots;
    await expect(ruleOf(plain).borderTopStyle, 'the default rule is solid').toBe('solid');
    await expect(ruleOf(subtle).borderTopStyle, 'the subtle rule is dashed').toBe('dashed');
    await expect(ruleOf(subtle).borderTopColor, 'subtle is not fainter: the colour is the same token').toBe(ruleOf(plain).borderTopColor);
  },
};

/** The declared effect of `inset`: the rule's start edge is inset by the spacing token, the end stays flush. */
export const Insets = {
  render: () => (
    <div className="flex flex-col gap-4">
      <Divider label="none" />
      <Divider inset="start" label="start" />
      <Divider inset="end" label="end" />
      <Divider inset="both" label="both" />
    </div>
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const roots = Array.from(canvasElement.querySelectorAll('[data-part="root"]')) as HTMLHRElement[];
    await expect(roots.length, 'one frame per declared inset').toBe(4);
    const width = (el: HTMLElement) => el.getBoundingClientRect().width;
    const span = (el: HTMLElement) => rulePx(el, 'width');
    const right = (el: HTMLElement) => parseFloat(ruleOf(el).left) + span(el);
    // Each inset removes one space.5; both removes one on each edge.
    anchored(span(roots[0]), width(roots[0]), 2, { canvasElement, label: 'the un-inset rule spans the root' });
    anchored(span(roots[0]) - span(roots[1]), 'space.5', 1, { canvasElement, label: 'the start inset' });
    anchored(span(roots[0]) - span(roots[2]), 'space.5', 1, { canvasElement, label: 'the end inset' });
    anchored(span(roots[1]) - span(roots[3]), 'space.5', 1, { canvasElement, label: 'the second edge of the both-inset frame' });
    // A start inset moves the start edge; an end inset moves the end edge.
    anchored(right(roots[1]), right(roots[0]), 1, { canvasElement, label: 'the flush end edge under a start inset' });
    anchored(right(roots[0]) - right(roots[2]), 'space.5', 1, { canvasElement, label: 'the inset end edge' });
  },
};
