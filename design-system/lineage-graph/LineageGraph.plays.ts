/** Lineage graph plays: geometry bands around declared references, never one-sided compares. */
import { expect, fireEvent, userEvent, waitFor } from 'storybook/test';
import { anchorPx, anchored, motionSettled, revealed, withinAnchor } from '../core/_kit/visual';
import { calls, resetCalls } from './LineageGraph.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * The graph root element, if present.
 * @param c - Story context.
 * @returns Root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * The root's data-state string.
 * @param c - Story context.
 * @returns State string, empty when the root is absent.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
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
 * Take DOM focus on a node. React Flow keeps a node `visibility: hidden` until it has MEASURED it -- the
 * same post-render pass the edge layer waits on -- and a hidden element cannot take focus, so a plain
 * `focus()` is a silent no-op whenever that pass is still in flight (a pane resize re-measures every
 * node). The library's own measurement is awaited first; `focus` then runs ONCE, never as a retry.
 * @param c - Story context.
 * @param id - Node id to focus.
 * @returns The focused node element.
 */
const focusNode = async (c: Ctx, id: string): Promise<HTMLElement> => {
  const el = await waitFor(() => {
    const node = nodeOf(c, id);
    expect(node, `the ${id} node is in the frame`).not.toBeNull();
    expect(node!.ownerDocument.defaultView!.getComputedStyle(node!).visibility, `the ${id} node is measured, not hidden`).not.toBe('hidden');
    return node as HTMLElement;
  });
  el.focus();
  return el;
};
/**
 * Every edge element in the frame.
 * @param c - Story context.
 * @returns Edge elements.
 */
const edgesOf = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll('[data-part="edge"]')) as SVGElement[];
/**
 * The icon svg inside a node card.
 * @param node - Node element.
 * @returns Icon svg element.
 */
const iconOf = (node: HTMLElement) => node.querySelector('[data-part="icon"] svg') as SVGElement;
/**
 * The library's viewport transform: the scale the pane is drawn at, read off the computed matrix.
 * @param c - Story context.
 * @returns Current zoom scale.
 */
const scaleOf = (c: Ctx): number => {
  const vp = c.canvasElement.querySelector('.react-flow__viewport') as HTMLElement | null;
  if (!vp) return 1;
  const tr = vp.ownerDocument.defaultView!.getComputedStyle(vp).transform;
  const m = /matrix\(([-\d.]+)/.exec(tr);
  return m ? Number(m[1]) : 1;
};
/**
 * The two nodes that share the origin's column.
 * @param c - Story context.
 * @param id - Node id.
 * @returns Inline start position in pixels.
 */
const columnOf = (c: Ctx, id: string) => nodeOf(c, id)!.getBoundingClientRect().left;
/**
 * The host's word for a node's type, read off the card's own badge.
 * @param node - Node element.
 * @returns Badge text.
 */
const badgeOf = (node: HTMLElement) => (node.querySelector('[data-part="badge"]')?.textContent ?? '').trim();
/**
 * One entry per key row: its word, the count it prints, and the colour its swatch resolves.
 * @param c - Story context.
 * @returns Legend rows with label, value and swatch colour.
 */
const legendRows = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll('[data-ui="legend"] [data-part="item"]')).map((row) => {
  const swatch = row.querySelector('[data-part="icon"]') as HTMLElement | null;
  const win = c.canvasElement.ownerDocument.defaultView!;
  return {
    label: (row.querySelector('[data-part="label"]')?.textContent ?? '').trim(),
    value: Number((row.querySelector('[data-part="badge"]')?.textContent ?? '').trim()),
    swatch: swatch ? win.getComputedStyle(swatch).backgroundColor : '',
  };
});
/**
 * The colour a card paints on its leading edge -- the same token its key row's swatch resolves.
 * @param node - Node element.
 * @returns Computed leading edge colour.
 */
const accentOf = (node: HTMLElement) => node.ownerDocument.defaultView!.getComputedStyle(node).borderInlineStartColor;
/**
 * The width of that leading edge, in px: a stripe, not the card's own hairline border.
 * @param node - Node element.
 * @returns Leading edge width in pixels.
 */
const accentWidthOf = (node: HTMLElement) => Number.parseFloat(node.ownerDocument.defaultView!.getComputedStyle(node).borderInlineStartWidth) || 0;
const NOTHING = 'rgba(0, 0, 0, 0)';
/**
 * The widest drawn edge message, in the pane's own pixels.
 * @param c - Story context.
 * @returns Widest label width in pixels.
 */
const widestLabel = (c: Ctx) => Math.max(0, ...edgesOf(c).map((e) => e.querySelector('text')?.getBoundingClientRect().width ?? 0));

/**
 * ACCEPTANCE 2 -- the column step carries the widest edge message. One implementation, both modes: the
 * gap between two columns is measured against the label the graph actually draws, never a fixed number.
 * @param c - Story context.
 * @param a - First node id.
 * @param b - Second node id.
 */
const carriesItsMessages = async (c: Ctx, a: string, b: string): Promise<void> => {
  await waitFor(() => {
    expect(edgesOf(c).length, 'the edge layer is in the frame').toBeGreaterThan(1);
  });
  const widest = widestLabel(c);
  await expect(widest > 0, 'the edge message is drawn, so there is a width to clear').toBe(true);
  const gap = Math.abs(columnOf(c, a) - columnOf(c, b)) - nodeOf(c, a)!.getBoundingClientRect().width;
  await expect(gap, 'the gap between columns is at least the widest label').toBeGreaterThanOrEqual(widest - 1);
};

/**
 * ACCEPTANCE 1 -- a card drags, the place it is left at survives the next render, and `Reset` puts it
 * back. One implementation, both modes.
 * @param c - Story context.
 * @param id - Node id to drag.
 * @param other - Another node id clicked mid-test.
 */
const drags = async (c: Ctx, id: string, other: string): Promise<void> => {
  const view = c.canvasElement.ownerDocument.defaultView!;
  // The card enters with a slide; settle motion first, then read resting boxes.
  await motionSettled(c);
  const node = nodeOf(c, id)!;
  const before = node.getBoundingClientRect();
  fireEvent.mouseDown(node, { view, clientX: before.left + 12, clientY: before.top + 12, button: 0, buttons: 1 });
  // The first move crosses the drag threshold; the second carries the card.
  fireEvent.mouseMove(view, { view, clientX: before.left + 32, clientY: before.top + 24, button: 0, buttons: 1 });
  fireEvent.mouseMove(view, { view, clientX: before.left + 52, clientY: before.top + 36, button: 0, buttons: 1 });
  fireEvent.mouseUp(view, { view, clientX: before.left + 52, clientY: before.top + 36, button: 0 });
  const moved = nodeOf(c, id)!.getBoundingClientRect();
  anchored(moved.left - before.left, 2, moved.left - before.left - 2, { ...c, label: `the ${id} card follows the drag` });

  // A re-render elsewhere does not snap it back: the override survives.
  await userEvent.click(nodeOf(c, other)!);
  const kept = nodeOf(c, id)!.getBoundingClientRect();
  anchored(kept.left, moved.left, 1, { ...c, label: 'and keeps the place it was left at' });
  anchored(kept.top, moved.top, 1, { ...c, label: 'and keeps the place it was left at' });

  // Reset drops every override and the card returns to the layout the core computed.
  const reset = c.canvasElement.querySelector('button[aria-label="Reset"]') as HTMLButtonElement;
  await expect(reset, 'the frame offers its own Reset').not.toBeNull();
  await userEvent.click(reset);
  const back = nodeOf(c, id)!.getBoundingClientRect();
  anchored(back.left, before.left, 2, { ...c, label: 'and Reset restores the computed layout' });
  anchored(back.top, before.top, 2, { ...c, label: 'and Reset restores the computed layout' });
};

/**
 * ACCEPTANCE 3 -- the key decodes the cards. A card's leading edge resolves the very token its row's
 * swatch resolves, the row's count is the number of cards wearing it, and colour is never the only
 * signal. One implementation, both modes: the row is matched to its cards by COLOUR, never by its word,
 * so a host that rewords a row cannot break the check.
 * @param c - Story context.
 * @param wordOf - Reads a card's own state or detail word.
 */
const keyDecodes = async (c: Ctx, wordOf: (card: HTMLElement) => string): Promise<void> => {
  const rows = legendRows(c);
  await expect(rows.length, 'the key draws its rows').toBe(3);
  await expect(new Set(rows.map((r) => r.swatch)).size, 'no two rows share a colour').toBe(rows.length);
  const drawn = nodesOf(c);
  for (const row of rows) {
    const cards = drawn.filter((n) => accentOf(n) === row.swatch);
    await expect(cards.length, `the "${row.label}" row counts the cards wearing its colour`).toBe(row.value);
    await expect(cards.length > 0, `the "${row.label}" row is about a card on screen`).toBe(true);
    await expect(row.swatch, `the "${row.label}" row paints its swatch`).not.toBe(NOTHING);
    for (const card of cards) {
      await expect(accentOf(card), "a card paints the swatch own token").toBe(row.swatch);
      anchored(accentWidthOf(card), 'space.1', 1, { ...c, label: 'as a leading-edge stripe, wider than the card border' });
      // WCAG 1.4.1 -- the colour is an accent and never the only signal.
      await expect(badgeOf(card).length > 0, 'the card names its type in words').toBe(true);
      await expect(wordOf(card).length > 0, 'and carries its own word of state or detail').toBe(true);
    }
  }
};

/**
 * The cards on screen wearing one type word.
 * @param c - Story context.
 * @param label - Type word.
 * @returns Matching node elements.
 */
const cardsOfType = (c: Ctx, label: string) => nodesOf(c).filter((n) => badgeOf(n) === label);

/** The process mode's own reads: a step's state word, its glyph, the run marker, and whether a glyph turns. */
/**
 * A node's state or detail word.
 * @param node - Node element.
 * @returns State word.
 */
const wordOf = (node: HTMLElement) => (node.querySelector('[data-part="state"]') as HTMLElement | null)?.textContent?.trim() ?? '';
/**
 * The svg glyph inside a node.
 * @param node - Node element.
 * @returns Glyph svg element.
 */
const glyphOf = (node: HTMLElement) => node.querySelector('svg') as SVGElement;
/**
 * The run marker element.
 * @param c - Story context.
 * @returns Run marker element.
 */
const markerOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="run-marker"]') as HTMLElement;
/**
 * The animation name applied to an element.
 * @param el - Element to inspect.
 * @returns Computed animation name.
 */
const turning = (el: Element) => el.ownerDocument.defaultView!.getComputedStyle(el).animationName;
/**
 * A composed state frame's own root: the component the region's part is made of.
 * @param part - Region element.
 * @param owner - Component data-ui name.
 * @returns Frame element or null.
 */
const frameIn = (part: HTMLElement, owner: string) => part.querySelector(`[data-ui="${owner}"]`) as HTMLElement | null;

/**
 * The four run-state stories the generated file emits in `lineage` mode, which has no run: the mode
 * draws its own trace, so each asserts the frame and its trace rather than a state it cannot carry.
 * @param ctx - Story context.
 */
const tracePlays = async (ctx: Ctx): Promise<void> => {
  const root = rootOf(ctx);
  await expect(root, 'the graph is in the frame').not.toBeNull();
  await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
  await expect(nodesOf(ctx).length, 'the trace renders its nodes').toBe(3);
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  // Lineage mode has no run: these stories assert the frame and its trace.
  Queued: tracePlays,
  Running: tracePlays,
  Succeeded: tracePlays,
  Failed: tracePlays,

  /** The trace frame: the origin, its immediate neighbourhood, and one edge between the nodes it names. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the graph is in the frame').not.toBeNull();
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
    // State frames mount hidden; Tailwind preflight makes hidden beat flex.
    for (const part of ['empty', 'error', 'skeleton']) {
      const el = ctx.canvasElement.querySelector(`[data-part="${part}"]`) as HTMLElement;
      await expect(el.hidden, `the ${part} frame is not shown in the resting frame`).toBe(true);
      await expect(revealed(el).revealed, `and the ${part} frame paints nothing`).toBe(false);
    }
    // B2 -- the section is named by the header the core points at, not left unnamed.
    const labelled = root!.getAttribute('aria-labelledby');
    const header = ctx.canvasElement.querySelector('[data-part="header"]') as HTMLElement;
    await expect(labelled, 'the root is named by its header').toBe(header.getAttribute('id'));
    await expect(nodesOf(ctx).length, 'the origin and its neighbourhood render, and nothing further').toBe(3);
    await waitFor(() => expect(edgesOf(ctx).length, 'every edge between them is drawn').toBe(2));
    const pane = ctx.canvasElement.querySelector('[data-part="pane"]') as HTMLElement;
    await expect(pane.getAttribute('role'), 'the canvas is a labelled region').toBe('region');
    await expect((pane.getAttribute('aria-label') ?? '').length > 0, 'and it is named').toBe(true);
    // A node's name states its label and the host's word for its type.
    const orders = nodeOf(ctx, 'orders')!;
    await expect(orders.getAttribute('aria-label') ?? '', 'the name states the label').toContain('orders');
    await expect(orders.getAttribute('aria-label') ?? '', "the name states the host's word for the type").toContain('Table');
    // W7: relationships are text alternatives on the node, never a canvas.
    await expect(orders.getAttribute('aria-label') ?? '', 'the node names what it reads').toContain('Inputs');
    await expect(orders.getAttribute('aria-label') ?? '', 'and what feeds it').toContain('stg_orders');
    await expect(nodeOf(ctx, 'stg_orders')!.getAttribute('aria-label') ?? '', 'and the node at the other end names what it feeds').toContain('Outputs');
    // The type key names every type, host word beside its glyph.
    const key = Array.from(ctx.canvasElement.querySelectorAll('[data-part="group"]')).map((g) => g.textContent?.trim() ?? '');
    for (const word of ['Source', 'Transform', 'Table', 'Column', 'Feeds', 'Derives', 'Joined by']) {
      await expect(key, `the type key names ${word}`).toContain(word);
    }
    // The host gave the words and order; the frame stamped colour and count.
    const rows = legendRows(ctx);
    await expect(rows.map((r) => r.label), "the host's own order and words are the key's").toEqual(['Column', 'Table', 'Transform']);
    await keyDecodes(ctx, badgeOf);
    for (const card of nodesOf(ctx)) {
      await expect(card.querySelector('[data-part="icon"] svg'), 'and every card still draws its type glyph').not.toBeNull();
    }

    // The toolbar states the traversed direction; no mode prop leaks to the DOM.
    const toolbar = ctx.canvasElement.querySelector('[data-part="toolbar"]') as HTMLElement;
    await expect(toolbar.textContent ?? '', 'the toolbar states the traversal it is walking').toContain('Inputs');
    for (const leaked of ['nodes', 'edges', 'mode', 'rootid', 'traversal', 'selectedid', 'expandedids', 'currentnodeid', 'orientation', 'showrunpath']) {
      await expect(root!.hasAttribute(leaked), `the root carries no leaked "${leaked}" prop`).toBe(false);
    }

    // W4: arrow keys walk the trace and carry DOM focus with the roving tab stop.
    await focusNode(ctx, 'orders');
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() =>
      expect(
        ctx.canvasElement.ownerDocument.activeElement?.getAttribute('data-node-id'),
        'the arrow moves the DOM focus to the next node along the trace',
      ).toBe('stg_orders'),
    );

    // The origin is a node like any other: its arrow collapses the trace.
    const originDisclosure = () => nodeOf(ctx, 'orders')!.querySelector('button[aria-expanded]') as HTMLButtonElement;
    await expect(originDisclosure().getAttribute('aria-expanded'), 'the origin starts open').toBe('true');
    await userEvent.click(originDisclosure());
    await expect(nodesOf(ctx).length, 'the origin collapses to its own card alone').toBe(1);
    await expect(nodeOf(ctx, 'orders'), 'and that card is the origin').not.toBeNull();
    await expect(originDisclosure().getAttribute('aria-expanded'), 'and its arrow now says collapsed').toBe('false');
    await expect(stateOf(ctx), 'so the graph reads as collapsed').toContain('collapsed');
  },

  /** Expanded: the disclosure fetches a neighbourhood, and the new nodes and edges join the graph. */
  Expanded: async (ctx) => {
    const before = nodesOf(ctx).length;
    const stg = nodeOf(ctx, 'stg_orders')!;
    const disclosure = stg.querySelector('button[aria-expanded]') as HTMLButtonElement;
    await expect(disclosure.getAttribute('aria-expanded'), 'a node with children starts collapsed').toBe('false');
    resetCalls();
    await userEvent.click(disclosure);
    await expect(calls.toggle, 'the disclosure reports the expansion it was asked for').toEqual([{ id: 'stg_orders', expanded: true }]);
    await expect(stateOf(ctx), 'the graph is expanded').toContain('expanded');
    await expect(nodesOf(ctx).length > before, 'and the neighbourhood joined the graph').toBe(true);
    await expect(nodeOf(ctx, 'raw_events'), 'the newly reachable node is drawn').not.toBeNull();
    // React Flow mounts edges after nodes are measured; await, never sample.
    await waitFor(() => {
      expect(edgesOf(ctx).length, 'and so is the edge that became reachable').toBe(3);
    });
  },

  /** Collapsed: an unexpanded node states its disclosure, and its hidden edges are simply not drawn. */
  Collapsed: async (ctx) => {
    await expect(stateOf(ctx), 'an unexpanded neighbourhood is a collapsed state').toContain('collapsed');
    const stg = nodeOf(ctx, 'stg_orders')!;
    await expect(stg.getAttribute('data-state') ?? '', 'the node carries it').toContain('collapsed');
    const disclosure = stg.querySelector('button[aria-expanded]') as HTMLButtonElement;
    await expect(disclosure.getAttribute('aria-expanded'), 'its disclosure says closed').toBe('false');
    await expect(disclosure.getAttribute('aria-label') ?? '', 'and names the action it offers').toContain('Expand');
    await expect(nodeOf(ctx, 'raw_events'), 'the edge it introduces is not rendered yet').toBeNull();

    // The disclosure sits inside the card padding, never over the border, keeping 44px.
    const card = stg.getBoundingClientRect();
    const box = disclosure.getBoundingClientRect();
    anchored((box.left + box.right) / 2, (card.left + card.right) / 2, (card.width - box.width) / 2 - 6, { ...ctx, label: 'the disclosure starts and ends inside the card' });
    anchored((box.top + box.bottom) / 2, (card.top + card.bottom) / 2, (card.height - box.height) / 2 - 6, { ...ctx, label: 'and clears its top and bottom border' });
    anchored(box.height, 44, 1, { ...ctx, label: 'the disclosure keeps the 44px target' });

    // Without a host legend the graph keys itself, in the types map order.
    const key = legendRows(ctx);
    await expect(key.map((r) => r.label), 'the graph keys its own drawn types, in the map order').toEqual(['Transform', 'Table', 'Column']);
    await expect(new Set(key.map((r) => r.swatch)).size, 'and gives each drawn type its own series token').toBe(key.length);
    for (const entry of key) {
      const wearing = cardsOfType(ctx, entry.label);
      await expect(wearing.length, `the "${entry.label}" row counts the ${entry.label} cards`).toBe(entry.value);
      await expect(entry.swatch, `the "${entry.label}" row paints its swatch`).not.toBe(NOTHING);
      for (const owned of wearing) {
        await expect(accentOf(owned), `the "${entry.label}" card paints the swatch's own token`).toBe(entry.swatch);
        anchored(accentWidthOf(owned), 'space.1', 1, { ...ctx, label: 'as a leading-edge stripe' });
      }
    }
  },

  /** Selected: a click only ever selects; the node's own link is what navigates, and the panel is the host's. */
  Selected: async (ctx) => {
    const inspector = ctx.canvasElement.querySelector('[data-part="inspector"]') as HTMLElement;
    await expect(inspector.hidden, 'the inspector starts closed').toBe(true);
    const stg = nodeOf(ctx, 'stg_orders')!;
    resetCalls();
    await userEvent.click(stg);
    await expect(calls.select, 'a node click selects').toEqual(['stg_orders']);
    await expect(inspector.hidden, 'the inspector opens').toBe(false);
    await expect(inspector.textContent ?? '', 'and names the node it describes').toContain('stg_orders');
    // W2 -- every row below is the host's; the component owns no field name.
    await expect(inspector.textContent ?? '', "the panel renders the host's first row").toContain('Steward');
    await expect(inspector.textContent ?? '', "and the host's own value").toContain('commerce');
    await expect(stg.getAttribute('data-state') ?? '', 'the node shows it is selected').toContain('selected');
    await expect(stg.getAttribute('aria-label') ?? '', 'and says so in words, never by colour alone').toContain('Selected');

    // W3: a node resolving to an object still selects; its link navigates.
    const orders = nodeOf(ctx, 'orders')!;
    const link = orders.querySelector('a[href]') as HTMLAnchorElement;
    await expect(link, 'a navigable node carries its own link').not.toBeNull();
    resetCalls();
    await userEvent.click(orders);
    await expect(calls.select, 'a navigable node still selects on a body click').toEqual(['orders']);
    await expect(calls.navigate, 'and never navigates from the node itself').toEqual([]);
    resetCalls();
    await userEvent.click(link);
    await expect(calls.navigate, 'the trailing link is what navigates').toEqual(['/records/orders']);
    await expect(calls.select, 'and it never also selects').toEqual([]);

    // Enter selects whatever is focused, and Escape asks the host to close the panel.
    resetCalls();
    const focused = await focusNode(ctx, 'stg_orders');
    await expect(focused.ownerDocument.activeElement, 'the node takes focus').toBe(focused);
    // Dispatch keys synchronously; React Flow's re-measure can drop focus mid-await.
    fireEvent.keyDown(focused, { key: 'Enter' });
    await expect(calls.select, 'Enter selects the focused node').toEqual(['stg_orders']);
    fireEvent.keyDown(focused, { key: 'Escape' });
    await waitFor(() => {
      expect(inspector.hidden, 'Escape closes the inspector').toBe(true);
    });
    await expect(calls.select[calls.select.length - 1], 'and tells the owner it was closed').toBeNull();
  },

  /** Current: the trace's origin carries its own marker and is current in the accessibility tree. */
  Current: async (ctx) => {
    await expect(stateOf(ctx), 'the origin is the current node').toContain('current');
    const orders = nodeOf(ctx, 'orders')!;
    await expect(orders.getAttribute('aria-current'), 'and says so').toBe('true');
    const current = nodesOf(ctx).filter((n) => n.getAttribute('aria-current') === 'true');
    await expect(current.length, 'exactly one node is the origin').toBe(1);
  },

  /** Loading: a skeleton at EACH frame the graph will draw into -- the pane, and the key below it. */
  Loading: async (ctx) => {
    const view = ctx.canvasElement.ownerDocument.defaultView!;
    await expect(stateOf(ctx), 'the loading state is on the root').toContain('loading');
    await expect(stateOf(ctx), 'a fetch in flight is not also an empty graph').not.toContain('empty');
    await expect(nodesOf(ctx).length, 'no node is claimed before it arrives').toBe(0);
    // The region is named for its state; aria-labelledby points at no absent header.
    await expect(rootOf(ctx)!.getAttribute('aria-label') ?? '', 'a loading region is not named for a state it is not in').not.toContain('No lineage');
    await expect(rootOf(ctx)!.hasAttribute('aria-labelledby'), 'and references no header that is not rendered').toBe(false);

    // The pane reserves the graph's own shape at node width, one column per depth.
    const pane = ctx.canvasElement.querySelector('[data-part="pane"]') as HTMLElement;
    const paneFrame = pane.querySelector('[data-part="skeleton"]') as HTMLElement;
    await expect(revealed(paneFrame).revealed, revealed(paneFrame).why).toBe(true);
    // Staggered ds-row-enter slides columns out of phase; measure at rest.
    await motionSettled(ctx);
    const cards = Array.from(pane.querySelectorAll('[data-ui="skeleton"] [data-block="node"]')) as HTMLElement[];
    await expect(cards.length, 'the pane reserves the graph inside the pane').toBe(4);
    for (const card of cards) {
      anchored(card.getBoundingClientRect().width, 'component.graph.node.width', 1, { ...ctx, label: 'the reserved node width' });
    }
    // FitToView centres the graph in the pane; the skeleton stands there too.
    const graph = paneFrame.querySelector('[data-ui="skeleton"]') as HTMLElement;
    const columns = Array.from(graph.querySelectorAll('[data-part="item"]')) as HTMLElement[];
    const gb = graph.getBoundingClientRect();
    await expect(
      Math.abs((columns[0]!.getBoundingClientRect().left - gb.left) - (gb.right - columns[columns.length - 1]!.getBoundingClientRect().right)),
      'the reserved graph sits centred, where the graph itself lands',
    ).toBeLessThanOrEqual(2);

    // While loading the key reserves its own rows at the key's geometry.
    await expect(ctx.canvasElement.querySelectorAll('[data-ui="legend"] [data-part="item"]').length, 'the key draws no rows of content while loading').toBe(0);
    const key = ctx.canvasElement.querySelector('[data-ui="skeleton"][data-variant="legend"]') as HTMLElement | null;
    await expect(key, 'and its region reserves a key instead').not.toBeNull();
    await expect(revealed(key!).revealed, revealed(key!).why).toBe(true);
    const swatches = Array.from(key!.querySelectorAll('[data-block="swatch"]')) as HTMLElement[];
    await expect(swatches.length, 'a square swatch per reserved row').toBe(3);
    anchored(swatches[0]!.getBoundingClientRect().width, 'icon.size.sm', 1, { ...ctx, label: 'the reserved swatch' });
    const isMd = view.matchMedia('(min-width: 768px)').matches;
    await expect(view.getComputedStyle(key!).justifyContent, 'the key frame centres exactly as the key centres on md').toBe(isMd ? 'center' : 'flex-start');
    await expect(view.getComputedStyle(key!).flexDirection, 'and lies on one row there, as the key does').toBe(isMd ? 'row' : 'column');
  },

  /** Empty: §19's frame, composed and centred over the pane -- never a bare word stacked in the flow. */
  Empty: async (ctx) => {
    // ds-flag-breathe dips opacity; revealed reads the rest frame, so settle first.
    await motionSettled(ctx);
    await expect(stateOf(ctx), 'the empty state is on the root').toContain('empty');
    await expect(rootOf(ctx)!.getAttribute('aria-label') ?? '', 'the region is named for the empty state').toContain('No lineage');
    await expect(rootOf(ctx)!.hasAttribute('aria-labelledby'), 'and references no header that is not rendered').toBe(false);
    const part = ctx.canvasElement.querySelector('[data-part="empty"]') as HTMLElement;
    await expect(part.hidden, 'the empty part is shown').toBe(false);
    const pane = ctx.canvasElement.querySelector('[data-part="pane"]') as HTMLElement;
    await expect(part.closest('[data-part="pane"]'), 'the empty frame is overlaid on the pane').toBe(pane);
    const frame = part.querySelector('[data-ui="empty-state"]') as HTMLElement | null;
    await expect(frame, "the frame is the library's own empty-state component").not.toBeNull();
    await expect(revealed(frame!).revealed, revealed(frame!).why).toBe(true);
    // The composed frame is the live region; the region repeats nothing.
    await expect(frame!.getAttribute('role'), 'and it is the region that announces the state').toBe('status');
    await expect(frame!.textContent ?? '', 'and it says so').toContain('No lineage');
    // Centred on the pane, both axes -- not stacked against the footer's leading edge.
    const fr = frame!.getBoundingClientRect();
    const pr = pane.getBoundingClientRect();
    anchored((fr.left + fr.right) / 2, (pr.left + pr.right) / 2, 1, { ...ctx, label: 'centred across the pane' });
    anchored((fr.top + fr.bottom) / 2, (pr.top + pr.bottom) / 2, 1, { ...ctx, label: 'and down it' });
  },

  /** Error: §20's frame, composed, carrying this region's OWN retry -- one control, not two. */
  Error: async (ctx) => {
    await expect(stateOf(ctx), 'the error state is on the root').toContain('error');
    await expect(rootOf(ctx)!.getAttribute('aria-label') ?? '', 'the region is named for the failure, not the empty state').toContain('Could not load lineage');
    await expect(rootOf(ctx)!.hasAttribute('aria-labelledby'), 'and references no header that is not rendered').toBe(false);
    const region = ctx.canvasElement.querySelector('[data-part="error"]') as HTMLElement;
    await expect(region.hidden, 'the failure is stated in the frame').toBe(false);
    const pane = ctx.canvasElement.querySelector('[data-part="pane"]') as HTMLElement;
    await expect(region.closest('[data-part="pane"]'), 'and it is overlaid on the pane').toBe(pane);
    await expect(region.textContent ?? '', 'and it names the failure').toContain('Could not load lineage');
    const frame = region.querySelector('[data-ui="error-state"]') as HTMLElement | null;
    await expect(frame, "the frame is the library's own error-state component").not.toBeNull();
    await expect(frame!.getAttribute('role'), 'and it is the alert that announces the failure').toBe('alert');
    // Exactly one retry, this region's declared part; no second undeclared control.
    const retries = Array.from(ctx.canvasElement.querySelectorAll('[data-part="retry"]')) as HTMLButtonElement[];
    await expect(retries.length, 'exactly one retry control is in the frame').toBe(1);
    await expect(retries[0]!.tagName, 'and it is a real control').toBe('BUTTON');
    await expect(retries[0]!.closest('[data-part="error"]'), "and it is this region's retry, not a detached one").toBe(region);
    await expect(retries[0]!.hidden, 'offered beside the message').toBe(false);
    resetCalls();
    await userEvent.click(retries[0]!);
    await expect(calls.retry, 'and re-runs the failed fetch').toBe(1);
  },

  /** Geometry: fit-to-view draws every node at one scale, and the edge the library draws belongs to the canvas. */
  Geometry: async (ctx) => {
    const orders = nodeOf(ctx, 'orders')!;
    // W5: fit-to-view scales each node box with the viewport it was fitted into.
    const scale = scaleOf(ctx);
    await expect(scale > 0 && scale <= 1, 'the graph is fitted at zoom <= 1').toBe(true);
    anchored(orders.getBoundingClientRect().width, anchorPx(ctx, 'component.graph.node.width') * scale, 2, {
      ...ctx, label: 'the node box against the declared width at the fitted scale',
    });
    // React Flow mounts edges after measuring nodes; absent ~300ms, present ~1s.
    const edge = await waitFor(() => {
      const first = edgesOf(ctx)[0];
      expect(first, 'the edge is in the frame').toBeDefined();
      return first;
    });
    await expect(edge.closest('[data-part="pane"]'), 'the edge belongs to the canvas it is drawn on').not.toBeNull();
    const drawn = edge.querySelector('path') as SVGPathElement | null;
    await expect(drawn, 'the library drew the path').not.toBeNull();
    const box = drawn!.getBoundingClientRect();
    await expect(revealed(drawn as unknown as HTMLElement).revealed, 'the path is drawn, not a stub').toBe(true);
    // Two nodes sharing a column start on the same edge: the pair must agree.
    await expect(
      Math.abs(columnOf(ctx, 'stg_orders') - columnOf(ctx, 'region')),
      'a column shares its inline start',
    ).toBeLessThanOrEqual(1);
    await expect(
      withinAnchor(
        nodeOf(ctx, 'stg_orders')!.getBoundingClientRect().top,
        nodeOf(ctx, 'region')!.getBoundingClientRect().top,
        nodeOf(ctx, 'region')!.getBoundingClientRect().height,
        { ...ctx, label: 'two nodes of one column are stacked, never overlapped' },
      ),
      'two nodes of one column are stacked, never overlapped',
    ).toBe(false);
    // The type glyph and label share the node's first line.
    const icon = iconOf(orders).getBoundingClientRect();
    const label = orders.querySelector('span.line-clamp-2') as HTMLElement;
    anchored(icon.right, label.getBoundingClientRect().left + 1, label.getBoundingClientRect().left + 1 - icon.right, { ...ctx, label: 'the glyph leads the label it names, never trails it' });
    anchored(
      icon.top + icon.height / 2,
      label.getBoundingClientRect().top + (parseFloat(orders.ownerDocument.defaultView!.getComputedStyle(label).lineHeight) || icon.height) / 2,
      2, { ...ctx, label: "the glyph centre against the label's first line" },
    );

    // ACCEPTANCE 1 and 2: steps carry the widest message; cards drag and reset.
    await carriesItsMessages(ctx, 'stg_orders', 'orders');
    await drags(ctx, 'stg_orders', 'orders');
    await expect(scaleOf(ctx), 'a drag never re-fits the pane').toBeCloseTo(scale, 3);
  },

  /* ================================ mode="process" ================================ */
  /* Process mode plays: one per frame, same assertions through the one component. */

  /** The live frame: the process as data, the run as state, and an edge between the nodes it names. */
  ProcessDefault: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the graph is in the frame').not.toBeNull();
    // One frame, one DOM shape: React Flow cards sit in role=application, not a list.
    await expect(root!.getAttribute('role'), 'the graph declares no role of its own -- it is a named graph').toBe(null);
    await expect((root!.getAttribute('aria-label') ?? '').length > 0, 'the graph is named').toBe(true);
    // Below 640px the mode turns a column; the axis follows the viewport.
    const axis = ctx.canvasElement.ownerDocument.defaultView!.innerWidth > 640 ? 'horizontal' : 'vertical';
    await expect(root!.getAttribute('data-orientation'), 'the axis is declared on the frame').toBe(axis);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
    await waitFor(() => expect(edgesOf(ctx).length, 'every move is drawn').toBe(5));
    // A node's name states its label and state; colour is never alone.
    const approve = nodeOf(ctx, 'approve');
    await expect(approve, 'the current node is in the frame').not.toBeNull();
    await expect(approve!.getAttribute('aria-label') ?? '', 'the name states the label').toContain('Approve the request');
    await expect(approve!.getAttribute('aria-label') ?? '', 'the name states the state too').toContain('Running');
    // The badge states the host's word for the step type; no local vocabulary.
    await expect(badgeOf(approve!), "the badge carries the host's word for this step's type").toContain('Approval');
    await expect(badgeOf(nodeOf(ctx, 'batch')!), 'and another node carries its own').toContain('Sub-process');
    const summary = ctx.canvasElement.querySelector('[data-part="summary"]') as HTMLElement;
    await expect(summary.textContent ?? '', 'the summary counts the run').toMatch(/\d/);
    // Colour encodes state; the key derives from painted colours, host sets words only.
    const rows = legendRows(ctx);
    await expect(rows.map((r) => r.label), "the host's own order and words are the key's").toEqual(['Running', 'Done', 'Not started']);
    await keyDecodes(ctx, (card) => (card.querySelector('[data-part="state"]')?.textContent ?? badgeOf(card)).trim());

    // Arrow keys walk the run in dependency order and carry the roving tab stop.
    await focusNode(ctx, 'submit');
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() =>
      expect(
        ctx.canvasElement.ownerDocument.activeElement?.getAttribute('data-node-id'),
        'the arrow moves the DOM focus along the run',
      ).toBe('review'),
    );
    for (const leaked of ['nodes', 'edges', 'mode', 'rootid', 'currentnodeid', 'orientation', 'showrunpath', 'selectedid', 'expandedids']) {
      await expect(root!.hasAttribute(leaked), `the root carries no leaked "${leaked}" prop`).toBe(false);
    }
  },

  /** Queued: nothing has started and no node is current, so the marker docks at the summary. */
  ProcessQueued: async (ctx) => {
    await expect(stateOf(ctx), 'the run state is on the root').toContain('queued');
    for (const node of nodesOf(ctx)) {
      await expect(node.getAttribute('data-state'), 'every node is queued').toContain('queued');
    }
    // A folded sub-process states a count where a step states its word.
    const words = nodesOf(ctx).filter((n) => !(n.getAttribute('data-state') ?? '').includes('collapsed')).map(wordOf);
    await expect(words.length > 0, 'the unfolded steps are in the frame').toBe(true);
    for (const w of words) await expect(w, 'a node that has not started says so').toContain('Not started');
    await expect(markerOf(ctx).getAttribute('data-at'), 'with no current node the marker docks at the summary').toBe('summary');
  },

  /** Running: the ring turns on the one node the run is at, and no second node claims it. */
  ProcessRunning: async (ctx) => {
    await expect(stateOf(ctx), 'the run state is on the root').toContain('running');
    const approve = nodeOf(ctx, 'approve')!;
    await expect(turning(glyphOf(approve)), 'the running node turns').not.toBe('none');
    const turningNodes = nodesOf(ctx).filter((n) => turning(glyphOf(n)) !== 'none');
    await expect(turningNodes.length, 'two nodes are never both running').toBe(1);
  },

  /** Succeeded: the check glyph and the word, and nothing is still turning. */
  ProcessSucceeded: async (ctx) => {
    await expect(stateOf(ctx), 'the run state is on the root').toContain('succeeded');
    for (const node of nodesOf(ctx)) {
      await expect(node.getAttribute('data-state'), 'every node is succeeded').toContain('succeeded');
      await expect(turning(glyphOf(node)), 'a finished node does not animate').toBe('none');
    }
    const words = nodesOf(ctx).filter((n) => !(n.getAttribute('data-state') ?? '').includes('collapsed')).map(wordOf);
    for (const w of words) await expect(w, 'a finished node says Done').toContain('Done');
  },

  /** Failed: the node carries its own error text and offers retry, which is per node, not per run. */
  ProcessFailed: async (ctx) => {
    await expect(stateOf(ctx), 'the run is failed with the node').toContain('failed');
    const approve = nodeOf(ctx, 'approve')!;
    const error = approve.querySelector('[data-part="node-error"]') as HTMLElement;
    await expect(error.textContent ?? '', 'the failure is stated in words').toContain('out of office');
    const retry = approve.querySelector('[data-part="retry"]') as HTMLButtonElement;
    await expect(retry, 'a failed node offers retry').not.toBeNull();
    resetCalls();
    await userEvent.click(retry);
    await expect(calls.retry, 'the node emits the retry, never a silent restart at step one').toBe(1);
  },

  /** Current: the marker travels to one node and the path the run took is drawn solid. */
  ProcessCurrent: async (ctx) => {
    const approve = nodeOf(ctx, 'approve')!;
    await expect(approve.getAttribute('aria-current'), 'the current node is current in the accessibility tree').toBe('step');
    await expect(markerOf(ctx).getAttribute('data-at'), 'the marker is at that node').toBe('approve');
    const ids = nodesOf(ctx).filter((n) => n.getAttribute('aria-current') === 'step').map((n) => n.dataset.nodeId);
    await expect(ids, 'exactly one node is current').toEqual(['approve']);
    // Traversed edges are solid and thicker; the edge layer mounts after measuring.
    await waitFor(() => {
      const solid = edgesOf(ctx).filter((e) => (e.getAttribute('class') ?? '').includes('text-state-succeeded'));
      expect(solid.length > 0, 'the traversed path is drawn solid').toBe(true);
    });
  },

  /** Selected: a node opens the host's panel, and Escape closes it and asks the owner for the same. */
  ProcessSelected: async (ctx) => {
    const inspector = ctx.canvasElement.querySelector('[data-part="inspector"]') as HTMLElement;
    await expect(inspector.hidden, 'the inspector starts closed').toBe(true);
    const review = nodeOf(ctx, 'review')!;
    resetCalls();
    await userEvent.click(review);
    await expect(calls.select, 'selecting emits the node id').toEqual(['review']);
    await expect(inspector.hidden, 'the inspector opens on the selected node').toBe(false);
    await expect(inspector.textContent ?? '', 'and names that node').toContain('Review the request');
    // W2 -- every row below is the host's; the component owns no field name.
    await expect(inspector.textContent ?? '', "the panel renders the host's first row").toContain('Owner');
    await expect(inspector.textContent ?? '', "and the host's own value").toContain('approvals team');
    await expect(review.getAttribute('data-state') ?? '', 'the node shows it is selected').toContain('selected');
    // Dispatch Escape synchronously: React Flow's re-measure can drop focus mid-await.
    const focusedReview = await focusNode(ctx, 'review');
    fireEvent.keyDown(focusedReview, { key: 'Escape' });
    await waitFor(() => {
      expect(inspector.hidden, 'Escape closes the inspector').toBe(true);
    });
    await expect(calls.select[calls.select.length - 1], 'and tells the owner it was closed').toBeNull();
  },

  /** Collapsed: the controlled frame folds every sub-process to a count, and a press is only reported. */
  ProcessCollapsed: async (ctx) => {
    const batch = nodeOf(ctx, 'batch')!;
    const toggle = batch.querySelector('button[aria-expanded]') as HTMLButtonElement;
    await expect(toggle, 'a node with children carries its own disclosure').not.toBeNull();
    await expect(toggle.getAttribute('aria-expanded'), 'the controlled set folds it').toBe('false');
    await expect(batch.querySelectorAll('[data-part="predecessor"]').length, 'a folded node states no detail').toBe(0);
    await expect(wordOf(batch), 'and reads as a count').toContain('5 steps');
    resetCalls();
    await userEvent.click(toggle);
    await expect(calls.toggle, 'the disclosure reports the expansion it was asked for').toEqual([{ id: 'batch', expanded: true }]);
    await expect(batch.getAttribute('data-state') ?? '', 'a controlled set ignores the press it was told about').toContain('collapsed');
    await expect(toggle.getAttribute('aria-expanded'), 'and its disclosure does not move').toBe('false');
  },

  /** Loading: the graph's own shape in the pane, and no node claimed before it arrives. */
  ProcessLoading: async (ctx) => {
    await expect(stateOf(ctx), 'the loading state is on the root').toContain('loading');
    await expect(nodesOf(ctx).length, 'no node is claimed before it arrives').toBe(0);
    const frame = ctx.canvasElement.querySelector('[data-part="skeleton"]') as HTMLElement;
    await expect(revealed(frame).revealed, revealed(frame).why).toBe(true);
    const cards = Array.from(frame.querySelectorAll('[data-ui="skeleton"] [data-block="node"]')) as HTMLElement[];
    await expect(cards.length, 'the pane reserves the graph in the graph’s own shape').toBe(4);
    for (const card of cards) {
      anchored(card.getBoundingClientRect().width, 'component.graph.node.width', 1, { ...ctx, label: 'the reserved node width' });
    }
  },

  /** Empty: a process with no steps is the composed empty frame, centred over the pane. */
  ProcessEmpty: async (ctx) => {
    // Same ambient loop as lineage: read the rest frame, never mid-cycle opacity.
    await motionSettled(ctx);
    await expect(stateOf(ctx), 'the empty state is on the root').toContain('empty');
    const part = ctx.canvasElement.querySelector('[data-part="empty"]') as HTMLElement;
    await expect(part.hidden, 'the empty part is shown').toBe(false);
    const frame = frameIn(part, 'empty-state');
    await expect(frame, "the frame is the library's own empty-state component").not.toBeNull();
    await expect(revealed(frame!).revealed, revealed(frame!).why).toBe(true);
    await expect(frame!.getAttribute('role'), 'and it is the region that announces the state').toBe('status');
    await expect(frame!.textContent ?? '', 'and it says so in this mode’s own words').toContain('No steps');
    const fr = frame!.getBoundingClientRect();
    const pr = part.getBoundingClientRect();
    anchored((fr.left + fr.right) / 2, (pr.left + pr.right) / 2, 1, { ...ctx, label: 'centred across the pane' });
  },

  /** Geometry: the pane is fitted at one scale, and the marker sits on that node's own centre line. */
  ProcessGeometry: async (ctx) => {
    // React Flow measures nodes a pass after render; the marker uses that measurement.
    const approve = await waitFor(() => {
      const el = nodeOf(ctx, 'approve');
      expect(el, 'the node is in the frame').not.toBeNull();
      return el as HTMLElement;
    });
    const scale = scaleOf(ctx);
    await expect(scale > 0 && scale <= 1, 'the graph is fitted at zoom <= 1').toBe(true);
    anchored(approve.getBoundingClientRect().width, anchorPx(ctx, 'component.graph.node.width') * scale, 2, {
      ...ctx, label: 'the node box against the declared width at the fitted scale',
    });
    await waitFor(() => {
      const marker = markerOf(ctx).getBoundingClientRect();
      const node = approve.getBoundingClientRect();
      anchored(marker.top + marker.height / 2, node.top + node.height / 2, 2, { ...ctx, label: 'the marker against the node it marks' });
    });
    // Two nodes that share a column start on the same edge: the pair that must agree.
    const node = approve.getBoundingClientRect();
    const batch = nodeOf(ctx, 'batch')!.getBoundingClientRect();
    await expect(withinAnchor(batch.top, node.top, batch.height, { ...ctx, label: 'the pair really is stacked' }), 'the pair really is stacked').toBe(false);
    anchored(batch.left, node.left, 1, { ...ctx, label: 'nodes in one column share their inline start' });

    // ACCEPTANCE 1 and 2, as in lineage mode: step gaps, drags and reset.
    await carriesItsMessages(ctx, 'submit', 'review');
    await drags(ctx, 'notify', 'review');
  },

  /** Vertical: `orientation` turns the run into one dependency-ordered column, and it scrolls, not fits. */
  ProcessVertical: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('data-orientation'), 'the mode declares the axis it drew on').toBe('vertical');
    const cards = nodesOf(ctx);
    await expect(cards.length > 1, 'the whole definition is in the frame').toBe(true);
    const lefts = cards.map((n) => Math.round(n.getBoundingClientRect().left));
    await expect(new Set(lefts).size, 'every card stands in the ONE column').toBe(1);
    const tops = cards.map((n) => n.getBoundingClientRect().top);
    await expect(tops, 'and the column is in dependency order').toEqual([...tops].sort((a, b) => a - b));
  },

  /** Controlled: `selectedId` comes in and `onSelect` goes out; the DOM does not move on a press. */
  ProcessControlled: async (ctx) => {
    const inspector = ctx.canvasElement.querySelector('[data-part="inspector"]') as HTMLElement;
    await expect(inspector.hidden, 'the controlled selection opens the panel on arrival').toBe(false);
    await expect(inspector.textContent ?? '', 'and names the node the host named').toContain('Archive the record');
    const marked = nodesOf(ctx).filter((n) => (n.getAttribute('data-state') ?? '').includes('selected'));
    await expect(marked.length, 'exactly one node is selected, as the host said').toBe(1);

    // A press is only reported: the graph holds no selection of its own.
    resetCalls();
    await userEvent.click(nodeOf(ctx, 'review')!);
    await expect(calls.select, 'a press is reported to the host').toEqual(['review']);
    const after = nodesOf(ctx).filter((n) => (n.getAttribute('data-state') ?? '').includes('selected'));
    await expect(after.length, 'and the selection stays exactly where the host put it').toBe(1);
    await expect(after[0]!.getAttribute('data-node-id'), 'on the same node').toBe('archive');
  },
};
