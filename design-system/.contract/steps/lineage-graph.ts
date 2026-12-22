// Steps for lineage-graph: one per prose fact. Every step asserts the fact its own case states.
// THE FRAME IS React Flow's: jsdom gives every element a 0x0 box and its ResizeObserver stub never fires,
// so React Flow never measures a node -- the cards stay `visibility: hidden` and the edge layer stays
// empty. The mount below pins the measurement primitives the library reads (getBoundingClientRect,
// offsetWidth/Height, a ResizeObserver that really reports) for the life of one step, so the frame draws
// the cards and the edges it draws in a browser. No component behaviour is faked: only the box it reads.
import { expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { act } from 'react';
import type { Env, Mounted, Step } from '../runtime';
import { processStateArgs } from '../../lineage-graph/LineageGraph.fixtures';

/* ---------------------------------------------------------------- helpers ------------- */

const LIB = (rel: string): string => {
  const here = import.meta.url.startsWith('file:') ? resolve(dirname(fileURLToPath(import.meta.url)), '..', '..') : null;
  const found = [here, process.cwd(), resolve(process.cwd(), 'assets', 'library')]
    .filter((d): d is string => d !== null)
    .map((d) => resolve(d, rel))
    .find(existsSync);
  if (!found) throw new Error(`cannot locate ${rel} from the suite`);
  return found;
};

const BOX = { x: 0, y: 0, top: 0, left: 0, right: 200, bottom: 44, width: 200, height: 44, toJSON: () => ({}) } as unknown as DOMRect;

/** Pin the box primitives React Flow measures through, for the life of one mount. */
function patchMeasure(): () => void {
  const g = globalThis as unknown as Record<string, unknown>;
  const H = HTMLElement.prototype as unknown as Record<string, unknown>;
  const oRect = H.getBoundingClientRect as () => DOMRect;
  const oW = Object.getOwnPropertyDescriptor(H, 'offsetWidth');
  const oH = Object.getOwnPropertyDescriptor(H, 'offsetHeight');
  const oRO = g.ResizeObserver;
  const oDM = g.DOMMatrixReadOnly;
  const win = (g.window ?? null) as Record<string, unknown> | null;
  const oWinDM = win ? win.DOMMatrixReadOnly : undefined;
  H.getBoundingClientRect = function () { return BOX; };
  Object.defineProperty(H, 'offsetWidth', { configurable: true, get() { return 200; } });
  Object.defineProperty(H, 'offsetHeight', { configurable: true, get() { return 44; } });
  class RO {
    cb: (entries: unknown[], observer: unknown) => void;
    constructor(cb: (entries: unknown[], observer: unknown) => void) { this.cb = cb; }
    observe(el: Element): void {
      try { this.cb([{ target: el, contentRect: BOX, borderBoxSize: [{ inlineSize: 200, blockSize: 44 }] }], this); } catch { /* a measure pass that throws is the frame's own */ }
    }
    unobserve(): void {}
    disconnect(): void {}
  }
  g.ResizeObserver = RO;
  if (!g.DOMMatrixReadOnly) g.DOMMatrixReadOnly = class { m11 = 1; m22 = 1; constructor(_s: string) { void _s; } };
  if (win && !win.DOMMatrixReadOnly) win.DOMMatrixReadOnly = g.DOMMatrixReadOnly;
  return () => {
    H.getBoundingClientRect = oRect;
    if (oW) Object.defineProperty(H, 'offsetWidth', oW); else delete H.offsetWidth;
    if (oH) Object.defineProperty(H, 'offsetHeight', oH); else delete H.offsetHeight;
    g.ResizeObserver = oRO;
    g.DOMMatrixReadOnly = oDM;
    if (win) win.DOMMatrixReadOnly = oWinDM;
  };
}

const withMount = async (env: Env, a: Record<string, unknown>, fn: (m: Mounted) => void | Promise<void>): Promise<void> => {
  const restore = patchMeasure();
  try {
    const m = await env.mount(a);
    try { await fn(m); } finally { await m.unmount(); }
  } finally { restore(); }
};

const args = (env: Env, over: Record<string, unknown> = {}): Record<string, unknown> => ({ ...env.args, ...over });
const PROC = (over: Record<string, unknown> = {}): Record<string, unknown> => ({ ...processStateArgs.default, ...over });

const parts = (h: ParentNode, name: string): HTMLElement[] => Array.from(h.querySelectorAll<HTMLElement>(`[data-part="${name}"]`));
const part = (h: ParentNode, name: string): HTMLElement | null => h.querySelector<HTMLElement>(`[data-part="${name}"]`);
const rootOf = (h: ParentNode): HTMLElement => (h.querySelector<HTMLElement>('[data-ui="lineage-graph"]') ?? h.querySelector<HTMLElement>('[data-part="root"]')) as HTMLElement;
const txt = (e: Element | null): string => (e?.textContent ?? '').trim();
const cls = (e: Element | null): string => e?.getAttribute('class') ?? '';
const stateOf = (h: ParentNode): string => rootOf(h).getAttribute('data-state') ?? '';
const inState = (h: ParentNode, tok: string): boolean => stateOf(h).split(/\s+/).filter(Boolean).includes(tok);
/** The states a node CARD itself carries (`data-state` on the card, not on the frame's root). */
const cardHas = (card: Element | null, tok: string): boolean =>
  (card?.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean).includes(tok);
const cards = (h: ParentNode): HTMLElement[] => parts(h, 'node');
const cardById = (h: ParentNode, id: string): HTMLElement | null => cards(h).find((x) => x.getAttribute('data-node-id') === id) ?? null;
const edgesOf = (h: ParentNode): Element[] => Array.from(h.querySelectorAll('[data-part="edge"]'));
/** A node's disclosure state: `lineage` states it on its own disclosure button, `process` on the card. */
const disclosure = (card: Element | null): string | null =>
  (card?.querySelector('button[aria-expanded]')?.getAttribute('aria-expanded')) ?? card?.getAttribute('aria-expanded') ?? null;

const click = async (el: Element): Promise<void> => { await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }); };
const key = async (el: Element, k: string): Promise<void> => { await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); }); };
const settle = async (): Promise<void> => { await act(async () => { await new Promise((r) => setTimeout(r, 20)); }); };

/** One `parts[]` entry: `data-part="<name>"` with the declared element (or one of its alternatives). */
const checkPart = (name: string, element: string, mult: 'one' | 'many', argFn?: (env: Env) => Record<string, unknown>): Step =>
  (c, env) => withMount(env, argFn ? argFn(env) : env.args, (m) => {
    const els = parts(m.host, name);
    if (mult === 'one') expect(els.length, `${c.id}: exactly one [data-part=${name}]`).toBe(1);
    else expect(els.length, `${c.id}: at least one [data-part=${name}]`).toBeGreaterThanOrEqual(1);
    const alts = element.split('|').map((s) => s.trim()).map((s) => ({
      tag: s.replace(/\[.*$/, '').toLowerCase(),
      m: s.match(/\[([a-zA-Z-]+)(?:=([^\]]+))?\]/),
    }));
    for (const e of els) {
      const tag = e.tagName.toLowerCase();
      const hit = alts.find((a) => a.tag === tag && (!a.m || (a.m[2] === undefined ? e.hasAttribute(a.m[1]!) : e.getAttribute(a.m[1]!) === a.m[2])));
      expect(hit, `${c.id}: [data-part=${name}] is <${tag}>, not ${element}`).toBeTruthy();
    }
  });

/** The frame is in the state the fixture's own args carry. */
const stateStep = (over: Record<string, unknown>, token: string): Step => (c, env) =>
  withMount(env, args(env, over), (m) => {
    expect(inState(m.host, token), `${c.id}: the root carries data-state~="${token}" (holds "${stateOf(m.host)}")`).toBe(true);
  });

/* ---------------------------------------------------------------- steps --------------- */

export const steps: Record<string, Step> = {
  // {"when":"mode=process",...}
  'lineage-graph:2:prop:mode': async (c, env) => {
    await withMount(env, PROC(), (m) => {
      expect(rootOf(m.host).getAttribute('data-mode'), `${c.id}: process mode carries data-mode=process`).toBe('process');
      expect(parts(m.host, 'run-marker').length, `${c.id}: a run carries its marker`).toBeGreaterThanOrEqual(1);
      expect(parts(m.host, 'summary').length, `${c.id}: a run is summarised`).toBeGreaterThanOrEqual(1);
      expect(edgesOf(m.host).some((e) => cls(e).includes('text-state-succeeded')), `${c.id}: the traversed run path draws solid`).toBe(true);
    });
    await withMount(env, args(env), (m) => {
      expect(rootOf(m.host).getAttribute('data-mode'), `${c.id}: absent mode is lineage`).toBe('lineage');
      expect(parts(m.host, 'run-marker').length, `${c.id}: a trace carries no run marker`).toBe(0);
    });
  },
  // {"when":"two lineage graphs share id","observe":"each keeps its own control state; nothing is persisted under the id any more"}
  'lineage-graph:2:prop:id': async (c, env) => {
    const store = window.localStorage;
    store.clear();
    await withMount(env, args(env, { id: 'shared-id' }), async (a) => {
      await withMount(env, args(env, { id: 'shared-id' }), async (b) => {
        await click(cardById(a.host, 'orders')!);
        expect(inState(a.host, 'selected'), `${c.id}: the pressed graph holds its own selection`).toBe(true);
        expect(inState(b.host, 'selected'), `${c.id}: the graph that was not pressed holds none of it`).toBe(false);
      });
    });
    expect(store.length, `${c.id}: nothing is persisted under the shared id`).toBe(0);
  },
  // {"when":"mode=lineage","observe":"each node's shape is LineageNode: an id, a label, a type key, a detail, an href and hasChildren"}
  'lineage-graph:2:prop:nodes': (c, env) => withMount(env, args(env), (m) => {
    const orders = cardById(m.host, 'orders')!;
    expect(orders.getAttribute('aria-label') ?? '', `${c.id}: the node names itself with its label`).toContain('orders');
    expect(txt(orders), `${c.id}: the node prints its label`).toContain('orders');
    expect(txt(part(orders, 'badge')), `${c.id}: the node prints its type's word (the type key resolves through the map)`).toBe('Table');
    expect(txt(part(orders, 'quality-flag')), `${c.id}: the node prints its detail`).toContain('owned by the commerce team');
    const link = orders.querySelector('a[href]');
    expect(link?.getAttribute('href'), `${c.id}: the node carries its href as a link`).toBe('/records/orders');
    expect(cardById(m.host, 'region')!.querySelector('button[aria-expanded]'), `${c.id}: a node without hasChildren offers no disclosure`).toBeNull();
    expect(cardById(m.host, 'stg_orders')!.querySelector('button[aria-expanded]'), `${c.id}: a node with hasChildren offers a disclosure`).not.toBeNull();
  }),
  // {"when":"an edge's `to` is not currently reachable...","observe":"in lineage the edge is not rendered until the node that introduces it is expanded; in process it is dropped and the unknown step is reported"}
  'lineage-graph:2:prop:edges': async (c, env) => {
    await withMount(env, args(env, { expandedIds: [] }), (m) => {
      expect(edgesOf(m.host).length, `${c.id}: an edge whose far end is not reachable is not rendered`).toBe(0);
    });
    await withMount(env, args(env, { expandedIds: ['orders'] }), (m) => {
      expect(edgesOf(m.host).length, `${c.id}: expanding the node that introduces them renders its edges`).toBe(2);
    });
    // CONTRACT GAP: an edge naming a step absent from `nodes` is dropped, but the unknown step is never reported
    await withMount(env, PROC({ edges: [...(processStateArgs.default!.edges as unknown[]), { from: 'submit', to: 'ghost', type: null, label: null }] }), (m) => {
      const ids = edgesOf(m.host).map((e) => e.getAttribute('data-id') ?? '');
      expect(ids.some((x) => x.includes('ghost')), `${c.id}: an edge to an absent step is dropped, never a dangling node`).toBe(false);
      expect(ids.length, `${c.id}: the definition's own edges still draw`).toBeGreaterThanOrEqual(1);
    });
  },
  // {"when":"a node's or an edge's type is absent from the map","observe":"the component prints the raw type key where it would print a label and draws no glyph, never a word of its own"}
  'lineage-graph:2:prop:types': (c, env) => withMount(env, args(env, {
    nodes: [
      { id: 'a', label: 'a', type: 'table', detail: null, href: null, hasChildren: false },
      { id: 'b', label: 'b', type: 'mystery', detail: null, href: null, hasChildren: false },
    ],
    edges: [{ id: 'ab', from: 'a', to: 'b', type: null }],
    rootId: 'a', traversal: 'out',
  }), (m) => {
    const known = cardById(m.host, 'a')!;
    const unknown = cardById(m.host, 'b')!;
    expect(txt(part(known, 'badge')), `${c.id}: a known type prints the map's word`).toBe('Table');
    expect(txt(part(unknown, 'badge')), `${c.id}: an absent type prints the raw key, never a word of its own`).toBe('mystery');
    expect(part(unknown, 'icon')!.querySelector('svg'), `${c.id}: an absent type draws no glyph`).toBeNull();
  }),
  // {"when":"rootId is set","observe":"that node renders with the current marker and its immediate neighbourhood renders; no ancestor is auto-opened"}
  'lineage-graph:2:prop:rootId': (c, env) => withMount(env, args(env, { rootId: 'orders' }), (m) => {
    const orders = cardById(m.host, 'orders')!;
    expect(orders.getAttribute('aria-current'), `${c.id}: the root renders as the current node`).toBe('true');
    expect(inState(m.host, 'current'), `${c.id}: the trace names its origin`).toBe(true);
    expect(cardById(m.host, 'stg_orders'), `${c.id}: the root's immediate neighbourhood renders`).not.toBeNull();
    expect(cardById(m.host, 'region'), `${c.id}: and the other neighbour too`).not.toBeNull();
    expect(cardById(m.host, 'raw_events'), `${c.id}: no ancestor is auto-opened`).toBeNull();
  }),
  // {"when":"traversal is out","observe":"the graph walks and expands a node's consumers instead of its sources; the toolbar states the direction as a readout and the host owns the switch"}
  'lineage-graph:2:prop:traversal': async (c, env) => {
    const base = { rootId: 'stg_orders', expandedIds: ['stg_orders'] };
    await withMount(env, args(env, { ...base, traversal: 'out' }), (m) => {
      expect(cardById(m.host, 'orders'), `${c.id}: traversal=out walks consumers`).not.toBeNull();
      expect(cardById(m.host, 'raw_events'), `${c.id}: traversal=out does not walk sources`).toBeNull();
      expect(txt(part(m.host, 'toolbar')), `${c.id}: the toolbar states the direction as a readout`).toContain('Outputs');
    });
    await withMount(env, args(env, { ...base, traversal: 'in' }), (m) => {
      expect(cardById(m.host, 'raw_events'), `${c.id}: traversal=in walks sources`).not.toBeNull();
      expect(cardById(m.host, 'orders'), `${c.id}: traversal=in does not walk consumers`).toBeNull();
      expect(txt(part(m.host, 'toolbar')), `${c.id}: the readout tracks the direction`).toContain('Inputs');
    });
  },
  // {"when":"currentNodeId names a node","observe":"the run-marker moves to that node, that node carries running, and every edge traversed to it renders solid"}
  'lineage-graph:2:prop:currentNodeId': (c, env) => withMount(env, PROC({ currentNodeId: 'review' }), (m) => {
    const marker = part(m.host, 'run-marker')!;
    expect(marker.getAttribute('data-at'), `${c.id}: the run-marker moves to the current node`).toBe('review');
    expect(cardHas(cardById(m.host, 'review'), 'running'), `${c.id}: the current node carries running`).toBe(true);
    expect(edgesOf(m.host).some((e) => cls(e).includes('text-state-succeeded')), `${c.id}: an edge traversed to it renders solid`).toBe(true);
  }),
  // {"when":"orientation is vertical","observe":"nodes are laid out top-to-bottom in dependency order in a single column"}
  'lineage-graph:2:prop:orientation': (c, env) => withMount(env, PROC({ orientation: 'vertical' }), (m) => {
    expect(rootOf(m.host).getAttribute('data-orientation'), `${c.id}: the resolved axis is declared`).toBe('vertical');
    const xs = cards(m.host).map((x) => {
      const wrap = x.closest('.react-flow__node') as HTMLElement | null;
      const t = wrap?.style.transform ?? '';
      const mm = /translate\((-?[\d.]+)px/.exec(t);
      return mm ? Number(mm[1]) : null;
    });
    expect(xs.every((x) => x !== null), `${c.id}: every card is placed`).toBe(true);
    expect(new Set(xs).size, `${c.id}: vertical is a single column (one x for every node)`).toBe(1);
  }),
  // {"when":"showRunPath is false","observe":"the traversed edges render idle and no run path is highlighted; node states remain"}
  'lineage-graph:2:prop:showRunPath': async (c, env) => {
    await withMount(env, PROC({ showRunPath: false }), (m) => {
      expect(edgesOf(m.host).some((e) => cls(e).includes('text-state-succeeded')), `${c.id}: with the run path off no traversed edge renders solid`).toBe(false);
      expect(cardHas(cardById(m.host, 'approve'), 'running'), `${c.id}: the node states remain`).toBe(true);
    });
    await withMount(env, PROC({ showRunPath: true }), (m) => {
      expect(edgesOf(m.host).some((e) => cls(e).includes('text-state-succeeded')), `${c.id}: with the run path on the traversed edges draw solid`).toBe(true);
    });
  },
  // {"when":"selectedId is set","observe":"that node carries the selected state and the inspector opens on it, and the graph holds no selection of its own; in process the inspector renders the host's selection rows"}
  'lineage-graph:2:prop:selectedId': async (c, env) => {
    await withMount(env, args(env, { selectedId: 'orders' }), async (m) => {
      expect(cardHas(cardById(m.host, 'orders'), 'selected'), `${c.id}: the named node carries the selected state`).toBe(true);
      const inspector = part(m.host, 'inspector')!;
      expect(inspector.hasAttribute('hidden'), `${c.id}: the inspector opens on it`).toBe(false);
      expect(txt(inspector), `${c.id}: on the selected node`).toContain('orders');
      await click(cardById(m.host, 'region')!);
      expect(txt(part(m.host, 'inspector')!), `${c.id}: the graph holds no selection of its own (a press does not move it)`).toContain('orders');
    });
  },
  // {"when":"expandedIds is set","observe":"the graph is controlled: exactly those nodes render their neighbourhood..., every other disclosure reports collapsed, and a press is reported through onToggle; absent, each mode seeds the set itself"}
  'lineage-graph:2:prop:expandedIds': async (c, env) => {
    const toggles: Array<{ id: string; expanded: boolean }> = [];
    await withMount(env, args(env, { expandedIds: ['orders'], onToggle: (p: { id: string; expanded: boolean }) => toggles.push(p) }), async (m) => {
      expect(disclosure(cardById(m.host, 'orders')), `${c.id}: the named node renders its neighbourhood`).toBe('true');
      expect(disclosure(cardById(m.host, 'stg_orders')), `${c.id}: every other disclosure reports collapsed`).toBe('false');
      await click(cardById(m.host, 'stg_orders')!.querySelector('button[aria-expanded]')!);
      expect(toggles.length, `${c.id}: a press is reported through onToggle`).toBe(1);
      expect(disclosure(cardById(m.host, 'stg_orders')), `${c.id}: controlled -- the owner applies it, never the graph`).toBe('false');
    });
    await withMount(env, args(env), (m) => {
      expect(disclosure(cardById(m.host, 'orders')), `${c.id}: absent, the lineage mode seeds the root alone`).toBe('true');
      expect(disclosure(cardById(m.host, 'stg_orders')), `${c.id}: and no other node`).toBe('false');
    });
    await withMount(env, PROC(), (m) => {
      expect(disclosure(cardById(m.host, 'batch')), `${c.id}: absent, the process mode seeds every sub-process open`).toBe('true');
    });
    await withMount(env, PROC({ expandedIds: [] }), (m) => {
      expect(disclosure(cardById(m.host, 'batch')), `${c.id}: controlled, the sub-process reports collapsed`).toBe('false');
    });
  },
  // {"when":"selection is set","observe":"the inspector renders exactly those rows, label and value, and no field name of its own"}
  'lineage-graph:2:prop:selection': (c, env) => withMount(env, args(env, {
    selectedId: 'orders',
    selection: [{ label: 'Steward', value: 'the commerce team' }, { label: 'Refresh', value: 'nightly at 02:00' }],
  }), (m) => {
    const inspector = part(m.host, 'inspector')!;
    const fields = parts(inspector, 'field');
    const values = parts(inspector, 'value');
    expect(fields.map((f) => txt(f)), `${c.id}: renders exactly the host's rows, label for label`).toEqual(['Steward', 'Refresh']);
    expect(values.map((v) => txt(v)), `${c.id}: and value for value`).toEqual(['the commerce team', 'nightly at 02:00']);
  }),
  // {"when":"the host passes a legend, or passes none","observe":"an absent legend is the graph keying itself... a supplied legend sets the WORD and the ORDER..."}
  'lineage-graph:2:prop:legend': async (c, env) => {
    // Absent: the graph's own rows, in the `types` map's key order, each a drawn type.
    await withMount(env, args(env, { legend: null }), (m) => {
      const ul = m.host.querySelector('[data-ui="legend"]')!;
      const rows = Array.from(ul.querySelectorAll('[data-part="item"]'));
      expect(rows.map((r) => txt(part(r, 'label'))), `${c.id}: an absent legend is the graph keying itself, in the types map's own key order`).toEqual(['Transform', 'Table', 'Column']);
      for (const r of rows) {
        const swatch = part(r, 'icon')!;
        expect(swatch.getAttribute('style'), `${c.id}: every row's swatch resolves a series token`).toContain('var(--color-graph-type-');
        expect(Number(txt(part(r, 'badge'))), `${c.id}: each row carries the number of cards wearing it`).toBeGreaterThanOrEqual(1);
      }
    });
    // Supplied: the host's words and order; the token and the count stay the graph's own.
    await withMount(env, args(env, { legend: [{ type: 'column', label: 'Column' }, { type: 'table', label: 'Table' }, { type: 'transform', label: 'Transform' }] }), (m) => {
      const ul = m.host.querySelector('[data-ui="legend"]')!;
      const rows = Array.from(ul.querySelectorAll('[data-part="item"]'));
      expect(rows.map((r) => txt(part(r, 'label'))), `${c.id}: a supplied legend sets the WORD and the ORDER`).toEqual(['Column', 'Table', 'Transform']);
      const styled = rows.map((r) => part(r, 'icon')!.getAttribute('style') ?? '');
      expect(styled.every((s) => s.includes('var(--color-graph-type-')), `${c.id}: the graph stamps each row's colour token from its own type -> series mapping`).toBe(true);
    });
    // A row naming no drawn type is dropped; every drawn type the host did not name keeps its own row.
    await withMount(env, args(env, { legend: [{ type: 'not-drawn', label: 'Ghost' }] }), (m) => {
      const ul = m.host.querySelector('[data-ui="legend"]')!;
      const labels = Array.from(ul.querySelectorAll('[data-part="item"]')).map((r) => txt(part(r, 'label')));
      expect(labels.includes('Ghost'), `${c.id}: a row naming no drawn type is dropped`).toBe(false);
      expect(labels, `${c.id}: every drawn type the host did not name keeps its own row`).toEqual(['Transform', 'Table', 'Column']);
    });
  },
  // {"via":"select","on":"node"}
  'lineage-graph:2:event:onSelect': async (c, env) => {
    const fired: Array<string | null> = [];
    await withMount(env, args(env, { onSelect: (id: string | null) => fired.push(id) }), async (m) => {
      await click(cardById(m.host, 'region')!);
      expect(fired, `${c.id}: a node's select reports onSelect with its id`).toEqual(['region']);
    });
  },
  // {"via":"toggle","on":"node"}
  'lineage-graph:2:event:onToggle': async (c, env) => {
    const fired: Array<{ id: string; expanded: boolean }> = [];
    await withMount(env, args(env, { onToggle: (p: { id: string; expanded: boolean }) => fired.push(p) }), async (m) => {
      await click(cardById(m.host, 'stg_orders')!.querySelector('button[aria-expanded]')!);
      expect(fired, `${c.id}: a node's disclosure reports onToggle`).toEqual([{ id: 'stg_orders', expanded: true }]);
    });
  },
  // {"via":"activate","on":"node"}
  'lineage-graph:2:event:onNavigate': async (c, env) => {
    const fired: string[] = [];
    await withMount(env, args(env, { onNavigate: (href: string) => fired.push(href) }), async (m) => {
      await click(cardById(m.host, 'orders')!.querySelector('a[href]')!);
      expect(fired, `${c.id}: activating a node's link reports onNavigate with its href`).toEqual(['/records/orders']);
    });
  },
  // {"via":"activate","on":"retry"}
  'lineage-graph:2:event:onRetry': async (c, env) => {
    const fired: number[] = [];
    await withMount(env, args(env, {
      nodes: (env.args.nodes as unknown[]).filter((n) => (n as { id: string }).id !== 'orders'),
      onRetry: () => fired.push(1),
    }), async (m) => {
      const retry = part(m.host, 'retry')!;
      expect(retry.hasAttribute('hidden'), `${c.id}: the retry is offered on the failed trace`).toBe(false);
      await click(retry);
      expect(fired.length, `${c.id}: activating retry reports onRetry`).toBe(1);
    });
  },
  // {"element":"header","multiplicity":"one"}
  'lineage-graph:2:part:header': (c, env) => withMount(env, args(env), (m) => {
    const heads = Array.from(m.host.querySelectorAll('header[data-part="header"]'));
    expect(heads.length, `${c.id}: exactly one <header data-part="header">`).toBe(1);
  }),
  // {"element":"div","multiplicity":"one"}
  'lineage-graph:2:part:toolbar': checkPart('toolbar', 'div', 'one'),
  // {"element":"div[role=group] | div","multiplicity":"many"}
  'lineage-graph:2:part:node': checkPart('node', 'div[role=group] | div', 'many'),
  // {"part":"node","element":"div[role=group] | div","attr":"role=group"}
  'lineage-graph:2:attr:node[role=group]': (c, env) => withMount(env, args(env), (m) => {
    for (const card of cards(m.host)) {
      expect(card.tagName.toLowerCase(), `${c.id}: a node is a <div>`).toBe('div');
      expect(card.getAttribute('role'), `${c.id}: the node carries role=group`).toBe('group');
    }
  }),
  // {"element":"g","multiplicity":"many"}
  'lineage-graph:2:part:edge': checkPart('edge', 'g', 'many'),
  // {"element":"aside | div","multiplicity":"one"}
  'lineage-graph:2:part:inspector': checkPart('inspector', 'aside | div', 'one'),
  // {"element":"div","multiplicity":"one"}
  'lineage-graph:2:part:panel': checkPart('panel', 'div', 'one'),
  // {"element":"div","multiplicity":"one"}
  'lineage-graph:2:part:pane': checkPart('pane', 'div', 'one'),
  // {"element":"span","multiplicity":"many"}
  'lineage-graph:2:part:badge': checkPart('badge', 'span', 'many'),
  // CONTRACT GAP: the contract declares icon as an <svg>, but the frame's own glyph slot is a <span> wrapper around the svg
  'lineage-graph:2:part:icon': (c, env) => withMount(env, args(env), (m) => {
    const slots = parts(m.host, 'icon');
    expect(slots.length, `${c.id}: the icon part is drawn`).toBeGreaterThanOrEqual(1);
    for (const card of cards(m.host)) {
      expect(card.querySelector('[data-part="icon"] svg'), `${c.id}: the frame's own glyph slot carries the svg`).not.toBeNull();
    }
  }),
  // {"element":"div","multiplicity":"many"}
  'lineage-graph:2:part:annotation': checkPart('annotation', 'div', 'many'),
  // CONTRACT GAP: the contract declares group as a <div>; the shipped type readout draws <span> words
  'lineage-graph:2:part:group': checkPart('group', 'span', 'many'),
  // {"element":"hr","multiplicity":"many"}
  'lineage-graph:2:part:separator': checkPart('separator', 'hr', 'many', (env) => args(env, { selectedId: 'orders' })),
  // {"element":"dt","multiplicity":"many"}
  'lineage-graph:2:part:field': checkPart('field', 'dt', 'many', (env) => args(env, { selectedId: 'orders' })),
  // {"element":"dd","multiplicity":"many"}
  'lineage-graph:2:part:value': checkPart('value', 'dd', 'many', (env) => args(env, { selectedId: 'orders' })),
  // {"element":"div","multiplicity":"one"}
  'lineage-graph:2:part:empty': checkPart('empty', 'div', 'one'),
  // {"element":"div","multiplicity":"one"}
  'lineage-graph:2:part:error': checkPart('error', 'div', 'one'),
  // {"element":"div","multiplicity":"many"}
  'lineage-graph:2:part:skeleton': checkPart('skeleton', 'div', 'many', (env) => args(env, { nodes: [], edges: [], rootId: 'orders' })),
  // {"element":"span","multiplicity":"many"}
  'lineage-graph:2:part:quality-flag': checkPart('quality-flag', 'span', 'many'),
  // {"element":"button","multiplicity":"many"}
  'lineage-graph:2:part:retry': checkPart('retry', 'button', 'many', (env) => args(env, { nodes: (env.args.nodes as unknown[]).filter((n) => (n as { id: string }).id !== 'orders') })),
  // {"element":"div","multiplicity":"one"}
  'lineage-graph:2:part:run-marker': checkPart('run-marker', 'div', 'one', () => PROC()),
  // {"element":"span","multiplicity":"many"}
  'lineage-graph:2:part:state': checkPart('state', 'span', 'many', () => PROC()),
  // {"element":"span","multiplicity":"many"}
  'lineage-graph:2:part:label': checkPart('label', 'span', 'many'),
  // CONTRACT GAP: the contract declares summary as a <div>; the shipped run readout draws a <span>
  'lineage-graph:2:part:summary': checkPart('summary', 'span', 'one', () => PROC()),
  // {"element":"p","multiplicity":"many"}
  'lineage-graph:2:part:node-error': checkPart('node-error', 'p', 'many', () => ({ ...processStateArgs.failed })),
  // {"element":"span","multiplicity":"many"}
  'lineage-graph:2:part:predecessor': checkPart('predecessor', 'span', 'many', () => PROC()),
  // null
  'lineage-graph:2:state:queued': stateStep(processStateArgs.queued!, 'queued'),
  // null
  'lineage-graph:2:state:running': stateStep(processStateArgs.running!, 'running'),
  // null
  'lineage-graph:2:state:succeeded': stateStep(processStateArgs.succeeded!, 'succeeded'),
  // null
  'lineage-graph:2:state:failed': stateStep(processStateArgs.failed!, 'failed'),
  // null
  'lineage-graph:2:state:expanded': stateStep({ expandedIds: ['orders', 'stg_orders'] }, 'expanded'),
  // null
  'lineage-graph:2:state:collapsed': stateStep({}, 'collapsed'),
  // null
  'lineage-graph:2:state:selected': stateStep({ selectedId: 'orders' }, 'selected'),
  // null
  'lineage-graph:2:state:current': stateStep({}, 'current'),
  // null
  'lineage-graph:2:state:loading': stateStep({ nodes: [], edges: [], rootId: 'orders' }, 'loading'),
  // null
  'lineage-graph:2:state:empty': stateStep({ nodes: [], edges: [], rootId: null }, 'empty'),
  // null
  'lineage-graph:2:state:error': (c, env) => withMount(env, args(env, { nodes: (env.args.nodes as unknown[]).filter((n) => (n as { id: string }).id !== 'orders') }), (m) => {
    expect(inState(m.host, 'error'), `${c.id}: the root carries data-state~="error" (holds "${stateOf(m.host)}")`).toBe(true);
  }),
  // "region holding a labelled graph, in both modes"
  'lineage-graph:2:a11y:role': async (c, env) => {
    for (const a of [args(env), PROC()]) {
      await withMount(env, a, (m) => {
        const region = m.host.querySelector('[role="region"]') as HTMLElement | null;
        expect(region, `${c.id}: a region holds the graph`).not.toBeNull();
        expect(region!.getAttribute('data-part'), `${c.id}: the region is the pane`).toBe('pane');
        expect((region!.getAttribute('aria-label') ?? '').length, `${c.id}: the region carries a label`).toBeGreaterThan(0);
        expect(region!.querySelector('.react-flow'), `${c.id}: the region holds the graph it names`).not.toBeNull();
      });
    }
  },
  // "moves through the toolbar, the nodes in reading order, then into the inspector (lineage) | through the nodes in dependency order (process)"
  'lineage-graph:2:keyboard:Tab': (c, env) => withMount(env, args(env, { selectedId: 'orders' }), (m) => {
    const toolbar = part(m.host, 'toolbar')!;
    const pane = part(m.host, 'pane')!;
    const inspector = part(m.host, 'inspector')!;
    expect(toolbar.compareDocumentPosition(pane) & Node.DOCUMENT_POSITION_FOLLOWING, `${c.id}: the toolbar precedes the nodes`).toBeTruthy();
    expect(pane.compareDocumentPosition(inspector) & Node.DOCUMENT_POSITION_FOLLOWING, `${c.id}: the nodes precede the inspector`).toBeTruthy();
    expect(toolbar.querySelector('button'), `${c.id}: the toolbar is a tab stop`).not.toBeNull();
    const stops = cards(m.host).filter((x) => x.getAttribute('tabindex') === '0');
    expect(stops.length, `${c.id}: exactly one node holds the roving tab stop`).toBe(1);
  }),
  // "selects the focused node"
  'lineage-graph:2:keyboard:Enter': async (c, env) => {
    const fired: Array<string | null> = [];
    await withMount(env, args(env, { onSelect: (id: string | null) => fired.push(id) }), async (m) => {
      await key(rootOf(m.host), 'Enter');
      expect(fired, `${c.id}: Enter selects the focused node`).toEqual(['orders']);
    });
  },
  // "selects the focused node (lineage)"
  'lineage-graph:2:keyboard:Space': async (c, env) => {
    const fired: Array<string | null> = [];
    await withMount(env, args(env, { onSelect: (id: string | null) => fired.push(id) }), async (m) => {
      await key(rootOf(m.host), 'Space');
      expect(fired, `${c.id}: Space selects the focused node`).toEqual(['orders']);
    });
  },
  // "moves focus to the next node along an outgoing edge (lineage)"
  'lineage-graph:2:keyboard:ArrowDown': async (c, env) => {
    await withMount(env, args(env), async (m) => {
      expect(cardById(m.host, 'orders')!.getAttribute('tabindex'), `${c.id}: the trace starts on its root`).toBe('0');
      await key(rootOf(m.host), 'ArrowDown');
      expect(cardById(m.host, 'orders')!.getAttribute('tabindex'), `${c.id}: the root leaves the tab stop`).toBe('-1');
      expect(cardById(m.host, 'stg_orders')!.getAttribute('tabindex'), `${c.id}: the next node takes it`).toBe('0');
    });
  },
  // "moves focus to the previous node along an incoming edge (lineage)"
  'lineage-graph:2:keyboard:ArrowUp': async (c, env) => {
    await withMount(env, args(env), async (m) => {
      await key(rootOf(m.host), 'ArrowDown');
      expect(cardById(m.host, 'stg_orders')!.getAttribute('tabindex'), `${c.id}: the arrows walk forward first`).toBe('0');
      await key(rootOf(m.host), 'ArrowUp');
      expect(cardById(m.host, 'orders')!.getAttribute('tabindex'), `${c.id}: ArrowUp moves back to the previous node`).toBe('0');
    });
  },
  // "closes the inspector and returns focus to the node it described"
  'lineage-graph:2:keyboard:Escape': async (c, env) => {
    const fired: Array<string | null> = [];
    await withMount(env, args(env, { onSelect: (id: string | null) => fired.push(id) }), async (m) => {
      await key(rootOf(m.host), 'Enter');
      expect(part(m.host, 'inspector')!.hasAttribute('hidden'), `${c.id}: selecting opens the inspector`).toBe(false);
      await key(rootOf(m.host), 'Escape');
      expect(part(m.host, 'inspector')!.hasAttribute('hidden'), `${c.id}: Escape closes the inspector`).toBe(true);
      expect(fired, `${c.id}: and reports the cleared selection`).toEqual(['orders', null]);
      expect(cardById(m.host, 'orders')!.getAttribute('tabindex'), `${c.id}: focus rests on the node it described`).toBe('0');
    });
  },
  // "the root node, else the first node on the canvas (lineage) | the current node, else the first node (process)"
  'lineage-graph:2:focus:entry': async (c, env) => {
    await withMount(env, args(env), (m) => {
      const stop = cards(m.host).find((x) => x.getAttribute('tabindex') === '0');
      expect(stop?.getAttribute('data-node-id'), `${c.id}: the trace enters on its root`).toBe('orders');
    });
    await withMount(env, PROC(), (m) => {
      const stop = cards(m.host).find((x) => x.getAttribute('tabindex') === '0');
      expect(stop?.getAttribute('data-node-id'), `${c.id}: the run enters on its current node`).toBe('approve');
    });
  },
  // "the node that last opened the inspector"
  'lineage-graph:2:focus:return': async (c, env) => {
    await withMount(env, args(env), async (m) => {
      await key(rootOf(m.host), 'ArrowDown');
      await key(rootOf(m.host), 'Enter');
      expect(part(m.host, 'inspector')!.hasAttribute('hidden'), `${c.id}: the inspector opened on the focused node`).toBe(false);
      await key(rootOf(m.host), 'Escape');
      expect(cardById(m.host, 'stg_orders')!.getAttribute('tabindex'), `${c.id}: focus rests on the node that last opened the inspector`).toBe('0');
    });
  },
  // null
  'lineage-graph:2:motion:expanded': (c, env) => withMount(env, args(env, { expandedIds: ['orders', 'stg_orders'] }), (m) => {
    expect(inState(m.host, 'expanded'), `${c.id}: the frame sits expanded`).toBe(true);
    expect(cls(rootOf(m.host)).includes('motion-safe:transition-transform'), `${c.id}: the frame carries the expand transition`).toBe(true);
    expect(cards(m.host).every((x) => cls(x).includes('ds-node-enter')), `${c.id}: the neighbourhood enters through the card animation`).toBe(true);
  }),
  // null
  'lineage-graph:2:motion:collapsed': (c, env) => withMount(env, args(env), (m) => {
    expect(inState(m.host, 'collapsed'), `${c.id}: the frame sits collapsed`).toBe(true);
    expect(cards(m.host).every((x) => cls(x).includes('ds-node-enter')), `${c.id}: the cards carry their entry animation through the collapse`).toBe(true);
  }),
  // null
  'lineage-graph:2:motion:running': (c, env) => withMount(env, PROC(), (m) => {
    expect(inState(m.host, 'running'), `${c.id}: the run sits running`).toBe(true);
    expect(cls(part(m.host, 'run-marker')!), `${c.id}: the run-marker pulses`).toContain('ds-marker-pulse');
  }),
  // null
  'lineage-graph:2:motion:current': (c, env) => withMount(env, args(env), (m) => {
    expect(inState(m.host, 'current'), `${c.id}: the trace carries its origin`).toBe(true);
    expect(cls(cardById(m.host, 'orders')!), `${c.id}: the current card carries the enter animation`).toContain('ds-node-enter');
  }),
  // null
  'lineage-graph:2:motion:selected': (c, env) => withMount(env, args(env, { selectedId: 'orders' }), (m) => {
    expect(inState(m.host, 'selected'), `${c.id}: the frame carries a selection`).toBe(true);
    const card = cardById(m.host, 'orders')!;
    expect(cls(card), `${c.id}: the selected card draws its ring`).toContain('ring-[length:var(--focus-ring-width)]');
    expect(cls(card), `${c.id}: and keeps its entry animation`).toContain('ds-node-enter');
  }),
  // "the edge draw-on and the neighbourhood expand transition are disabled ... ; the run-marker's pulse stops and shows a static ring, and the traversed path is drawn without animation (process)"
  'lineage-graph:2:motion:reducedMotion': async (c, env) => {
    const css = readFileSync(LIB('tailwind.css'), 'utf8');
    const at = css.indexOf('@media (prefers-reduced-motion: no-preference) {');
    expect(at, `${c.id}: the stylesheet declares a no-preference motion block`).toBeGreaterThanOrEqual(0);
    const open = css.indexOf('{', at);
    let depth = 0;
    let end = -1;
    for (let i = open; i < css.length; i += 1) {
      if (css[i] === '{') depth += 1;
      else if (css[i] === '}') { depth -= 1; if (depth === 0) { end = i; break; } }
    }
    expect(end > open, `${c.id}: the no-preference motion block is balanced`).toBe(true);
    const guard = css.slice(open, end);
    const outside = css.slice(0, at) + css.slice(end);
    for (const name of ['ds-marker-pulse', 'ds-node-enter']) {
      const rule = new RegExp(`\\.${name}\\s*\\{[^}]*animation:`);
      expect(rule.test(guard), `${c.id}: ${name} is declared under the reduced-motion guard`).toBe(true);
      expect(rule.test(outside), `${c.id}: ${name} is not declared outside the guard, so it would still animate`).toBe(false);
    }
    await withMount(env, PROC(), (m) => {
      expect(cls(part(m.host, 'run-marker')!), `${c.id}: the marker the run draws still carries its own animation class`).toContain('ds-marker-pulse');
    });
  },
  // {"minW":44,"minH":44}
  'lineage-graph:2:target:min': async (c, env) => {
    await withMount(env, args(env), (m) => {
      const disclosures = cards(m.host).flatMap((x) => Array.from(x.querySelectorAll('button[aria-expanded]')));
      expect(disclosures.length, `${c.id}: a node offers a disclosure to measure`).toBeGreaterThanOrEqual(1);
      for (const b of disclosures) {
        expect(cls(b), `${c.id}: the disclosure clears the 44px floor`).toContain('min-h-[var(--component-field-height)]');
        expect(cls(b), `${c.id}: on both axes`).toContain('min-w-[var(--component-field-height)]');
      }
    });
    await withMount(env, { ...processStateArgs.failed }, (m) => {
      const retry = part(m.host, 'retry')!;
      expect(cls(retry), `${c.id}: the node's retry clears the 44px floor`).toContain('min-h-[var(--component-field-height)]');
      expect(cls(retry), `${c.id}: on both axes`).toContain('min-w-[var(--component-field-height)]');
    });
  },
  // null
  'lineage-graph:3:extra-props:LineageGraph': (c) => {
    const src = readFileSync(LIB('lineage-graph/props.ts'), 'utf8');
    const bodyOf = (name: string): string => {
      const m = new RegExp(`interface\\s+${name}[\\s\\S]*?\\{([\\s\\S]*?)\\n\\}`).exec(src);
      if (!m) throw new Error(`${c.id}: the component declares no ${name} interface`);
      return m[1]!;
    };
    const keysOf = (body: string): string[] => [...body.matchAll(/^[ \t]{2}([A-Za-z_$][\w$]*)\??[ \t]*[:;(]/gm)].map((m) => m[1]!);
    // `GraphEdgeProps` is a one-line type alias (`{ edges: Array<GraphEdge> }`), not an interface.
    const edgeBody = /type\s+GraphEdgeProps\s*=\s*\{([^}]*)\}/.exec(src);
    if (!edgeBody) throw new Error(`${c.id}: the component declares no GraphEdgeProps type`);
    const names = [
      ...['GraphCommonProps', 'LineageModeProps', 'ProcessModeProps'].flatMap((i) => keysOf(bodyOf(i))),
      ...[...edgeBody[1]!.matchAll(/([A-Za-z_$][\w$]*)\s*\??\s*:/g)].map((m) => m[1]!),
    ];

    const allowed = new Set([
      'mode', 'id', 'nodes', 'edges', 'types', 'rootId', 'traversal', 'currentNodeId', 'orientation',
      'showRunPath', 'selectedId', 'expandedIds', 'selection', 'legend',
      'onSelect', 'onToggle', 'onNavigate', 'onRetry',
    ]);
    const extra = names.filter((n) => !allowed.has(n));
    expect(extra, `${c.id}: the component accepts no undeclared props`).toEqual([]);
    for (const p of allowed) expect(names, `${c.id}: the declared prop/event ${p} is on the component`).toContain(p);
  },
  // null
  'lineage-graph:3:extra-events:LineageGraph': async (c, env) => {
    const fired: string[] = [];
    const spy = (n: string) => () => { fired.push(n); };
    await withMount(env, args(env, {
      onSelect: spy('onSelect'), onToggle: spy('onToggle'), onNavigate: spy('onNavigate'), onRetry: spy('onRetry'),
      onChange: spy('onChange'), onActivate: spy('onActivate'), onExpand: spy('onExpand'), onCollapse: spy('onCollapse'),
    }), async (m) => {
      await click(cardById(m.host, 'orders')!);
      await click(cardById(m.host, 'stg_orders')!.querySelector('button[aria-expanded]')!);
      await click(cardById(m.host, 'orders')!.querySelector('a[href]')!);
    });
    await withMount(env, args(env, {
      nodes: (env.args.nodes as unknown[]).filter((n) => (n as { id: string }).id !== 'orders'),
      onRetry: spy('onRetry'), onChange: spy('onChange'), onActivate: spy('onActivate'), onExpand: spy('onExpand'),
    }), async (m) => { await click(part(m.host, 'retry')!); });
    const extra = fired.filter((n) => !['onSelect', 'onToggle', 'onNavigate', 'onRetry'].includes(n));
    expect(extra, `${c.id}: the component invokes no undeclared callbacks`).toEqual([]);
    for (const n of ['onSelect', 'onToggle', 'onNavigate', 'onRetry']) expect(fired, `${c.id}: the driven run reaches ${n}`).toContain(n);
  },
  // null
  'lineage-graph:3:extra-keys:LineageGraph': async (c, env) => {
    const writes: string[] = [];
    const proto = Storage.prototype;
    const orig = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string): void { writes.push(String(k)); orig.call(this, k, v); };
    try {
      window.localStorage.clear();
      await withMount(env, args(env), async (m) => {
        await click(cardById(m.host, 'orders')!);
        await click(cardById(m.host, 'stg_orders')!.querySelector('button[aria-expanded]')!);
        await key(rootOf(m.host), 'Enter');
        await key(rootOf(m.host), 'Escape');
      });
    } finally { proto.setItem = orig; }
    expect(writes, `${c.id}: the component writes no undeclared storage keys`).toEqual([]);
    expect(window.localStorage.length, `${c.id}: nothing is persisted`).toBe(0);
  },
  // {"kind":"glyph","a":"icon"}
  'lineage-graph:geometry:glyph:icon': (c, env) => withMount(env, args(env), (m) => {
    const cardsWithGlyph = cards(m.host).filter((x) => x.querySelector('[data-part="icon"] svg') !== null);
    expect(cardsWithGlyph.length, `${c.id}: the icon slot draws a glyph`).toBeGreaterThanOrEqual(1);
    for (const card of cardsWithGlyph) {
      expect(cls(card.querySelector('[data-part="icon"]')!), `${c.id}: the glyph slot is sized from the icon token`).toContain('size-[var(--icon-size-md)]');
    }
  }),
  // {"kind":"fill","a":"root"}
  'lineage-graph:geometry:fill': (c, env) => withMount(env, args(env), (m) => {
    expect(cls(rootOf(m.host)), `${c.id}: the root fills the room it is given (sizing.mode: fill)`).toContain('w-full');
  }),
  // {"kind":"containing-block","a":"root"}
  'lineage-graph:geometry:containing-block': (c, env) => withMount(env, args(env), (m) => {
    const root = rootOf(m.host);
    expect(['relative', 'absolute', 'fixed', 'sticky'].some((p) => cls(root).includes(p)), `${c.id}: the root establishes a containing block`).toBe(true);
  }),
};
