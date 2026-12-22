/**
 * Hand-authored coverage the generator cannot carry: the CONTROLLED lineage frame, and the WHOLE of
 * `mode="process"`. The generated story file emits the lineage mode's stories from `stateArgs`; a story
 * the generator cannot reach belongs here, and the process mode's eleven stories live here -- one per
 * frame it draws -- because the generated file emits the lineage mode's set and nothing else.
 */
import { expect, userEvent } from 'storybook/test';
import { LineageGraph } from '../index';
import { calls, processStateArgs, resetCalls, stateArgs } from './LineageGraph.fixtures';
import { plays } from './LineageGraph.plays';
import { ownPart } from '../core/_kit/visual';

const PARTS = ['root','header','toolbar','inspector','panel','pane','empty','error','run-marker','summary'];
const partsPlay = async ({ canvasElement }: Ctx): Promise<void> => {
  const root = canvasElement.querySelector('[data-ui="lineage-graph"]') as HTMLElement | null;
  for (const p of PARTS) {
    const found = p === 'root' ? root : (ownPart(root ?? canvasElement, p, 'lineage-graph') ?? canvasElement.querySelector(`[data-part="${p}"]`));
    await expect(found, p).not.toBeNull();
  }
};

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/** The process mode's part assertion: the same mode-aware check the generated lineage stories run, so a
 *  process frame missing its own `summary`/`run-marker` fails here rather than only in the lineage set.
 *  @param play - Play to run before and after the parts check.
 * @returns The wrapped story play function.
 */
const withParts = (play: (ctx: Ctx) => Promise<void>) => async (ctx: Ctx): Promise<void> => { await partsPlay(ctx); await play(ctx); };
/**
 * Every node element in the frame.
 * @param c - Story context.
 * @returns Node elements.
 */
const nodesOf = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll('[data-part="node"]')) as HTMLElement[];
/**
 * One node element by id, if present.
 * @param c - Story context.
 * @param id - Node id.
 * @returns Node element or null.
 */
const nodeOf = (c: Ctx, id: string) => c.canvasElement.querySelector(`[data-part="node"][data-node-id="${id}"]`) as HTMLElement | null;
/**
 * The process mode's frames spread the mode's `default` first, exactly as the generated sets do.
 * @param key - Process state key to merge.
 * @returns Args for that process frame.
 */
const mode = (key: string) => ({ ...processStateArgs.default, ...processStateArgs[key] });

const meta = {
  title: 'Records & Process/LineageGraph',
  component: LineageGraph,
  parameters: { ds: { id: 'lineage-graph' } },
};
export default meta;

/** Host-owned selection and expansion: `selectedId` and `expandedIds` come in, `onSelect`/`onToggle` go out. */
export const Controlled = {
  args: { ...stateArgs.default, id: 'lg-controlled', selectedId: 'region', expandedIds: ['orders'] },
  play: async ({ canvasElement }: Ctx) => {
    const inspector = canvasElement.querySelector('[data-part="inspector"]') as HTMLElement;
    await expect(inspector.hidden, 'the controlled selection opens the panel on arrival').toBe(false);
    await expect(inspector.textContent ?? '', 'and names the node the host named').toContain('region');
    await expect(nodeOf({ canvasElement }, 'region')!.getAttribute('data-state') ?? '', 'that node carries the state').toContain('selected');
    const before = nodesOf({ canvasElement }).length;

    // A press is only reported: the graph holds no selection of its own to apply.
    resetCalls();
    await userEvent.click(nodeOf({ canvasElement }, 'stg_orders')!);
    await expect(calls.select, 'a press is reported to the host').toEqual(['stg_orders']);
    await expect(nodesOf({ canvasElement }).length, 'and the DOM the host handed over does not move').toBe(before);
    await expect(nodeOf({ canvasElement }, 'region')!.getAttribute('data-state') ?? '', 'the host still owns the selection').toContain('selected');
    await expect(nodeOf({ canvasElement }, 'stg_orders')!.getAttribute('data-state') ?? '', 'and no other node claims it').not.toContain('selected');

    // Expansion reports too; the neighbourhood stays where the host put it.
    resetCalls();
    const disclosure = nodeOf({ canvasElement }, 'stg_orders')!.querySelector('button[aria-expanded]') as HTMLButtonElement;
    await userEvent.click(disclosure);
    await expect(calls.toggle, 'the disclosure reports the expansion it was asked for').toEqual([{ id: 'stg_orders', expanded: true }]);
    await expect(nodesOf({ canvasElement }).length, 'a controlled set does not grow on a press').toBe(before);
    await expect(disclosure.getAttribute('aria-expanded'), 'and its disclosure stays where the host put it').toBe('false');
  },
};

/* --- mode="process" --- */
/* One story per frame, each carrying the play that frame was asserted by. */

let seq = 0;
/**
 * Builds a process-mode story with its args, params and wrapped play.
 * @param name - Play name suffix.
 * @param key - Process state key.
 * @param state - Optional declared ds state.
 * @returns Story object for the frame.
 */
const process = (name: string, key: string, state?: string) => {
  seq += 1;
  return {
    args: mode(key),
    parameters: { layout: 'padded', ds: { id: 'lineage-graph', state } },
    play: withParts((plays as Record<string, (ctx: Ctx) => Promise<void>>)[`Process${name}`]!),
  };
};

/** The live frame: the process as data, the run as state, and one key the page supplies. */
export const ProcessDefault = process('Default', 'default');
/** Nothing has started and no node is current: the marker docks at the summary. */
export const ProcessQueued = process('Queued', 'queued', 'queued');
/** The ring turns on the one node the run is at, and no second node claims it. */
export const ProcessRunning = process('Running', 'running', 'running');
/** The check glyph and the word, and nothing is still turning. */
export const ProcessSucceeded = process('Succeeded', 'succeeded', 'succeeded');
/** A node carries its own error text and offers retry, which is per node, not per run. */
export const ProcessFailed = process('Failed', 'failed', 'failed');
/** The marker travels to one node and the path the run took is drawn solid. */
export const ProcessCurrent = process('Current', 'current', 'current');
/** A node opens the host's panel, and Escape closes it and asks the owner for the same. */
export const ProcessSelected = process('Selected', 'selected', 'selected');
/** The controlled frame folds every sub-process to a count, and a press is only reported. */
export const ProcessCollapsed = process('Collapsed', 'collapsed', 'collapsed');
/** The graph's own shape in the pane, and no node claimed before it arrives. */
export const ProcessLoading = process('Loading', 'loading', 'loading');
/** No steps at all is the composed empty frame, centred over the pane. */
export const ProcessEmpty = process('Empty', 'empty', 'empty');
/** The pane is fitted at one scale, and the marker sits on that node's own centre line. */
export const ProcessGeometry = process('Geometry', 'default');
/** `orientation="vertical"`: one dependency-ordered column that scrolls with the page. */
export const ProcessVertical = { args: { ...mode('default'), id: 'lg-process-vertical', orientation: 'vertical' }, parameters: { layout: 'padded' }, play: withParts((plays as Record<string, (ctx: Ctx) => Promise<void>>).ProcessVertical!) };

/** Host-owned selection on the wide frame: `selectedId` comes in and `onSelect` goes out. */
export const ProcessControlled = {
  args: { ...mode('default'), id: 'lg-process-controlled', selectedId: 'archive' },
  parameters: { layout: 'padded' },
  play: withParts((plays as Record<string, (ctx: Ctx) => Promise<void>>).ProcessControlled!),
};
