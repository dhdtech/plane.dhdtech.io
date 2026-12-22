// Steps for query-editor: one per prose fact. Each step asserts the fact its own case states, against the
// frame the shipped QueryEditor renders under jsdom. The statement surface is the composed `code-editor`
// and the result set is the composed `paginated-table` in local mode; this suite drives the frame through
// the page's own seams -- the persisted draft (so a run has a statement to send) and the composed
// CodeMirror keymap (so an edit is a real transaction, never a fabricated one) -- and reads back what the
// shipped frame renders. No real DOM typing is faked.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act } from 'react';
import { isDestructive } from '../../core/query-editor/core';
import { CAPPED, NONE, OK, SYNTAX } from '../../query-editor/QueryEditor.fixtures';
import type { Case, Env, Step } from '../runtime';

/* ------------------------------------------------------------------ helpers */

const q = (host: ParentNode, sel: string): HTMLElement | null => host.querySelector(sel) as HTMLElement | null;
const qa = (host: ParentNode, sel: string): HTMLElement[] => Array.from(host.querySelectorAll(sel)) as HTMLElement[];
const need = (el: HTMLElement | null, what: string): HTMLElement => {
  if (!el) throw new Error(`missing ${what}`);
  return el;
};
const flush = (): Promise<void> => act(async () => { await new Promise((r) => setTimeout(r, 0)); });
const settle = async (ms = 60): Promise<void> => { await act(async () => { await new Promise((r) => setTimeout(r, ms)); }); };
const click = (el: HTMLElement | null): Promise<void> => act(async () => { need(el, 'element').click(); });
const key = (el: EventTarget, k: string, init: KeyboardEventInit = {}): Promise<void> =>
  act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init })); });
const focusOn = (el: HTMLElement): Promise<void> => act(async () => { el.focus(); });

const reset = (): void => window.localStorage.clear();
const DRAFT = (id: string): string => `ui:query:draft:${id}`;
const seed = (id: string, text: string): void => window.localStorage.setItem(DRAFT(id), JSON.stringify({ v: 1, text }));
const stored = (id: string): { v?: unknown; text?: unknown } | null => {
  const raw = window.localStorage.getItem(DRAFT(id));
  return raw === null ? null : (JSON.parse(raw) as { v?: unknown; text?: unknown });
};

const rootOf = (host: ParentNode): HTMLElement => need(q(host, '[data-part="root"]'), '[data-part="root"]');
const partOf = (host: ParentNode, name: string): HTMLElement | null => q(host, `[data-part="${name}"]`);
const controlOf = (host: ParentNode): HTMLElement | null => q(host, 'button[data-part="control"]');
const surfaceOf = (host: ParentNode): HTMLElement => need(q(host, '[data-part="surface"]'), '[data-part="surface"]');
const statesOf = (el: HTMLElement): string[] => (el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
const cls = (el: HTMLElement): string => el.className ?? '';
/** The statement the composed CodeMirror surface holds, squeezed for whitespace -- CM wraps each line. */
const surfaceText = (host: ParentNode): string => (surfaceOf(host).textContent ?? '').replace(/\s+/g, '');
const before = (a: Node, b: Node): boolean => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

const mount = async (env: Env, overrides: Record<string, unknown> = {}) => {
  const m = await env.mount({ ...env.args, ...overrides });
  await flush();
  return m;
};

/** Mount with a statement already persisted as the draft: the core restores it at mount, so a run has a
 *  statement to send without faking a keystroke into CodeMirror. */
const withStatement = (env: Env, id: string, statement: string, overrides: Record<string, unknown> = {}) => {
  reset();
  seed(id, statement);
  return mount(env, { id, ...overrides });
};

/** Press the run control once and let the run settle into whatever frame it lands in. */
const run = async (host: ParentNode): Promise<void> => { await click(controlOf(host)); await settle(); };

/** An edit entered through the composed CodeMirror keymap: a real doc-changing transaction, never a fake. */
const edit = async (host: ParentNode, k: string): Promise<void> => {
  const surf = surfaceOf(host);
  await focusOn(surf);
  await key(surf, k);
  await flush();
};

const assertPart = (host: ParentNode, name: string, element: string, mult: 'one' | 'many'): void => {
  const sel = `${element}[data-part="${name}"]`;
  const n = host.querySelectorAll(sel).length;
  if (mult === 'one' ? n !== 1 : n < 1) throw new Error(`part ${name}: expected ${mult} of ${sel}, found ${n}`);
};

/** A `part` case read in the resting frame. */
const partStep = (name: string, element: string, mult: 'one' | 'many'): Step => async (_c: Case, env: Env) => {
  reset();
  const { host, unmount } = await mount(env);
  try { assertPart(host, name, element, mult); } finally { await unmount(); }
};

/** A `part` case whose part only renders once a run has landed -- the result grid's own parts. */
const landedPartStep = (name: string, element: string, mult: 'one' | 'many'): Step => async (_c: Case, env: Env) => {
  const m = await withStatement(env, 'qe-landed', 'select 1', { runner: () => Promise.resolve(OK) });
  try {
    await run(m.host);
    assertPart(m.host, name, element, mult);
  } finally { await m.unmount(); }
};

/* --- source-level surface: `extra-props` / `extra-events` / `extra-keys` are declarations, not render
--- output, so they are read off the component source and weighed against the contract entry. */

type Entry = { id: string; export: string; fileRel: string; props: Array<{ name: string }>; events: Array<{ name: string }>; keys: Array<{ template: string }> };
let CONTRACT: { components: Array<Entry> } | null = null;
const here = (rel: string): string => {
  const p = join(process.cwd(), rel);
  if (!existsSync(p)) throw new Error(`cannot read ${rel} from the library root ${process.cwd()}`);
  return p;
};
const entry = (id: string, exportName: string, fileRel: string): Entry => {
  CONTRACT ??= JSON.parse(readFileSync(here('contract.json'), 'utf8')) as { components: Array<Entry> };
  return CONTRACT.components.find((c) => c.id === id) ?? { id, export: exportName, fileRel, props: [], events: [], keys: [] };
};
const componentSource = (e: Entry): string => readFileSync(here(`${e.fileRel}.tsx`), 'utf8');
const ownProps = (src: string, exportName: string): string[] => {
  const body = new RegExp(`interface\\s+${exportName}Props[\\s\\S]*?\\{([\\s\\S]*?)\\n\\}`).exec(src)?.[1] ?? '';
  return [...body.matchAll(/^\s*([A-Za-z_$][\w$]*)\s*\??\s*:/gm)].map((m) => m[1]);
};
/** The source with its comments removed: a persistence key named in a comment is prose, not a write. */
const withoutComments = (src: string): string => src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');

/* ------------------------------------------------------------------ the steps */

export const steps: Record<string, Step> = {
  // {"when":"two editors share id","observe":"both read and write the same persisted draft statement"}
  'query-editor:2:prop:id': async (c, env) => {
    reset();
    const a = await mount(env, { id: 'shared' });
    try {
      const wrote = stored('shared');
      if (!wrote || typeof wrote.text !== 'string') throw new Error(`${c.id}: the editor persisted no draft under the shared id`);
    } finally { await a.unmount(); }

    reset();
    seed('shared', 'select 1');
    const first = await mount(env, { id: 'shared' });
    try {
      if (!surfaceText(first.host).includes('select1')) throw new Error(`${c.id}: the first editor did not read the shared draft`);
      await edit(first.host, 'Enter');
      const rewrote = stored('shared');
      if (!rewrote || String(rewrote.text) === 'select 1') throw new Error(`${c.id}: the first editor did not write its draft back to the shared key`);
    } finally { await first.unmount(); }
    const second = await mount(env, { id: 'shared' });
    try {
      if (!surfaceText(second.host).includes('select1')) throw new Error(`${c.id}: the second editor did not read the same persisted draft`);
    } finally { await second.unmount(); }
  },

  // {"when":"language is set","observe":"the statement surface tokenizes and labels itself for that language, and QueryRequest.language carries it"}
  'query-editor:2:prop:language': async (c, env) => {
    let req: { language?: unknown } | undefined;
    const m = await withStatement(env, 'qe-lang', 'select 1', { language: 'sql', runner: (r: never) => { req = r; return Promise.resolve(OK); } });
    try {
      const code = need(partOf(m.host, 'code'), 'code part');
      if (code.getAttribute('data-language') !== 'sql') throw new Error(`${c.id}: the code part does not name the declared language (${code.getAttribute('data-language')})`);
      const surf = surfaceOf(m.host);
      if (surf.getAttribute('data-language') !== 'sql') throw new Error(`${c.id}: the statement surface does not tokenize for the declared language (${surf.getAttribute('data-language')})`);
      const label = q(m.host, '[data-part="code"] [data-part="label"]');
      if (!label || (label.textContent ?? '').trim() !== 'sql') throw new Error(`${c.id}: the statement surface is not labelled for the declared language`);
      if (surf.getAttribute('aria-labelledby') !== label.id) throw new Error(`${c.id}: the statement surface does not take its name from the language label`);
      if (!qa(m.host, '[data-part="surface"] span').length) throw new Error(`${c.id}: the surface tokenized nothing for the declared language`);
      await run(m.host);
      if (req?.language !== 'sql') throw new Error(`${c.id}: QueryRequest.language did not carry the declared language (${JSON.stringify(req?.language)})`);
    } finally { await m.unmount(); }
  },

  // {"when":"the run control is pressed","observe":"runner receives the QueryRequest and an abort signal, and the resolved QueryResult renders in the result-set"}
  'query-editor:2:prop:runner': async (c, env) => {
    let seen: { request?: { statement?: unknown }; signal?: unknown } | undefined;
    const m = await withStatement(env, 'qe-runner', 'select 1', {
      runner: (request: { statement?: unknown }, signal: unknown) => { seen = { request, signal }; return Promise.resolve(OK); },
    });
    try {
      await run(m.host);
      if (!seen) throw new Error(`${c.id}: the runner was not called`);
      if (seen.request?.statement !== 'select 1') throw new Error(`${c.id}: the runner received no QueryRequest carrying the statement`);
      if (!(seen.signal instanceof AbortSignal)) throw new Error(`${c.id}: the runner received no abort signal`);
      const rows = qa(m.host, 'tbody [data-part="row"]').length;
      if (rows !== OK.rows.length) throw new Error(`${c.id}: the resolved QueryResult did not render (${rows} rows)`);
      if (!q(partOf(m.host, 'result-set'), '[data-ui="paginated-table"]')) throw new Error(`${c.id}: the result-set holds no table`);
    } finally { await m.unmount(); }
  },

  // {"when":"destructiveGuard=true and the engine classifies the statement as destructive","observe":"the run control becomes a two-press confirm whose accessible name states the effect; the classification is shown as text"}
  'query-editor:2:prop:destructiveGuard': async (c, env) => {
    let runs = 0;
    const m = await withStatement(env, 'qe-guard', 'delete from orders', {
      destructiveGuard: true, classify: isDestructive, runner: () => { runs += 1; return Promise.resolve(OK); },
    });
    try {
      const badge = need(partOf(m.host, 'badge'), 'badge part');
      if (badge.hidden) throw new Error(`${c.id}: the classification is not shown as text`);
      if ((badge.textContent ?? '').trim() !== 'This statement changes data.') throw new Error(`${c.id}: the badge does not state the classification`);
      await click(controlOf(m.host)); await settle(40);
      if (runs !== 0) throw new Error(`${c.id}: the first press ran instead of asking for confirmation`);
      const after = need(controlOf(m.host), 'confirm control');
      if ((after.textContent ?? '').trim() !== 'Run anyway') throw new Error(`${c.id}: the run control did not become a two-press confirm`);
      if (!(after.getAttribute('aria-label') ?? '').includes('This statement changes data.')) throw new Error(`${c.id}: the confirm's accessible name does not state the effect`);
      await click(after); await settle();
      if (runs !== 1) throw new Error(`${c.id}: the second press did not run`);
    } finally { await m.unmount(); }
  },

  // {"when":"the engine returns more rows than maxRows","observe":"the footer renders the truncation notice naming the cap and the returned count"}
  'query-editor:2:prop:maxRows': async (c, env) => {
    const m = await withStatement(env, 'qe-cap', 'select 1', { maxRows: 500, runner: () => Promise.resolve(CAPPED) });
    try {
      await run(m.host);
      const notice = need(partOf(m.host, 'notice'), 'notice part');
      if (notice.hidden) throw new Error(`${c.id}: the truncation notice is not rendered`);
      const stated = `${notice.textContent ?? ''} ${notice.getAttribute('aria-label') ?? ''}`;
      if (!stated.includes('500')) throw new Error(`${c.id}: the truncation notice does not name the cap`);
      if (!stated.includes('5000')) throw new Error(`${c.id}: the truncation notice does not name the returned count`);
      const footer = need(q(m.host, 'footer[data-part="footer"]'), 'footer part');
      if (!(footer.textContent ?? '').includes('5000')) throw new Error(`${c.id}: the footer does not state the returned count`);
    } finally { await m.unmount(); }
  },

  // {"when":"readOnly=true","observe":"the statement surface renders read-only and the run control is absent from the DOM"}
  'query-editor:2:prop:readOnly': async (c, env) => {
    const m = await withStatement(env, 'qe-ro', 'select 1', { readOnly: true });
    try {
      if (qa(m.host, '[data-part="control"]').length !== 0) throw new Error(`${c.id}: the run control is present in the DOM under readOnly`);
      const surf = surfaceOf(m.host);
      if (surf.getAttribute('aria-readonly') !== 'true') throw new Error(`${c.id}: the statement surface does not render read-only`);
      if (!statesOf(rootOf(m.host)).includes('read-only')) throw new Error(`${c.id}: the frame does not carry the read-only state`);
    } finally { await m.unmount(); }
  },

  // {"when":"engine='postgres'","observe":"the runner's QueryRequest carries engine='postgres'"}
  'query-editor:2:prop:engine': async (c, env) => {
    let req: { engine?: unknown } | undefined;
    const m = await withStatement(env, 'qe-engine', 'select 1', { engine: 'postgres', runner: (r: never) => { req = r; return Promise.resolve(OK); } });
    try {
      await run(m.host);
      if (!req) throw new Error(`${c.id}: the runner was not called`);
      if (req.engine !== 'postgres') throw new Error(`${c.id}: the runner's QueryRequest carries engine=${JSON.stringify(req.engine)}`);
    } finally { await m.unmount(); }
  },

  // {"when":"classify returns true for the statement and destructiveGuard=true","observe":"running asks for confirmation before the runner is called"}
  'query-editor:2:prop:classify': async (c, env) => {
    let runs = 0;
    const m = await withStatement(env, 'qe-classify', 'delete from orders', {
      destructiveGuard: true, classify: () => true, runner: () => { runs += 1; return Promise.resolve(OK); },
    });
    try {
      await click(controlOf(m.host)); await settle(40);
      if (runs !== 0) throw new Error(`${c.id}: the runner was called before the confirmation was given`);
      await click(controlOf(m.host)); await settle();
      if (runs !== 1) throw new Error(`${c.id}: the confirmed press did not run`);
    } finally { await m.unmount(); }
  },

  // {"via":"click","on":"control"}
  'query-editor:2:event:onRun': async (c, env) => {
    const fired: Array<{ statement?: unknown }> = [];
    const m = await withStatement(env, 'qe-onrun', 'select 1', { onRun: (r: { statement?: unknown }) => fired.push(r) });
    try {
      await run(m.host);
      if (!fired.length) throw new Error(`${c.id}: pressing the run control did not emit onRun`);
      if (fired[fired.length - 1]?.statement !== 'select 1') throw new Error(`${c.id}: onRun did not carry the QueryRequest`);
    } finally { await m.unmount(); }
  },

  // {"via":"click","on":"control"}
  'query-editor:2:event:onCancel': async (c, env) => {
    let cancelled = 0;
    const m = await withStatement(env, 'qe-oncancel', 'select 1', { runner: () => new Promise<never>(() => {}), onCancel: () => { cancelled += 1; } });
    try {
      await click(controlOf(m.host)); await settle(40);
      const control = need(controlOf(m.host), 'run control');
      if ((control.textContent ?? '').trim() !== 'Cancel') throw new Error(`${c.id}: the run control does not read Cancel while a run is in flight`);
      await click(control); await settle(40);
      if (cancelled !== 1) throw new Error(`${c.id}: pressing the control while a run is in flight did not emit onCancel`);
    } finally { await m.unmount(); }
  },

  // {"via":"change","on":"result-set"}
  'query-editor:2:event:onResult': async (c, env) => {
    const fired: Array<{ rowCount?: unknown }> = [];
    const m = await withStatement(env, 'qe-onresult', 'select 1', { runner: () => Promise.resolve(OK), onResult: (r: { rowCount?: unknown }) => fired.push(r) });
    try {
      await run(m.host);
      if (!fired.length) throw new Error(`${c.id}: a resolved run did not emit onResult`);
      if (fired[fired.length - 1]?.rowCount !== OK.rowCount) throw new Error(`${c.id}: onResult did not carry the resolved QueryResult`);
    } finally { await m.unmount(); }
  },

  // {"via":"change","on":"result-set"}
  'query-editor:2:event:onError': async (c, env) => {
    const fired: unknown[] = [];
    const m = await withStatement(env, 'qe-onerror', 'select 1', { runner: () => Promise.resolve(SYNTAX), onError: (e: unknown) => fired.push(e) });
    try {
      await run(m.host);
      if (!fired.length) throw new Error(`${c.id}: a refused run did not emit onError`);
      const last = fired[fired.length - 1];
      if (typeof last !== 'string' || !last.includes('syntax error')) throw new Error(`${c.id}: onError did not carry the engine's message`);
    } finally { await m.unmount(); }
  },

  // parts -------------------------------------------------------------------
  // {"element":"header","multiplicity":"one"}
  'query-editor:2:part:header': partStep('header', 'header', 'one'),
  // {"element":"div","multiplicity":"one"}
  'query-editor:2:part:toolbar': partStep('toolbar', 'div', 'one'),
  // {"element":"div","multiplicity":"one"}
  'query-editor:2:part:code': partStep('code', 'div', 'one'),
  // {"element":"button","multiplicity":"many"}
  'query-editor:2:part:control': partStep('control', 'button', 'many'),
  // {"element":"div","multiplicity":"one"}
  'query-editor:2:part:panel': partStep('panel', 'div', 'one'),
  // {"element":"div[role=region]","multiplicity":"one"}
  'query-editor:2:part:result-set': partStep('result-set', 'div[role=region]', 'one'),
  // {"element":"tr","multiplicity":"many"}
  'query-editor:2:part:row': landedPartStep('row', 'tr', 'many'),
  // {"element":"td","multiplicity":"many"}
  'query-editor:2:part:cell': landedPartStep('cell', 'td', 'many'),
  // {"element":"th[scope=col]","multiplicity":"many"}
  'query-editor:2:part:column-header': landedPartStep('column-header', 'th[scope=col]', 'many'),
  // {"element":"footer","multiplicity":"one"}
  'query-editor:2:part:footer': partStep('footer', 'footer', 'one'),
  // {"element":"span","multiplicity":"many"}
  'query-editor:2:part:badge': partStep('badge', 'span', 'many'),
  // {"element":"span","multiplicity":"many"}
  'query-editor:2:part:indicator': partStep('indicator', 'span', 'many'),
  // {"element":"button","multiplicity":"many"}
  // The `trigger` part is the composed EmptyState's own control, so it renders in the frame that composes
  // it -- the empty result set -- and is asserted there, not in the resting frame.
  'query-editor:2:part:trigger': async (c, env) => {
    const m = await withStatement(env, 'qe-trigger', 'select 1', { runner: () => Promise.resolve(NONE) });
    try {
      await run(m.host);
      assertPart(m.host, 'trigger', 'button', 'many');
    } finally { await m.unmount(); }
  },
  // {"element":"hr","multiplicity":"many"}
  'query-editor:2:part:separator': partStep('separator', 'hr', 'many'),
  // {"element":"div","multiplicity":"one"}
  'query-editor:2:part:empty': partStep('empty', 'div', 'one'),
  // {"element":"div","multiplicity":"one"}
  'query-editor:2:part:error': partStep('error', 'div', 'one'),
  // {"element":"div","multiplicity":"many"}
  'query-editor:2:part:skeleton': async (c, env) => {
    const m = await withStatement(env, 'qe-skeleton', 'select 1', { runner: () => new Promise<never>(() => {}) });
    try {
      await run(m.host);
      assertPart(m.host, 'skeleton', 'div', 'many');
    } finally { await m.unmount(); }
  },
  // {"element":"p","multiplicity":"one"}
  'query-editor:2:part:notice': partStep('notice', 'p', 'one'),
  // {"element":"span","multiplicity":"one"}
  'query-editor:2:part:position': partStep('position', 'span', 'one'),
  // {"element":"button","multiplicity":"many"}
  'query-editor:2:part:error-action': partStep('error-action', 'button', 'many'),
  // {"element":"label","multiplicity":"one"}
  'query-editor:2:part:language': partStep('language', 'label', 'one'),

  // attrs -------------------------------------------------------------------
  // {"part":"result-set","element":"div[role=region]","attr":"role=region"}
  'query-editor:2:attr:result-set[role=region]': async (c, env) => {
    reset();
    const m = await mount(env);
    try {
      const rs = need(partOf(m.host, 'result-set'), 'result-set');
      if (rs.tagName.toLowerCase() !== 'div') throw new Error(`${c.id}: the result-set is a ${rs.tagName.toLowerCase()}, not a div`);
      if (rs.getAttribute('role') !== 'region') throw new Error(`${c.id}: the result-set does not carry role=region`);
    } finally { await m.unmount(); }
  },
  // {"part":"column-header","element":"th[scope=col]","attr":"scope=col"}
  'query-editor:2:attr:column-header[scope=col]': async (c, env) => {
    const m = await withStatement(env, 'qe-ch', 'select 1', { runner: () => Promise.resolve(OK) });
    try {
      await run(m.host);
      const heads = qa(m.host, 'th[data-part="column-header"]');
      if (!heads.length || heads.some((th) => th.getAttribute('scope') !== 'col')) throw new Error(`${c.id}: a column-header does not carry scope=col`);
    } finally { await m.unmount(); }
  },

  // states ------------------------------------------------------------------
  'query-editor:2:state:draft': async (c, env) => {
    const m = await withStatement(env, 'qe-draft', 'select 1');
    try {
      if (!statesOf(rootOf(m.host)).includes('draft')) throw new Error(`${c.id}: the frame is not in the draft state`);
    } finally { await m.unmount(); }
  },
  'query-editor:2:state:dirty': async (c, env) => {
    const m = await withStatement(env, 'qe-dirty', 'select 1');
    try {
      await edit(m.host, 'Enter');
      if (!statesOf(rootOf(m.host)).includes('dirty')) throw new Error(`${c.id}: an unrun edit is not the dirty state`);
    } finally { await m.unmount(); }
  },
  'query-editor:2:state:running': async (c, env) => {
    const m = await withStatement(env, 'qe-running', 'select 1', { runner: () => new Promise<never>(() => {}) });
    try {
      await run(m.host);
      if (!statesOf(rootOf(m.host)).includes('running')) throw new Error(`${c.id}: the frame is not in the running state`);
    } finally { await m.unmount(); }
  },
  'query-editor:2:state:succeeded': async (c, env) => {
    const m = await withStatement(env, 'qe-succeeded', 'select 1', { runner: () => Promise.resolve(OK) });
    try {
      await run(m.host);
      if (!statesOf(rootOf(m.host)).includes('succeeded')) throw new Error(`${c.id}: the frame is not in the succeeded state`);
    } finally { await m.unmount(); }
  },
  'query-editor:2:state:failed': async (c, env) => {
    const m = await withStatement(env, 'qe-failed', 'select 1', { runner: () => Promise.resolve(SYNTAX) });
    try {
      await run(m.host);
      if (!statesOf(rootOf(m.host)).includes('failed')) throw new Error(`${c.id}: the frame is not in the failed state`);
    } finally { await m.unmount(); }
  },
  'query-editor:2:state:empty': async (c, env) => {
    const m = await withStatement(env, 'qe-empty', 'select 1', { runner: () => Promise.resolve(NONE) });
    try {
      await run(m.host);
      if (!statesOf(rootOf(m.host)).includes('empty')) throw new Error(`${c.id}: the frame is not in the empty state`);
    } finally { await m.unmount(); }
  },
  'query-editor:2:state:loading': async (c, env) => {
    const m = await withStatement(env, 'qe-loading', 'select 1', { runner: () => new Promise<never>(() => {}) });
    try {
      await run(m.host);
      if (!statesOf(rootOf(m.host)).includes('loading')) throw new Error(`${c.id}: the frame is not in the loading state`);
    } finally { await m.unmount(); }
  },
  'query-editor:2:state:error': async (c, env) => {
    const m = await withStatement(env, 'qe-error', 'select 1', { runner: () => Promise.resolve(SYNTAX) });
    try {
      await run(m.host);
      if (!statesOf(rootOf(m.host)).includes('error')) throw new Error(`${c.id}: the frame is not in the error state`);
    } finally { await m.unmount(); }
  },
  'query-editor:2:state:read-only': async (c, env) => {
    const m = await withStatement(env, 'qe-readonly', 'select 1', { readOnly: true });
    try {
      if (!statesOf(rootOf(m.host)).includes('read-only')) throw new Error(`${c.id}: the frame is not in the read-only state`);
    } finally { await m.unmount(); }
  },

  // keys --------------------------------------------------------------------
  // {"template":"ui:query:draft:<editor id>","interpolate":"id"}
  'query-editor:2:key:ui:query:draft:<editor id>': async (c, env) => {
    reset();
    const m = await mount(env, { id: 'orders' });
    try {
      if (window.localStorage.getItem('ui:query:draft:orders') === null) throw new Error(`${c.id}: the draft was not written under the interpolated id`);
      if (window.localStorage.getItem('ui:query:draft:<editor id>') !== null) throw new Error(`${c.id}: the template was written literally, not interpolated`);
    } finally { await m.unmount(); }
  },

  // a11y --------------------------------------------------------------------
  // "region holding a query surface and a labelled result region"
  'query-editor:2:a11y:role': async (c, env) => {
    const m = await withStatement(env, 'qe-a11y', 'select 1 from orders');
    try {
      const rs = need(partOf(m.host, 'result-set'), 'result-set');
      if (rs.getAttribute('role') !== 'region') throw new Error(`${c.id}: the result region is not a region`);
      if (rs.getAttribute('aria-label') !== 'select 1 from orders') throw new Error(`${c.id}: the region is not labelled by the statement's first line (${JSON.stringify(rs.getAttribute('aria-label'))})`);
      if (!q(m.host, '[data-part="surface"]')) throw new Error(`${c.id}: the frame holds no query surface`);
    } finally { await m.unmount(); }
  },

  // keyboard ----------------------------------------------------------------
  // "moves through the toolbar, the statement surface, the first result cell and the footer"
  'query-editor:2:keyboard:Tab': async (c, env) => {
    const m = await withStatement(env, 'qe-tab', 'select 1', { runner: () => Promise.resolve(OK) });
    try {
      await run(m.host);
      const toolbar = need(partOf(m.host, 'toolbar'), 'toolbar');
      const surf = surfaceOf(m.host);
      const firstCell = need(qa(m.host, '[data-part="cell"]')[0], 'first result cell');
      const footer = need(q(m.host, 'footer[data-part="footer"]'), 'footer');
      if (!before(toolbar, surf)) throw new Error(`${c.id}: the tab order does not move from the toolbar to the statement surface`);
      if (!before(surf, firstCell)) throw new Error(`${c.id}: the tab order does not move from the statement surface to the first result cell`);
      if (!before(firstCell, footer)) throw new Error(`${c.id}: the tab order does not move from the first result cell to the footer`);
    } finally { await m.unmount(); }
  },
  // "activates the focused control (the run/cancel control or a toolbar trigger); inside the statement surface Enter inserts a newline"
  'query-editor:2:keyboard:Enter': async (c, env) => {
    const runs: Array<{ statement?: unknown }> = [];
    const m = await withStatement(env, 'qe-enter', 'select 1', {
      runner: () => Promise.resolve(OK),
      onRun: (r: { statement?: unknown }) => runs.push(r),
    });
    try {
      // The run control is a native button: Enter on it is the browser's own activation.
      const control = need(controlOf(m.host), 'run control') as HTMLButtonElement;
      if (control.tagName.toLowerCase() !== 'button') throw new Error(`${c.id}: the run control is not a native button`);
      if (control.type !== 'button') throw new Error(`${c.id}: the run control is not a plain button (type "${control.type}")`);

      // The statement surface is an editable element, so Enter there is the editor's own newline.
      const surf = surfaceOf(m.host);
      if (surf.getAttribute('contenteditable') !== 'true' && surf.tagName.toLowerCase() !== 'textarea') {
        throw new Error(`${c.id}: the statement surface is not an editable element`);
      }
      await focusOn(surf);
      await key(surf, 'Enter');
      await flush();
      if (runs.length !== 0) throw new Error(`${c.id}: Enter on the statement surface fired a run`);
      if (!/\n/.test(String(stored('qe-enter')?.text ?? ''))) throw new Error(`${c.id}: Enter on the statement surface did not insert a newline`);

      // ...and the control runs when activated, which is the route Enter drives on a native button.
      await click(controlOf(m.host));
      await settle();
      if (runs.length !== 1) throw new Error(`${c.id}: activating the run control did not run the statement`);
    } finally { await m.unmount(); }
  },
  // "runs the statement from anywhere in the surface, inserting nothing; inert while a run is in flight"
  'query-editor:2:keyboard:Mod-Enter': async (c, env) => {
    const runs: Array<{ statement?: unknown }> = [];
    const m = await withStatement(env, 'qe-modenter', 'select 1', { onRun: (r: { statement?: unknown }) => runs.push(r) });
    try {
      const surf = surfaceOf(m.host);
      await focusOn(surf);
      await key(surf, 'Enter', { metaKey: true });
      await settle();
      if (runs.length !== 1) throw new Error(`${c.id}: Mod-Enter did not run the statement`);
      if (surfaceText(m.host) !== 'select1') throw new Error(`${c.id}: Mod-Enter inserted text into the statement`);
    } finally { await m.unmount(); }

    const pending: unknown[] = [];
    const b = await withStatement(env, 'qe-modenter2', 'select 1', { runner: () => new Promise<never>(() => {}), onRun: (r: unknown) => pending.push(r) });
    try {
      const surf = surfaceOf(b.host);
      await focusOn(surf);
      await key(surf, 'Enter', { metaKey: true }); await settle(40);
      await key(surf, 'Enter', { metaKey: true }); await settle(40);
      if (pending.length !== 1) throw new Error(`${c.id}: Mod-Enter was not inert while a run is in flight`);
    } finally { await b.unmount(); }
  },
  // "in the destructive confirm, dismisses the confirm and returns focus to the run control"
  'query-editor:2:keyboard:Escape': async (c, env) => {
    const m = await withStatement(env, 'qe-escape', 'delete from orders', { destructiveGuard: true, classify: isDestructive });
    try {
      await click(controlOf(m.host)); await settle(40);
      const confirm = need(controlOf(m.host), 'confirm control');
      if ((confirm.textContent ?? '').trim() !== 'Run anyway') throw new Error(`${c.id}: the destructive confirm did not open`);
      await focusOn(confirm);
      await key(confirm, 'Escape'); await settle(40);
      const after = need(controlOf(m.host), 'run control');
      if ((after.textContent ?? '').trim() !== 'Run') throw new Error(`${c.id}: Escape did not dismiss the confirm`);
      if (qa(m.host, '[data-part="control"]').length !== 1) throw new Error(`${c.id}: the dismiss control stayed in the DOM`);
      if (m.host.ownerDocument.activeElement !== after) throw new Error(`${c.id}: Escape did not return focus to the run control`);
    } finally { await m.unmount(); }
  },

  // focus -------------------------------------------------------------------
  // "the statement surface"
  'query-editor:2:focus:entry': async (c, env) => {
    reset();
    const m = await mount(env);
    try {
      const surf = surfaceOf(m.host);
      if (surf.tabIndex !== 0) throw new Error(`${c.id}: the statement surface is not the tab stop focus enters through`);
      await focusOn(surf);
      if (m.host.ownerDocument.activeElement !== surf) throw new Error(`${c.id}: focus does not land on the statement surface`);
    } finally { await m.unmount(); }
  },
  // "the run control after a result or a failure"
  'query-editor:2:focus:return': async (c, env) => {
    const m = await withStatement(env, 'qe-focusret', 'select 1', { runner: () => Promise.resolve(OK) });
    try {
      const surf = surfaceOf(m.host);
      await focusOn(surf);
      await key(surf, 'Enter', { metaKey: true });
      await settle();
      if (m.host.ownerDocument.activeElement !== controlOf(m.host)) throw new Error(`${c.id}: focus did not return to the run control after a result`);
    } finally { await m.unmount(); }
  },

  // motion ------------------------------------------------------------------
  'query-editor:2:motion:loading': async (c, env) => {
    const m = await withStatement(env, 'qe-motion-load', 'select 1', { runner: () => new Promise<never>(() => {}) });
    try {
      await run(m.host);
      if (!qa(m.host, '[data-part="skeleton"]').some((e) => /ds-skeleton-shimmer/.test(cls(e)))) {
        throw new Error(`${c.id}: the loading result-set carries no shimmer`);
      }
    } finally { await m.unmount(); }
  },
  'query-editor:2:motion:running': async (c, env) => {
    const m = await withStatement(env, 'qe-motion-run', 'select 1', { runner: () => new Promise<never>(() => {}) });
    try {
      await run(m.host);
      if (!qa(m.host, '[data-part="skeleton"]').some((e) => /ds-skeleton-shimmer/.test(cls(e)))) {
        throw new Error(`${c.id}: the running result-set carries no shimmer`);
      }
    } finally { await m.unmount(); }
  },
  // "the result-set skeleton shimmer is disabled; the region shows a static placeholder"
  'query-editor:2:motion:reducedMotion': async (c, env) => {
    const m = await withStatement(env, 'qe-motion-reduced', 'select 1', { runner: () => new Promise<never>(() => {}) });
    try {
      await run(m.host);
      const region = need(partOf(m.host, 'result-set'), 'result-set');
      const block = qa(region, '[data-part="skeleton"]').find((e) => /ds-skeleton-shimmer/.test(cls(e)));
      if (!block) throw new Error(`${c.id}: the region shows no skeleton block with a shimmer to suspend`);
      if (block.style.animation) throw new Error(`${c.id}: the shimmer is an inline animation ("${block.style.animation}"), which no media query can suspend`);
      if (!/background-color:var\(--color-skeleton-ink/.test(cls(block))) throw new Error(`${c.id}: the placeholder reserves no static ink, so it is not a placeholder once the shimmer is suspended`);
    } finally { await m.unmount(); }
  },

  // target ------------------------------------------------------------------
  // {"minW":44,"minH":44}
  'query-editor:2:target:min': async (c, env) => {
    const { minW, minH } = c.fact as { minW: number; minH: number };
    if (minW !== 44 || minH !== 44) throw new Error('the case does not state the declared 44x44 touch floor');
    reset();
    const m = await mount(env);
    try {
      const HEIGHT = /min-h-\[(?:44px|var\(--component-[\w-]+\))\]/;
      const WIDTH = /(?:min-w-\[(?:44px|var\(--component-[\w-]+\))\]|w-full)/;
      const controls = qa(m.host, 'button[data-part="control"], button[data-part="error-action"]');
      if (!controls.length) throw new Error(`${c.id}: no control renders to carry the 44px floor`);
      for (const el of controls) {
        if (!HEIGHT.test(cls(el)) || !WIDTH.test(cls(el))) throw new Error(`${c.id}: a control does not declare the 44px hit-area floor (${cls(el)})`);
      }
    } finally { await m.unmount(); }
  },

  // group 3 -----------------------------------------------------------------
  'query-editor:3:extra-props:QueryEditor': async (c, _env) => {
    const e = entry(c.component, c.subject, 'query-editor/QueryEditor');
    const own = ownProps(componentSource(e), e.export);
    if (!own.length) throw new Error(`${c.id}: no ${e.export}Props interface found in ${e.fileRel}.tsx`);
    const declared = new Set([...e.props.map((p) => p.name), ...e.events.map((x) => x.name)]);
    const extra = own.filter((n) => !declared.has(n));
    if (extra.length) throw new Error(`${c.id}: ${e.export} declares undeclared prop(s): ${extra.join(', ')}`);
  },
  'query-editor:3:extra-events:QueryEditor': async (c, _env) => {
    const e = entry(c.component, c.subject, 'query-editor/QueryEditor');
    const handlers = ownProps(componentSource(e), e.export).filter((n) => /^on[A-Z]/.test(n));
    const declared = new Set(e.events.map((x) => x.name));
    const extra = handlers.filter((n) => !declared.has(n));
    if (extra.length) throw new Error(`${c.id}: ${e.export} declares undeclared event(s): ${extra.join(', ')}`);
  },
  'query-editor:3:extra-keys:QueryEditor': async (c, _env) => {
    const e = entry(c.component, c.subject, 'query-editor/QueryEditor');
    const declared = e.keys.map((k) => k.template);
    const used = [...withoutComments(componentSource(e)).matchAll(/['"`](ui:[^'"`]+)['"`]/g)].map((m) => m[1]);
    const extra = used.filter((k) => !declared.includes(k));
    if (extra.length) throw new Error(`${c.id}: ${e.export} writes undeclared persistence key(s): ${extra.join(', ')}`);
  },

  // geometry ----------------------------------------------------------------
  // {"kind":"inset","a":"header","b":"footer"}
  'query-editor:geometry:inset:header': async (c, env) => {
    reset();
    const m = await mount(env);
    try {
      const a = need(partOf(m.host, 'header'), 'header');
      const b = need(q(m.host, 'footer[data-part="footer"]'), 'footer');
      if (Math.abs(a.getBoundingClientRect().left - b.getBoundingClientRect().left) > 1) throw new Error(`${c.id}: the header inset does not agree with its footer`);
      if (!/\bw-full\b/.test(cls(a)) || !/\bw-full\b/.test(cls(b))) throw new Error(`${c.id}: the header and footer do not share the frame's full-width inset`);
    } finally { await m.unmount(); }
  },
  // {"kind":"fill","a":"root"}
  'query-editor:geometry:fill': async (c, env) => {
    reset();
    const m = await mount(env);
    try {
      const root = rootOf(m.host);
      const cs = getComputedStyle(m.host);
      const given = m.host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
      if (given - root.getBoundingClientRect().width > 2) throw new Error(`${c.id}: the root does not fill the room it is given`);
      if (!/\bw-full\b/.test(cls(root))) throw new Error(`${c.id}: the root does not declare the full-width fill`);
    } finally { await m.unmount(); }
  },
  // {"kind":"containing-block","a":"root"}
  'query-editor:geometry:containing-block': async (c, env) => {
    reset();
    const m = await mount(env);
    try {
      const root = rootOf(m.host);
      const position = getComputedStyle(root).position;
      if (position === 'fixed' || position === 'absolute') {
        const parent = root.parentElement;
        const box = parent ? parent.getBoundingClientRect() : null;
        if ((box?.width ?? 0) * (box?.height ?? 0) <= 0) throw new Error(`${c.id}: the containing block has no extent`);
      }
    } finally { await m.unmount(); }
  },
};
