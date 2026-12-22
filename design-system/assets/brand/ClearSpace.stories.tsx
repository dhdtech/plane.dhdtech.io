// The clear-space and minimum-size spec. This is the one gallery frame that literally DRAWS the box:
// the clear space is not a sentence a designer has to interpret, it is a rectangle in the page, and the
// play measures the inset against the mark's own height so the drawing and the rule cannot drift apart.
//
// The padding reads `calc(var(--component-logo-size-*) * 0.5)`, so the rule is an expression of the
// library's own rungs rather than a number that has to be updated when a rung moves. The token that
// would make it declarative is a contract change and is NOT applied here -- see the report.
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import markLight from '../mark.svg';
import markDark from '../mark-dark.svg';

/** The proposed rule: clear space is half the mark's own height, on every side. */
const RULE = 0.5;

const meta = { title: 'Foundations/ClearSpace', parameters: { layout: 'padded' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The clear-space box, drawn at three rungs. Nothing may enter the dashed rectangle: no type, no rule, no
 * photograph edge. The box is `calc(rung * 0.5)` and the mark is the rung itself, so the two move together.
 */
export const ClearSpace: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-10">
      {(
        [
          ['md', '--component-logo-size-md'],
          ['lg', '--component-logo-size-lg'],
          ['xl', '--component-logo-size-xl'],
        ] as const
      ).map(([rung, token]) => (
        <div key={rung} className="flex items-start gap-6">
          <div
            data-part="clearbox"
            data-rung={rung}
            style={{
              padding: `calc(var(${token}) * ${RULE})`,
              border: '1px dashed var(--color-border-strong)',
              display: 'inline-flex',
            }}
          >
            <img
              data-part="mark"
              data-rung={rung}
              src={markLight}
              alt=""
              style={{ height: `var(${token})`, width: 'auto', display: 'block' }}
            />
          </div>
          <span className="text-caption text-text-muted self-center">{rung}</span>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const rung of ['md', 'lg', 'xl']) {
      const mark = canvasElement.querySelector<HTMLElement>(`[data-part="mark"][data-rung="${rung}"]`);
      const box = canvasElement.querySelector<HTMLElement>(`[data-part="clearbox"][data-rung="${rung}"]`);
      expect(mark, `the ${rung} mark is in the frame`).not.toBeNull();
      expect(box, `the ${rung} clear box is drawn`).not.toBeNull();
      const mb = mark!.getBoundingClientRect();
      const bb = box!.getBoundingClientRect();
      expect(mb.height, `the ${rung} mark is drawn`).toBeGreaterThan(0);
      expect(Math.abs(mb.left - bb.left - mb.height * RULE), `the ${rung} left inset is half the mark's height`).toBeLessThanOrEqual(1);
      expect(Math.abs(mb.top - bb.top - mb.height * RULE), `the ${rung} top inset is half the mark's height`).toBeLessThanOrEqual(1);
    }
  },
};

/**
 * The smallest the mark may print. At 16 px the knocked-out centre still reads; below that the two
 * diamonds close into one shape and the mark stops being the mark. Both frames are drawn at 1:1 -- the
 * sizes below are the real sizes, not a scaled-up illustration.
 */
export const MinimumSize: Story = {
  render: () => (
    <div className="flex flex-wrap items-end gap-10">
      {[
        ['24 px — the xs rung', 'var(--component-logo-size-xs)', false, markLight],
        ['16 px — the floor', '16px', false, markLight],
        ['12 px — below the floor, do not use', '12px', true, markDark],
      ].map(([label, size, bad, src]) => (
        <figure key={label as string} className="m-0 flex flex-col items-start gap-3">
          <img
            data-part="floor"
            data-size={size as string}
            src={src as string}
            alt=""
            style={{ height: size as string, width: 'auto', display: 'block' }}
          />
          <figcaption
            data-part="floor-label"
            data-bad={bad ? 'true' : 'false'}
            className={bad ? 'text-caption text-text-muted' : 'text-caption text-text-body'}
          >
            {label}
            {bad ? ' — the inner diamond has closed' : ''}
          </figcaption>
        </figure>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const floor = canvasElement.querySelector<HTMLElement>('[data-part="floor"][data-size="16px"]');
    const small = canvasElement.querySelector<HTMLElement>('[data-part="floor"][data-size="12px"]');
    expect(floor, 'the 16 px floor specimen is drawn').not.toBeNull();
    expect(small, 'the 12 px specimen is drawn').not.toBeNull();
    expect(Math.round(floor!.getBoundingClientRect().height), 'the floor specimen is 16 px of mark').toBe(16);
    expect(Math.round(small!.getBoundingClientRect().height), 'the rejected specimen is 12 px of mark').toBe(12);
    // Below the floor is marked, not merely described: a reader scanning the grid sees which rung is the edge.
    const bad = canvasElement.querySelector<HTMLElement>('[data-part="floor-label"][data-bad="true"]');
    expect(bad, 'the below-the-floor rung carries its warning').not.toBeNull();
  },
};
