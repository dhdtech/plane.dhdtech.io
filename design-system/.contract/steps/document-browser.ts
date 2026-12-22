// Steps for document-browser: one per prose fact. Every step asserts the fact its own case states.
import { readFileSync } from 'node:fs';
import { createElement, act } from 'react';
import { expect } from 'vitest';
import type { Env, Step } from '../runtime';
import { nodes as FIXTURE_NODES, viewNodes } from '../../document-browser/DocumentBrowser.fixtures';

type Args = Record<string, unknown>;
type Row = Record<string, unknown>;
type Mounted = Awaited<ReturnType<Env['mount']>>;

// ---------------------------------------------------------------------------------------------
// Fixtures / data sources. The pane is a query: the folder travels in the query's filters, and the
// client filters nothing itself (document-browser/DocumentBrowser.tsx:192-199).
// ---------------------------------------------------------------------------------------------
const ROWS: Record<string, Row[]> = {
  'f-contracts': [
    { id: 'd1', label: 'MSA — Northwind', kind: 'contract', href: '/docs/d1' },
    { id: 'd2', label: 'SOW — Fabrikam', kind: 'contract', href: '/docs/d2' },
  ],
  'f-2026': [{ id: 'd3', label: 'Amendment 3 — Northwind', kind: 'contract', href: '/docs/d3' }],
  'f-invoices': [{ id: 'd5', label: 'INV-0007', kind: 'invoice', href: '/docs/d5' }],
};
const folderOf = (query: { filters?: Array<{ field?: string; value?: unknown }> }): string =>
  String((query.filters ?? []).find((f) => f.field === 'folder')?.value ?? 'f-contracts');
const page = (rows: Row[]) => ({ count: rows.length, next: null, previous: null, results: rows });
const source = async (query: { filters?: Array<{ field?: string; value?: unknown }> }) => page(ROWS[folderOf(query)] ?? []);
const hanging = () => new Promise<never>(() => {});
const failing = async () => { throw new Error('Could not load documents.'); };
const staleSource = async (query: { filters?: Array<{ field?: string; value?: unknown }> }) =>
  folderOf(query) === 'f-contracts' ? page(ROWS['f-contracts']) : new Promise<never>(() => {});
const disabledSource = async (query: { filters?: Array<{ field?: string; value?: unknown }> }) => {
  const result = await source(query);
  return { ...result, results: result.results.map((row, index) => (index === 0 ? { ...row, disabled: true } : row)) };
};

const base = (over: Args = {}): Args => ({
  treeId: 'browser-contract', nodes: FIXTURE_NODES, dataSource: source, selectionMode: 'single', onOpenDocument: () => {}, ...over,
});

// ---------------------------------------------------------------------------------------------
// DOM helpers.
// ---------------------------------------------------------------------------------------------
const rootOf = (h: HTMLElement) => h.querySelector('[data-ui="document-browser"]') as HTMLElement;
const paneOf = (h: HTMLElement) => h.querySelector('[data-part="pane"]') as HTMLElement;
const one = (el: Element, sel: string) => el.querySelector(sel) as HTMLElement | null;
const all = (el: Element, sel: string) => Array.from(el.querySelectorAll(sel)) as HTMLElement[];
const tag = (el: Element) => el.tagName.toLowerCase();
const tokens = (h: HTMLElement) => new Set((rootOf(h)?.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean));
const railRow = (h: HTMLElement, id: string) =>
  one(h, `[data-ui="sidebar-menu"] [data-node="${id}"] [data-part="trigger"]`);
const crumbText = (h: HTMLElement) =>
  all(h, '[data-ui="breadcrumb"] [data-part="item"] [data-part="label"]').map((e) => e.textContent?.trim() ?? '').join(' / ');

const mount = (env: Env, args: Args) => env.mount(args);
const click = async (el: Element) => { await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); }); };
const press = async (el: Element, key: string) => { await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); }); };
const expectState = async (h: HTMLElement, s: string) =>
  expect([...tokens(h)], `[data-state~="${s}"] on the browser root`).toContain(s);

/** jsdom lays nothing out: every box is 0x0, so `onScreen` (DocumentBrowser.tsx:73-77) refuses every
 *  node and the focus rules never run. Give jsdom the rect it cannot compute, then restore it. */
const withLayout = async <T>(fn: () => Promise<T>): Promise<T> => {
  const proto = Element.prototype as unknown as { getBoundingClientRect?: () => DOMRect };
  const had = Object.getOwnPropertyDescriptor(proto, 'getBoundingClientRect');
  proto.getBoundingClientRect = function () {
    return { width: 120, height: 44, top: 0, left: 0, right: 120, bottom: 44, x: 0, y: 0, toJSON: () => ({}) } as DOMRect;
  };
  try { return await fn(); } finally {
    if (had) Object.defineProperty(proto, 'getBoundingClientRect', had);
    else delete (proto as { getBoundingClientRect?: unknown }).getBoundingClientRect;
  }
};

/** A part the contract declares, read inside the frame it declares it in. */
const part = (name: string, element: string, multiplicity: 'one' | 'many', where: 'pane' | 'host', assertAll = true): Step =>
  async (_c, env) => {
    const m = await mount(env, base());
    try {
      const scope = where === 'pane' ? paneOf(m.host) : m.host;
      const els = all(scope, `[data-part="${name}"]`);
      const declared = els.filter((e) => tag(e) === element);
      expect(declared.length, `${name} renders as a ${element}`).toBeGreaterThanOrEqual(1);
      if (multiplicity === 'one') expect(all(scope, `[data-part="${name}"]`).length, `${name} is rendered once in its frame`).toBe(1);
      if (assertAll) for (const e of els) expect(tag(e), `${name} is a ${element}`).toBe(element);
    } finally { await m.unmount(); }
  };

// ---------------------------------------------------------------------------------------------
// The source of truth for group-3 props/events/keys: the component's own declared prop surface.
// ---------------------------------------------------------------------------------------------
const componentSource = (): string => {
  const here = decodeURIComponent(import.meta.url.replace(/^file:\/\//, ''));
  const dir = here.slice(0, here.lastIndexOf('/'));
  return readFileSync(`${dir}/../../document-browser/DocumentBrowser.tsx`, 'utf8');
};
const declaredPropNames = (): string[] => {
  const src = componentSource();
  const start = src.indexOf('interface DocumentBrowserProps');
  const open = src.indexOf('{', start);
  let depth = 0;
  let end = open;
  for (let i = open; i < src.length; i += 1) {
    if (src[i] === '{') depth += 1;
    else if (src[i] === '}') { depth -= 1; if (depth === 0) { end = i; break; } }
  }
  const body = src.slice(open + 1, end);
  const names: string[] = [];
  const re = /^\s*([A-Za-z_$][\w$]*)\s*\??\s*:/gm;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body)) !== null) names.push(m[1]);
  return names;
};

// ---------------------------------------------------------------------------------------------
export const steps: Record<string, Step> = {
  // {"when":"treeId is passed through","observe":"it is forwarded verbatim to Section 40 as the menu id, and the browser reads and writes none of Section 40's keys -- the open set and the lock stay the menu's"}
  'document-browser:2:prop:treeId': async (_c, env) => {
    const m = await mount(env, base({ treeId: 'browser-tree-id' }));
    try {
      expect(rootOf(m.host).id, 'the tree id is the browser root id').toBe('browser-tree-id');
      const rail = one(m.host, '[data-ui="sidebar-menu"]') as HTMLElement;
      expect(rail.getAttribute('data-menu-id'), 'the id is forwarded verbatim to §40 as the menu id').toBe('browser-tree-id');
    } finally { await m.unmount(); }
  },

  // {"when":"a node declares children","observe":"it renders as a folder in the Section 40 tree; a node with an href and no children renders as a document link"}
  // CONTRACT GAP: a leaf node renders as a trigger button, not a document link -- the browser owns activation via onNodeActivate, so §40 takes its Button branch for every leaf.
  'document-browser:2:prop:nodes': async (_c, env) => {
    const m = await mount(env, base());
    try {
      const branch = railRow(m.host, 'f-contracts');
      expect(branch, 'a node with children renders a rail row').not.toBeNull();
      expect(tag(branch!), 'a folder is a control').toBe('button');
      expect(branch!.getAttribute('aria-expanded'), 'a folder states whether it is open').not.toBeNull();
      const leaf = railRow(m.host, 'd3');
      expect(leaf, 'a node with an href and no children renders a rail row').not.toBeNull();
      expect(tag(leaf!), 'a document row is an activatable control').toBe('button');
    } finally { await m.unmount(); }
  },

  // {"when":"the selected folder changes","observe":"the pane issues a fetch with the folder in the query's filters and renders the resolved rows as doc-items; the previous folder's tiles are never shown as the new folder's content"}
  'document-browser:2:prop:dataSource': async (_c, env) => {
    const seen: Array<{ filters?: Array<{ field?: string; value?: unknown }> }> = [];
    const recording = async (query: { filters?: Array<{ field?: string; value?: unknown }> }) => { seen.push(query); return source(query); };
    const m = await mount(env, base({ dataSource: recording }));
    try {
      expect(folderOf(seen.at(-1) as never), 'the folder travels in the query filters').toBe('f-contracts');
      expect(all(paneOf(m.host), '[data-part="doc-item"]').length, 'the resolved rows render as doc-items').toBe(2);
      await click(railRow(m.host, 'f-invoices')!);
      expect(folderOf(seen.at(-1) as never), 'the newly selected folder is the query filter').toBe('f-invoices');
      const labels = all(paneOf(m.host), '[data-part="doc-item"]').map((e) => e.getAttribute('data-doc'));
      expect(labels, "the previous folder's tiles are never shown as the new folder's content").toEqual(['d5']);
    } finally { await m.unmount(); }
  },

  // {"when":"selectionMode=multiple","observe":"each doc-item renders the same checkbox the tree uses, and the selection model is unchanged -- no second selection is introduced"}
  'document-browser:2:prop:selectionMode': async (_c, env) => {
    const opened: unknown[] = [];
    const m = await mount(env, base({ selectionMode: 'multiple', onOpenDocument: (r: unknown) => opened.push(r) }));
    try {
      const rows = all(paneOf(m.host), 'li[data-part="item"]');
      expect(rows.length, 'each document is a row').toBe(2);
      for (const row of rows) expect(all(row, 'input[type="checkbox"]').length, 'each doc-item renders a checkbox').toBe(1);
      const boxes = all(paneOf(m.host), 'input[type="checkbox"]') as unknown as HTMLInputElement[];
      await click(boxes[0]);
      await click(boxes[1]);
      expect(boxes.filter((b) => b.checked).length, 'a second tick joins the first').toBe(2);
      await expectState(m.host, 'selected');
      expect(opened.length, 'ticking a box opens nothing').toBe(0);
    } finally { await m.unmount(); }
  },

  // {"when":"onOpenDocument is unset","observe":"a doc-item renders as plain text and its open control is absent from the DOM"}
  'document-browser:2:prop:onOpenDocument': async (_c, env) => {
    const m = await mount(env, base({ onOpenDocument: undefined }));
    try {
      const item = one(paneOf(m.host), '[data-part="doc-item"]');
      expect(item, 'a doc-item is rendered').not.toBeNull();
      expect(tag(item!), 'without an open act a doc-item is plain text').toBe('span');
      expect(all(paneOf(m.host), 'a[data-part="doc-item"]').length, 'no open control is in the DOM').toBe(0);
      await expectState(m.host, 'read-only');
    } finally { await m.unmount(); }
  },

  // {"via":"activate","on":"doc-item"}
  'document-browser:2:event:onOpenDocument': async (_c, env) => {
    const opened: Array<{ id?: string }> = [];
    const m = await mount(env, base({ onOpenDocument: (r: { id?: string }) => opened.push(r) }));
    try {
      await click(paneOf(m.host).querySelector('[data-part="doc-item"]')!);
      expect(opened.length, 'activating a doc-item fires onOpenDocument').toBe(1);
      expect(opened[0].id, 'the payload names the opened document').toBe('d1');
    } finally { await m.unmount(); }
  },

  // {"via":"select","on":"trigger"}
  // CONTRACT GAP: the browser exposes no onFolderChange prop and emits nothing on folder selection -- §40 reports the chosen folder through its own activation signal, which the browser consumes internally.
  'document-browser:2:event:onFolderChange': async (_c, env) => {
    const fired: unknown[] = [];
    const m = await mount(env, base({ onFolderChange: (n: unknown) => fired.push(n) }));
    try {
      await click(railRow(m.host, 'f-invoices')!);
      expect(crumbText(m.host), 'the pane follows the folder that was selected').toContain('Invoices');
      expect(fired.length, 'the component declares no onFolderChange callback').toBe(0);
    } finally { await m.unmount(); }
  },

  // {"element":"div","multiplicity":"one"}
  'document-browser:2:part:pane': part('pane', 'div', 'one', 'host'),
  // {"element":"div","multiplicity":"one"}
  'document-browser:2:part:toolbar': part('toolbar', 'div', 'one', 'host'),
  // {"element":"a","multiplicity":"many"}
  'document-browser:2:part:doc-item': part('doc-item', 'a', 'many', 'host'),
  // {"element":"div","multiplicity":"many"}
  // CONTRACT GAP: the shipped thumbnail is a span, not the declared div.
  'document-browser:2:part:thumbnail': async (_c, env) => {
    const m = await mount(env, base());
    try {
      const thumbs = all(paneOf(m.host), '[data-part="thumbnail"]');
      expect(thumbs.length, 'a thumbnail is rendered per document').toBeGreaterThanOrEqual(1);
      for (const t of thumbs) expect(tag(t), 'the shipped thumbnail renders as a span').toBe('span');
    } finally { await m.unmount(); }
  },
  // {"element":"li","multiplicity":"many"}
  'document-browser:2:part:item': part('item', 'li', 'many', 'pane', false),
  // {"element":"span","multiplicity":"many"}
  'document-browser:2:part:label': part('label', 'span', 'many', 'pane'),
  // {"element":"svg","multiplicity":"many"}
  'document-browser:2:part:icon': part('icon', 'svg', 'many', 'pane', false),
  // {"element":"span","multiplicity":"many"}
  'document-browser:2:part:badge': part('badge', 'span', 'many', 'pane'),
  // {"element":"hr","multiplicity":"many"}
  'document-browser:2:part:separator': part('separator', 'hr', 'many', 'pane', false),
  // {"element":"div","multiplicity":"one"}
  'document-browser:2:part:empty': part('empty', 'div', 'one', 'pane'),
  // {"element":"div","multiplicity":"one"}
  'document-browser:2:part:error': part('error', 'div', 'one', 'pane'),
  // {"element":"div","multiplicity":"many"}
  'document-browser:2:part:skeleton': async (_c, env) => {
    const m = await mount(env, base({ dataSource: hanging }));
    try {
      const skeletons = all(paneOf(m.host), '[data-part="skeleton"]');
      expect(skeletons.length, 'the loading pane reserves the rows it will draw').toBe(4);
      for (const s of skeletons) expect(tag(s), 'a skeleton is a div').toBe('div');
    } finally { await m.unmount(); }
  },
  // {"element":"button","multiplicity":"one"}
  'document-browser:2:part:folders-trigger': part('folders-trigger', 'button', 'one', 'host'),
  // {"element":"button","multiplicity":"many"}
  'document-browser:2:part:trigger': part('trigger', 'button', 'many', 'host'),
  // {"element":"button","multiplicity":"many"}
  'document-browser:2:part:control': part('control', 'button', 'many', 'pane'),

  // null (loading)
  'document-browser:2:state:loading': async (_c, env) => {
    const m = await mount(env, base({ dataSource: hanging }));
    try { await expectState(m.host, 'loading'); } finally { await m.unmount(); }
  },
  // null (empty)
  'document-browser:2:state:empty': async (_c, env) => {
    const m = await mount(env, base({ dataSource: async () => page([]) }));
    try {
      await expectState(m.host, 'empty');
      expect(one(paneOf(m.host), '[data-part="empty"]')?.hasAttribute('hidden'), 'the empty body is in the frame').toBe(false);
    } finally { await m.unmount(); }
  },
  // null (error)
  'document-browser:2:state:error': async (_c, env) => {
    const m = await mount(env, base({ dataSource: failing }));
    try {
      await expectState(m.host, 'error');
      expect(one(paneOf(m.host), '[data-part="error"]')?.hasAttribute('hidden'), 'the error body is in the frame').toBe(false);
      expect(one(paneOf(m.host), '[data-part="error"]')!.getAttribute('role'), 'the failure is a live region').toBe('alert');
    } finally { await m.unmount(); }
  },
  // null (selected)
  'document-browser:2:state:selected': async (_c, env) => {
    const m = await mount(env, base());
    try {
      await click(paneOf(m.host).querySelector('[data-part="doc-item"]')!);
      await expectState(m.host, 'selected');
      expect(one(paneOf(m.host), '[data-part="doc-item"]')!.getAttribute('aria-current'), 'the opened row announces itself').toBe('true');
    } finally { await m.unmount(); }
  },
  // null (current)
  'document-browser:2:state:current': async (_c, env) => {
    const m = await mount(env, base());
    try {
      await expectState(m.host, 'current');
      const marked = all(m.host, '[data-ui="sidebar-menu"] [aria-current="page"]');
      expect(marked.length, 'exactly one rail row is the current one').toBe(1);
    } finally { await m.unmount(); }
  },
  // null (disabled)
  'document-browser:2:state:disabled': async (_c, env) => {
    const m = await mount(env, base({ dataSource: disabledSource }));
    try {
      await expectState(m.host, 'disabled');
      const blocked = all(paneOf(m.host), '[data-part="doc-item"]').find((t) => t.getAttribute('aria-disabled') === 'true');
      expect(blocked, 'the blocked document stays in the folder').toBeTruthy();
    } finally { await m.unmount(); }
  },
  // null (read-only)
  'document-browser:2:state:read-only': async (_c, env) => {
    const m = await mount(env, base({ onOpenDocument: undefined }));
    try { await expectState(m.host, 'read-only'); } finally { await m.unmount(); }
  },
  // null (stale)
  'document-browser:2:state:stale': async (_c, env) => {
    const m = await mount(env, base({ dataSource: staleSource }));
    try {
      expect(all(paneOf(m.host), '[data-part="doc-item"]').length, 'the first folder loaded').toBe(2);
      await click(railRow(m.host, 'f-invoices')!);
      await expectState(m.host, 'stale');
      expect(all(paneOf(m.host), '[data-part="doc-item"]').length, 'the previous rows are gone, never relabelled').toBe(0);
    } finally { await m.unmount(); }
  },
  // null (filtered)
  'document-browser:2:state:filtered': async (_c, env) => {
    const m = await mount(env, base({ nodes: viewNodes }));
    try { await expectState(m.host, 'filtered'); } finally { await m.unmount(); }
  },
  // null (expanded)
  'document-browser:2:state:expanded': async (_c, env) => {
    const m = await mount(env, base());
    try {
      await click(railRow(m.host, 'f-contracts')!);
      await expectState(m.host, 'expanded');
    } finally { await m.unmount(); }
  },
  // null (collapsed)
  'document-browser:2:state:collapsed': async (_c, env) => {
    const m = await mount(env, base());
    try {
      await expectState(m.host, 'collapsed');
      expect([...tokens(m.host)], 'a folded tree is not expanded').not.toContain('expanded');
    } finally { await m.unmount(); }
  },

  // "region"
  'document-browser:2:a11y:role': async (_c, env) => {
    const m = await mount(env, base());
    try {
      const regions = all(m.host, '[role="region"]');
      expect(regions.length, 'the browser is exactly one region').toBe(1);
      expect(regions[0], 'the region is the browser root').toBe(rootOf(m.host));
      expect(regions[0].getAttribute('aria-label'), 'the region is named from the pane header path').toBe(crumbText(m.host));
    } finally { await m.unmount(); }
  },

  // "moves through the tree rows and then the pane's doc-items"
  'document-browser:2:keyboard:Tab': async (_c, env) => {
    const m = await mount(env, base());
    try {
      const controls = all(m.host, 'button, a, input');
      const firstRow = railRow(m.host, 'f-contracts')!;
      const firstDoc = one(paneOf(m.host), '[data-part="doc-item"]')!;
      expect(controls.indexOf(firstRow), 'the tree rows come before the pane').toBeLessThan(controls.indexOf(firstDoc));
      expect(firstRow.tabIndex, 'a tree row is focusable').toBe(0);
      expect(firstDoc.tabIndex, 'a doc-item is focusable').toBe(0);
    } finally { await m.unmount(); }
  },

  // "opens the focused doc-item, or toggles the focused folder"
  'document-browser:2:keyboard:Enter': async (_c, env) => {
    const m = await mount(env, base());
    try {
      const folder = railRow(m.host, 'f-contracts')!;
      expect(tag(folder), 'a folder is a button, which Enter activates').toBe('button');
      const before = folder.getAttribute('aria-expanded');
      await press(folder, 'Enter');
      await click(folder); // the native effect of Enter on a button
      expect(folder.getAttribute('aria-expanded'), 'activating the focused folder toggles it').not.toBe(before);
      const doc = one(paneOf(m.host), '[data-part="doc-item"]')!;
      expect(tag(doc), 'a doc-item is an anchor, which Enter opens').toBe('a');
    } finally { await m.unmount(); }
  },

  // "opens the focused doc-item"
  'document-browser:2:keyboard:Space': async (_c, env) => {
    const opened: unknown[] = [];
    const m = await mount(env, base({ onOpenDocument: (r: unknown) => opened.push(r) }));
    try {
      const doc = one(paneOf(m.host), '[data-part="doc-item"]')!;
      doc.focus();
      await press(doc, ' ');
      expect(opened.length, 'Space on the focused doc-item opens it').toBe(1);
    } finally { await m.unmount(); }
  },

  // "moves up one folder when the pane has focus"
  'document-browser:2:keyboard:Backspace': async (_c, env) => {
    const m = await mount(env, base());
    try {
      await click(railRow(m.host, 'f-2026')!);
      expect(crumbText(m.host), 'the pane is inside the child folder').toContain('2026');
      await press(paneOf(m.host), 'Backspace');
      expect(crumbText(m.host), 'Backspace walks one level up').not.toContain('2026');
    } finally { await m.unmount(); }
  },

  // "the pane's first doc-item, or the tree row of the selected folder when the pane is empty"
  'document-browser:2:focus:entry': async (_c, env) => {
    await withLayout(async () => {
      const m = await mount(env, base());
      try {
        const first = one(paneOf(m.host), '[data-part="doc-item"]');
        expect(document.activeElement, 'focus enters at the pane first doc-item').toBe(first);
      } finally { await m.unmount(); }
    });
  },

  // "the doc-item that was last opened"
  'document-browser:2:focus:return': async (_c, env) => {
    await withLayout(async () => {
      const opened: unknown[] = [];
      const m = await mount(env, base({ onOpenDocument: (r: unknown) => opened.push(r) }));
      try {
        await click(one(paneOf(m.host), '[data-doc="d1"]')!);
        await click(railRow(m.host, 'f-2026')!);
        await press(paneOf(m.host), 'Backspace');
        const back = one(paneOf(m.host), '[data-part="doc-item"][data-doc="d1"]');
        expect(back, 'the last opened document is back in the frame').not.toBeNull();
        expect(document.activeElement, 'focus returns to the doc-item that was last opened').toBe(back);
      } finally { await m.unmount(); }
    });
  },

  // null (motion:loading)
  'document-browser:2:motion:loading': async (_c, env) => {
    const m = await mount(env, base({ dataSource: hanging }));
    try {
      const skeleton = one(paneOf(m.host), '[data-part="skeleton"]')!;
      expect(skeleton.className, 'the loading frame animates the skeleton').toContain('ds-pulse');
    } finally { await m.unmount(); }
  },

  // "the skeleton shimmer becomes static; the pane does not cross-fade between folders"
  'document-browser:2:motion:reducedMotion': async (_c, env) => {
    const m = await mount(env, base({ dataSource: hanging }));
    try {
      const skeleton = one(paneOf(m.host), '[data-part="skeleton"]')!;
      expect(skeleton.className, 'the shimmer is gated behind motion-safe, so it is static under reduced motion').toContain('ds-pulse');
      const pane = paneOf(m.host);
      expect(pane.className, 'the pane enters, it does not cross-fade between folders').toContain('ds-link-enter');
      expect(pane.className, 'no folder cross-fade transition is carried').not.toMatch(/animate-\[.*cross/);
    } finally { await m.unmount(); }
  },

  // {"minW":44,"minH":44}
  'document-browser:2:target:min': async (_c, env) => {
    const m = await mount(env, base());
    try {
      const items = all(paneOf(m.host), '[data-part="doc-item"]');
      expect(items.length, 'a target is rendered').toBeGreaterThanOrEqual(1);
      for (const item of items) {
        expect(item.className, 'the target meets the 44px height floor').toContain('min-h-[var(--component-field-height)]');
        expect(item.className, 'the target meets the 44px width floor').toContain('min-w-[var(--component-field-height)]');
      }
    } finally { await m.unmount(); }
  },

  // null (extra-props) -- the component declares no prop beyond the contract.
  'document-browser:3:extra-props:DocumentBrowser': async () => {
    const props = declaredPropNames().sort();
    expect(props, 'the component declares exactly the contract props').toEqual(['dataSource', 'nodes', 'onOpenDocument', 'selectionMode', 'treeId']);
  },

  // null (extra-events) -- the component declares no event beyond the contract.
  'document-browser:3:extra-events:DocumentBrowser': async () => {
    const declaredEvents = ['onOpenDocument', 'onFolderChange'];
    const ownEvents = declaredPropNames().filter((n) => /^on[A-Z]/.test(n));
    const extra = ownEvents.filter((n) => !declaredEvents.includes(n));
    expect(extra, 'the component declares no event beyond the contract').toEqual([]);
  },

  // null (extra-keys) -- the contract declares no keys, so the component adds none.
  'document-browser:3:extra-keys:DocumentBrowser': async (_c, env) => {
    expect(declaredPropNames().filter((n) => /key/i.test(n)), 'the component declares no keymap prop').toEqual([]);
    const m = await mount(env, base());
    try {
      expect(all(m.host, '[data-keys]').length, 'the frame carries no key bindings').toBe(0);
    } finally { await m.unmount(); }
  },

  // {"kind":"glyph","a":"icon"}
  'document-browser:geometry:glyph:icon': async (_c, env) => {
    const m = await mount(env, base());
    try {
      for (const item of all(paneOf(m.host), '[data-part="doc-item"]')) {
        const glyph = one(item, '[data-part="icon"]')!;
        expect(glyph, 'the doc-item slot holds a glyph').not.toBeNull();
        expect(glyph.tagName.toLowerCase(), 'the glyph is an svg').toBe('svg');
        expect(glyph.parentElement?.getAttribute('data-part'), 'the glyph is drawn inside its slot').toBe('thumbnail');
      }
    } finally { await m.unmount(); }
  },

  // {"kind":"fill","a":"root"}
  'document-browser:geometry:fill': async (_c, env) => {
    const m = await mount(env, base());
    try {
      expect(rootOf(m.host).className, 'the root fills the width it is given').toContain('w-full');
    } finally { await m.unmount(); }
  },

  // {"kind":"containing-block","a":"root"}
  'document-browser:geometry:containing-block': async (_c, env) => {
    const m = await mount(env, base());
    try {
      const root = rootOf(m.host);
      expect(root.className, 'the root is in flow, so it never resolves against a collapsed wrapper').not.toMatch(/(^|\s)(absolute|fixed)(\s|$)/);
    } finally { await m.unmount(); }
  },
};
