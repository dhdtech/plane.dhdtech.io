// Steps for diff-view: one per prose fact. Each step asserts the fact its own case states, against the frame
// the shipped DiffView renders under jsdom. jsdom computes no layout, so a box the contract declares at 44px
// is read off the token the shipped frame names for it, and a fact about geometry is read off the class the
// frame carries -- never off a zero rect.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act } from 'react';
import type { Env, Step } from '../runtime';

/* ------------------------------------------------------------------ helpers */

const q = (p: ParentNode, sel: string): HTMLElement | null => p.querySelector(sel) as HTMLElement | null;
const qa = (p: ParentNode, sel: string): HTMLElement[] => Array.from(p.querySelectorAll(sel)) as HTMLElement[];
const need = (el: HTMLElement | null, what: string): HTMLElement => {
  if (!el) throw new Error(`missing ${what}`);
  return el;
};
const flush = (): Promise<void> => act(async () => { await new Promise((r) => setTimeout(r, 0)); });
const click = (el: HTMLElement | null): Promise<void> => act(async () => { need(el, 'element').click(); });
const keydownOn = (el: EventTarget, k: string): Promise<void> =>
  act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); });

const CLEAR = (): void => window.localStorage.clear();
// The mount under test: a clean persisted draft every case, unless the case is ABOUT the persisted draft.
const mount = async (env: Env, overrides: Record<string, unknown> = {}) => {
  CLEAR();
  const m = await env.mount({ ...env.args, ...overrides });
  await flush();
  return m;
};
const mountKeep = async (env: Env, overrides: Record<string, unknown> = {}) => {
  const m = await env.mount({ ...env.args, ...overrides });
  await flush();
  return m;
};

const root = (host: ParentNode): HTMLElement => need(q(host, '[data-part="root"]'), '[data-part="root"]');
const stateOf = (host: ParentNode): string => root(host).getAttribute('data-state') ?? '';
const hasState = (host: ParentNode, token: string): boolean => stateOf(host).split(/\s+/).includes(token);
const lines = (host: ParentNode): HTMLElement[] => qa(host, '[data-part="diff-line"]');
const lineIn = (host: ParentNode, state: string): HTMLElement | null => q(host, `[data-part="diff-line"][data-state="${state}"]`);
/** A collapsed or expanded unchanged run: the only controls that carry `aria-expanded`. */
const gaps = (host: ParentNode): HTMLElement[] => qa(host, '[data-part="control"][aria-expanded]');
/** A per-change accept/reject control: a button part INSIDE a diff-line. */
const decisions = (host: ParentNode): HTMLElement[] => qa(host, '[data-part="diff-line"] button[data-part="control"]');
const buttonByText = (scope: ParentNode, text: string): HTMLElement | null =>
  qa(scope, 'button[data-part="control"]').find((b) => (b.textContent ?? '').trim() === text) ?? null;

/** The composed mode switch -- §15's SegmentedControl, not a hand-rolled pair of radios. */
const modeRadios = (host: ParentNode): HTMLElement[] => qa(host, '[data-ui="segmented-control"] [role="radio"]');
const modeRadio = (host: ParentNode, label: string): HTMLElement | null =>
  modeRadios(host).find((r) => (r.textContent ?? '').trim() === label) ?? null;
const setMode = async (host: ParentNode, label: string): Promise<void> => { await click(modeRadio(host, label)); await flush(); };

const SIDE = (version: string, content: string) => ({ label: 'Side', version, content });
const ch = (id: string, kind: string, before: unknown, after: unknown, wordSpans: unknown = null) =>
  ({ id, kind, before, after, path: 'f.py', decision: 'pending', wordSpans });
const run = (n: number, first = 0): Array<ReturnType<typeof ch>> =>
  Array.from({ length: n }, (_, i) => ch(`u${first + i}`, 'unchanged', SIDE('v12', 'x'), SIDE('v13', 'x')));

/** A mechanical `part` case: the element and its declared multiplicity, read off the mount host. */
const partStep = (name: string, element: string, mult: 'one' | 'many'): Step => async (_c, env) => {
  const { host, unmount } = await mount(env);
  try {
    const sel = `${element}[data-part="${name}"]`;
    const n = host.querySelectorAll(sel).length;
    if (mult === 'one' ? n !== 1 : n < 1) throw new Error(`part ${name}: expected ${mult} of ${sel}, found ${n}`);
  } finally { await unmount(); }
};

const st = (token: string): Step => async (c, env) => {
  const { host, unmount } = await mount(env);
  try {
    if (!hasState(host, token)) throw new Error(`${c.id}: the frame is not in the ${token} state (data-state="${stateOf(host)}")`);
  } finally { await unmount(); }
};

/* --- source-level surface: `extra-props` / `extra-events` / `extra-keys` are declarations, not render output,
--- so they are read off the component source and weighed against the contract entry -- never off the DOM. */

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
/** The interface's OWN members -- the props it declares itself, never the `HTMLAttributes` it extends. */
const ownProps = (src: string, exportName: string): string[] => {
  const body = new RegExp(`interface\\s+${exportName}Props[\\s\\S]*?\\{([\\s\\S]*?)\\n\\}`).exec(src)?.[1] ?? '';
  return [...body.matchAll(/^\s*([A-Za-z_$][\w$]*)\s*\??\s*:/gm)].map((m) => m[1]);
};

/** An animation class must be declared ONLY inside the `prefers-reduced-motion: no-preference` media block. */
let CSS: string | null = null;
const css = (): string => { CSS ??= readFileSync(here('tailwind.css'), 'utf8'); return CSS; };
const gatedByReducedMotion = (cls: string): boolean => {
  const text = css();
  // The marker also appears in a prose comment above the block, so the read anchors on the marker that
  // actually opens a media query -- the one followed by `{`.
  const media = /@media\s*\(prefers-reduced-motion:\s*no-preference\)\s*\{/.exec(text);
  if (!media) return false;
  const at = media.index;
  const open = media.index + media[0].length - 1;
  let depth = 0, end = -1;
  for (let i = open; i < text.length; i += 1) {
    if (text[i] === '{') depth += 1;
    else if (text[i] === '}') { depth -= 1; if (depth === 0) { end = i; break; } }
  }
  const rule = new RegExp(`\\.${cls}\\s*\\{`);
  if (!rule.test(text.slice(open, end))) return false;
  return !rule.test(text.slice(0, at)); // never declared unconditionally
};

/* ------------------------------------------------------------------ the steps */

export const steps: Record<string, Step> = {
  // {"when":"two views share id","observe":"both read and write the same persisted mode"}
  'diff-view:2:prop:id': async (c, env) => {
    CLEAR();
    window.localStorage.setItem('ui:diff:mode:shared', JSON.stringify('side-by-side'));
    const a = await mountKeep(env, { id: 'shared' });
    try {
      if (root(a.host).getAttribute('data-mode') !== 'side-by-side') throw new Error(`${c.id}: a view of a shared id did not read the persisted mode`);
      await setMode(a.host, 'Inline');
      if (window.localStorage.getItem('ui:diff:mode:shared') !== JSON.stringify('inline')) throw new Error(`${c.id}: the shared id did not write the new mode`);
    } finally { await a.unmount(); }
    const b = await mountKeep(env, { id: 'shared' });
    try {
      if (root(b.host).getAttribute('data-mode') !== 'inline') throw new Error(`${c.id}: a second view of the same id did not read the shared write`);
    } finally { await b.unmount(); }
  },

  // {"when":"currentVersion is set and differs from after's version","observe":"the stale ribbon renders above the toolbar with the words Out of date"}
  'diff-view:2:prop:before': async (c, env) => {
    const { host, unmount } = await mount(env, { currentVersion: 'v14' });
    try {
      const ribbon = need(q(host, '[data-part="indicator"]'), 'stale ribbon');
      if (ribbon.hidden) throw new Error(`${c.id}: the stale ribbon is not rendered`);
      if (!(ribbon.textContent ?? '').includes('Out of date')) throw new Error(`${c.id}: the ribbon does not state Out of date`);
      const toolbar = need(q(host, '[data-part="toolbar"]'), 'toolbar');
      if (!(ribbon.compareDocumentPosition(toolbar) & Node.DOCUMENT_POSITION_FOLLOWING)) throw new Error(`${c.id}: the ribbon does not render above the toolbar`);
    } finally { await unmount(); }
  },

  // {"when":"after.version is the record's current version","observe":"the stale ribbon is absent"}
  'diff-view:2:prop:after': async (c, env) => {
    const { host, unmount } = await mount(env, { currentVersion: 'v13' });
    try {
      const ribbon = need(q(host, '[data-part="indicator"]'), 'stale ribbon');
      if (!ribbon.hidden) throw new Error(`${c.id}: the stale ribbon rendered while after.version is the current version`);
    } finally { await unmount(); }
  },

  // {"when":"a change has kind=unchanged","observe":"it renders as context and a run longer than contextLines collapses into one expander stating the hidden line count"}
  'diff-view:2:prop:changes': async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      if (!lines(host).some((l) => l.getAttribute('data-state') === 'unchanged')) throw new Error(`${c.id}: the unchanged change did not render as context`);
      const gs = gaps(host);
      if (gs.length !== 1) throw new Error(`${c.id}: the unchanged run did not collapse into one expander (${gs.length})`);
      if (gs[0].getAttribute('aria-expanded') !== 'false') throw new Error(`${c.id}: the collapsed run is not closed`);
      if (!/\d+ unchanged lines/.test(gs[0].textContent ?? '')) throw new Error(`${c.id}: the expander does not state how many lines it hides`);
    } finally { await unmount(); }
  },

  // {"when":"mode=side-by-side","observe":"each diff-line renders two diff-field parts, before on the left and after on the right, aligned row by row"}
  'diff-view:2:prop:mode': async (c, env) => {
    const { host, unmount } = await mount(env, { mode: 'side-by-side' });
    try {
      if (root(host).getAttribute('data-mode') !== 'side-by-side') throw new Error(`${c.id}: mode=side-by-side did not take`);
      for (const line of lines(host)) {
        const fields = qa(line, '[data-part="diff-field"]');
        if (fields.length !== 2) throw new Error(`${c.id}: a diff-line carried ${fields.length} diff-field parts, expected two`);
        if (fields[0].getAttribute('data-side') !== 'before') throw new Error(`${c.id}: the leading diff-field is not the before side`);
        if (fields[1].getAttribute('data-side') !== 'after') throw new Error(`${c.id}: the trailing diff-field is not the after side`);
      }
    } finally { await unmount(); }
  },

  // {"when":"the unchanged run between two changes exceeds contextLines","observe":"the middle of the run collapses into a single expander whose label states how many lines are hidden"}
  'diff-view:2:prop:contextLines': async (c, env) => {
    const changes = [ch('a', 'added', null, SIDE('v13', 'add')), ...run(5, 1), ch('r', 'removed', SIDE('v12', 'del'), null)];
    const { host, unmount } = await mount(env, { contextLines: 0, changes, allowDecision: false });
    try {
      const gs = gaps(host);
      if (gs.length !== 1) throw new Error(`${c.id}: the run between two changes did not collapse into one expander (${gs.length})`);
      if (!/5 unchanged lines/.test(gs[0].textContent ?? '')) throw new Error(`${c.id}: the expander label does not state the hidden count`);
    } finally { await unmount(); }
  },

  // {"when":"allowDecision is true","observe":"every added, removed or changed diff-line renders accept and reject controls and exposes the result through the change's decision field"}
  'diff-view:2:prop:allowDecision': async (c, env) => {
    const { host, unmount } = await mount(env, { allowDecision: true });
    try {
      for (const line of lines(host)) {
        const controls = qa(line, 'button[data-part="control"]');
        if (line.getAttribute('data-state') === 'unchanged') {
          if (controls.length) throw new Error(`${c.id}: an unchanged line carried a decision control`);
        } else if (controls.length !== 2) {
          throw new Error(`${c.id}: a ${line.getAttribute('data-state')} line carried ${controls.length} controls, expected accept and reject`);
        }
      }
      const changed = need(lineIn(host, 'changed'), 'changed line');
      await click(buttonByText(changed, 'Accept'));
      if (changed.getAttribute('data-decision') !== 'accepted') throw new Error(`${c.id}: the decision was not exposed through the change's decision field`);
    } finally { await unmount(); }
  },

  // {"when":"wordLevel is true","observe":"the delta part highlights only the changed token spans inside a changed line"}
  'diff-view:2:prop:wordLevel': async (c, env) => {
    const { host, unmount } = await mount(env, { wordLevel: true });
    try {
      const changed = need(lineIn(host, 'changed'), 'changed line');
      const deltas = qa(changed, '[data-part="delta"]');
      if (!deltas.length) throw new Error(`${c.id}: the changed line carries no delta part`);
      const marked = deltas.map((d) => d.textContent ?? '').join('');
      if (marked !== '"USD"') throw new Error(`${c.id}: the delta did not highlight only the changed token span (marked "${marked}")`);
      const value = need(q(changed, '[data-part="value"]'), 'value');
      if ((value.textContent ?? '') === marked) throw new Error(`${c.id}: the whole line was highlighted, not only the changed token`);
    } finally { await unmount(); }
  },

  // {"when":"loading is true","observe":"the body renders the diff skeleton at component.diff.line.height and the toolbar stays"}
  'diff-view:2:prop:loading': async (c, env) => {
    const { host, unmount } = await mount(env, { loading: true });
    try {
      if (!q(host, '[data-part="toolbar"]')) throw new Error(`${c.id}: the toolbar did not stay while loading`);
      const skeleton = need(q(host, '[data-part="skeleton"]'), 'skeleton');
      if (skeleton.closest('[hidden]')) throw new Error(`${c.id}: the skeleton is hidden while loading`);
      if (!skeleton.className.includes('min-h-[var(--component-diff-line-height)]')) throw new Error(`${c.id}: the skeleton does not reserve component.diff.line.height`);
      if (lines(host).length || gaps(host).length) throw new Error(`${c.id}: the body was drawn over the skeleton`);
    } finally { await unmount(); }
  },

  // {"when":"error is set","observe":"the error part replaces the body with the message and a Retry control"}
  'diff-view:2:prop:error': async (c, env) => {
    const { host, unmount } = await mount(env, { error: 'Boom failed' });
    try {
      const err = need(q(host, '[data-part="error"]'), 'error part');
      if (err.hidden) throw new Error(`${c.id}: the error part is hidden`);
      if (!(err.textContent ?? '').includes('Boom failed')) throw new Error(`${c.id}: the message was not shown`);
      if (!buttonByText(err, 'Retry')) throw new Error(`${c.id}: the error frame carries no Retry control`);
      if (lines(host).length) throw new Error(`${c.id}: the body was not replaced by the error frame`);
    } finally { await unmount(); }
  },

  // {"when":"currentVersion is set and differs from after's version","observe":"the toolbar renders the out-of-date notice and every decision control is disabled"}
  'diff-view:2:prop:currentVersion': async (c, env) => {
    const { host, unmount } = await mount(env, { currentVersion: 'v14' });
    try {
      const notice = need(q(host, '[data-part="indicator"]'), 'out-of-date notice');
      if (notice.hidden) throw new Error(`${c.id}: the toolbar did not render the out-of-date notice`);
      const controls = decisions(host);
      if (!controls.length) throw new Error(`${c.id}: no decision control to disable`);
      for (const b of controls) if (!(b as HTMLButtonElement).disabled) throw new Error(`${c.id}: a decision control is enabled while the diff is out of date`);
    } finally { await unmount(); }
  },

  // {"when":"narrow=true","observe":"the view renders inline only and the mode control is absent from the DOM"}
  'diff-view:2:prop:narrow': async (c, env) => {
    const { host, unmount } = await mount(env, { narrow: true });
    try {
      if (root(host).getAttribute('data-mode') !== 'inline') throw new Error(`${c.id}: a narrow view is not inline`);
      if (q(host, '[data-ui="segmented-control"]')) throw new Error(`${c.id}: the mode control is present on a narrow frame`);
      if (qa(host, '[data-part="diff-field"]').length) throw new Error(`${c.id}: a narrow frame rendered side-by-side fields`);
    } finally { await unmount(); }
  },

  // {"when":"the error frame is shown","observe":"activating the Retry control emits onRetry; the body is replaced by the message and that one control"}
  'diff-view:2:prop:onRetry': async (c, env) => {
    let retries = 0;
    const { host, unmount } = await mount(env, { error: 'Boom', onRetry: () => { retries += 1; } });
    try {
      const err = need(q(host, '[data-part="error"]'), 'error part');
      const controls = qa(err, 'button[data-part="control"]');
      if (controls.length !== 1) throw new Error(`${c.id}: the error frame carries ${controls.length} controls, expected one`);
      await click(controls[0]);
      if (retries < 1) throw new Error(`${c.id}: activating Retry did not emit onRetry`);
      if (lines(host).length) throw new Error(`${c.id}: the body was not replaced by the message`);
    } finally { await unmount(); }
  },

  // {"via":"activate","on":"diff-line"}
  'diff-view:2:event:onDecision': async (c, env) => {
    const fired: Array<{ changeId: string; decision: string }> = [];
    const { host, unmount } = await mount(env, { onDecision: (d: { changeId: string; decision: string }) => fired.push(d) });
    try {
      const changed = need(lineIn(host, 'changed'), 'changed line');
      await click(buttonByText(changed, 'Accept'));
      const last = fired.at(-1);
      if (!last || last.decision !== 'accepted' || last.changeId !== 'changed-1') throw new Error(`${c.id}: onDecision did not carry the change and its decision (${JSON.stringify(last)})`);
    } finally { await unmount(); }
  },

  // {"via":"change","on":"toolbar"}
  'diff-view:2:event:onModeChange': async (c, env) => {
    const fired: string[] = [];
    const { host, unmount } = await mount(env, { onModeChange: (m: string) => fired.push(m) });
    try {
      await setMode(host, 'Side by side');
      if (fired.at(-1) !== 'side-by-side') throw new Error(`${c.id}: onModeChange did not fire from the toolbar (${JSON.stringify(fired)})`);
    } finally { await unmount(); }
  },

  // {"via":"activate","on":"control"}
  'diff-view:2:event:onRetry': async (c, env) => {
    let fired = 0;
    const { host, unmount } = await mount(env, { error: 'Boom', onRetry: () => { fired += 1; } });
    try {
      await click(q(host, '[data-part="error"] button[data-part="control"]'));
      if (fired < 1) throw new Error(`${c.id}: onRetry did not fire from the retry control`);
    } finally { await unmount(); }
  },

  // parts -------------------------------------------------------------------
  'diff-view:2:part:toolbar': partStep('toolbar', 'div', 'one'),
  'diff-view:2:part:diff-line': partStep('diff-line', 'div', 'many'),
  'diff-view:2:part:field': partStep('field', 'span', 'many'),
  'diff-view:2:part:value': partStep('value', 'span', 'many'),
  'diff-view:2:part:delta': partStep('delta', 'mark', 'many'),
  'diff-view:2:part:marker': partStep('marker', 'span', 'many'),
  'diff-view:2:part:control': partStep('control', 'button', 'many'),
  // {"element":"span","multiplicity":"one"} -- the stale ribbon, a DIRECT child of the root. The composed
  // Button renders its own busy `indicator` slot on every control, so an unscoped read overcounts it.
  'diff-view:2:part:indicator': async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const own = Array.from(root(host).children).filter((el) => el.getAttribute('data-part') === 'indicator');
      if (own.length !== 1) throw new Error(`${c.id}: expected one [data-part="indicator"] on the root, found ${own.length}`);
      if (own[0].tagName.toLowerCase() !== 'span') throw new Error(`${c.id}: the indicator is not a <span>`);
    } finally { await unmount(); }
  },
  'diff-view:2:part:separator': partStep('separator', 'hr', 'many'),
  'diff-view:2:part:empty': partStep('empty', 'div', 'one'),
  'diff-view:2:part:error': partStep('error', 'div', 'one'),
  'diff-view:2:part:skeleton': partStep('skeleton', 'div', 'many'),

  // {"element":"div","multiplicity":"many"}  -- present only side by side
  'diff-view:2:part:diff-field': async (c, env) => {
    const { host, unmount } = await mount(env, { mode: 'side-by-side' });
    try {
      const n = host.querySelectorAll('div[data-part="diff-field"]').length;
      if (n < 1) throw new Error(`${c.id}: no div[data-part="diff-field"] in the side-by-side frame`);
    } finally { await unmount(); }
  },

  // {"element":"span","multiplicity":"many"}  -- rendered once a change is decided
  'diff-view:2:part:badge': async (c, env) => {
    const { host, unmount } = await mount(env, { allowDecision: true });
    try {
      const changed = need(lineIn(host, 'changed'), 'changed line');
      await click(buttonByText(changed, 'Accept'));
      const n = host.querySelectorAll('span[data-part="badge"]').length;
      if (n < 1) throw new Error(`${c.id}: no span[data-part="badge"] after a decision`);
    } finally { await unmount(); }
  },

  // states ------------------------------------------------------------------
  'diff-view:2:state:added': st('added'),
  'diff-view:2:state:removed': st('removed'),
  'diff-view:2:state:changed': st('changed'),
  'diff-view:2:state:unchanged': st('unchanged'),
  'diff-view:2:state:collapsed': st('collapsed'),
  'diff-view:2:state:stale': async (c, env) => {
    const { host, unmount } = await mount(env, { currentVersion: 'v14' });
    try {
      if (!hasState(host, 'stale')) throw new Error(`${c.id}: the frame is not in the stale state (data-state="${stateOf(host)}")`);
    } finally { await unmount(); }
  },
  'diff-view:2:state:expanded': async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      await click(need(gaps(host)[0], 'collapsed run'));
      if (!hasState(host, 'expanded')) throw new Error(`${c.id}: opening a run did not put the frame in the expanded state`);
    } finally { await unmount(); }
  },
  'diff-view:2:state:loading': async (c, env) => {
    const { host, unmount } = await mount(env, { loading: true });
    try {
      if (!hasState(host, 'loading')) throw new Error(`${c.id}: the frame is not in the loading state (data-state="${stateOf(host)}")`);
    } finally { await unmount(); }
  },
  'diff-view:2:state:empty': async (c, env) => {
    const { host, unmount } = await mount(env, { changes: [] });
    try {
      if (!hasState(host, 'empty')) throw new Error(`${c.id}: a comparison with no difference is not the empty state (data-state="${stateOf(host)}")`);
    } finally { await unmount(); }
  },
  'diff-view:2:state:error': async (c, env) => {
    const { host, unmount } = await mount(env, { error: 'Boom' });
    try {
      if (!hasState(host, 'error')) throw new Error(`${c.id}: the frame is not in the error state (data-state="${stateOf(host)}")`);
    } finally { await unmount(); }
  },

  // keys --------------------------------------------------------------------
  // {"template":"ui:diff:mode:<view id>","interpolate":"id"}
  'diff-view:2:key:ui:diff:mode:<view id>': async (c, env) => {
    CLEAR();
    const { unmount } = await mountKeep(env, { id: 'orders' });
    try {
      const stored = window.localStorage.getItem('ui:diff:mode:orders');
      if (stored === null) throw new Error(`${c.id}: the mode key was not written with the interpolated id`);
      if (stored !== JSON.stringify('inline')) throw new Error(`${c.id}: the mode key carried ${stored}`);
    } finally { await unmount(); }
  },

  // a11y --------------------------------------------------------------------
  // "region"
  'diff-view:2:a11y:role': async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const r = root(host);
      if (r.tagName.toLowerCase() !== 'section' || r.getAttribute('role') !== 'region') throw new Error(`${c.id}: the frame does not expose the region role`);
    } finally { await unmount(); }
  },

  // keyboard ----------------------------------------------------------------
  // "moves to the next diff-line, landing on its decision control when allowDecision is on"
  'diff-view:2:keyboard:ArrowDown': async (c, env) => {
    const { host, unmount } = await mount(env, { allowDecision: true });
    try {
      await keydownOn(root(host), 'ArrowDown');
      await flush();
      const active = document.activeElement as HTMLElement | null;
      const id = active?.closest('[data-line-id]')?.getAttribute('data-line-id') ?? null;
      if (id !== 'added-1') throw new Error(`${c.id}: ArrowDown did not land on the next diff-line (${id})`);
      if (!active?.closest('[data-part="control"]')) throw new Error(`${c.id}: ArrowDown did not land on the next line's decision control`);
    } finally { await unmount(); }
  },

  // "moves to the previous diff-line"
  'diff-view:2:keyboard:ArrowUp': async (c, env) => {
    const { host, unmount } = await mount(env, { allowDecision: true });
    try {
      await keydownOn(root(host), 'ArrowUp');
      await flush();
      const active = document.activeElement as HTMLElement | null;
      const id = active?.closest('[data-line-id]')?.getAttribute('data-line-id') ?? null;
      if (id !== 'a7') throw new Error(`${c.id}: ArrowUp did not move to the previous diff-line (${id})`);
    } finally { await unmount(); }
  },

  // "expands a collapsed unchanged run or collapses an expanded one"
  'diff-view:2:keyboard:Enter': async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const gap = need(gaps(host)[0], 'collapsed run');
      const before = lines(host).length;
      gap.focus();
      await flush();
      await keydownOn(root(host), 'Enter');
      await flush();
      if (gap.getAttribute('aria-expanded') !== 'true') throw new Error(`${c.id}: Enter did not expand the collapsed run`);
      if (!hasState(host, 'expanded')) throw new Error(`${c.id}: the expanded state did not land on the frame`);
      if (lines(host).length <= before) throw new Error(`${c.id}: the hidden lines did not enter the frame`);
      await keydownOn(root(host), 'Enter');
      await flush();
      if (gap.getAttribute('aria-expanded') !== 'false') throw new Error(`${c.id}: Enter did not collapse the expanded run`);
    } finally { await unmount(); }
  },

  // "toggles the focused change's decision control"
  'diff-view:2:keyboard:Space': async (c, env) => {
    const fired: unknown[] = [];
    const { host, unmount } = await mount(env, { onDecision: (d: unknown) => fired.push(d) });
    try {
      const changed = need(lineIn(host, 'changed'), 'changed line');
      changed.focus();
      await flush();
      await keydownOn(root(host), ' ');
      await flush();
      if (changed.getAttribute('data-decision') !== 'accepted') throw new Error(`${c.id}: Space did not toggle the focused change's decision control`);
      if (!fired.length) throw new Error(`${c.id}: Space did not emit onDecision`);
    } finally { await unmount(); }
  },

  // "moves through the toolbar and every decision control in document order"
  'diff-view:2:keyboard:Tab': async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const toolbar = need(q(host, '[data-part="toolbar"]'), 'toolbar');
      const firstLine = need(lines(host)[0], 'first diff-line');
      if (!(toolbar.compareDocumentPosition(firstLine) & Node.DOCUMENT_POSITION_FOLLOWING)) throw new Error(`${c.id}: the toolbar does not precede the diff body in document order`);
      const controls = decisions(host);
      if (!controls.length) throw new Error(`${c.id}: no decision control is in the frame`);
      for (const b of controls) if (b.getAttribute('tabindex') === '-1') throw new Error(`${c.id}: a decision control is out of the tab order`);
      if (!modeRadios(host).some((r) => r.getAttribute('tabindex') === '0')) throw new Error(`${c.id}: the toolbar controls are not in the tab order`);
    } finally { await unmount(); }
  },

  // focus -------------------------------------------------------------------
  // "the first decision control when allowDecision is true, otherwise the first collapsed run's expander"
  'diff-view:2:focus:entry': async (c, env) => {
    const withDecision = await mount(env, { allowDecision: true });
    try {
      const stop = need(q(withDecision.host, '[data-part="diff-line"][tabindex="0"]'), 'roving tab stop');
      if (stop.getAttribute('data-state') === 'unchanged') throw new Error(`${c.id}: the entry did not land on the first change`);
      if (!q(stop, '[data-part="control"]')) throw new Error(`${c.id}: the first change carries no decision control to land on`);
    } finally { await withDecision.unmount(); }
    const noDecision = await mount(env, { allowDecision: false });
    try {
      if (q(noDecision.host, '[data-part="diff-line"][tabindex="0"]')) throw new Error(`${c.id}: the entry landed on a line, not the first collapsed run's expander`);
      if (!gaps(noDecision.host).length) throw new Error(`${c.id}: the first collapsed run's expander is not in the frame`);
    } finally { await noDecision.unmount(); }
  },

  // "the decision control of the change that was decided"
  'diff-view:2:focus:return': async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const changed = need(lineIn(host, 'changed'), 'changed line');
      const accept = need(buttonByText(changed, 'Accept'), 'accept control');
      accept.focus();
      await flush();
      await click(accept);
      await flush();
      const active = document.activeElement as HTMLElement | null;
      if (!active?.closest('[data-part="control"]')) throw new Error(`${c.id}: focus did not rest on the decision control`);
      if (active.closest('[data-line-id]')?.getAttribute('data-line-id') !== 'changed-1') throw new Error(`${c.id}: focus did not rest on the control of the change that was decided`);
      if (q(host, '[data-part="diff-line"][tabindex="0"]') !== changed) throw new Error(`${c.id}: the decided change does not hold the roving place`);
    } finally { await unmount(); }
  },

  // motion ------------------------------------------------------------------
  'diff-view:2:motion:loading': async (c, env) => {
    const { host, unmount } = await mount(env, { loading: true });
    try {
      if (!q(host, '.ds-skeleton-shimmer')) throw new Error(`${c.id}: the loading frame carries no shimmer`);
      if (!gatedByReducedMotion('ds-skeleton-shimmer')) throw new Error(`${c.id}: the loading shimmer is not behind a reduced-motion guard`);
    } finally { await unmount(); }
  },
  'diff-view:2:motion:changed': async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const changed = need(lineIn(host, 'changed'), 'changed line');
      if (!/\bds-link-enter\b/.test(changed.className)) throw new Error(`${c.id}: the changed line carries no entrance motion`);
      if (!gatedByReducedMotion('ds-link-enter')) throw new Error(`${c.id}: the changed-line entrance is not behind a reduced-motion guard`);
    } finally { await unmount(); }
  },
  // "the stale ribbon and the changed-line highlight do not animate in"
  'diff-view:2:motion:reducedMotion': async (c, env) => {
    const { host, unmount } = await mount(env, { currentVersion: 'v14' });
    try {
      const ribbon = need(q(host, '[data-part="indicator"]'), 'stale ribbon');
      const changed = need(lineIn(host, 'changed'), 'changed line');
      for (const [what, cls, token] of [
        ['the stale ribbon', ribbon.className, 'ds-list-enter'],
        ['the changed-line highlight', changed.className, 'ds-link-enter'],
      ] as const) {
        if (!new RegExp(`\\b${token}\\b`).test(cls)) throw new Error(`${c.id}: ${what} carries no entrance animation`);
        if (!gatedByReducedMotion(token)) throw new Error(`${c.id}: ${what} still animates in under reduced motion`);
      }
    } finally { await unmount(); }
  },

  // target ------------------------------------------------------------------
  // {"minW":44,"minH":44}
  'diff-view:2:target:min': async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      // jsdom computes no boxes, so the floor is read off the 44px token the shipped frame names for the
      // control -- a target whose floor silently fell below 44 names no such token.
      const FLOOR = /min-h-\[var\(--component-(?:button-height-sm|field-height)\)\]/;
      const controls = [...decisions(host), ...gaps(host)];
      if (!controls.length) throw new Error(`${c.id}: no control part to measure`);
      for (const b of controls) if (!FLOOR.test(b.className)) throw new Error(`${c.id}: a control does not declare the 44px height floor`);
      const group = decisions(host)[0]?.parentElement;
      if (!group || !FLOOR.test(group.className) || !/\bw-full\b/.test(group.className)) throw new Error(`${c.id}: the decision group does not declare the 44px floor on a full-width hit region`);
      for (const g of gaps(host)) if (!/\bw-full\b/.test(g.className)) throw new Error(`${c.id}: the run expander does not fill its row`);
    } finally { await unmount(); }
  },

  // group 3 -----------------------------------------------------------------
  'diff-view:3:extra-props:DiffView': async (c, env) => {
    const e = entry(c.component, c.subject, 'diff-view/DiffView');
    const own = ownProps(componentSource(e), e.export);
    if (!own.length) throw new Error(`${c.id}: no ${e.export}Props interface found in ${e.fileRel}.tsx`);
    const declared = new Set([...e.props.map((p) => p.name), ...e.events.map((x) => x.name)]);
    const extra = own.filter((n) => !declared.has(n));
    if (extra.length) throw new Error(`${c.id}: ${e.export} declares undeclared prop(s): ${extra.join(', ')}`);
    void env;
  },
  'diff-view:3:extra-events:DiffView': async (c, env) => {
    const e = entry(c.component, c.subject, 'diff-view/DiffView');
    const handlers = ownProps(componentSource(e), e.export).filter((n) => /^on[A-Z]/.test(n));
    const declared = new Set(e.events.map((x) => x.name));
    const extra = handlers.filter((n) => !declared.has(n));
    if (extra.length) throw new Error(`${c.id}: ${e.export} declares undeclared event(s): ${extra.join(', ')}`);
    void env;
  },
  'diff-view:3:extra-keys:DiffView': async (c, env) => {
    const e = entry(c.component, c.subject, 'diff-view/DiffView');
    const declared = e.keys.map((k) => k.template);
    const used = [...componentSource(e).matchAll(/['"`](ui:[^'"`]+)['"`]/g)].map((m) => m[1]);
    const extra = used.filter((k) => !declared.includes(k));
    if (extra.length) throw new Error(`${c.id}: ${e.export} writes undeclared persistence key(s): ${extra.join(', ')}`);
    void env;
  },

  // geometry ----------------------------------------------------------------
  // {"kind":"fill","a":"root"}
  'diff-view:geometry:fill': async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const r = root(host);
      const cs = getComputedStyle(host);
      const given = host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
      if (given - r.getBoundingClientRect().width > 2) throw new Error(`${c.id}: the root does not fill the room it is given`);
      if (!/(^|\s)w-full(\s|$)/.test(r.className)) throw new Error(`${c.id}: the root does not declare the full-width fill`);
    } finally { await unmount(); }
  },
  // {"kind":"containing-block","a":"root"}
  'diff-view:geometry:containing-block': async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const r = root(host);
      // A positioned frame is a containing block for its fixed/absolute descendants; a static one is not.
      const positioned = /(^|\s)relative(\s|$)/.test(r.className) || ['relative', 'absolute', 'fixed', 'sticky'].includes(getComputedStyle(r).position);
      if (!positioned) throw new Error(`${c.id}: the root is not a containing block for its positioned descendants`);
      if (getComputedStyle(r).position === 'fixed' || getComputedStyle(r).position === 'absolute') {
        const box = r.parentElement?.getBoundingClientRect() ?? null;
        if (!box || box.width * box.height <= 0) throw new Error(`${c.id}: the containing block has no extent`);
      }
    } finally { await unmount(); }
  },
};
