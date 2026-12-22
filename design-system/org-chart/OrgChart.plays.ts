/** Storybook play functions for the OrgChart states and geometry checks. */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Read the canvas owner document.
 *
 * @param c - Storybook canvas context.
 * @returns The owner document.
 */
const owner = (c: Ctx) => c.canvasElement.ownerDocument;
/**
 * Query the root element.
 *
 * @param c - Storybook canvas context.
 * @returns The root element.
 */
const root = (c: Ctx) => owner(c).querySelector('[data-part="root"]') as HTMLElement;
/**
 * Query one part by name.
 *
 * @param c - Storybook canvas context.
 * @param name - Declared part name.
 * @returns The part element or null.
 */
const one = (c: Ctx, name: string) => owner(c).querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Query all parts with a given name.
 *
 * @param c - Storybook canvas context.
 * @param name - Declared part name.
 * @returns All matching elements.
 */
const all = (c: Ctx, name: string) => Array.from(owner(c).querySelectorAll(`[data-part="${name}"]`)) as Array<HTMLElement>;
/**
 * Query a node by its data-node id.
 *
 * @param c - Storybook canvas context.
 * @param id - Node id.
 * @returns The node element or null.
 */
const node = (c: Ctx, id: string) => owner(c).querySelector(`[data-node="${id}"]`) as HTMLElement | null;
/**
 * Query the disclosure toggle of a node.
 *
 * @param c - Storybook canvas context.
 * @param id - Node id.
 * @returns The toggle button or null.
 */
const toggleOf = (c: Ctx, id: string) => node(c, id)?.querySelector('[data-part="toggle"]') as HTMLButtonElement | null;
/**
 * Read the state tokens of an element.
 *
 * @param el - Element to inspect or null.
 * @returns The space-separated state tokens.
 */
const statesOf = (el: HTMLElement | null) => (el?.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
/**
 * One edge per VISIBLE child: every drawn node except the roots has exactly one connector above it.
 *
 * @param c - Storybook canvas context.
 * @returns The drawn edge count and visible child count.
 */
const edgeAudit = (c: Ctx) => {
  const nodes = all(c, 'org-node');
  const roots = nodes.filter((n) => n.getAttribute('aria-level') === '1');
  return { edges: all(c, 'edge').length, children: nodes.length - roots.length };
};
/**
 * Assert an element clears the touch floor.
 *
 * @param el - Element to measure.
 * @param ctx - Story context for the anchored check.
 * @param label - Description used in failure output.
 * @returns The anchored assertion result.
 */
const touchFloor = (el: HTMLElement, ctx: Ctx, label: string) =>
  anchored(el.getBoundingClientRect().height, 44, 1, { ...ctx, label });

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting chart: a named tree, laid out, with the first node holding focus. */
  Default: async (ctx) => {
    const tree = root(ctx);
    await expect(tree.getAttribute('role'), 'the chart is a tree').toBe('tree');
    await expect(tree.getAttribute('aria-label'), 'the summary names it').toBe('Reporting lines for the whole company');
    const rows = all(ctx, 'org-node');
    // Seeded root expanded one level: the root and its two reports, nothing deeper.
    await expect(rows.length, 'the seeded frame is the root and its reports').toBe(3);
    await expect(rows.filter((n) => n.getAttribute('aria-level') === '1').length, 'one root').toBe(1);
    await expect(rows[0]!.getAttribute('tabindex'), 'exactly one node holds the roving tabindex').toBe('0');
    await motionSettled(ctx);
    await expect(revealed(rows[0]!).revealed, revealed(rows[0]!).why).toBe(true);
    await expect(one(ctx, 'empty')!.hidden, 'the empty part is present and hidden').toBe(true);
    const retryPart = one(ctx, 'retry')!;
    await expect(retryPart, 'the retry part is present').not.toBeNull();
    await expect(revealed(retryPart).revealed, revealed(retryPart).why).toBe(false);
    const audit = edgeAudit(ctx);
    await expect(audit.edges, 'one edge per visible child').toBe(audit.children);
    touchFloor(toggleOf(ctx, 'ceo')!, ctx, 'the root toggle');
    // The badge carries the host's word for the node's type.
    const badge = node(ctx, 'cto')!.querySelector('[data-part="badge"]') as HTMLElement;
    await expect(badge.textContent ?? '', "the badge carries the host's word for this node's type").toContain('Person');
    // The name column and badge are drawn whole, never cut inside the node box.
    for (const part of ['label', 'badge', 'indicator'] as const) {
      const el = node(ctx, 'cto')!.querySelector(`[data-part="${part}"]`) as HTMLElement | null;
      if (!el) continue;
      anchored(el.scrollWidth + 1, el.clientWidth + 1, 1, { ...ctx, label: `the ${part} is not cut inside its own box` });
    }

    // Uncontrolled: the chart owns expansion, so one press toggles the subtree.
    const before = all(ctx, 'org-node').length;
    const toggle = toggleOf(ctx, 'cto')!;
    await expect(toggle.getAttribute('aria-expanded'), 'a branch under the seeded root is closed').toBe('false');
    await userEvent.click(toggle);
    await waitFor(() => expect(all(ctx, 'org-node').length, 'expanding brings the subtree INTO the DOM').toBeGreaterThan(before));
    await expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const grown = edgeAudit(ctx);
    await expect(grown.edges, 'one edge per visible child, after the growth').toBe(grown.children);
    await userEvent.click(toggle);
    await waitFor(() => expect(all(ctx, 'org-node').length, 'collapsing takes it out again').toBe(before));
    await expect(toggle.getAttribute('aria-expanded')).toBe('false');
    const collapsed = edgeAudit(ctx);
    await expect(collapsed.edges, 'and the edges follow it out').toBe(collapsed.children);
  },

  /** Selecting a node marks exactly one, and the inspector shows that node. */
  Selected: async (ctx) => {
    const marked = all(ctx, 'org-node').filter((n) => statesOf(n).includes('selected'));
    await expect(marked.length, 'exactly one node is selected').toBe(1);
    await expect(marked[0]!.getAttribute('data-node')).toBe('cto');
    // The selected node is painted differently from its siblings.
    const other = all(ctx, 'org-node').find((n) => !statesOf(n).includes('selected'))!;
    await motionSettled(ctx);
    const cs = (el: HTMLElement) => owner(ctx).defaultView!.getComputedStyle(el);
    await expect(
      cs(marked[0]!).borderTopColor !== cs(other).borderTopColor,
      'the selected node draws a treatment its siblings do not',
    ).toBe(true);
    const inspector = one(ctx, 'inspector')!;
    await expect(inspector.hidden, 'the inspector opens on the selected node').toBe(false);
    await expect(inspector.textContent, 'the inspector shows that node, and no other').toContain('Bruno Sá');
    await expect(inspector.textContent).not.toContain('Ada Okonkwo');
    await expect(one(ctx, 'inspector')!.hidden, 'the inspector is only as open as the selection').toBe(false);
  },

  /** The CONTROLLED frame: exactly the ids the page gave, and a press is reported, never applied. */
  Expanded: async (ctx) => {
    const rows = all(ctx, 'org-node');
    await expect(rows.length, 'every node the set opens is drawn').toBe(5);
    const toggle = toggleOf(ctx, 'cto')!;
    await expect(toggle.getAttribute('aria-expanded'), 'the controlled set says expanded').toBe('true');
    await expect(toggle.getAttribute('aria-controls'), 'the toggle points at the node it discloses').toBe(node(ctx, 'cto')!.getAttribute('id'));
    await expect(toggleOf(ctx, 'eng')!.getAttribute('aria-expanded'), 'a node the set did not name stays closed').toBe('false');
    const audit = edgeAudit(ctx);
    await expect(audit.edges, 'one edge per visible child').toBe(audit.children);
    await userEvent.click(toggle);
    await expect(toggle.getAttribute('aria-expanded'), 'a controlled set ignores the press it was told about').toBe('true');
    await expect(all(ctx, 'org-node').length, 'and the DOM it renders does not move').toBe(5);
  },

  /** Nothing expanded: the roots alone, every parent reporting itself closed. */
  Collapsed: async (ctx) => {
    const rows = all(ctx, 'org-node');
    await expect(rows.length, 'an empty set leaves the roots alone').toBe(1);
    await expect(toggleOf(ctx, 'ceo')!.getAttribute('aria-expanded'), 'and the root reports itself closed').toBe('false');
    await expect(node(ctx, 'cto'), 'the subtree is out of the DOM, not merely faded').toBeNull();
    await expect(all(ctx, 'edge').length, 'no visible child means no edge').toBe(0);
    await userEvent.click(toggleOf(ctx, 'ceo')!);
    await expect(all(ctx, 'org-node').length, 'a controlled set does not grow on a press').toBe(1);
  },

  /** The frame with no measurable box: nothing is drawn and the chart says it is busy. */
  Loading: async (ctx) => {
    await expect(statesOf(root(ctx)), 'the loading state is on the tree').toContain('loading');
    await expect(root(ctx).getAttribute('aria-busy'), 'a loading chart announces itself').toBe('true');
    await expect(all(ctx, 'org-node').length, 'no half-built chart is drawn').toBe(0);
    await expect(one(ctx, 'empty')!.hidden, 'loading is not empty').toBe(true);
  },

  /** A scope with no people: the empty state, and no chart behind it. */
  Empty: async (ctx) => {
    await expect(statesOf(root(ctx)), 'the empty state is on the tree').toContain('empty');
    const empty = one(ctx, 'empty')!;
    await expect(empty.hidden, 'the empty part renders').toBe(false);
    await expect(empty.textContent, 'the message is a catalogue string').toContain('No people');
    await waitFor(() => expect(root(ctx).getAttribute('aria-busy'), 'an empty chart is not busy').toBeNull());
    await expect(all(ctx, 'org-node').length).toBe(0);
  },

  /** A parent chain that closes on itself cannot be laid out: the chart says so, with Retry. */
  Error: async (ctx) => {
    await expect(statesOf(root(ctx)), 'the error state is on the tree').toContain('error');
    const retry = one(ctx, 'retry')!;
    await expect(retry.hidden, 'the retry control renders').toBe(false);
    await expect(retry.textContent, 'named from the catalogue').toBe('Retry');
    touchFloor(retry, ctx, 'the retry control');
    await expect(all(ctx, 'org-node').length, 'the broken graph is never half-drawn').toBe(0);
    await userEvent.click(retry);
    await expect(statesOf(root(ctx)), 'a retry that cannot succeed leaves the frame honest').toContain('error');
  },

  /** Geometry: the connector is drawn in the same coordinate space as the boxes it joins. */
  Geometry: async (ctx) => {
    const edge = one(ctx, 'edge')!;
    const layer = edge.parentElement as HTMLElement;
    await motionSettled(ctx);
    anchored(edge.getBoundingClientRect().width, 'canvas', 1, {
      ...ctx,
      canvas: layer.clientWidth,
      label: 'the connector layer against the space it is drawn in',
    });
    const rows = all(ctx, 'org-node');
    const first = rows[0]!;
    // Every node is drawn in the SAME box: two boxes that must agree, never a literal.
    anchored(rows[1]!.getBoundingClientRect().height, 'canvas', 1, {
      ...ctx,
      canvas: first.getBoundingClientRect().height,
      label: 'a node box against the node box above it',
    });
    const toggle = first.querySelector('[data-part="toggle"]') as HTMLElement;
    anchored(toggle.getBoundingClientRect().width, 44, 1, { ...ctx, label: 'the toggle across the touch floor' });
    const canvas = owner(ctx).querySelector('[data-canvas]') as HTMLElement;
    anchored(canvas.getBoundingClientRect().height, 'component-graph-height', 1, {
      ...ctx,
      label: 'the canvas against the family minimum a host that gives it no box renders at',
    });
    // Fit on load: the whole tree is scaled inside the canvas.
    const cb = canvas.getBoundingClientRect();
    for (const n of all(ctx, 'org-node')) {
      const r = n.getBoundingClientRect();
      await expect(
        r.left >= cb.left - 2 && r.top >= cb.top - 2 && r.right <= cb.right + 2 && r.bottom <= cb.bottom + 2,
        'every node is drawn inside the canvas the chart fits into',
      ).toBe(true);
    }
  },
};
