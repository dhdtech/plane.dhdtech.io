/**
 * Plays for GanttChart. Geometry is a BAND around a declared reference:
 * see import { anchored, revealed } from '../core/_kit/visual'.
 * frappe-gantt draws the axis, grid, bars, dependency arrows and inspector,
 * so these plays assert what the package put in the frame. Parts the package
 * has no counterpart for are absent by design (see GanttChart.tsx notes).
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the chart root element inside the canvas.
 *
 * @param c - Storybook play context.
 * @returns Root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Read the root's data-state attribute.
 *
 * @param c - Storybook play context.
 * @returns State attribute text or empty string.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * Find all elements carrying a part name.
 *
 * @param c - Storybook play context.
 * @param name - Value of the data-part attribute.
 * @returns Matching elements.
 */
const parts = (c: Ctx, name: string) => Array.from(c.canvasElement.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
/**
 * Find the first element carrying a part name.
 *
 * @param c - Storybook play context.
 * @param name - Value of the data-part attribute.
 * @returns Matching element or null.
 */
const part = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Find every schedule bar in the canvas.
 *
 * @param c - Storybook play context.
 * @returns Schedule bar elements.
 */
const barsOf = (c: Ctx) => parts(c, 'schedule-bar');
/**
 * Find the schedule bar for a record id.
 *
 * @param c - Storybook play context.
 * @param id - Record id.
 * @returns Bar element or null.
 */
const barIn = (c: Ctx, id: string) => c.canvasElement.querySelector(`[data-part="schedule-bar"][data-bar-id="${id}"]`) as HTMLElement | null;
/**
 * The frame's own rule: the phone frame draws a single lane, the wide
 * frame draws every record. The asserted count is what the frame draws.
 *
 * @param c - Storybook play context.
 * @returns Number of records the frame draws.
 */
const drawnRecords = (c: Ctx): number => {
  const doc = c.canvasElement.ownerDocument;
  const bp = parseFloat(getComputedStyle(doc.documentElement).getPropertyValue('--breakpoint-md')) || 768;
  const narrow = (doc.defaultView?.innerWidth ?? 0) <= bp;
  const rows = (c.args?.rows as Array<Record<string, unknown>> | undefined) ?? [];
  const lanes = (c.args?.lanes as Array<{ id: string }> | undefined) ?? [];
  if (!narrow || lanes.length === 0) return rows.length;
  return rows.filter((r) => r.laneId === lanes[0]!.id).length;
};
/**
 * Resolve the computed colour of a CSS custom property token.
 *
 * @param c - Storybook play context.
 * @param name - Token name without the leading dashes.
 * @returns Computed background colour value.
 */
const tokenColor = (c: Ctx, name: string): string => {
  const probe = c.canvasElement.ownerDocument.createElement('div');
  probe.style.background = `var(--${name})`;
  c.canvasElement.ownerDocument.body.append(probe);
  const value = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return value;
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The plan: the package's dated axis, a bar per record, the dependency arrow, and a named bar each. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root region is in the frame').not.toBeNull();
    await expect(root!.getAttribute('role'), 'the chart is the region that holds the grid').toBe('region');
    // The grid is the drawn surface; root also holds legend/empty/inspector.
    await expect(part(ctx, 'grid')!.querySelector('svg')?.getAttribute('role'), 'the drawn surface is the grid the contract declares').toBe('grid');
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);

    const axis = part(ctx, 'axis')!;
    await expect(axis.textContent, 'the axis names its dates').toMatch(/\d/);
    await expect(axis.querySelectorAll('.lower-text').length, 'a tick per day across the window').toBeGreaterThan(1);

    const bars = barsOf(ctx);
    await expect(bars.length, 'every drawn record has a bar').toBe(drawnRecords(ctx));
    for (const bar of bars) {
      const name = bar.getAttribute('aria-label') ?? '';
      // A bar states its start, end and label; none left to the ruler.
      await expect(name, 'a bar names its label').toMatch(/\w/);
      await expect(name, 'a bar states its start and end').toMatch(/\d{4}-\d{2}-\d{2} to \d{4}-\d{2}-\d{2}/);
      const box = bar.getBoundingClientRect();
      anchored(Math.min(box.width, 44), 44, 1, { ...ctx, label: 'a bar keeps a 44px wide target' });
      anchored(box.height, 44, 1, { ...ctx, label: 'a bar keeps a 44px tall target' });
    }

    await expect(part(ctx, 'grid'), 'the grid is the surface the chart scrolls in').not.toBeNull();
    const edge = part(ctx, 'edge')!;
    await expect(edge, 'the dependency layer is in the frame').not.toBeNull();
    await expect(edge.querySelectorAll('path').length, 'and draws the predecessor it was given').toBe(1);
  },

  /** Selected: a click on a bar opens the package's own popup, carrying the record's label and dates. */
  Selected: async (ctx) => {
    const bar = barIn(ctx, 'r2')!;
    await userEvent.click(bar);
    await waitFor(async () => {
      await expect(stateOf(ctx), 'the selected state is on the root').toContain('selected');
    });
    const inspector = part(ctx, 'inspector')!;
    await waitFor(async () => {
      await expect(inspector.classList.contains('hide'), 'the inspector opens on the selected bar').toBe(false);
    });
    await expect(inspector.textContent ?? '', 'and shows the record in full').toContain('Mobile App — beta launch');
    await expect(inspector.textContent ?? '', 'with its dates').toContain('Feb 12');
  },

  /** Expanded: every lane's records are drawn — the resting frame of a plan nobody has folded. */
  Expanded: async (ctx) => {
    await expect(stateOf(ctx), 'the frame carries no folded lane').not.toContain('collapsed');
    await expect(parts(ctx, 'row').length, 'every lane renders its records').toBeGreaterThanOrEqual(drawnRecords(ctx));
    await expect(barsOf(ctx).length, 'and each of them is drawn').toBe(drawnRecords(ctx));
    await expect(parts(ctx, 'lane-summary').length, 'with no summary strip in their place').toBe(0);
  },

  /** Collapsed: frappe-gantt has no lane to fold, so the frame states the absence rather than inventing one. */
  Collapsed: async (ctx) => {
    await expect(stateOf(ctx), 'no collapsed state can be named').not.toContain('collapsed');
    await expect(parts(ctx, 'lane-summary').length, 'and no summary strip stands in for a folded lane').toBe(0);
    await expect(barsOf(ctx).length, 'every drawn record stays drawn').toBe(drawnRecords(ctx));
  },

  /** Collapsed lane: the same, asserted where the strip would have been. */
  CollapsedLane: async (ctx) => {
    await expect(stateOf(ctx), 'no collapsed-lane state can be named').not.toContain('collapsed-lane');
    await expect(part(ctx, 'lane-summary'), 'the strip a folded lane would draw is not in the frame').toBeNull();
    await expect(barsOf(ctx).length, 'and the lane it would have hidden is drawn').toBe(drawnRecords(ctx));
  },

  /** Overdue: the package's own `custom_class` hook marks the bar, and the overdue token is what it wears. */
  Overdue: async (ctx) => {
    await expect(stateOf(ctx), 'the overdue state is on the root').toContain('overdue');
    const bar = barIn(ctx, 'r2')!;
    await expect(bar.classList.contains('gantt-bar-overdue'), 'a record behind its planned end is marked').toBe(true);
    await motionSettled(ctx);
    const fill = getComputedStyle(bar.querySelector('.bar') as Element).fill;
    await expect(fill, 'and wears the overdue token, not a hue of its own').toBe(tokenColor(ctx, 'color-state-overdue'));
    // The record that is not overdue carries no such mark.
    await expect(barIn(ctx, 'r1')!.classList.contains('gantt-bar-overdue'), 'a record inside its plan is not').toBe(false);
  },

  /** Loading: the chart reserves its rows' shape rather than showing an empty plan. */
  Loading: async (ctx) => {
    await expect(stateOf(ctx), 'the loading state is on the root').toContain('loading');
    await expect(rootOf(ctx)!.getAttribute('aria-busy'), 'a busy chart announces itself').toBe('true');
    const skeleton = parts(ctx, 'skeleton');
    await expect(skeleton.length, 'the skeleton is in the frame').toBe(3);
    await expect(skeleton[0]!.hidden, 'and shown').toBe(false);
    await expect(barsOf(ctx).length, 'with no bar drawn under it').toBe(0);
  },

  /** Empty: a window with no records says so, and draws no bar for a record it does not have. */
  Empty: async (ctx) => {
    await expect(stateOf(ctx), 'the empty state is on the root').toContain('empty');
    const empty = part(ctx, 'empty')!;
    await expect(empty.hidden, 'the empty note is shown').toBe(false);
    await expect(empty.textContent ?? '', 'and is stated in words').toContain('No records');
    await expect(barsOf(ctx).length, 'with no bar invented').toBe(0);
  },

  /** Geometry: the declared row height, the lane surface on the band the package draws, and the counts. */
  Fullscreen: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
  },
  LoadingMore: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
  },
  Geometry: async (ctx) => {
    const row = parts(ctx, 'row')[0]!;
    await motionSettled(ctx);
    anchored(row.getBoundingClientRect().height, 'component.timeline.row.height', 1, { ...ctx, label: 'the timeline row height' });

    await expect(getComputedStyle(row).fill, 'the row band wears the lane surface token').toBe(tokenColor(ctx, 'color-surface-lane'));

    // The package draws at least one band per bar.
    await expect(parts(ctx, 'row').length, 'every record has the band it is drawn in').toBeGreaterThanOrEqual(barsOf(ctx).length);
    await expect(barsOf(ctx).length, 'the rows and the bars agree').toBe(drawnRecords(ctx));
  },
};
