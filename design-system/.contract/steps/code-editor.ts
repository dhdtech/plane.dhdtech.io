// Steps for code-editor: one per prose fact. Each step asserts the fact its own case states, against the
// frame the shipped CodeEditor renders under jsdom. The document, the selection and every editing
// transaction belong to CodeMirror; what this suite reads is the frame CodeMirror lands in the DOM, plus the
// one seam the page owns: the `onReady` handle, whose `setText` enters as a transaction.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { CodeEditor } from '../../code-editor/CodeEditor';
import type { Env, Step } from '../runtime';

/* ------------------------------------------------------------------ helpers */

const q = (p: ParentNode, sel: string): HTMLElement | null => p.querySelector(sel) as HTMLElement | null;
const need = (el: HTMLElement | null, what: string): HTMLElement => {
  if (!el) throw new Error(`missing ${what}`);
  return el;
};
const flush = (): Promise<void> => act(async () => { await new Promise((r) => setTimeout(r, 0)); });
const rootOf = (host: ParentNode): HTMLElement => need(q(host, '[data-part="root"]'), '[data-part="root"]');
const partOf = (host: ParentNode, name: string): HTMLElement | null => q(host, `[data-part="${name}"]`);
const surfaceOf = (host: ParentNode): HTMLElement => need(q(host, '[data-part="surface"]'), '[data-part="surface"]');
const labelOf = (host: ParentNode): HTMLElement => need(q(host, '[data-part="label"]'), '[data-part="label"]');
const editorOf = (host: ParentNode): HTMLElement => need(q(host, '[data-part="editor"]'), '[data-part="editor"]');
const statesOf = (el: HTMLElement): string[] => (el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
const key = (el: EventTarget, k: string): Promise<void> =>
  act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); });

/** The mount under test: the fixture args, plus the case's overrides, one flush after. */
const mount = async (env: Env, overrides: Record<string, unknown> = {}) => {
  const m = await env.mount({ ...env.args, ...overrides });
  await flush();
  return m;
};

/** A `part` case: the element and its declared multiplicity, read off the mount host. */
const partStep = (name: string, element: string, mult: 'one' | 'many'): Step => async (_c, env) => {
  const { host, unmount } = await mount(env);
  try {
    const n = host.querySelectorAll(`${element}[data-part="${name}"]`).length;
    if (mult === 'one' ? n !== 1 : n < 1) throw new Error(`part ${name}: expected ${mult} of ${element}[data-part="${name}"], found ${n}`);
  } finally { await unmount(); }
};

/* --- source-level surface: `extra-props` / `extra-events` / `extra-keys` are declarations, not render
--- output, so they are read off the component source and weighed against the contract entry -- never off
--- the DOM. The `CodeEditorProps` interface is the surface's OWN members, never the `HTMLAttributes` it
--- extends. */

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

/* ------------------------------------------------------------------ the steps */

export const steps: Record<string, Step> = {
  // {"when":"id is set","observe":"the wrapper element carries it, so two surfaces on one page are told apart by their own element"}
  'code-editor:2:prop:id': async (c, env) => {
    const m = await mount(env, { id: 'statement-a' });
    try {
      const root = rootOf(m.host);
      if (root.id !== 'statement-a') throw new Error(`${c.id}: the wrapper carries id "${root.id}", not the declared one`);
      if (root.getAttribute('data-ui') !== 'code-editor') throw new Error(`${c.id}: the wrapper is not the surface's own element (data-ui="${root.getAttribute('data-ui')}")`);
    } finally { await m.unmount(); }
  },

  // {"when":"language is set","observe":"the surface tokenizes and highlights that language; a name outside the union is not a value this prop accepts"}
  'code-editor:2:prop:language': async (c, env) => {
    const m = await mount(env, { language: 'sql' });
    try {
      const surface = surfaceOf(m.host);
      if (surface.getAttribute('data-language') !== 'sql') throw new Error(`${c.id}: the surface does not name the declared grammar (data-language="${surface.getAttribute('data-language')}")`);
      if (!surface.querySelectorAll('span').length) throw new Error(`${c.id}: the surface tokenized nothing for a declared language`);
    } finally { await m.unmount(); }
    const bad = await mount(env, { language: 'cobol' });
    try {
      if (surfaceOf(bad.host).getAttribute('data-language')) throw new Error(`${c.id}: a name outside the union was accepted as a value`);
    } finally { await bad.unmount(); }
  },

  // {"when":"value is set at mount","observe":"the surface holds that text; the surface is uncontrolled after mount, so a later value never rewrites the document"}
  'code-editor:2:prop:value': async (c, env) => {
    const DOC = 'select 1';
    const LATER = 'select 2';
    const squeeze = (s: string) => s.replace(/\s+/g, '');
    let handle: { getText(): string } | undefined;
    const host = document.body.appendChild(document.createElement('div'));
    const r = createRoot(host);
    const draw = (value: string) => act(async () => {
      r.render(createElement(CodeEditor as never, { ...env.args, value, onReady: (h: { getText(): string }) => { handle = h; } }));
    });
    try {
      await draw(DOC); await flush();
      if (squeeze(surfaceOf(host).textContent ?? '') !== squeeze(DOC)) throw new Error(`${c.id}: the surface does not hold the value it mounted with`);
      await draw(LATER); await flush();
      if (handle?.getText() !== DOC) throw new Error(`${c.id}: a later value rewrote the document through the uncontrolled surface`);
      if (squeeze(surfaceOf(host).textContent ?? '') !== squeeze(DOC)) throw new Error(`${c.id}: a later value rewrote the surface`);
    } finally { await act(async () => { r.unmount(); }); host.remove(); }
  },

  // {"when":"readOnly=true","observe":"the surface refuses every editing transaction while selection and copy still work, and announces itself read-only through aria-readonly"}
  'code-editor:2:prop:readOnly': async (c, env) => {
    let ro: { getText(): string } | undefined;
    const locked = await mount(env, { value: 'aaa', readOnly: true, indentWithTab: true, onReady: (h: { getText(): string }) => { ro = h; } });
    try {
      const surface = surfaceOf(locked.host);
      if (surface.getAttribute('aria-readonly') !== 'true') throw new Error(`${c.id}: the surface does not announce itself read-only (aria-readonly="${surface.getAttribute('aria-readonly')}")`);
      if (!statesOf(editorOf(locked.host)).includes('read-only')) throw new Error(`${c.id}: the read-only state does not ride on the editor part`);
      if (surface.getAttribute('contenteditable') !== 'true') throw new Error(`${c.id}: the surface stopped being a text surface, so selection and copy are gone`);
      if (surface.tabIndex !== 0) throw new Error(`${c.id}: the read-only surface is not focusable, so its text cannot be selected`);
      surface.focus();
      await key(surface, 'Tab'); await flush();
      if (ro?.getText() !== 'aaa') throw new Error(`${c.id}: the read-only surface accepted an editing transaction`);
    } finally { await locked.unmount(); }
    // The control: the SAME key edits the document when the surface is writable, so the refusal above is a
    // refusal and not a dead key.
    let free: { getText(): string } | undefined;
    const open = await mount(env, { value: 'aaa', indentWithTab: true, onReady: (h: { getText(): string }) => { free = h; } });
    try {
      const surface = surfaceOf(open.host);
      surface.focus();
      await key(surface, 'Tab'); await flush();
      if (free?.getText() === 'aaa') throw new Error(`${c.id}: the writable control did not edit, so the read-only refusal proves nothing`);
    } finally { await open.unmount(); }
  },

  // {"when":"ariaLabel is set","observe":"the label part renders it and the surface takes its name from that part through aria-labelledby, stated once"}
  'code-editor:2:prop:ariaLabel': async (c, env) => {
    const m = await mount(env, { ariaLabel: 'Statement' });
    try {
      const label = labelOf(m.host);
      if (label.textContent !== 'Statement') throw new Error(`${c.id}: the label part does not render the name (got "${label.textContent}")`);
      if (!label.id) throw new Error(`${c.id}: the label part carries no id for the surface to reference`);
      const surface = surfaceOf(m.host);
      if (surface.getAttribute('aria-labelledby') !== label.id) throw new Error(`${c.id}: the surface does not take its name from the label part`);
      if (surface.hasAttribute('aria-label')) throw new Error(`${c.id}: the name is stated twice -- on the surface as well as on the label part`);
      if (m.host.querySelectorAll('[data-part="label"]').length !== 1) throw new Error(`${c.id}: the name is stated on more than one label part`);
    } finally { await m.unmount(); }
  },

  // {"when":"height is set","observe":"the wrapper takes that height and the editor fills it"}
  'code-editor:2:prop:height': async (c, env) => {
    const m = await mount(env, { height: '320px' });
    try {
      const root = rootOf(m.host);
      if (root.style.height !== '320px') throw new Error(`${c.id}: the wrapper does not take the declared height (style.height="${root.style.height}")`);
      const host = q(root, ':scope > div');
      if (!host || !/\bh-full\b/.test(host.className) || !/\bw-full\b/.test(host.className)) throw new Error(`${c.id}: the mount point does not fill the wrapper`);
      if (!host.querySelector('[data-part="editor"]')) throw new Error(`${c.id}: the editor does not fill the wrapper`);
    } finally { await m.unmount(); }
  },

  // {"when":"lineNumbers=false","observe":"no gutter is rendered and the text starts at the surface's own edge"}
  'code-editor:2:prop:lineNumbers': async (c, env) => {
    const on = await mount(env);
    try {
      if (!on.host.querySelector('.cm-gutters')) throw new Error(`${c.id}: the default frame renders no gutter to turn off`);
    } finally { await on.unmount(); }
    const off = await mount(env, { lineNumbers: false });
    try {
      if (off.host.querySelector('.cm-gutters')) throw new Error(`${c.id}: a gutter rendered with lineNumbers=false`);
    } finally { await off.unmount(); }
  },

  // {"when":"wrap=true","observe":"a long line soft-wraps instead of widening the scroller's scroll width"}
  'code-editor:2:prop:wrap': async (c, env) => {
    const off = await mount(env, { wrap: false });
    try {
      const ws = getComputedStyle(surfaceOf(off.host)).whiteSpace;
      if (ws !== 'pre') throw new Error(`${c.id}: a frame without wrap does not preserve the line (white-space="${ws}")`);
    } finally { await off.unmount(); }
    const on = await mount(env, { wrap: true });
    try {
      const ws = getComputedStyle(surfaceOf(on.host)).whiteSpace;
      if (!/pre-wrap|break-spaces|pre-line/.test(ws)) throw new Error(`${c.id}: a long line does not soft-wrap with wrap=true (white-space="${ws}")`);
    } finally { await on.unmount(); }
  },

  // {"when":"placeholder is set and the document is empty","observe":"the placeholder part renders the text and leaves the DOM as soon as the document holds one character"}
  'code-editor:2:prop:placeholder': async (c, env) => {
    const empty = await mount(env, { value: '', placeholder: 'Write SQL here' });
    try {
      const ph = need(partOf(empty.host, 'placeholder'), 'placeholder part');
      if (ph.textContent !== 'Write SQL here') throw new Error(`${c.id}: the placeholder part does not render the text (got "${ph.textContent}")`);
    } finally { await empty.unmount(); }
    const typed = await mount(env, { value: 'x', placeholder: 'Write SQL here' });
    try {
      if (partOf(typed.host, 'placeholder')) throw new Error(`${c.id}: the placeholder part stayed in the DOM once the document held a character`);
    } finally { await typed.unmount(); }
  },

  // {"when":"autoFocus=true","observe":"the surface holds focus at mount"}
  'code-editor:2:prop:autoFocus': async (c, env) => {
    const m = await mount(env, { autoFocus: true });
    try {
      if (m.host.ownerDocument.activeElement !== surfaceOf(m.host)) throw new Error(`${c.id}: the surface does not hold focus at mount`);
    } finally { await m.unmount(); }
  },

  // {"when":"indentWithTab=true","observe":"Tab indents inside the surface and Escape then Tab is the way out; false leaves Tab to the page, so the surface is never a keyboard trap"}
  'code-editor:2:prop:indentWithTab': async (c, env) => {
    let txt: { getText(): string } | undefined;
    const on = await mount(env, { value: 'aaa', indentWithTab: true, onReady: (h: { getText(): string }) => { txt = h; } });
    try {
      const surface = surfaceOf(on.host);
      surface.focus();
      await key(surface, 'Tab'); await flush();
      const indented = txt?.getText();
      if (!indented || indented === 'aaa') throw new Error(`${c.id}: Tab did not indent inside the surface`);
      await key(surface, 'Escape'); await flush();
      await key(surface, 'Tab'); await flush();
      if (txt?.getText() !== indented) throw new Error(`${c.id}: Escape then Tab did not leave the surface -- it is a keyboard trap`);
    } finally { await on.unmount(); }
    txt = undefined;
    const off = await mount(env, { value: 'aaa', indentWithTab: false, onReady: (h: { getText(): string }) => { txt = h; } });
    try {
      const surface = surfaceOf(off.host);
      surface.focus();
      let swallowed = false;
      surface.addEventListener('keydown', (e) => { if ((e as KeyboardEvent).key === 'Tab') swallowed = (e as KeyboardEvent).defaultPrevented; });
      await key(surface, 'Tab'); await flush();
      if (txt?.getText() !== 'aaa') throw new Error(`${c.id}: Tab edited the document with indentWithTab off`);
      if (swallowed) throw new Error(`${c.id}: Tab was swallowed instead of left to the page`);
    } finally { await off.unmount(); }
  },

  // {"via":"change","on":"surface"}
  'code-editor:2:event:onChange': async (c, env) => {
    const TEXT = 'select 1 from orders';
    let txt: { getText(): string; setText(next: string): void } | undefined;
    const seen: string[] = [];
    const m = await mount(env, {
      onReady: (h: { getText(): string; setText(next: string): void }) => { txt = h; },
      onChange: (t: string) => seen.push(t),
    });
    try {
      need(txt as unknown as HTMLElement | null, 'onReady handle').setText(TEXT);
      await flush();
      if (!seen.length) throw new Error(`${c.id}: a document change on the surface did not emit onChange`);
      if (seen[seen.length - 1] !== TEXT) throw new Error(`${c.id}: onChange did not carry the new document (got ${JSON.stringify(seen[seen.length - 1])})`);
    } finally { await m.unmount(); }
  },

  // {"via":"change","on":"surface"}
  'code-editor:2:event:onCursor': async (c, env) => {
    let txt: { getText(): string; setText(next: string): void } | undefined;
    const positions: Array<{ line?: unknown; column?: unknown; selectionLength?: unknown }> = [];
    const m = await mount(env, {
      onReady: (h: { getText(): string; setText(next: string): void }) => { txt = h; },
      onCursor: (p: { line?: unknown; column?: unknown; selectionLength?: unknown }) => positions.push(p),
    });
    try {
      txt?.setText('select 1');
      await flush();
      const last = positions[positions.length - 1];
      if (!last) throw new Error(`${c.id}: a change on the surface did not emit onCursor`);
      if (typeof last.line !== 'number' || typeof last.column !== 'number' || typeof last.selectionLength !== 'number') {
        throw new Error(`${c.id}: onCursor did not carry the declared { line, column, selectionLength } shape (got ${JSON.stringify(last)})`);
      }
    } finally { await m.unmount(); }
  },

  // {"via":"mount","on":"surface"}
  'code-editor:2:event:onReady': async (c, env) => {
    const DOC = 'select 1';
    let handle: Record<string, unknown> | undefined;
    const m = await mount(env, { value: DOC, onReady: (h: Record<string, unknown>) => { handle = h; } });
    try {
      if (!handle) throw new Error(`${c.id}: onReady did not fire at mount`);
      for (const name of ['getText', 'setText', 'focus', 'position']) {
        if (typeof handle[name] !== 'function') throw new Error(`${c.id}: the onReady handle is missing ${name}()`);
      }
      if ((handle.getText as () => string)() !== DOC) throw new Error(`${c.id}: the handle does not expose the document the surface mounted with`);
    } finally { await m.unmount(); }
  },

  // parts -------------------------------------------------------------------
  // {"element":"div.cm-editor","multiplicity":"one"}
  'code-editor:2:part:editor': partStep('editor', 'div.cm-editor', 'one'),
  // {"element":"div[contenteditable=true]","multiplicity":"one"}
  'code-editor:2:part:surface': partStep('surface', 'div[contenteditable="true"]', 'one'),
  // {"element":"span","multiplicity":"one"}
  'code-editor:2:part:label': partStep('label', 'span', 'one'),

  // {"part":"surface","element":"div[contenteditable=true]","attr":"contenteditable=true"}
  'code-editor:2:attr:surface[contenteditable=true]': async (c, env) => {
    const m = await mount(env);
    try {
      const surface = surfaceOf(m.host);
      if (surface.tagName.toLowerCase() !== 'div') throw new Error(`${c.id}: the surface is a ${surface.tagName.toLowerCase()}, not a div`);
      if (surface.getAttribute('contenteditable') !== 'true') throw new Error(`${c.id}: the surface does not carry contenteditable="true" (got "${surface.getAttribute('contenteditable')}")`);
    } finally { await m.unmount(); }
  },

  // {"element":"div","multiplicity":"many"}
  'code-editor:2:part:placeholder': async (c, env) => {
    const m = await mount(env, { value: '', placeholder: 'Write SQL here' });
    try {
      const ph = need(partOf(m.host, 'placeholder'), 'placeholder part');
      if (ph.tagName.toLowerCase() !== 'div') throw new Error(`${c.id}: the placeholder part is a ${ph.tagName.toLowerCase()}, not a div`);
    } finally { await m.unmount(); }
  },

  // a11y --------------------------------------------------------------------
  // "a labelled code editing surface"
  'code-editor:2:a11y:role': async (c, env) => {
    const m = await mount(env);
    try {
      const surface = surfaceOf(m.host);
      if (surface.getAttribute('role') !== 'textbox') throw new Error(`${c.id}: the surface is not a textbox (role="${surface.getAttribute('role')}")`);
      if (surface.getAttribute('aria-multiline') !== 'true') throw new Error(`${c.id}: the code surface is not announced as multiline`);
      const label = labelOf(m.host);
      if (surface.getAttribute('aria-labelledby') !== label.id) throw new Error(`${c.id}: the surface is not named by the label part`);
      if (!(label.textContent ?? '').trim()) throw new Error(`${c.id}: the label part that names the surface is empty`);
    } finally { await m.unmount(); }
  },

  // focus -------------------------------------------------------------------
  // "the surface"
  'code-editor:2:focus:entry': async (c, env) => {
    const m = await mount(env);
    try {
      const surface = surfaceOf(m.host);
      if (surface.tabIndex !== 0) throw new Error(`${c.id}: the surface is not the tab stop the focus enters through`);
      surface.focus();
      await flush();
      if (m.host.ownerDocument.activeElement !== surface) throw new Error(`${c.id}: focus does not land on the surface`);
    } finally { await m.unmount(); }
  },

  // motion ------------------------------------------------------------------
  // "no motion"
  'code-editor:2:motion:reducedMotion': async (c, env) => {
    const m = await mount(env);
    try {
      // The declared path is "no motion": every motion utility the frame names is gated behind `motion-safe:`,
      // so it is disabled when motion is reduced. Scoped to the surface's OWN `data-ui`, so a primitive it
      // composes keeps its own motion.
      const scope = Array.from(m.host.querySelectorAll('[data-ui="code-editor"]')) as HTMLElement[];
      if (!scope.length) throw new Error(`${c.id}: the frame names no data-ui scope to read`);
      const ungated = scope
        .flatMap((el) => (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean))
        .filter((t) => (t.includes('animate') || t.includes('transition')) && !t.includes('motion-safe:'));
      if (ungated.length) throw new Error(`${c.id}: the frame names a motion utility outside motion-safe: (${ungated.join(', ')})`);
      const inline = scope.filter((el) => /(^|;)\s*(animation|transition)\s*:/.test(el.getAttribute('style') ?? ''));
      if (inline.length) throw new Error(`${c.id}: a frame element animates from inline style`);
    } finally { await m.unmount(); }
  },

  // target ------------------------------------------------------------------
  // {"minW":44,"minH":44}
  'code-editor:2:target:min': async (c, env) => {
    const { minW, minH } = c.fact as { minW: number; minH: number };
    if (minW !== 44 || minH !== 44) throw new Error('the case does not state the declared 44x44 touch floor');
    const m = await mount(env);
    try {
      // jsdom computes no boxes, so the floor is read off what the shipped frame names: the root fills its
      // full width (the 44px width floor) and takes the surface's own height token, which is 200px -- well
      // clear of the 44px height floor.
      const root = rootOf(m.host);
      if (!/\bw-full\b/.test(root.className)) throw new Error(`${c.id}: the root does not declare the full-width floor`);
      if (root.style.height !== 'var(--component-code-editor-height)') throw new Error(`${c.id}: the root does not name the declared height the floor reads (style.height="${root.style.height}")`);
    } finally { await m.unmount(); }
  },

  // group 3 -----------------------------------------------------------------
  'code-editor:3:extra-props:CodeEditor': async (c, _env) => {
    const e = entry(c.component, c.subject, 'code-editor/CodeEditor');
    const own = ownProps(componentSource(e), e.export);
    if (!own.length) throw new Error(`${c.id}: no ${e.export}Props interface found in ${e.fileRel}.tsx`);
    const declared = new Set([...e.props.map((p) => p.name), ...e.events.map((x) => x.name)]);
    const extra = own.filter((n) => !declared.has(n));
    if (extra.length) throw new Error(`${c.id}: ${e.export} declares undeclared prop(s): ${extra.join(', ')}`);
  },
  'code-editor:3:extra-events:CodeEditor': async (c, _env) => {
    const e = entry(c.component, c.subject, 'code-editor/CodeEditor');
    const handlers = ownProps(componentSource(e), e.export).filter((n) => /^on[A-Z]/.test(n));
    const declared = new Set(e.events.map((x) => x.name));
    const extra = handlers.filter((n) => !declared.has(n));
    if (extra.length) throw new Error(`${c.id}: ${e.export} declares undeclared event(s): ${extra.join(', ')}`);
  },
  'code-editor:3:extra-keys:CodeEditor': async (c, _env) => {
    const e = entry(c.component, c.subject, 'code-editor/CodeEditor');
    const declared = e.keys.map((k) => k.template);
    const used = [...componentSource(e).matchAll(/['"`](ui:[^'"`]+)['"`]/g)].map((m) => m[1]);
    const extra = used.filter((k) => !declared.includes(k));
    if (extra.length) throw new Error(`${c.id}: ${e.export} writes undeclared persistence key(s): ${extra.join(', ')}`);
  },

  // geometry ----------------------------------------------------------------
  // {"kind":"fill","a":"root"}
  'code-editor:geometry:fill': async (c, env) => {
    const m = await mount(env);
    try {
      const root = rootOf(m.host);
      const cs = getComputedStyle(m.host);
      const given = m.host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
      if (given - root.getBoundingClientRect().width > 2) throw new Error(`${c.id}: the root does not fill the room it is given`);
      if (!/\bw-full\b/.test(root.className)) throw new Error(`${c.id}: the root does not declare the full-width fill`);
    } finally { await m.unmount(); }
  },
  // {"kind":"containing-block","a":"root"}
  'code-editor:geometry:containing-block': async (c, env) => {
    const m = await mount(env);
    try {
      const root = rootOf(m.host);
      // A positioned frame is a containing block for its fixed/absolute descendants; a static one is not.
      const positioned = /\brelative\b/.test(root.className) || ['relative', 'absolute', 'fixed', 'sticky'].includes(getComputedStyle(root).position);
      if (!positioned) throw new Error(`${c.id}: the root is not a containing block for its positioned descendants`);
      if (getComputedStyle(root).position === 'fixed' || getComputedStyle(root).position === 'absolute') {
        const box = root.parentElement?.getBoundingClientRect() ?? null;
        if (!box || box.width * box.height <= 0) throw new Error(`${c.id}: the containing block has no extent`);
      }
    } finally { await m.unmount(); }
  },
};
