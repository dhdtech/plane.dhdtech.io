// Steps for org-chart: one per prose fact. Each step asserts the fact its own case states, against the frame
// the shipped component renders under jsdom.
//
// The tree is drawn only once the canvas has a measurable box (OrgChart.tsx:142 -- the chart holds a `loading`
// state, and `blank` is true, until the canvas reports a positive size), and the narrow/wide frame is picked
// off the root's own measured width (useWidth). jsdom computes neither (clientWidth/clientHeight and
// getBoundingClientRect are all 0). A step that needs the tree drawn therefore declares the box the frame is
// measured against -- the same kind of gap setup.ts fills for matchMedia/ResizeObserver -- and removes it
// again. No component behaviour is faked, only the layout jsdom does not compute.
import { act } from 'react';
import { readFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { type Env, type Step } from '../runtime';
import { stateArgs } from '../../org-chart/OrgChart.fixtures';

// --- the jsdom layout gap ---------------------------------------------------------------------------
const WIDE = 1200; const NARROW = 400; const CANVAS_W = 800; const CANVAS_H = 600; const NODE_H = 72;
type Saved = [object, string, PropertyDescriptor | undefined];
let saved: Saved[] = [];
const installLayout = (rootWidth: number): void => {
  saved = [];
  const def = (target: object, key: string, get: () => unknown): void => {
    saved.push([target, key, Object.getOwnPropertyDescriptor(target, key)]);
    Object.defineProperty(target, key, { configurable: true, get });
  };
  def(HTMLElement.prototype, 'clientWidth', () => CANVAS_W);
  def(HTMLElement.prototype, 'clientHeight', () => CANVAS_H);
  def(HTMLElement.prototype, 'offsetHeight', () => NODE_H);
  // A method, not a getter: the component CALLS it.
  saved.push([Element.prototype, 'getBoundingClientRect', Object.getOwnPropertyDescriptor(Element.prototype, 'getBoundingClientRect')]);
  Object.defineProperty(Element.prototype, 'getBoundingClientRect', {
    configurable: true, writable: true,
    value: () => ({ x: 0, y: 0, top: 0, left: 0, right: rootWidth, bottom: CANVAS_H, width: rootWidth, height: CANVAS_H, toJSON: () => ({}) } as unknown as DOMRect),
  });
};
const removeLayout = (): void => {
  for (const [target, key, desc] of saved) {
    if (desc) Object.defineProperty(target, key, desc);
    else delete (target as Record<string, unknown>)[key];
  }
  saved = [];
};

/** The fixture's default frame, with overrides layered on top. */
const base = (over: Record<string, unknown> = {}): Record<string, unknown> => ({ ...stateArgs.default, ...over });

/** Mount with `args`, run `check`, always unmount; installs the measured box first unless `box:false`. */
const withChart = async (
  env: Env, args: Record<string, unknown>, check: (host: HTMLElement) => void | Promise<void>,
  opts: { rootWidth?: number; box?: boolean } = {},
): Promise<void> => {
  const box = opts.box ?? true;
  if (box) installLayout(opts.rootWidth ?? WIDE);
  try {
    const m = await env.mount(args);
    try { await check(m.host); } finally { await m.unmount(); }
  } finally { if (box) removeLayout(); }
};

// --- DOM reads --------------------------------------------------------------------------------------
const q = (scope: ParentNode, sel: string): HTMLElement[] => Array.from(scope.querySelectorAll(sel)) as HTMLElement[];
const one = (scope: ParentNode, sel: string): HTMLElement => {
  const el = scope.querySelector(sel);
  if (el === null) throw new Error(`no ${sel} in the frame`);
  return el as HTMLElement;
};
const rootOf = (host: HTMLElement): HTMLElement => one(host, '[data-part="root"]');
const nodesOf = (host: HTMLElement): HTMLElement[] => q(host, '[data-part="org-node"]');
const nodeById = (host: HTMLElement, id: string): HTMLElement => one(host, `[data-part="org-node"][data-node="${id}"]`);
const inNodes = (host: HTMLElement, part: string): HTMLElement[] => nodesOf(host).flatMap((n) => q(n, `[data-part="${part}"]`));
const tokens = (el: Element | null): string[] => (el?.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
const rootTokens = (host: HTMLElement): string[] => tokens(rootOf(host));
// `class` read off the attribute, not `el.className`: an SVG element's className is an SVGAnimatedString.
const cls = (el: Element): string[] => (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
const firstIn = (host: HTMLElement, part: string): HTMLElement => {
  const els = inNodes(host, part);
  if (!els.length) throw new Error(`no ${part} part inside an org-node`);
  return els[0];
};
const focusId = (host: HTMLElement): string | null => nodesOf(host).find((n) => n.getAttribute('tabindex') === '0')?.getAttribute('data-node') ?? null;
const order = (host: HTMLElement): (string | null)[] => nodesOf(host).map((n) => n.getAttribute('data-node'));

const click = async (el: Element): Promise<void> => { await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }); };
const press = async (el: Element, k: string): Promise<void> => { await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); }); };

// --- source-level surface: extra-props / extra-events / extra-keys are declarations, not render output, so
// they are read off the component source and weighed against the contract entry -- never off the DOM.
type ContractEntry = {
  id: string; export: string; fileRel: string;
  props: Array<{ name: string }>; events: Array<{ name: string }>; keys: Array<{ template: string }>;
};
let CONTRACT: { components: Array<ContractEntry> } | null = null;
const readFromRoot = (rel: string): string => {
  const p = isAbsolute(rel) ? rel : join(process.cwd(), rel);
  return readFileSync(p, 'utf8');
};
const contractEntry = (id: string): ContractEntry => {
  CONTRACT ??= JSON.parse(readFromRoot('contract.json')) as { components: Array<ContractEntry> };
  const entry = CONTRACT.components.find((c) => c.id === id);
  if (!entry) throw new Error(`contract.json has no component ${id}`);
  return entry;
};
/** The `<Export>Props` interface's OWN members -- the props it declares itself, never `HTMLAttributes`. */
const ownProps = (src: string, name: string): string[] => {
  const body = new RegExp(`interface\\s+${name}[\\s\\S]*?\\{([\\s\\S]*?)\\n\\}`).exec(src)?.[1];
  if (body === undefined) throw new Error(`the component declares no interface ${name}`);
  return [...body.matchAll(/^\s*([A-Za-z_$][\w$]*)\s*\??\s*:/gm)].map((m) => m[1]);
};

export const steps: Record<string, Step> = {
  // {"when":"two instances share id","observe":"each keeps its own control state; nothing is persisted under the id any more"}
  'org-chart:2:prop:id': async (_c, env) => {
    localStorage.clear();
    installLayout(WIDE);
    const a = await env.mount(base());
    const b = await env.mount(base());
    try {
      await press(rootOf(a.host), 'ArrowDown');
      if (focusId(a.host) !== 'cto') throw new Error(`the first chart's focus did not move: ${String(focusId(a.host))}`);
      if (focusId(b.host) !== 'ceo') throw new Error(`a second chart sharing the id did not keep its own focus: ${String(focusId(b.host))}`);
      const stored = Object.keys(localStorage).filter((k) => k.includes('org'));
      if (stored.length) throw new Error(`the chart persisted under its id: ${stored.join(', ')}`);
    } finally {
      await a.unmount(); await b.unmount(); removeLayout(); localStorage.clear();
    }
  },

  // {"when":"nodes is empty","observe":"the body renders the §19 empty state in place of the chart"}
  'org-chart:2:prop:nodes': (c, env) =>
    withChart(env, base({ nodes: [] }), (host) => {
      const empty = one(host, '[data-part="empty"]');
      if (empty.hidden) throw new Error('the empty part is hidden while nodes is empty');
      if (empty.tagName !== 'DIV') throw new Error(`the empty part is ${empty.tagName}, not DIV`);
      if (!(empty.textContent ?? '').includes('No people')) throw new Error(`the empty state does not carry the §19 message: "${empty.textContent ?? ''}"`);
      if (nodesOf(host).length !== 0) throw new Error('the chart is still drawn behind the empty state');
      if (!rootTokens(host).includes('empty')) throw new Error('the empty state is not carried on the root');
    }),

  // {"when":"a node's or an edge's type is absent from the map","observe":"the component prints the raw type key where it would print a label and draws no glyph, never a word of its own"}
  'org-chart:2:prop:types': (c, env) =>
    withChart(env, base({ nodes: [{ id: 'ghost', name: 'Ghost', title: 'Nowhere', type: 'ghost', parentId: null, avatar: null, headcount: null, children: [] }] }), (host) => {
      const badge = one(nodeById(host, 'ghost'), '[data-part="badge"]');
      if ((badge.textContent ?? '').trim() !== 'ghost') throw new Error(`the badge prints "${(badge.textContent ?? '').trim()}", not the raw type key "ghost"`);
      if (badge.querySelector('svg')) throw new Error('a type absent from the map drew a glyph');
    }),

  // {"when":"selectedId is set","observe":"that org-node carries the selected state, the inspector renders the host's selection rows, and no other node does"}
  'org-chart:2:prop:selectedId': (c, env) =>
    withChart(env, stateArgs.selected, (host) => {
      const marked = nodesOf(host).filter((n) => tokens(n).includes('selected'));
      if (marked.length !== 1) throw new Error(`${marked.length} org-nodes carry the selected state, expected exactly one`);
      if (marked[0].getAttribute('data-node') !== 'cto') throw new Error(`the selected node is ${String(marked[0].getAttribute('data-node'))}, not cto`);
      if (one(host, '[data-part="inspector"]').hidden) throw new Error('the inspector is closed on the selected node');
      const fields = q(host, '[data-part="field"]').map((f) => f.textContent);
      const values = q(host, '[data-part="value"]').map((f) => f.textContent);
      if (fields.join('|') !== 'Reports|Based in' || values.join('|') !== '41|Lisbon') {
        throw new Error(`the inspector renders ${JSON.stringify(fields)} / ${JSON.stringify(values)}, not the host's selection rows`);
      }
    }),

  // {"when":"expandedIds is set","observe":"the chart renders exactly that set and a press is reported through onToggle; absent, the expanded set is internal and starts at the root expanded one level"}
  'org-chart:2:prop:expandedIds': async (c, env) => {
    let toggled: unknown = null;
    await withChart(env, { ...stateArgs.expanded, onToggle: (p: unknown) => { toggled = p; } }, async (host) => {
      const before = order(host);
      if (before.join('|') !== 'ceo|cto|eng|data|cfo') throw new Error(`the controlled set renders ${JSON.stringify(before)}, not exactly ['ceo','cto'] opened`);
      await click(one(nodeById(host, 'cto'), '[data-part="toggle"]'));
      if (order(host).join('|') !== before.join('|')) throw new Error('a controlled press moved the rendered set');
      if (JSON.stringify(toggled) !== JSON.stringify({ id: 'cto', expanded: false })) throw new Error(`the press reported ${JSON.stringify(toggled)}`);
    });
    // Absent: the chart owns the set, seeded at the root expanded one level.
    await withChart(env, base(), (host) => {
      const seeded = order(host);
      if (seeded.join('|') !== 'ceo|cto|cfo') throw new Error(`the internal set renders ${JSON.stringify(seeded)}, not the root expanded one level (['ceo'])`);
    });
  },

  // {"when":"direction=horizontal on a wide frame","observe":"each level lays out along the inline axis and the edges leave the parent's trailing edge; the narrow frame always renders vertical"}
  'org-chart:2:prop:direction': async (c, env) => {
    await withChart(env, base({ direction: 'horizontal' }), (host) => {
      if (rootOf(host).getAttribute('data-direction') !== 'horizontal') throw new Error(`the wide frame declares ${String(rootOf(host).getAttribute('data-direction'))}, not horizontal`);
    });
    await withChart(env, base({ direction: 'horizontal' }), (host) => {
      if (rootOf(host).getAttribute('data-direction') !== 'vertical') throw new Error('the narrow frame did not fall back to vertical');
    }, { rootWidth: NARROW });
  },

  // {"when":"summary is set","observe":"the chart's accessible description carries that text as the non-visual statement of the reporting lines"}
  'org-chart:2:prop:summary': (c, env) =>
    withChart(env, base({ summary: 'Reporting lines, one team' }), (host) => {
      const root = rootOf(host);
      if (root.getAttribute('aria-description') !== 'Reporting lines, one team') throw new Error(`aria-description is ${String(root.getAttribute('aria-description'))}`);
      if (root.getAttribute('aria-label') !== 'Reporting lines, one team') throw new Error(`the tree's name is ${String(root.getAttribute('aria-label'))}, not the summary`);
    }),

  // {"when":"selection is set","observe":"the inspector renders exactly those rows, label and value, and no field name of its own"}
  'org-chart:2:prop:selection': (c, env) =>
    withChart(env, base({ selectedId: 'cto', selection: [{ label: 'Team', value: 'Platform' }, { label: 'Seats', value: '12' }] }), (host) => {
      const fields = q(host, '[data-part="field"]').map((f) => f.textContent);
      const values = q(host, '[data-part="value"]').map((f) => f.textContent);
      if (fields.join('|') !== 'Team|Seats') throw new Error(`the inspector's field words are ${JSON.stringify(fields)}, not the host's labels`);
      if (values.join('|') !== 'Platform|12') throw new Error(`the inspector's values are ${JSON.stringify(values)}, not the host's values`);
      for (const f of q(host, '[data-part="field"]')) if (f.tagName !== 'DT') throw new Error(`a field is ${f.tagName}, not DT`);
      for (const v of q(host, '[data-part="value"]')) if (v.tagName !== 'DD') throw new Error(`a value is ${v.tagName}, not DD`);
    }),

  // {"when":"force_locale='pt-BR'","observe":"headcount and any numeric labels use the pt-BR number format"}
  'org-chart:2:prop:force_locale': async (c, env) => {
    localStorage.clear();
    const one_person = [{ id: 'ceo', name: 'Boss', title: 'Chief', type: 'unit', parentId: null, avatar: null, headcount: 1234, children: [] }];
    await withChart(env, base({ force_locale: 'pt-BR', nodes: one_person }), (host) => {
      const word = firstIn(host, 'indicator').textContent ?? '';
      if (!word.includes('1.234')) throw new Error(`the pt-BR headcount reads "${word}", not grouped with the pt-BR separator (1.234)`);
      if (word.includes('1234')) throw new Error(`the pt-BR headcount is ungrouped: "${word}"`);
    });
    await withChart(env, base({ nodes: one_person }), (host) => {
      const word = firstIn(host, 'indicator').textContent ?? '';
      if (word.includes('1.234')) throw new Error(`a frame with no force_locale used the pt-BR grouping: "${word}"`);
    });
    localStorage.clear();
  },

  // {"via":"select","on":"org-node"}
  'org-chart:2:event:onSelect': async (c, env) => {
    let selected: string | null = null;
    await withChart(env, base({ onSelect: (id: string) => { selected = id; } }), async (host) => {
      await click(nodeById(host, 'cto'));
      if (selected !== 'cto') throw new Error(`selecting a node reported ${String(selected)}, not the node's id`);
    });
  },

  // {"via":"toggle","on":"toggle"}
  'org-chart:2:event:onToggle': async (c, env) => {
    let payload: unknown = null;
    await withChart(env, base({ onToggle: (p: unknown) => { payload = p; } }), async (host) => {
      await click(one(nodeById(host, 'ceo'), '[data-part="toggle"]'));
      if (JSON.stringify(payload) !== JSON.stringify({ id: 'ceo', expanded: false })) throw new Error(`the toggle reported ${JSON.stringify(payload)}`);
    });
  },

  // {"via":"activate","on":"retry"}
  'org-chart:2:event:onRetry': async (c, env) => {
    let called = 0;
    await withChart(env, { ...stateArgs.error, onRetry: () => { called += 1; } }, async (host) => {
      await click(one(host, '[data-part="retry"]'));
      if (called !== 1) throw new Error(`activating retry called onRetry ${called} times`);
    });
  },

  // {"element":"div[role=treeitem]","multiplicity":"many"}
  'org-chart:2:part:org-node': (c, env) =>
    withChart(env, base(), (host) => {
      const nodes = nodesOf(host);
      if (nodes.length < 1) throw new Error('no org-node part rendered');
      for (const n of nodes) {
        if (n.tagName !== 'DIV') throw new Error(`an org-node is ${n.tagName}, not DIV`);
        if (n.getAttribute('role') !== 'treeitem') throw new Error(`an org-node carries role=${String(n.getAttribute('role'))}, not treeitem`);
      }
    }),

  // {"part":"org-node","element":"div[role=treeitem]","attr":"role=treeitem"}
  'org-chart:2:attr:org-node[role=treeitem]': (c, env) =>
    withChart(env, base(), (host) => {
      for (const n of nodesOf(host)) {
        if (n.tagName !== 'DIV' || n.getAttribute('role') !== 'treeitem') throw new Error(`an org-node is ${n.tagName}[role=${String(n.getAttribute('role'))}]`);
      }
    }),

  // {"element":"button[aria-expanded]","multiplicity":"many"}
  'org-chart:2:part:toggle': (c, env) =>
    withChart(env, base(), (host) => {
      const toggles = inNodes(host, 'toggle');
      if (toggles.length < 1) throw new Error('no toggle part rendered for a parent node');
      for (const t of toggles) {
        if (t.tagName !== 'BUTTON') throw new Error(`a toggle is ${t.tagName}, not BUTTON`);
        if (t.getAttribute('aria-expanded') === null) throw new Error('a toggle carries no aria-expanded');
      }
    }),

  // {"element":"svg","multiplicity":"many"}
  'org-chart:2:part:edge': (c, env) =>
    withChart(env, base(), (host) => {
      const edges = q(host, '[data-part="edge"]');
      if (edges.length < 1) throw new Error('no edge part rendered for the visible children');
      for (const e of edges) if (e.tagName.toLowerCase() !== 'svg') throw new Error(`an edge is ${e.tagName.toLowerCase()}, not svg`);
    }),

  // {"element":"span","multiplicity":"many"}
  'org-chart:2:part:label': (c, env) =>
    withChart(env, base(), (host) => {
      const labels = inNodes(host, 'label');
      if (labels.length < 1) throw new Error('no label part rendered');
      for (const l of labels) if (l.tagName !== 'SPAN') throw new Error(`a label is ${l.tagName}, not SPAN`);
    }),

  // {"element":"span","multiplicity":"many"}
  'org-chart:2:part:badge': (c, env) =>
    withChart(env, base(), (host) => {
      const badges = inNodes(host, 'badge');
      if (badges.length < 1) throw new Error('no badge part rendered');
      for (const b of badges) if (b.tagName !== 'SPAN') throw new Error(`a badge is ${b.tagName}, not SPAN`);
    }),

  // {"element":"div","multiplicity":"one"}
  'org-chart:2:part:inspector': (c, env) =>
    withChart(env, base(), (host) => {
      const els = q(host, '[data-part="inspector"]');
      if (els.length !== 1) throw new Error(`${els.length} inspector parts, expected exactly one`);
      if (els[0].tagName !== 'DIV') throw new Error(`the inspector is ${els[0].tagName}, not DIV`);
    }),

  // {"element":"dt","multiplicity":"many"}
  'org-chart:2:part:field': (c, env) =>
    withChart(env, stateArgs.selected, (host) => {
      const fields = q(host, '[data-part="field"]');
      if (fields.length < 1) throw new Error('no field part rendered while a selection is set');
      for (const f of fields) if (f.tagName !== 'DT') throw new Error(`a field is ${f.tagName}, not DT`);
    }),

  // {"element":"dd","multiplicity":"many"}
  'org-chart:2:part:value': (c, env) =>
    withChart(env, stateArgs.selected, (host) => {
      const values = q(host, '[data-part="value"]');
      if (values.length < 1) throw new Error('no value part rendered while a selection is set');
      for (const v of values) if (v.tagName !== 'DD') throw new Error(`a value is ${v.tagName}, not DD`);
    }),

  // {"element":"div","multiplicity":"one"}
  'org-chart:2:part:toolbar': (c, env) =>
    withChart(env, base(), (host) => {
      // The declared part is ONE div; the three controls inside it also carry the hook (OrgChart.tsx:83, the
      // TOOLBAR_PART that keeps a Button from defaulting to `root`), so the div is the part this counts.
      const bars = q(host, '[data-part="toolbar"]').filter((e) => e.tagName === 'DIV');
      if (bars.length !== 1) throw new Error(`${bars.length} toolbar divs, expected exactly one`);
    }),

  // {"element":"span","multiplicity":"many"}
  'org-chart:2:part:indicator': (c, env) =>
    withChart(env, base(), (host) => {
      const indicators = inNodes(host, 'indicator');
      if (indicators.length < 1) throw new Error('no indicator part rendered for a node with reports');
      for (const i of indicators) if (i.tagName !== 'SPAN') throw new Error(`an indicator is ${i.tagName}, not SPAN`);
    }),

  // {"element":"div","multiplicity":"one"}
  'org-chart:2:part:empty': (c, env) =>
    withChart(env, base({ nodes: [] }), (host) => {
      const els = q(host, '[data-part="empty"]');
      if (els.length !== 1) throw new Error(`${els.length} empty parts, expected exactly one`);
      if (els[0].tagName !== 'DIV') throw new Error(`the empty part is ${els[0].tagName}, not DIV`);
    }),

  // {"element":"button","multiplicity":"one"}
  'org-chart:2:part:retry': (c, env) =>
    withChart(env, { ...stateArgs.error }, (host) => {
      const els = q(host, '[data-part="retry"]');
      if (els.length !== 1) throw new Error(`${els.length} retry parts, expected exactly one`);
      if (els[0].tagName !== 'BUTTON') throw new Error(`the retry part is ${els[0].tagName}, not BUTTON`);
    }),

  // null
  'org-chart:2:state:selected': (c, env) =>
    withChart(env, stateArgs.selected, (host) => {
      if (!rootTokens(host).includes('selected')) throw new Error('the root does not carry the selected state while selectedId names a node');
      if (!tokens(nodeById(host, 'cto')).includes('selected')) throw new Error('the selected node carries no selected state of its own');
    }),

  // null
  'org-chart:2:state:expanded': (c, env) =>
    withChart(env, base(), (host) => {
      if (!rootTokens(host).includes('expanded')) throw new Error('the root does not carry the expanded state while a parent is open');
      if (!tokens(nodeById(host, 'ceo')).includes('expanded')) throw new Error('the open parent carries no expanded state of its own');
    }),

  // null
  'org-chart:2:state:collapsed': (c, env) =>
    withChart(env, base(), (host) => {
      if (!rootTokens(host).includes('collapsed')) throw new Error('the root does not carry the collapsed state while a parent is closed');
      if (!tokens(nodeById(host, 'cto')).includes('collapsed')) throw new Error('the closed parent carries no collapsed state of its own');
    }),

  // null
  'org-chart:2:state:loading': (c, env) =>
    // The chart cannot lay out until it has a box, and the frame that never gets one IS the loading frame.
    withChart(env, base(), (host) => {
      if (!rootTokens(host).includes('loading')) throw new Error('a frame with no measurable box does not carry the loading state');
      if (rootOf(host).getAttribute('aria-busy') !== 'true') throw new Error('the loading frame does not announce itself busy');
      if (nodesOf(host).length !== 0) throw new Error('a half-built chart is drawn while loading');
    }, { box: false }),

  // null
  'org-chart:2:state:empty': (c, env) =>
    withChart(env, base({ nodes: [] }), (host) => {
      if (!rootTokens(host).includes('empty')) throw new Error('the root does not carry the empty state while nodes is empty');
    }),

  // null
  'org-chart:2:state:error': (c, env) =>
    withChart(env, { ...stateArgs.error }, (host) => {
      if (!rootTokens(host).includes('error')) throw new Error('the root does not carry the error state for a graph that cannot be laid out');
    }),

  // "tree with treeitem children"
  'org-chart:2:a11y:role': (c, env) =>
    withChart(env, base(), (host) => {
      const root = rootOf(host);
      if (root.getAttribute('role') !== 'tree') throw new Error(`the root carries role=${String(root.getAttribute('role'))}, not tree`);
      const nodes = nodesOf(host);
      if (nodes.length < 2) throw new Error('too few treeitem children to read the tree');
      for (const n of nodes) if (n.getAttribute('role') !== 'treeitem') throw new Error('a child of the tree is not a treeitem');
    }),

  // "moves to the next visible org-node"
  'org-chart:2:keyboard:ArrowDown': (c, env) =>
    withChart(env, base(), async (host) => {
      if (focusId(host) !== 'ceo') throw new Error(`entry focus is ${String(focusId(host))}, not the first node`);
      await press(rootOf(host), 'ArrowDown');
      if (focusId(host) !== 'cto') throw new Error(`ArrowDown moved focus to ${String(focusId(host))}, not the next visible node`);
    }),

  // "moves to the previous visible org-node"
  'org-chart:2:keyboard:ArrowUp': (c, env) =>
    withChart(env, base(), async (host) => {
      await press(rootOf(host), 'ArrowDown');
      await press(rootOf(host), 'ArrowUp');
      if (focusId(host) !== 'ceo') throw new Error(`ArrowUp moved focus to ${String(focusId(host))}, not the previous visible node`);
    }),

  // "expands a collapsed parent, or moves to its first child"
  'org-chart:2:keyboard:ArrowRight': (c, env) =>
    withChart(env, base(), async (host) => {
      await press(rootOf(host), 'ArrowDown');           // focus cto, a collapsed parent
      await press(rootOf(host), 'ArrowRight');          // expands it
      if (!order(host).includes('eng')) throw new Error('ArrowRight on a collapsed parent did not expand its subtree');
      await press(rootOf(host), 'ArrowRight');          // now moves into the first child
      if (focusId(host) !== 'eng') throw new Error(`ArrowRight on an expanded parent moved focus to ${String(focusId(host))}, not its first child`);
    }),

  // "collapses an expanded parent, or moves to its parent"
  'org-chart:2:keyboard:ArrowLeft': (c, env) =>
    withChart(env, base(), async (host) => {
      await press(rootOf(host), 'ArrowDown');           // focus cto, a collapsed child
      await press(rootOf(host), 'ArrowLeft');           // moves out to its parent
      if (focusId(host) !== 'ceo') throw new Error(`ArrowLeft on a collapsed child moved focus to ${String(focusId(host))}, not its parent`);
      await press(rootOf(host), 'ArrowLeft');           // ceo is expanded: collapses it
      if (order(host).join('|') !== 'ceo') throw new Error('ArrowLeft on an expanded parent did not collapse its subtree');
    }),

  // "moves to the first org-node"
  'org-chart:2:keyboard:Home': (c, env) =>
    withChart(env, base(), async (host) => {
      await press(rootOf(host), 'End');
      await press(rootOf(host), 'Home');
      if (focusId(host) !== 'ceo') throw new Error(`Home moved focus to ${String(focusId(host))}, not the first node`);
    }),

  // "moves to the last visible org-node"
  'org-chart:2:keyboard:End': (c, env) =>
    withChart(env, base(), async (host) => {
      await press(rootOf(host), 'End');
      if (focusId(host) !== 'cfo') throw new Error(`End moved focus to ${String(focusId(host))}, not the last visible node`);
    }),

  // "selects the focused org-node"
  'org-chart:2:keyboard:Enter': async (c, env) => {
    let selected: string | null = null;
    await withChart(env, base({ onSelect: (id: string) => { selected = id; } }), async (host) => {
      await press(rootOf(host), 'ArrowDown');
      await press(rootOf(host), 'Enter');
      if (selected !== 'cto') throw new Error(`Enter reported ${String(selected)}, not the focused node`);
      if (!tokens(nodeById(host, 'cto')).includes('selected')) throw new Error('Enter did not select the focused node');
    });
  },

  // "toggles the focused org-node's subtree"
  'org-chart:2:keyboard:Space': (c, env) =>
    withChart(env, base(), async (host) => {
      // The DOM emits a single space as the key; the core's binding is 'Space'.
      await press(rootOf(host), ' ');
      if (order(host).join('|') !== 'ceo') throw new Error('Space did not collapse the focused parent\'s subtree');
      await press(rootOf(host), ' ');
      if (order(host).join('|') !== 'ceo|cto|cfo') throw new Error('Space did not re-open the focused parent\'s subtree');
    }),

  // "expands the focused org-node"
  'org-chart:2:keyboard:+': (c, env) =>
    withChart(env, base(), async (host) => {
      await press(rootOf(host), 'ArrowDown');           // focus cto, a collapsed parent
      await press(rootOf(host), '+');
      if (!order(host).includes('eng')) throw new Error('"+" did not expand the focused parent');
    }),

  // "collapses the focused org-node"
  'org-chart:2:keyboard:-': (c, env) =>
    withChart(env, base(), async (host) => {
      await press(rootOf(host), '-');
      if (order(host).join('|') !== 'ceo') throw new Error('"-" did not collapse the focused parent');
    }),

  // "the first org-node on mount"
  'org-chart:2:focus:entry': (c, env) =>
    withChart(env, base(), (host) => {
      const tabbable = nodesOf(host).filter((n) => n.getAttribute('tabindex') === '0');
      if (tabbable.length !== 1) throw new Error(`${tabbable.length} nodes hold the roving tabindex, expected exactly one`);
      if (tabbable[0].getAttribute('data-node') !== 'ceo') throw new Error(`the roving tabindex rests on ${String(tabbable[0].getAttribute('data-node'))}, not the first node`);
    }),

  // "the org-node that was selected when focus left the chart"
  'org-chart:2:focus:return': (c, env) =>
    withChart(env, base(), async (host) => {
      await click(nodeById(host, 'cto'));
      const tabbable = nodesOf(host).filter((n) => n.getAttribute('tabindex') === '0');
      if (tabbable.length !== 1) throw new Error(`${tabbable.length} nodes hold the roving tabindex, expected exactly one`);
      if (tabbable[0].getAttribute('data-node') !== 'cto') throw new Error(`focus rests on ${String(tabbable[0].getAttribute('data-node'))}, not the selected node`);
    }),

  // null
  'org-chart:2:motion:expanded': (c, env) =>
    withChart(env, base(), (host) => {
      for (const n of nodesOf(host)) {
        if (!cls(n).includes('ds-node-enter')) throw new Error('the node carries no entrance animation for a subtree that comes in');
      }
    }),

  // null
  'org-chart:2:motion:collapsed': (c, env) =>
    withChart(env, base(), (host) => {
      const layer = one(host, '[data-layer]');
      if (!cls(layer).includes('motion-safe:transition-transform')) throw new Error('the layout layer carries no re-layout transition for a subtree that comes out');
      // The disclosure's vertical stroke is the glyph that collapses into the minus as the subtree goes out.
      const strokes = q(host, '[data-part="org-node"] [data-part="toggle"] svg path');
      if (!strokes.some((p) => cls(p).includes('motion-safe:transition-transform'))) throw new Error('the disclosure glyph collapses with no transition');
    }),

  // "the subtree's in/out animation and the re-layout transition are disabled"
  'org-chart:2:motion:reducedMotion': (c, env) =>
    withChart(env, base(), (host) => {
      for (const el of [...nodesOf(host), one(host, '[data-layer]')]) {
        const transitions = cls(el).filter((t) => t.includes('transition'));
        if (!transitions.length) throw new Error('the subtree animation carries no transition to disable');
        for (const t of transitions) {
          if (!t.startsWith('motion-safe:') && !t.startsWith('motion-reduce:')) throw new Error(`a transition is not reduced-motion guarded: ${t}`);
        }
      }
    }),

  // {"minW":44,"minH":44}
  'org-chart:2:target:min': (c, env) => {
    const { minW, minH } = c.fact as { minW: number; minH: number };
    if (minW !== 44 || minH !== 44) throw new Error('the case does not state the declared 44x44 touch floor');
    return withChart(env, base(), (host) => {
      const toggles = inNodes(host, 'toggle');
      if (!toggles.length) throw new Error('no toggle to measure');
      for (const t of toggles) {
        if (!/\bsize-\[var\(--component-field-height\)\]/.test(t.className)) throw new Error(`a toggle declares no 44x44 floor: ${t.className}`);
      }
      const retry = one(host, '[data-part="retry"]');
      if (!retry.className.includes('min-h-[var(--component-button-height-md)]')) throw new Error('the retry target declares no 44px minimum height');
    });
  },

  // null
  'org-chart:3:extra-props:OrgChart': (c) => {
    const entry = contractEntry(c.component);
    const own = ownProps(readFromRoot(`${entry.fileRel}.tsx`), entry.export);
    if (!own.length) throw new Error(`no ${entry.export}Props interface found in ${entry.fileRel}.tsx`);
    const declared = new Set([...entry.props.map((p) => p.name), ...entry.events.map((e) => e.name)]);
    const extra = own.filter((n) => !declared.has(n));
    if (extra.length) throw new Error(`${entry.export} declares undeclared prop(s): ${extra.join(', ')}`);
  },

  // null
  'org-chart:3:extra-events:OrgChart': (c) => {
    const entry = contractEntry(c.component);
    const handlers = ownProps(readFromRoot(`${entry.fileRel}.tsx`), entry.export).filter((n) => /^on[A-Z]/.test(n));
    const declared = new Set(entry.events.map((e) => e.name));
    const extra = handlers.filter((n) => !declared.has(n));
    if (extra.length) throw new Error(`${entry.export} declares undeclared event(s): ${extra.join(', ')}`);
  },

  // null
  'org-chart:3:extra-keys:OrgChart': (c) => {
    const entry = contractEntry(c.component);
    const src = readFromRoot(`${entry.fileRel}.tsx`) + readFromRoot('core/org-chart/core.ts');
    const found = [...new Set([...src.matchAll(/['"`](ui:[^'"`\n]*)['"`]/g)].map((m) => m[1]))];
    const declared = entry.keys.map((k) => k.template);
    const extra = found.filter((k) => !declared.includes(k));
    if (extra.length) throw new Error(`${entry.export} writes undeclared persistence key(s): ${extra.join(', ')}`);
  },

  // {"kind":"glyph","a":"edge"}
  'org-chart:geometry:glyph:edge': (c, env) =>
    withChart(env, base(), (host) => {
      const edges = q(host, '[data-part="edge"]');
      if (!edges.length) throw new Error('no edge drawn for the visible children');
      for (const e of edges) {
        if (e.tagName.toLowerCase() !== 'svg') throw new Error(`the edge's carrier is ${e.tagName.toLowerCase()}, not a glyph (svg)`);
        if (!one(e, 'path')) throw new Error('the edge draws no connector path');
      }
    }),

  // {"kind":"fill","a":"root"}
  'org-chart:geometry:fill': (c, env) =>
    withChart(env, base(), (host) => {
      const tokensCls = cls(rootOf(host));
      if (!tokensCls.includes('w-full')) throw new Error('the root does not fill its frame (no w-full)');
      if (!tokensCls.includes('h-full')) throw new Error('the root does not fill its frame (no h-full)');
    }),

  // {"kind":"containing-block","a":"root"}
  'org-chart:geometry:containing-block': (c, env) =>
    withChart(env, base(), (host) => {
      // The root is the containing block its absolutely-positioned nodes resolve against.
      if (!cls(rootOf(host)).includes('relative')) throw new Error('the root carries no positioning rule, so its positioned nodes resolve against a further ancestor');
      for (const n of nodesOf(host)) if (!cls(n).includes('absolute')) throw new Error('a node is not positioned against the root');
    }),
};
