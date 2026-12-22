/**
 * The frame the generated stories cannot hold: the `bottom` placement, where the bar is a block-end region
 * and every panel opens UPWARD. `placement` is an optional PROP with no story of its own, so this is the
 * frame that renders it. Same title, no autodocs tag, names the generated file does not use.
 */
import { createElement } from 'react';
import { expect, userEvent, waitFor } from 'storybook/test';
import { motionSettled } from '../core/_kit/visual';
import { MenuBar } from '../index';
import { MANY_ITEMS } from './MenuBar.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/** The props the component takes, read off the component: no second declaration to drift from. */
type BarProps = Parameters<typeof MenuBar>[0];
/**
 * The frame's own document.
 * @param ctx - Story context.
 * @returns Owner document of the canvas.
 */
const doc = (ctx: Ctx) => ctx.canvasElement.ownerDocument;
/**
 * The frame's document element.
 * @param ctx - Story context.
 * @returns Document root element.
 */
const root = (ctx: Ctx) => doc(ctx).documentElement;
/**
 * Whether the viewport is wider than the phone breakpoint.
 * @param ctx - Story context.
 * @returns True on the wide layout.
 */
const wide = (ctx: Ctx) => doc(ctx).defaultView!.innerWidth > 640;
/**
 * A declared length token in px, read off the document the frame renders in.
 * @param ctx - Story context.
 * @param name - CSS custom property name.
 * @returns Token length in pixels.
 */
const token = (ctx: Ctx, name: string): number =>
  Number.parseFloat(doc(ctx).defaultView!.getComputedStyle(root(ctx)).getPropertyValue(name)) || 0;

const meta = {
  title: 'Navigation/MenuBar',
  component: MenuBar,
  parameters: { layout: 'padded', ds: { id: 'menu-bar' } },
};
export default meta;

/** `placement=bottom` is a block-end bar: its panel opens UPWARD and its box stays inside the viewport. */
export const PlacementBottom = {
  args: { items: MANY_ITEMS, placement: 'bottom' as const, 'aria-label': 'Primary' },
  // A block-end bar needs room below: the wrapper gives it a page's height.
  render: (args: BarProps) =>
    createElement('div', { className: 'flex min-h-[80svh] flex-col justify-end' }, createElement(MenuBar, args)),
  play: async (ctx: Ctx) => {
    const view = doc(ctx).defaultView!;
    const bar = doc(ctx).querySelector('[data-part="root"]') as HTMLElement | null;
    await expect(bar, 'the bar renders').not.toBeNull();
    await expect(bar!.getAttribute('data-placement'), 'the placement is declared on the bar').toBe('bottom');

    if (!wide(ctx)) {
      // Phone: the collapsed bar opens an anchored popover above its own trigger.
      const collapsed = doc(ctx).querySelector('[data-part="overflow"]') as HTMLElement | null;
      await expect(collapsed, 'the phone frame collapses the bar to one trigger').not.toBeNull();
      await userEvent.click(collapsed!);
      await waitFor(() => expect(doc(ctx).querySelector('[role="dialog"]'), 'the block-end bar opens its panel').not.toBeNull());
      // The panel animates transform: settle motion first, then measure.
      await motionSettled(ctx);
      const sheet = doc(ctx).querySelector('[role="dialog"]') as HTMLElement;
      const sb = sheet.getBoundingClientRect();
      const tb = collapsed!.getBoundingClientRect();
      const gap = token(ctx, '--component-nav-panel-offset');
      await expect(sheet.parentElement, 'the phone panel portals to the body').toBe(doc(ctx).body);
      await expect(Math.abs(tb.top - sb.bottom - gap), 'the block-end phone panel anchors above its trigger').toBeLessThanOrEqual(2);
      await expect(sb.left, 'the panel starts inside the viewport').toBeGreaterThanOrEqual(-1);
      await expect(sb.right, 'the panel ends inside the viewport').toBeLessThanOrEqual(view.innerWidth + 1);
      return;
    }

    const trigger = doc(ctx).querySelector('[data-part="trigger"][data-item="work"]') as HTMLElement | null;
    await expect(trigger, 'the owning trigger is in the row').not.toBeNull();
    await userEvent.click(trigger!);
    await expect(trigger!.getAttribute('aria-expanded'), 'activating a block-end trigger opens its panel').toBe('true');
    const panelId = trigger!.getAttribute('aria-controls') ?? '';
    await expect(doc(ctx).getElementById(panelId), 'the trigger names the panel it opened').not.toBeNull();
    // The panel animates transform: settle motion first, then measure and re-read it.
    await motionSettled(ctx);
    const tb = trigger!.getBoundingClientRect();
    // Upward by the declared offset: panel bottom sits the gap above the trigger.
    const gap = token(ctx, '--component-nav-panel-offset');
    await waitFor(() => {
      const live = doc(ctx).getElementById(panelId);
      expect(live, 'the panel stays mounted while it is placed').not.toBeNull();
      expect(
        Math.abs(tb.top - live!.getBoundingClientRect().bottom - gap),
        'a block-end bar anchors its panel above the trigger, by the declared offset',
      ).toBeLessThanOrEqual(2);
    });
    // And placed by the floating engine, its box stays inside the viewport.
    const pb = doc(ctx).getElementById(panelId)!.getBoundingClientRect();
    await expect(pb.top, 'the panel starts inside the viewport').toBeGreaterThanOrEqual(-1);
    await expect(pb.left).toBeGreaterThanOrEqual(-1);
    await expect(pb.right).toBeLessThanOrEqual(view.innerWidth + 1);
    await expect(pb.bottom).toBeLessThanOrEqual(view.innerHeight + 1);
  },
};
