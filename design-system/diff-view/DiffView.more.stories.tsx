/**
 * Extra DiffView stories: read-only, narrow and word-level-off frames.
 */
import { expect, userEvent } from 'storybook/test';
import { anchorPx, anchored } from '../core/_kit/visual';
import { DiffView, type DiffViewProps } from './DiffView';
import { stateArgs } from './DiffView.fixtures';

type Ctx = { canvasElement: HTMLElement };
/**
 * Returns the diff view root element.
 *
 * @param c - Play context with the canvas element.
 * @returns The root element.
 */
const root = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement;
/**
 * Returns a diff line element in the given state.
 *
 * @param c - Play context with the canvas element.
 * @param state - Diff line state to match.
 * @returns The matching line element.
 */
const line = (c: Ctx, state = 'changed') =>
  c.canvasElement.querySelector(`[data-part="diff-line"][data-state="${state}"]`) as HTMLElement;

const meta = {
  title: 'Documents/DiffView',
  component: DiffView,
  tags: ['!autodocs'],
  parameters: { layout: 'padded', ds: { id: 'diff-view' } },
};
export default meta;

/** `allowDecision: false`: no decision control anywhere, and every row back at the declared line height. */
export const ReadOnly = {
  args: { ...stateArgs.default, allowDecision: false },
  play: async (ctx: Ctx) => {
    // Inline geometry is measured; mode is persisted across stories.
    if (root(ctx).getAttribute('data-mode') !== 'inline') {
      const radio = ctx.canvasElement.querySelector('[data-ui="segmented-control"] [role="radio"]') as HTMLElement | null;
      await expect(radio, 'the mode switch is in the frame').not.toBeNull();
      await userEvent.click(radio!);
    }
    await expect(
      ctx.canvasElement.querySelectorAll('[data-part="diff-line"] [data-part="control"]').length,
      'a read-only diff carries no decision control',
    ).toBe(0);
    // Row floor is the declared line height when no row carries a 44px control.
    const context = line(ctx, 'unchanged');
    anchored(context.getBoundingClientRect().height, 'component.diff.line.height', 1, { ...ctx, label: 'the read-only context row height' });
    // A changed row is two lines: inline stacks its before/after halves.
    const unit = anchorPx(ctx, 'component.diff.line.height');
    await expect(
      Math.abs(line(ctx).getBoundingClientRect().height - unit * 2),
      'the inline change stacks its two halves',
    ).toBeLessThanOrEqual(2);
  },
};

/** `narrow`: inline only, and the mode control is ABSENT from the DOM -- never rendered-and-disabled. */
export const Narrow = {
  args: { ...stateArgs.default, narrow: true },
  play: async (ctx: Ctx) => {
    await expect(root(ctx).getAttribute('data-mode'), 'the narrow frame is inline').toBe('inline');
    await expect(
      ctx.canvasElement.querySelectorAll('[data-ui="segmented-control"]').length,
      'the mode control is absent, not disabled',
    ).toBe(0);
    await expect(
      ctx.canvasElement.querySelectorAll('[data-part="diff-field"]').length,
      'and no line draws a side-by-side field',
    ).toBe(0);
    await expect(line(ctx), 'the diff still renders').not.toBeNull();
  },
};

/** `wordLevel: false`: the whole value is the delta, not the changed token spans inside it. */
export const WordLevelOff = {
  args: { ...stateArgs.default, wordLevel: false },
  play: async (ctx: Ctx) => {
    const row = line(ctx);
    // Inline: the after half follows and its delta is the whole value.
    const value = Array.from(row.querySelectorAll('[data-part="value"]')).at(-1) as HTMLElement | null;
    await expect(value, 'the changed value is in the frame').not.toBeNull();
    const delta = Array.from(row.querySelectorAll('[data-part="delta"]')) as HTMLElement[];
    await expect(delta.length, 'the whole value is marked once').toBe(1);
    await expect(
      delta[0]!.textContent,
      'and it covers the whole value, not just the changed token',
    ).toBe('currency = "USD"');
  },
};

/** The four widths the frame must hold at, plus RTL. The vitest run renders one viewport. */
const WIDTHS = [320, 420, 760, 1280] as const;

export const Frames = {
  args: { ...stateArgs.default },
  render: (args: Record<string, unknown>) => (
    <div className="flex flex-col gap-4">
      {WIDTHS.map((w) => (
        <div key={`ltr-${w}`} data-frame={`ltr-${w}`} style={{ width: `${w}px`, maxWidth: '100%' }}>
          <DiffView {...(args as unknown as DiffViewProps)} id={`diff-frame-${w}`} />
        </div>
      ))}
      <div data-frame="rtl-320" dir="rtl" style={{ width: '320px', maxWidth: '100%' }}>
        <DiffView {...(args as unknown as DiffViewProps)} id="diff-frame-rtl" />
      </div>
      <div data-frame="rtl-760" dir="rtl" style={{ width: '760px', maxWidth: '100%' }}>
        <DiffView {...(args as unknown as DiffViewProps)} id="diff-frame-rtl-760" />
      </div>
    </div>
  ),
  play: async (ctx: Ctx) => {
    const frames = Array.from(ctx.canvasElement.querySelectorAll('[data-frame]')) as HTMLElement[];
    await expect(frames.length, 'every declared frame is rendered').toBe(WIDTHS.length + 2);
    for (const frame of frames) {
      const root = frame.querySelector('[data-part="root"]') as HTMLElement;
      const name = frame.getAttribute('data-frame')!;
      await expect(root, `the ${name} frame renders the view`).not.toBeNull();
      // fill: the view takes its room and never overflows at 320 or RTL.
      await expect(root.scrollWidth - root.clientWidth, `the ${name} view does not scroll sideways`).toBeLessThanOrEqual(1);
      await expect(frame.scrollWidth - frame.clientWidth, `the ${name} frame does not scroll sideways`).toBeLessThanOrEqual(1);
      // The two versions are named in EVERY frame, including the narrow ones.
      const naming = root.querySelector('[id$="-label"]') as HTMLElement;
      await expect(naming.textContent ?? '', `the ${name} frame names both versions`).toContain('v13');
    }
    // Under 480px the wide default drops side-by-side rather than overflow.
    const narrowRoot = ctx.canvasElement.querySelector('[data-frame="ltr-320"] [data-part="root"]') as HTMLElement;
    await expect(narrowRoot.scrollWidth - narrowRoot.clientWidth, 'the 320 frame holds').toBeLessThanOrEqual(1);

    // The value column keeps at least 16 characters of width at 320.
    const frame320 = ctx.canvasElement.querySelector('[data-frame="ltr-320"]') as HTMLElement;
    const readableWidth = (el: HTMLElement, chars: number) => {
      const d = ctx.canvasElement.ownerDocument;
      const cs = d.defaultView!.getComputedStyle(el);
      const probe = d.createElement('span');
      probe.style.position = 'absolute';
      probe.style.whiteSpace = 'pre';
      probe.style.fontFamily = cs.fontFamily;
      probe.style.fontSize = cs.fontSize;
      probe.style.fontWeight = cs.fontWeight;
      probe.style.letterSpacing = cs.letterSpacing;
      probe.textContent = 'M'.repeat(chars);
      d.body.append(probe);
      const width = probe.getBoundingClientRect().width;
      probe.remove();
      return width;
    };
    for (const state of ['changed', 'added']) {
      const row = frame320.querySelector(`[data-part="diff-line"][data-state="${state}"]`) as HTMLElement;
      await expect(row, `the 320 frame draws the ${state} line`).not.toBeNull();
      const value = row.querySelector('[data-part="value"]') as HTMLElement;
      await expect(value, `the ${state} line renders a value`).not.toBeNull();
      await expect(
        value.clientWidth + 1 - readableWidth(value, 16),
        `the ${state} value column keeps at least 16 characters of width at 320`,
      ).toBeGreaterThanOrEqual(0);
    }
    // A diff line uses the declared line height token, not the 44px input floor.
    const contextRow = frame320.querySelector('[data-part="diff-line"][data-state="unchanged"]') as HTMLElement;
    const contextValue = contextRow?.querySelector('[data-part="value"]') as HTMLElement;
    await expect(contextValue, 'the 320 frame draws a context value').not.toBeNull();
    await expect(
      parseFloat(ctx.canvasElement.ownerDocument.defaultView!.getComputedStyle(contextValue).lineHeight),
      'a diff line is drawn at the declared line height',
    ).toBeCloseTo(anchorPx(ctx, 'component.diff.line.height'), 0);

    // Opaque and unblurred: a translucent root breaks declared contrast.
    const style = ctx.canvasElement.ownerDocument.defaultView!.getComputedStyle(narrowRoot);
    await expect(style.backgroundColor, 'the root is not translucent').not.toMatch(/rgba\([^)]*,\s*0?\.\d+\)/);
    await expect(style.backdropFilter, 'and carries no backdrop filter').toBe('none');
  },
};

/** The dark theme: the diff ink is the dark token pair, and nothing overflows with it. */
export const Dark = {
  args: { ...stateArgs.default },
  globals: { theme: 'Dark' },
  play: async (ctx: Ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    await expect(doc.documentElement.getAttribute('data-theme'), 'the dark theme is applied').toBe('dark');
    const root = ctx.canvasElement.querySelector('[data-part="root"]') as HTMLElement;
    await expect(root.scrollWidth - root.clientWidth, 'the dark frame does not scroll sideways').toBeLessThanOrEqual(1);
    // The dark diff tokens are the ones the theme declares, not the light ones.
    const added = ctx.canvasElement.querySelector('[data-part="diff-line"][data-state="added"] [data-part="marker"]') as HTMLElement;
    const probe = doc.createElement('span');
    probe.style.color = 'var(--color-diff-added)';
    doc.body.append(probe);
    const expected = doc.defaultView!.getComputedStyle(probe).color;
    probe.remove();
    await expect(
      doc.defaultView!.getComputedStyle(added).color,
      'the added ink is the dark theme token',
    ).toBe(expected);
  },
};
