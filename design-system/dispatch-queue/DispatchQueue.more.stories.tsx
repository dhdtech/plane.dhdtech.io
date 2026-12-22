/**
 * The `allowOverload` frame the generated file cannot emit: an over-capacity target
 * becomes selectable and the panel states its post-assignment load before commit.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { DispatchQueue } from '../index';
import { handlers, stateArgs } from './DispatchQueue.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/** Finds the queue root element.
 *
 * @param c - Story canvas context.
 * @returns The queue root, or null when absent.
 */
const root = (c: Ctx) => c.canvasElement.querySelector('[data-ui="dispatch-queue"]') as HTMLElement | null;
/** The queue's OWN panel, scoped to its root: §11 draws a persistent one inside every `InputSelect`.
 *
 * @param c - Story canvas context.
 * @returns The panel element, or null when absent.
 */
const panel = (c: Ctx) => c.canvasElement.ownerDocument.querySelector('[data-part="panel"]:has([data-part="target-name"])') as HTMLElement | null;
/** Reports whether an element is present and not hidden.
 *
 * @param el - Element to inspect.
 * @returns True when the element is rendered and visible.
 */
const shown = (el: HTMLElement | null) => el !== null && !el.hasAttribute('hidden');
/** Returns an element's trimmed text content.
 *
 * @param el - Element to read.
 * @returns Trimmed text, or an empty string.
 */
const text = (el: HTMLElement | null) => (el?.textContent ?? '').trim();

const meta = {
  title: 'Data Grids/DispatchQueue',
  component: DispatchQueue,
  parameters: { layout: 'padded' },
};
export default meta;

export const Overload = {
  args: { ...stateArgs.overload },
  parameters: { layout: 'padded', ds: { id: 'dispatch-queue' }, msw: { handlers: handlers.data } },
  play: async (ctx: Ctx) => {
    // Ten real rows, never the four skeleton rows (they carry no control).
    const bodyRows = () => Array.from(ctx.canvasElement.querySelectorAll<HTMLElement>('tbody [data-part="row"]'));
    await waitFor(() => expect(bodyRows().length, 'the queue settles on a first page of rows').toBe(10));
    // One row's own control opens the picker for that row alone -- a set of one.
    const opener = bodyRows()[0].querySelector<HTMLElement>('[data-part="control"]');
    await expect(opener, 'the assignee cell carries the owner control').not.toBeNull();
    await userEvent.click(opener!);
    await waitFor(() => expect(shown(panel(ctx)), 'the picker opens').toBe(true));
    // The panel states the post-assignment load: current load plus the one row.
    const load = panel(ctx)!.querySelector<HTMLElement>('[data-part="load"]');
    await waitFor(() => expect(text(load), 'the panel states a load against a capacity').toMatch(/^\d+ \/ \d+$/));
    const [after, capacity] = text(load).split('/').map((x) => Number(x.trim()));
    await expect(after, 'the figure is the current load plus the set, not the current load alone').toBe(5);
    await expect(capacity, 'the figure is stated against the target capacity').toBe(10);
    // With allowOverload the over-ceiling target is selectable, the frame's point.
    const candidates = Array.from(panel(ctx)!.querySelectorAll<HTMLButtonElement>('ul [data-part="control"]'));
    const risky = candidates.find((el) => el.getAttribute('data-state') === 'at-risk') ?? null;
    await expect(risky, 'the target the set would take past its ceiling is still drawn').not.toBeNull();
    await expect(risky!.disabled, 'allowOverload makes the over-capacity target selectable').toBe(false);
  },
};
