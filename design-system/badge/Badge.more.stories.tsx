/** Badge stories covering every tone variation and the dot, count, dismiss and select affordances. */
import { expect, userEvent } from 'storybook/test';
import { anchored } from '../core/_kit/visual';
import { Badge, type BadgeTone } from './Badge';
import { defaultMessage } from '../messages';
import { stressArgs } from './Badge.fixtures';

const meta = {
  title: 'Data Display/Badge',
  component: Badge,
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
};
export default meta;

const TONES: BadgeTone[] = ['info', 'success', 'warning', 'error', 'neutral'];

/**
 * Resolve a design token colour through a temporary probe element.
 *
 * @param doc - Document used to create the probe.
 * @param token - Token name without the `--` prefix.
 * @returns Computed colour string.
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
 * Read the computed text colour of an element.
 *
 * @param el - Target element.
 * @returns Computed color value.
 */
const inkOf = (el: Element) => getComputedStyle(el).color;
/**
 * Read the computed background colour of an element.
 *
 * @param el - Target element.
 * @returns Computed background color value.
 */
const fillOf = (el: Element) => getComputedStyle(el).backgroundColor;

/** `tone` backs the root in both variants: the semantic pair is the fill of `solid` and the ink of `subtle`. */
export const Tones = {
  render: () => (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {TONES.map((tone) => (
          <Badge key={`subtle-${tone}`} tone={tone} variant="subtle" label={tone} />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {TONES.map((tone) => (
          <Badge key={`solid-${tone}`} tone={tone} variant="solid" label={tone} />
        ))}
      </div>
    </div>
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const doc = canvasElement.ownerDocument;
    for (const tone of TONES) {
      const subtle = subtleByText(canvasElement, tone, 0);
      const solid = subtleByText(canvasElement, tone, 1);
      await expect(inkOf(subtle), `the ${tone} tone is the ink of its subtle frame`).toBe(tokenColor(doc, `color-${tone === 'neutral' ? 'text-body' : tone}`));
      await expect(fillOf(subtle), `the subtle frame keeps the badge surface`).toBe(tokenColor(doc, 'component-badge-bg'));
      await expect(fillOf(solid), `the ${tone === 'neutral' ? 'inverse' : tone} tone backs the solid root`).toBe(tokenColor(doc, tone === 'neutral' ? 'color-surface-inverse' : `color-${tone}`));
      await expect(inkOf(solid), 'the solid frame inks with the declared inverse pair').toBe(tokenColor(doc, 'color-text-inverse'));
    }
    await expect(subtleByText(canvasElement, 'error', 0).textContent, 'the error frame still carries its word').toBe('error');
  },
};

/**
 * Find the index-th badge whose label text matches.
 *
 * @param canvasElement - Story canvas root element.
 * @param text - Label text to match.
 * @param index - Zero-based match index.
 * @returns Matching badge root element.
 */
function subtleByText(canvasElement: HTMLElement, text: string, index: number): HTMLElement {
  const matches = Array.from(canvasElement.querySelectorAll('[data-part="root"]')).filter(
    (el) => (el.querySelector('[data-part="label"]')?.textContent ?? '') === text,
  );
  return matches[index] as HTMLElement;
}

/** Dot, count, dismissible and selectable: the four affordances the generated frames do not show. */
export const Variants = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Badge dot tone="success" label="Online" />
      <Badge count={7} label="Inbox" />
      <Badge count={9007199254740991} label="Queue" />
      <Badge dismissible label="Tagged" />
      <Badge selectable label="Filter" />
    </div>
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const roots = Array.from(canvasElement.querySelectorAll('[data-part="root"]')) as HTMLElement[];
    await expect(roots.length, 'one frame per affordance').toBe(5);
    const [dot, small, huge, dismissible, selectable] = roots;
    const part = (root: HTMLElement, name: string) => root.querySelector(`[data-part="${name}"]`) as HTMLElement;

    // The dot: no text renders at all, and the word moves to the accessible name.
    await expect(part(dot, 'label').hidden, 'a dot badge renders no word').toBe(true);
    // The compact floor, measured on the dot frame where content cannot widen it.
    anchored(dot.getBoundingClientRect().width, 'component.badge.size', 1, { canvasElement, label: 'the dot frame inline floor' });
    await expect(dot.getAttribute('aria-label'), 'the word becomes the dot accessible name').toBe('Online');
    await expect(part(dot, 'badge').querySelector('svg'), 'the badge part IS the dot, and it carries its tone glyph').not.toBeNull();
    await expect(part(dot, 'badge').textContent, 'a dot carries no count').toBe('');

    // The count: exact while it fits, short form above the display maximum.
    await expect(part(small, 'badge').textContent, 'a count inside the display maximum renders exactly').toBe('7');
    await expect(part(huge, 'badge').textContent, 'above the maximum the short form renders').toBe(defaultMessage('badge', 'overflow', { max: 99 }));
    await expect(part(huge, 'badge').getAttribute('aria-label'), 'the exact count stays in the accessible name').toBe('9007199254740991');

    // Dismissible: a named button close that emits onDelete.
    const close = part(dismissible, 'close') as HTMLButtonElement;
    await expect(close.hidden, 'the close is in the dismissible frame').toBe(false);
    await expect(close.tagName.toLowerCase(), 'the close is a real button').toBe('button');
    await expect(close.getAttribute('aria-label'), 'the close is named by the library').toBe(defaultMessage('badge', 'remove'));
    await expect(part(dismissible, 'close').getAttribute('type'), 'a close inside no form is still a button').toBe('button');

    // Selectable toggle: no nested close, click flips pressed and emits onChange.
    await expect(selectable.getAttribute('role'), 'a selectable chip with no close is a button').toBe('button');
    await expect(selectable.getAttribute('aria-pressed'), 'the toggle starts unpressed').toBe('false');
    await userEvent.click(selectable);
    await expect(selectable.getAttribute('aria-pressed'), 'a click flips the toggle on').toBe('true');
    await userEvent.click(selectable);
    await expect(selectable.getAttribute('aria-pressed'), 'and flips it back off').toBe('false');
  },
};

/** Solid + dot: the dot never paints the fill its own root carries, so it stays visible on any tone. */
export const DotSolid = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      {TONES.map((tone) => (
        <Badge key={tone} dot variant="solid" tone={tone} label={`${tone} status`} />
      ))}
    </div>
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const roots = Array.from(canvasElement.querySelectorAll('[data-part="root"]')) as HTMLElement[];
    await expect(roots.length, 'one solid dot per tone').toBe(TONES.length);
    for (const root of roots) {
      const dot = root.querySelector('[data-part="badge"]') as HTMLElement;
      await expect(fillOf(dot), 'the dot never paints the fill its own root carries').not.toBe(fillOf(root));
      await expect(dot.querySelector('svg'), 'the dot carries its tone glyph, never colour alone').not.toBeNull();
    }
  },
};

/** The declared label stress: a long unbroken word, an emoji, a diacritic string and an RTL label. */
const LABEL_STRESS = Object.entries(stressArgs.label ?? {}) as [string, string][];

export const Stress = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      {LABEL_STRESS.map(([kind, value]) => (
        <Badge key={kind} tone="info" label={value} />
      ))}
    </div>
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const roots = Array.from(canvasElement.querySelectorAll('[data-part="root"]')) as HTMLElement[];
    await expect(roots.length, 'one frame per declared label stress kind').toBe(LABEL_STRESS.length);
    const host = canvasElement.getBoundingClientRect();
    for (const [i, root] of roots.entries()) {
      const label = root.querySelector('[data-part="label"]') as HTMLElement;
      await expect(label.hidden, `${LABEL_STRESS[i][0]}: the label is rendered`).toBe(false);
      await expect(label.scrollWidth, `${LABEL_STRESS[i][0]}: the label renders whole, never cut`).toBeLessThanOrEqual(label.clientWidth + 1);
      await expect(label.textContent, `${LABEL_STRESS[i][0]}: the label is the string it was given`).toBe(LABEL_STRESS[i][1]);
      await expect(root.getBoundingClientRect().right, `${LABEL_STRESS[i][0]}: the root stays inside its host`).toBeLessThanOrEqual(host.right + 1);
    }
  },
};
