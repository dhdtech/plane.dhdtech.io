/**
 * The three agent-trace frames the generated stories cannot carry: loading, error and empty.
 * Same title as the generated file, no `autodocs` tag.
 */
import { expect, userEvent } from 'storybook/test';
import { AgentTrace } from './AgentTrace';
import { stateArgs } from './AgentTrace.fixtures';

type Ctx = { canvasElement: HTMLElement };
/**
 * Query a part in the story canvas.
 *
 * @param c - Story context carrying the canvas element.
 * @param name - The `data-part` name to query.
 * @returns The matching element, or null when absent.
 */
const at = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;

/** The retry's own record: the frame proves `onRetry` fired, not that a button exists. */
const fired: { retry: number } = { retry: 0 };

const meta = {
  title: 'Records & Process/AgentTrace',
  component: AgentTrace,
  tags: ['!autodocs'],
  parameters: { layout: 'padded', ds: { id: 'agent-trace' } },
};
export default meta;

/** `loading`: the skeleton stands in for the steps, and the region reports itself busy while it does. */
export const Loading = {
  args: { ...stateArgs.default, ...stateArgs['loading'] },
  play: async (ctx: Ctx) => {
    const root = at(ctx, 'root')!;
    await expect(root.getAttribute('aria-busy'), 'the loading region is announced busy').toBe('true');
    const skeleton = at(ctx, 'skeleton')!;
    await expect(skeleton, 'the skeleton is in the frame').not.toBeNull();
    await expect(skeleton.getAttribute('aria-hidden'), 'the skeleton is not announced as content').toBe('true');
    await expect(skeleton.hidden, 'the skeleton IS the frame, not a hidden part').toBe(false);
    await expect(ctx.canvasElement.querySelectorAll('[data-part="step"]').length, 'no step renders while loading').toBe(0);
  },
};

/** `error`: the failure is a live region, and Retry is a real control that fires `onRetry`. */
export const Error = {
  args: { ...stateArgs.default, ...stateArgs['error'], onRetry: () => { fired.retry += 1; } },
  play: async (ctx: Ctx) => {
    const error = at(ctx, 'error')!;
    await expect(error, 'the error part is in the frame').not.toBeNull();
    await expect(error.hidden, 'the error region IS the frame, not a hidden part').toBe(false);
    await expect(error.getAttribute('role'), 'the failure is a live region').toBe('alert');
    fired.retry = 0;
    const retry = at(ctx, 'retry') as HTMLButtonElement | null;
    await expect(retry, 'the retry control is in the frame').not.toBeNull();
    await userEvent.click(retry!);
    await expect(fired.retry, 'Retry fires onRetry').toBeGreaterThan(0);
  },
};

/** The resting empty frame: no step, no skeleton, and the empty composition is the one that renders. */
export const Empty = {
  args: { ...stateArgs.default, ...stateArgs['empty'] },
  play: async (ctx: Ctx) => {
    const empty = at(ctx, 'empty')!;
    await expect(empty, 'the empty part is in the frame').not.toBeNull();
    await expect(empty.hidden, 'the empty region IS the frame, not a hidden part').toBe(false);
    await expect(ctx.canvasElement.querySelectorAll('[data-part="step"]').length, 'no step renders in the empty frame').toBe(0);
    await expect(at(ctx, 'skeleton')!.hidden, 'the skeleton is hidden when the frame is empty').toBe(true);
  },
};
