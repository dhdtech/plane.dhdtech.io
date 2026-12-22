/**
 * The frames the generated stories cannot hold: `pill` and `segmented` indicator
 * renderings, and the wrapped form where the sliding indicator is off.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { TabSelector } from '../index';
import { INDICATOR_ITEMS, stateArgs } from './TabSelector.fixtures';
import { ownPart } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement };
/** Finds the first element with the given part name.
 *
 * @param c - Story canvas context.
 * @param name - Value of the `data-part` attribute.
 * @returns The matching element, or null when absent.
 */
const part = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/** Finds every element with the given part name.
 *
 * @param c - Story canvas context.
 * @param name - Value of the `data-part` attribute.
 * @returns All matching elements.
 */
const parts = (c: Ctx, name: string) =>
  Array.from(c.canvasElement.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];

const meta = {
  title: 'Navigation/TabSelector',
  component: TabSelector,
  parameters: { layout: 'padded', ds: { id: 'tab-selector' } },
};
export default meta;

/** Reads a class's painted radius and fill off a throwaway node.
 *
 * @param ctx - Story canvas context.
 * @param cls - Class string applied to the probe node.
 * @param background - Inline background applied to the probe node.
 * @returns The computed border radius and background colour.
 */
function paints(ctx: Ctx, cls: string, background: string) {
  const doc = ctx.canvasElement.ownerDocument;
  const probe = doc.createElement('div');
  probe.className = cls;
  probe.style.background = background;
  doc.body.append(probe);
  const cs = doc.defaultView!.getComputedStyle(probe);
  const out = { radius: cs.borderRadius, bg: cs.backgroundColor };
  probe.remove();
  return out;
}

/** The indicator reads the variant's own radius and fill, holding to the selected trigger.
 *
 * @param cls - Class string carrying the variant radius.
 * @param background - Variant fill token expression.
 * @returns A play function asserting the indicator's radius, fill and box.
 */
const variantPlay = (cls: string, background: string) => async (ctx: Ctx) => {
  const visible = part(ctx, 'indicator');
  const doc = ctx.canvasElement.ownerDocument;
  const view = doc.defaultView!;
  const indicator = ownPart(ctx.canvasElement, 'indicator', 'tab-selector')!;
  await expect(visible, 'the indicator is in the frame').not.toBeNull();
  await expect(part(ctx, 'root')!.getAttribute('data-form'), 'the desktop strip is the form this pins').toBe('strip');
  const want = paints(ctx, cls, background);
  await expect(view.getComputedStyle(indicator).backgroundColor, `the indicator paints the variant fill (${background})`).toBe(want.bg);
  await expect(view.getComputedStyle(indicator).borderRadius, `the indicator reads the variant radius (${cls})`).toBe(want.radius);
  const selected = parts(ctx, 'trigger').filter((t) => t.getAttribute('aria-selected') === 'true')[0];
  await waitFor(() => {
    const ib = indicator.getBoundingClientRect();
    const tb = selected.getBoundingClientRect();
    expect(Math.abs(ib.left - tb.left), 'the indicator starts where the trigger starts').toBeLessThanOrEqual(1);
    expect(Math.abs(ib.width - tb.width), 'the indicator is as wide as the trigger').toBeLessThanOrEqual(1);
  });
};

/** `pill`: a filled pill behind the selected label. */
export const Pill = {
  args: { ...stateArgs.default, variant: 'pill' },
  play: variantPlay('rounded-full', 'var(--color-surface-selected)'),
};

/** `segmented`: a raised segment behind the selected label. */
export const Segmented = {
  args: { ...stateArgs.default, variant: 'segmented' },
  play: variantPlay('rounded-md', 'var(--color-surface-raised)'),
};

/** Tabs carrying pending-item indicators: the warning and error badges sit beside the label and the
 *  DS Tooltip explains the problem on hover in every form. */
export const Indicators = {
  args: { ...stateArgs.default, items: INDICATOR_ITEMS, label: 'Tenant sections' },
  play: async (ctx: Ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    const triggers = ctx.canvasElement.querySelectorAll<HTMLElement>('button[data-part="trigger"]');
    await expect(triggers[0]!.getAttribute('aria-label')).toBe('Environment, 2 warnings');
    await expect(triggers[0]!.querySelector('[data-ui="badge"]')?.textContent).toContain('2');
    await expect(triggers[0]!.querySelector('[data-ui="badge"]')?.className).toContain('text-warning');
    await expect(triggers[0]!.querySelector('[data-ui="badge"]')?.className).toContain(
      '[&>[data-part=icon]]:hidden!',
    );
    await expect(triggers[1]!.getAttribute('aria-label')).toBe('MCP, 1 error');
    await expect(triggers[1]!.querySelector('[data-ui="badge"]')?.className).toContain('text-error');
    await expect(triggers[2]!.querySelector('[data-ui="badge"]')).toBeNull();
    const tipTrigger = triggers[0]!.querySelector<HTMLElement>(
      '[data-ui="tooltip"][data-part="trigger"]',
    );
    await userEvent.hover(tipTrigger!);
    await waitFor(() => {
      expect(doc.querySelector('[role="tooltip"]')?.textContent).toContain(
        '2 environment variables have no stored value: API_KEY, DB_URL',
      );
    });
  },
};

/** The wrapped form: the sliding indicator is off, and the selected tab must still announce itself by a
 *  static cue (a border, a fill, a weight) that a resting tab does not carry. The strip is pinned narrow
 *  through its own `className`, so the fit rule reads a wrapped host and the form cannot drift. */
export const Wrapped = {
  args: { ...stateArgs.default, className: 'max-w-[280px]' },
  play: async (ctx: Ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    const view = doc.defaultView!;
    const root = part(ctx, 'root')!;
    await waitFor(() => expect(root.getAttribute('data-form'), 'the narrow host wraps the strip').toBe('wrapped'));
    const indicator = ownPart(ctx.canvasElement, 'indicator', 'tab-selector')!;
    await expect(indicator.hasAttribute('hidden'), 'the sliding indicator is off when the strip wraps').toBe(true);
    const selected = parts(ctx, 'trigger').filter((t) => t.getAttribute('aria-selected') === 'true')[0];
    const resting = parts(ctx, 'trigger').filter((t) => t.getAttribute('aria-selected') !== 'true')[0];
    const cue = (el: HTMLElement) => {
      const cs = view.getComputedStyle(el);
      return `${cs.fontWeight}|${cs.borderBottomWidth}|${cs.backgroundColor}`;
    };
    await expect(cue(selected), 'the current tab differs from a resting one with the indicator off').not.toBe(cue(resting));
  },
};

/** The scroll form: one row scrolled horizontally with native touch, the sliding indicator off, a
 *  static cue on the selected tab and no horizontal page overflow. The host is pinned narrow so the
 *  fit rule reads a scroll form and the form cannot drift. */
export const Scroll = {
  args: { ...stateArgs.default, className: 'max-w-[120px]' },
  play: async (ctx: Ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    const view = doc.defaultView!;
    const root = part(ctx, 'root')!;
    await waitFor(() => expect(root.getAttribute('data-form'), 'the narrow host scrolls the strip').toBe('scroll'));
    const triggers = parts(ctx, 'trigger');
    await expect(triggers.length, 'every tab stays rendered in the scroll form').toBe(4);
    await expect(triggers.every((trigger) => !trigger.hidden), 'no tab is hidden in the scroll form').toBe(true);
    const indicator = ownPart(ctx.canvasElement, 'indicator', 'tab-selector')!;
    await expect(indicator.hasAttribute('hidden'), 'the sliding indicator is off when the strip scrolls').toBe(true);
    const selected = triggers.filter((t) => t.getAttribute('aria-selected') === 'true')[0];
    const resting = triggers.filter((t) => t.getAttribute('aria-selected') !== 'true')[0];
    const cue = (el: HTMLElement) => {
      const cs = view.getComputedStyle(el);
      return `${cs.fontWeight}|${cs.borderBottomWidth}|${cs.backgroundColor}`;
    };
    await expect(cue(selected), 'the current tab differs from a resting one with the indicator off').not.toBe(cue(resting));
    await expect(view.getComputedStyle(root).overflowX, 'the strip scrolls horizontally').toBe('auto');
    await expect(view.getComputedStyle(root).flexWrap, 'the strip stays on one row').toBe('nowrap');
  },
};
