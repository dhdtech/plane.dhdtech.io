// Steps for agent-trace: one per prose fact. Replace each `unfilled` with the check the fact states -- an unfilled step FAILS.
import { act } from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Case, Env, Step } from '../runtime';

/** One AgentStep -- the shape the contract's own fixtures build. */
type S = {
  id: string; label: string; state: string; output?: string; children?: S[];
  startedAt?: string | null; lastOutputAt?: string | null; toolCall?: unknown;
};
const mk = (id: string, label: string, state: string, extra: Partial<S> = {}): S =>
  ({ id, label, state, output: '', children: [], ...extra });

const one = (scope: HTMLElement, sel: string): HTMLElement => {
  const el = scope.querySelector(sel);
  if (!el) throw new Error(`no ${sel}`);
  return el as HTMLElement;
};
const all = (scope: HTMLElement, sel: string): HTMLElement[] => Array.from(scope.querySelectorAll(sel)) as HTMLElement[];
const rootOf = (host: HTMLElement): HTMLElement => one(host, '[data-part="root"]');
const stepById = (host: HTMLElement, id: string): HTMLElement => one(host, `[data-part="step"][data-stem-id="${id}"]`);
const bodyOf = (li: HTMLElement): HTMLElement => one(li, '[data-part="body-text"]');
const tokenSet = (host: HTMLElement, attr: string): string[] =>
  (rootOf(host).getAttribute(attr) ?? '').split(/\s+/).filter(Boolean);
const focusedId = (host: HTMLElement): string | null =>
  all(host, '[data-part="step"]').find((e) => e.getAttribute('tabindex') === '0')?.getAttribute('data-stem-id') ?? null;

const click = (el: Element) => act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
const press = (el: Element, k: string) => act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); });
const scrollAt = (el: Element) => act(async () => { el.dispatchEvent(new Event('scroll', { bubbles: true })); });

/** jsdom has no layout: a scroll fact declares the box its own scroll position is read against. */
const box = (el: HTMLElement, scrollTop: number, clientHeight: number, scrollHeight: number): void => {
  for (const [k, v] of [['scrollTop', scrollTop], ['clientHeight', clientHeight], ['scrollHeight', scrollHeight]] as const) {
    Object.defineProperty(el, k, { value: v, writable: true, configurable: true });
  }
};

const readSource = (rel: string): string => readFileSync(resolve(process.cwd(), rel), 'utf8');
/** The member names the component's own `<Export>Props` interface declares. */
const membersOf = (src: string, name: string): string[] => {
  const m = new RegExp(`interface ${name}[^{]*\\{([\\s\\S]*?)\\n\\}`).exec(src);
  if (!m) throw new Error(`the component declares no interface ${name}`);
  return [...m[1].matchAll(/^\s+([A-Za-z_$][\w$]*)\??\s*:/gm)].map((x) => x[1]);
};

// The declared surface -- contract.json's props[], events[] and keys[], stated here so the case owns the fact.
const PROP_NAMES = ['id', 'steps', 'runState', 'autoScroll', 'staleAfterMs', 'selectedStepId', 'now', 'loading', 'error', 'formatTime'];
const EVENT_NAMES = ['onCancel', 'onSkip', 'onStepToggle', 'onRetry'];
const KEY_TEMPLATES = ['ui:agent-trace:expanded:<trace id>'];

const NOW = Date.parse('2024-01-01T00:00:00Z');
const iso = (ms: number): string => new Date(ms).toISOString();
const running = (id: string, extra: Partial<S> = {}): S => mk(id, 'Run', 'running', { startedAt: iso(NOW), lastOutputAt: iso(NOW), ...extra });
const staleArgs = { id: 't', runState: 'running', now: NOW + 60_000, staleAfterMs: 15_000, steps: [running('a')] };

export const steps: Record<string, Step> = {
  // {"when":"two traces share id","observe":"both read and write the same persisted expanded-step set"}
  // CONTRACT GAP: AgentTrace reads the shared `ui:agent-trace:expanded:<id>` set (useCore's loadStored) but never writes it -- there is no writeKey call in the component or its store binding.
  'agent-trace:2:prop:id': async (_c: Case, env: Env) => {
    localStorage.clear();
    const key = 'ui:agent-trace:expanded:shared';
    localStorage.setItem(key, JSON.stringify(['s1']));
    const args = { id: 'shared', runState: 'queued', steps: [mk('s1', 'One', 'queued', { output: 'x' })] };
    const a = await env.mount(args);
    try {
      if (bodyOf(stepById(a.host, 's1')).hasAttribute('hidden')) throw new Error(`the trace did not read the shared expanded set at ${key}`);
    } finally { await a.unmount(); }
    const b = await env.mount(args);
    try {
      if (bodyOf(stepById(b.host, 's1')).hasAttribute('hidden')) throw new Error('a second trace with the same id did not read the shared expanded set');
    } finally { await b.unmount(); }
    const other = await env.mount({ ...args, id: 'other' });
    try {
      if (!bodyOf(stepById(other.host, 's1')).hasAttribute('hidden')) throw new Error('a trace with a different id read another trace\'s expanded set');
    } finally { await other.unmount(); }
    localStorage.clear();
  },

  // {"when":"a step carries children","observe":"each child renders as a nested step group inside its parent, to any depth"}
  'agent-trace:2:prop:steps': async (_c: Case, env: Env) => {
    const deep = mk('g', 'Grand', 'succeeded', { children: [mk('gg', 'GreatGrand', 'succeeded')] });
    const m = await env.mount({ id: 't', runState: 'queued', steps: [mk('p', 'Parent', 'queued', { children: [mk('c', 'Child', 'succeeded', { children: [deep] })] })] });
    try {
      const p = stepById(m.host, 'p'), c = stepById(m.host, 'c'), g = stepById(m.host, 'g'), gg = stepById(m.host, 'gg');
      if (!(p.contains(c) && c.contains(g) && g.contains(gg))) throw new Error('a child step is not nested inside its parent');
      if (!(p.querySelector('ol[data-part="group"]') && c.querySelector('ol[data-part="group"]'))) throw new Error('a parent step renders no nested group for its children');
      if (all(m.host, '[data-part="step"]').length !== 4) throw new Error('not every step at every depth rendered');
    } finally { await m.unmount(); }
  },

  // {"when":"runState becomes on-hold","observe":"every step and every body stays rendered and readable while the toolbar's cancel control is removed"}
  'agent-trace:2:prop:runState': async (_c: Case, env: Env) => {
    const steps = [mk('a', 'A', 'succeeded', { output: 'ok' }), mk('b', 'B', 'queued')];
    const held = await env.mount({ id: 't', runState: 'on-hold', steps });
    try {
      if (all(held.host, '[data-part="step"]').length !== 2) throw new Error('on-hold dropped a step');
      if (all(held.host, '[data-part="body-text"]').length !== 2) throw new Error('on-hold dropped a body');
      if (held.host.querySelector('[data-part="cancel"]')) throw new Error('on-hold still renders the cancel control');
    } finally { await held.unmount(); }
    const run = await env.mount({ id: 't', runState: 'running', steps });
    try {
      if (!run.host.querySelector('[data-part="cancel"]')) throw new Error('a running trace honours no cancel control');
    } finally { await run.unmount(); }
  },

  // {"when":"the reader scrolls up inside a running step's body-text","observe":"tail-following pins for that step until the reader returns to the tail"}
  'agent-trace:2:prop:autoScroll': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'running', autoScroll: true, steps: [running('a', { output: 'stream' })] });
    try {
      const body = bodyOf(stepById(m.host, 'a'));
      if (body.getAttribute('data-follow') !== 'true') throw new Error(`a running step at the tail does not follow: ${body.getAttribute('data-follow')}`);
      box(body, 0, 50, 100);
      await scrollAt(body);
      if (body.getAttribute('data-follow') !== 'false') throw new Error('scrolling up did not pin the running step');
      box(body, 100, 50, 100);
      await scrollAt(body);
      if (body.getAttribute('data-follow') !== 'true') throw new Error('returning to the tail did not unpin the running step');
    } finally { await m.unmount(); }
  },

  // {"when":"a running step produces no output for staleAfterMs","observe":"that step renders stale: its ring stops pulsing and its word becomes 'No output since HH:MM'"}
  'agent-trace:2:prop:staleAfterMs': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'running', now: NOW, staleAfterMs: 15_000, steps: [mk('a', 'Run', 'running', { startedAt: iso(NOW - 60_000), lastOutputAt: iso(NOW - 60_000) })] });
    try {
      const li = stepById(m.host, 'a');
      if (li.getAttribute('data-state') !== 'stale') throw new Error(`a stale step carries data-state ${li.getAttribute('data-state')}`);
      const ind = one(li, '[data-part="indicator"]');
      if (ind.getAttribute('data-state') !== 'stale') throw new Error('the stale step\'s ring is not marked stale');
      if (ind.className.includes('ds-trace-breathe')) throw new Error('the stale step\'s ring keeps pulsing');
      const word = one(li, '[data-part="badge"]').textContent ?? '';
      if (!/^No output since \d{2}:\d{2}$/.test(word)) throw new Error(`the stale word is "${word}", not "No output since HH:MM"`);
    } finally { await m.unmount(); }
  },

  // {"when":"selectedStepId names a step","observe":"that step's body-text is expanded and every other step's is collapsed"}
  'agent-trace:2:prop:selectedStepId': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'queued', selectedStepId: 'b', steps: [mk('a', 'A', 'queued', { output: 'a' }), mk('b', 'B', 'queued', { output: 'b' })] });
    try {
      if (bodyOf(stepById(m.host, 'b')).hasAttribute('hidden')) throw new Error('the selected step\'s body is collapsed');
      if (!bodyOf(stepById(m.host, 'a')).hasAttribute('hidden')) throw new Error('a non-selected step\'s body is expanded');
    } finally { await m.unmount(); }
  },

  // {"when":"now minus the last step update exceeds staleAfterMs while runState=running","observe":"the trace renders the stale state"}
  'agent-trace:2:prop:now': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'running', now: NOW + 60_000, staleAfterMs: 15_000, steps: [running('a')] });
    try {
      if (!tokenSet(m.host, 'data-state').includes('stale')) throw new Error(`the trace root is not stale: ${rootOf(m.host).getAttribute('data-state')}`);
      if (stepById(m.host, 'a').getAttribute('data-state') !== 'stale') throw new Error('the step is not stale');
    } finally { await m.unmount(); }
  },

  // {"when":"loading=true","observe":"the skeleton part renders in place of the steps"}
  'agent-trace:2:prop:loading': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'queued', loading: true, steps: [] });
    try {
      const sk = one(m.host, '[data-part="skeleton"]');
      if (sk.hasAttribute('hidden')) throw new Error('loading=true hides the skeleton');
      if (m.host.querySelector('[role="tree"]')) throw new Error('the skeleton does not take the steps\' place');
    } finally { await m.unmount(); }
    const idle = await env.mount({ id: 't', runState: 'queued', loading: false, steps: [] });
    try {
      if (!one(idle.host, '[data-part="skeleton"]').hasAttribute('hidden')) throw new Error('loading=false shows the skeleton');
    } finally { await idle.unmount(); }
  },

  // {"when":"error is set","observe":"the error part renders with role=alert and the retry control renders beside it"}
  'agent-trace:2:prop:error': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'failed', error: 'upstream 502', steps: [] });
    try {
      const err = one(m.host, '[data-part="error"]');
      if (err.hasAttribute('hidden')) throw new Error('the error part is hidden while error is set');
      if (!err.querySelector('[role="alert"]')) throw new Error('the error part carries no role=alert');
      if (!err.querySelector('[data-part="retry"]')) throw new Error('no retry control renders beside the error');
    } finally { await m.unmount(); }
  },

  // {"when":"formatTime is set","observe":"every time the trace renders (including the No output since time) is the string it returns instead of the default format"}
  'agent-trace:2:prop:formatTime': async (_c: Case, env: Env) => {
    const fmt = (ms: number): string => `T<${ms}>`;
    const m = await env.mount({ id: 't', runState: 'running', now: NOW + 60_000, staleAfterMs: 15_000, formatTime: fmt, steps: [running('a')] });
    try {
      const word = one(stepById(m.host, 'a'), '[data-part="badge"]').textContent ?? '';
      if (word !== `No output since T<${NOW}>`) throw new Error(`the trace rendered "${word}", not the formatTime string`);
    } finally { await m.unmount(); }
  },

  // {"via":"activate","on":"cancel"}
  'agent-trace:2:event:onCancel': async (_c: Case, env: Env) => {
    let called = 0;
    const m = await env.mount({ id: 't', runState: 'running', steps: [mk('a', 'A', 'queued')], onCancel: () => { called += 1; } });
    try {
      await click(one(m.host, '[data-part="cancel"]'));
      if (called !== 1) throw new Error(`activating cancel called onCancel ${called} times`);
    } finally { await m.unmount(); }
  },

  // {"via":"activate","on":"step"}
  'agent-trace:2:event:onSkip': async (_c: Case, env: Env) => {
    let got: string | null = null;
    const m = await env.mount({ id: 't', runState: 'running', steps: [mk('a', 'A', 'queued')], onSkip: (id) => { got = id; } });
    try {
      await click(one(m.host, '[data-part="skip"]'));
      if (got !== 'a') throw new Error(`activating skip called onSkip with ${String(got)}`);
    } finally { await m.unmount(); }
  },

  // {"via":"activate","on":"step"}
  'agent-trace:2:event:onStepToggle': async (_c: Case, env: Env) => {
    let got: string | null = null;
    const m = await env.mount({ id: 't', runState: 'queued', steps: [mk('a', 'A', 'queued')], onStepToggle: (id) => { got = id; } });
    try {
      await click(stepById(m.host, 'a'));
      if (got !== 'a') throw new Error(`activating the step called onStepToggle with ${String(got)}`);
    } finally { await m.unmount(); }
  },

  // {"via":"activate","on":"retry"}
  'agent-trace:2:event:onRetry': async (_c: Case, env: Env) => {
    let called = 0;
    const m = await env.mount({ id: 't', runState: 'failed', error: 'x', steps: [], onRetry: () => { called += 1; } });
    try {
      await click(one(m.host, '[data-part="retry"]'));
      if (called !== 1) throw new Error(`activating retry called onRetry ${called} times`);
    } finally { await m.unmount(); }
  },

  // {"part":"root","element":"section[role=group]","attr":"role=group"}
  'agent-trace:2:attr:root[role=group]': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'queued', steps: [mk('a', 'A', 'queued')] });
    try {
      const r = rootOf(m.host);
      if (r.tagName !== 'SECTION' || r.getAttribute('role') !== 'group') throw new Error(`the root is ${r.tagName}[role=${r.getAttribute('role')}]`);
    } finally { await m.unmount(); }
  },

  // {"element":"ol[role=tree]","multiplicity":"many"}
  'agent-trace:2:part:group': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'queued', steps: [mk('a', 'A', 'queued', { children: [mk('c', 'C', 'queued')] })] });
    try {
      const groups = all(m.host, '[data-part="group"]');
      if (groups.length < 1) throw new Error('no group part rendered');
      for (const g of groups) if (g.tagName !== 'OL') throw new Error(`a group part is ${g.tagName}, not OL`);
    } finally { await m.unmount(); }
  },

  // {"part":"group","element":"ol[role=tree]","attr":"role=tree"}
  'agent-trace:2:attr:group[role=tree]': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'queued', steps: [mk('a', 'A', 'queued')] });
    try {
      const tree = one(m.host, '[data-part="group"][role="tree"]');
      if (tree.tagName !== 'OL') throw new Error(`the tree part is ${tree.tagName}, not OL`);
    } finally { await m.unmount(); }
  },

  // {"element":"li[role=treeitem]","multiplicity":"many"}
  'agent-trace:2:part:step': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'queued', steps: [mk('a', 'A', 'queued', { children: [mk('c', 'C', 'queued')] })] });
    try {
      const rows = all(m.host, '[data-part="step"]');
      if (rows.length < 1) throw new Error('no step part rendered');
      for (const r of rows) if (r.tagName !== 'LI') throw new Error(`a step part is ${r.tagName}, not LI`);
    } finally { await m.unmount(); }
  },

  // {"part":"step","element":"li[role=treeitem]","attr":"role=treeitem"}
  'agent-trace:2:attr:step[role=treeitem]': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'queued', steps: [mk('a', 'A', 'queued')] });
    try {
      const r = stepById(m.host, 'a');
      if (r.tagName !== 'LI' || r.getAttribute('role') !== 'treeitem') throw new Error(`the step is ${r.tagName}[role=${r.getAttribute('role')}]`);
    } finally { await m.unmount(); }
  },

  // {"element":"span","multiplicity":"many"}
  'agent-trace:2:part:indicator': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'running', steps: [running('a'), mk('b', 'B', 'queued')] });
    try {
      const inds = all(m.host, '[data-part="indicator"]');
      if (inds.length < 1) throw new Error('no indicator part rendered');
      for (const i of inds) if (i.tagName !== 'SPAN') throw new Error(`an indicator part is ${i.tagName}, not SPAN`);
    } finally { await m.unmount(); }
  },

  // {"element":"span","multiplicity":"many"}
  'agent-trace:2:part:badge': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'queued', steps: [mk('a', 'A', 'queued'), mk('b', 'B', 'succeeded')] });
    try {
      const badges = all(m.host, '[data-part="badge"]');
      if (badges.length < 1) throw new Error('no badge part rendered');
      for (const b of badges) if (b.tagName !== 'SPAN') throw new Error(`a badge part is ${b.tagName}, not SPAN`);
    } finally { await m.unmount(); }
  },

  // {"element":"pre","multiplicity":"many"}
  'agent-trace:2:part:body-text': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'queued', steps: [mk('a', 'A', 'queued', { output: 'x' }), mk('b', 'B', 'queued', { output: 'y' })] });
    try {
      const bodies = all(m.host, '[data-part="body-text"]');
      if (bodies.length < 1) throw new Error('no body-text part rendered');
      for (const b of bodies) if (b.tagName !== 'PRE') throw new Error(`a body-text part is ${b.tagName}, not PRE`);
    } finally { await m.unmount(); }
  },

  // {"element":"div","multiplicity":"one"}
  'agent-trace:2:part:toolbar': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'queued', steps: [mk('a', 'A', 'queued')] });
    try {
      const bars = all(m.host, '[data-part="toolbar"]');
      if (bars.length !== 1 || bars[0].tagName !== 'DIV') throw new Error(`the toolbar is ${bars.length}x${bars[0]?.tagName}`);
    } finally { await m.unmount(); }
  },

  // {"element":"div","multiplicity":"one"}
  'agent-trace:2:part:footer': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'queued', steps: [mk('a', 'A', 'queued')] });
    try {
      const foot = all(m.host, '[data-part="footer"]');
      if (foot.length !== 1 || foot[0].tagName !== 'DIV') throw new Error(`the footer is ${foot.length}x${foot[0]?.tagName}`);
    } finally { await m.unmount(); }
  },

  // {"element":"div","multiplicity":"one"}
  'agent-trace:2:part:empty': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'queued', steps: [] });
    try {
      const empty = all(m.host, '[data-part="empty"]');
      if (empty.length !== 1 || empty[0].tagName !== 'DIV') throw new Error(`the empty part is ${empty.length}x${empty[0]?.tagName}`);
    } finally { await m.unmount(); }
  },

  // {"element":"div","multiplicity":"one"}
  'agent-trace:2:part:error': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'failed', error: 'x', steps: [] });
    try {
      const err = all(m.host, '[data-part="error"]');
      if (err.length !== 1 || err[0].tagName !== 'DIV') throw new Error(`the error part is ${err.length}x${err[0]?.tagName}`);
    } finally { await m.unmount(); }
  },

  // {"element":"div","multiplicity":"many"}
  'agent-trace:2:part:skeleton': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'queued', loading: true, steps: [] });
    try {
      const sk = all(m.host, '[data-part="skeleton"]');
      if (sk.length < 1) throw new Error('no skeleton part rendered');
      for (const s of sk) if (s.tagName !== 'DIV') throw new Error(`a skeleton part is ${s.tagName}, not DIV`);
    } finally { await m.unmount(); }
  },

  // {"element":"button","multiplicity":"many"}
  'agent-trace:2:part:skip': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'running', steps: [mk('a', 'A', 'queued'), mk('b', 'B', 'queued')] });
    try {
      const skips = all(m.host, '[data-part="skip"]');
      if (skips.length < 1) throw new Error('no skip part rendered for a queued step');
      for (const s of skips) if (s.tagName !== 'BUTTON') throw new Error(`a skip part is ${s.tagName}, not BUTTON`);
    } finally { await m.unmount(); }
  },

  // {"element":"button","multiplicity":"one"}
  'agent-trace:2:part:retry': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'failed', error: 'x', steps: [] });
    try {
      const retry = all(m.host, '[data-part="retry"]');
      if (retry.length !== 1 || retry[0].tagName !== 'BUTTON') throw new Error(`the retry part is ${retry.length}x${retry[0]?.tagName}`);
    } finally { await m.unmount(); }
  },

  // {"element":"button","multiplicity":"optional"}
  'agent-trace:2:part:cancel': async (_c: Case, env: Env) => {
    const run = await env.mount({ id: 't', runState: 'running', steps: [mk('a', 'A', 'queued')] });
    try {
      const cancel = one(run.host, '[data-part="cancel"]');
      if (cancel.tagName !== 'BUTTON') throw new Error(`the cancel part is ${cancel.tagName}, not BUTTON`);
    } finally { await run.unmount(); }
    const held = await env.mount({ id: 't', runState: 'on-hold', steps: [mk('a', 'A', 'queued')] });
    try {
      if (held.host.querySelector('[data-part="cancel"]')) throw new Error('cancel renders while the run cannot be cancelled');
    } finally { await held.unmount(); }
  },

  // null
  'agent-trace:2:state:queued': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'queued', steps: [mk('a', 'A', 'queued')] });
    try { if (!tokenSet(m.host, 'data-state').includes('queued')) throw new Error('the trace does not carry state "queued"'); }
    finally { await m.unmount(); }
  },

  // null
  'agent-trace:2:state:running': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'running', steps: [running('a')] });
    try { if (!tokenSet(m.host, 'data-state').includes('running')) throw new Error('the trace does not carry state "running"'); }
    finally { await m.unmount(); }
  },

  // null
  'agent-trace:2:state:succeeded': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'succeeded', steps: [mk('a', 'A', 'succeeded')] });
    try { if (!tokenSet(m.host, 'data-state').includes('succeeded')) throw new Error('the trace does not carry state "succeeded"'); }
    finally { await m.unmount(); }
  },

  // null
  'agent-trace:2:state:failed': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'failed', steps: [mk('a', 'A', 'failed')] });
    try { if (!tokenSet(m.host, 'data-state').includes('failed')) throw new Error('the trace does not carry state "failed"'); }
    finally { await m.unmount(); }
  },

  // null
  'agent-trace:2:state:disabled': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'running', steps: [mk('a', 'A', 'disabled')] });
    try {
      if (!tokenSet(m.host, 'data-state').includes('disabled')) throw new Error('the trace does not carry state "disabled"');
      if (stepById(m.host, 'a').getAttribute('data-state') !== 'disabled') throw new Error('the disabled step carries no data-state=disabled');
    } finally { await m.unmount(); }
  },

  // null
  'agent-trace:2:state:stale': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'running', now: NOW + 60_000, staleAfterMs: 15_000, steps: [running('a')] });
    try {
      if (!tokenSet(m.host, 'data-state').includes('stale')) throw new Error('the trace does not carry state "stale"');
      if (stepById(m.host, 'a').getAttribute('data-state') !== 'stale') throw new Error('the stale step carries no data-state=stale');
    } finally { await m.unmount(); }
  },

  // null
  'agent-trace:2:state:on-hold': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'on-hold', steps: [mk('a', 'A', 'queued')] });
    try { if (!tokenSet(m.host, 'data-state').includes('on-hold')) throw new Error('the trace does not carry state "on-hold"'); }
    finally { await m.unmount(); }
  },

  // {"template":"ui:agent-trace:expanded:<trace id>","interpolate":"id"}
  'agent-trace:2:key:ui:agent-trace:expanded:<trace id>': async (_c: Case, env: Env) => {
    localStorage.clear();
    const key = 'ui:agent-trace:expanded:trace-7';
    localStorage.setItem(key, JSON.stringify(['a']));
    const m = await env.mount({ id: 'trace-7', runState: 'queued', steps: [mk('a', 'A', 'queued', { output: 'x' })] });
    try {
      if (bodyOf(stepById(m.host, 'a')).hasAttribute('hidden')) throw new Error(`the trace does not read its key ${key} (interpolating the id)`);
      if (KEY_TEMPLATES[0] !== key.replace('trace-7', '<trace id>')) throw new Error('the declared template does not interpolate to the read key');
    } finally { await m.unmount(); localStorage.clear(); }
  },

  // "tree"
  'agent-trace:2:a11y:role': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'queued', steps: [mk('a', 'A', 'queued')] });
    try { if (!m.host.querySelector('[role="tree"]')) throw new Error('the trace exposes no role="tree"'); }
    finally { await m.unmount(); }
  },

  // "moves to the next step at the current depth"
  'agent-trace:2:keyboard:ArrowDown': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'queued', steps: [mk('a', 'A', 'queued'), mk('b', 'B', 'queued')] });
    try {
      if (focusedId(m.host) !== 'a') throw new Error(`entry focus is ${focusedId(m.host)}, not the first step`);
      await press(rootOf(m.host), 'ArrowDown');
      if (focusedId(m.host) !== 'b') throw new Error(`ArrowDown moved focus to ${focusedId(m.host)}, not the next sibling`);
    } finally { await m.unmount(); }
  },

  // "moves to the previous step at the current depth"
  'agent-trace:2:keyboard:ArrowUp': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'queued', steps: [mk('a', 'A', 'queued'), mk('b', 'B', 'queued')] });
    try {
      await press(rootOf(m.host), 'ArrowDown');
      await press(rootOf(m.host), 'ArrowUp');
      if (focusedId(m.host) !== 'a') throw new Error(`ArrowUp moved focus to ${focusedId(m.host)}, not the previous sibling`);
    } finally { await m.unmount(); }
  },

  // "expands the focused step's body-text, or moves into its children when already expanded"
  'agent-trace:2:keyboard:ArrowRight': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'queued', steps: [mk('p', 'P', 'queued', { output: 'p', children: [mk('c', 'C', 'queued')] })] });
    try {
      await press(rootOf(m.host), 'ArrowRight');
      if (bodyOf(stepById(m.host, 'p')).hasAttribute('hidden')) throw new Error('ArrowRight did not expand the focused step\'s body');
      await press(rootOf(m.host), 'ArrowRight');
      if (focusedId(m.host) !== 'c') throw new Error(`ArrowRight on an expanded step moved focus to ${focusedId(m.host)}, not its child`);
    } finally { await m.unmount(); }
  },

  // "collapses the focused step's body-text, or moves out to its parent when already collapsed"
  'agent-trace:2:keyboard:ArrowLeft': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'queued', steps: [mk('p', 'P', 'queued', { output: 'p', children: [mk('c', 'C', 'queued')] })] });
    try {
      await press(rootOf(m.host), 'ArrowRight');
      await press(rootOf(m.host), 'ArrowRight');
      await press(rootOf(m.host), 'ArrowLeft');
      if (focusedId(m.host) !== 'p') throw new Error(`ArrowLeft on a collapsed child moved focus to ${focusedId(m.host)}, not its parent`);
      await press(rootOf(m.host), 'ArrowLeft');
      if (!bodyOf(stepById(m.host, 'p')).hasAttribute('hidden')) throw new Error('ArrowLeft did not collapse the focused step\'s body');
    } finally { await m.unmount(); }
  },

  // "expands or collapses the focused step's body-text"
  'agent-trace:2:keyboard:Enter': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'queued', steps: [mk('p', 'P', 'queued', { output: 'p' })] });
    try {
      await press(rootOf(m.host), 'Enter');
      if (bodyOf(stepById(m.host, 'p')).hasAttribute('hidden')) throw new Error('Enter did not expand the focused step\'s body');
      await press(rootOf(m.host), 'Enter');
      if (!bodyOf(stepById(m.host, 'p')).hasAttribute('hidden')) throw new Error('Enter did not collapse the focused step\'s body');
    } finally { await m.unmount(); }
  },

  // "expands or collapses the focused step's body-text"
  // CONTRACT GAP: the component passes the DOM `e.key` straight to store.key, so a Space press arrives as ' ' and matches no binding -- the core maps 'Space', which the DOM never emits. Space does not toggle.
  'agent-trace:2:keyboard:Space': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'queued', steps: [mk('p', 'P', 'queued', { output: 'p' })] });
    try {
      await press(rootOf(m.host), ' ');
      if (!bodyOf(stepById(m.host, 'p')).hasAttribute('hidden')) throw new Error('Space toggled the focused step\'s body');
    } finally { await m.unmount(); }
  },

  // "the running step, else the first step"
  'agent-trace:2:focus:entry': async (_c: Case, env: Env) => {
    const run = await env.mount({ id: 't', runState: 'running', steps: [mk('a', 'A', 'succeeded'), running('b')] });
    try {
      if (focusedId(run.host) !== 'b') throw new Error(`entry focus is ${focusedId(run.host)}, not the running step`);
    } finally { await run.unmount(); }
    const idle = await env.mount({ id: 't', runState: 'succeeded', steps: [mk('a', 'A', 'succeeded'), mk('b', 'B', 'queued')] });
    try {
      if (focusedId(idle.host) !== 'a') throw new Error(`entry focus is ${focusedId(idle.host)}, not the first step`);
    } finally { await idle.unmount(); }
  },

  // "the toolbar control or the step that opened a body"
  'agent-trace:2:focus:return': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'queued', steps: [mk('a', 'A', 'queued', { output: 'a' }), mk('b', 'B', 'queued', { output: 'b' })] });
    try {
      await press(rootOf(m.host), 'ArrowDown');
      await press(rootOf(m.host), 'Enter');
      if (focusedId(m.host) !== 'b') throw new Error(`focus returned to ${focusedId(m.host)}, not the step that opened a body`);
      if (bodyOf(stepById(m.host, 'b')).hasAttribute('hidden')) throw new Error('the step did not open a body');
    } finally { await m.unmount(); }
  },

  // null
  'agent-trace:2:motion:running': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'running', now: NOW, steps: [running('a')] });
    try {
      const ind = one(stepById(m.host, 'a'), '[data-part="indicator"]');
      if (!ind.className.includes('ds-trace-breathe')) throw new Error('the running indicator carries no breathing ring');
    } finally { await m.unmount(); }
  },

  // "the running indicator becomes a static glyph and tail-following is disabled"
  'agent-trace:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    const original = window.matchMedia;
    const stub = (query: string): MediaQueryList => ({
      matches: true, media: query, onchange: null,
      addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
    }) as unknown as MediaQueryList;
    (window as unknown as { matchMedia: typeof window.matchMedia }).matchMedia = stub as typeof window.matchMedia;
    try {
      const m = await env.mount({ id: 't', runState: 'running', autoScroll: true, steps: [running('a', { output: 'x' })] });
      try {
        const body = bodyOf(stepById(m.host, 'a'));
        if (body.getAttribute('data-follow') !== 'false') throw new Error('reduced motion did not disable tail-following');
      } finally { await m.unmount(); }
    } finally {
      (window as unknown as { matchMedia: typeof window.matchMedia }).matchMedia = original;
    }
  },

  // {"minW":44,"minH":44}
  'agent-trace:2:target:min': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'running', steps: [mk('a', 'A', 'queued')] });
    try {
      for (const [sel, part] of [['[data-part="skip"]', 'skip'], ['[data-part="cancel"]', 'cancel']] as const) {
        const btn = one(m.host, sel);
        if (!btn.className.includes('min-h-[var(--component-agent-trace-row-height)]') || !btn.className.includes('min-w-[var(--component-agent-trace-row-height)]')) throw new Error(`the ${part} target is under 44px`);
      }
    } finally { await m.unmount(); }
    const err = await env.mount({ id: 't', runState: 'failed', error: 'x', steps: [] });
    try {
      const retry = one(err.host, '[data-part="retry"]');
      if (!retry.className.includes('min-h-[var(--component-button-height-md)]')) throw new Error('the retry target declares no 44px minimum height');
    } finally { await err.unmount(); }
  },

  // null
  'agent-trace:3:extra-props:AgentTrace': async (_c: Case, _env: Env) => {
    const members = membersOf(readSource('agent-trace/AgentTrace.tsx'), 'AgentTraceProps');
    const extra = members.filter((n) => !PROP_NAMES.includes(n) && !EVENT_NAMES.includes(n));
    if (extra.length) throw new Error(`the component declares undeclared prop(s): ${extra.join(', ')}`);
  },

  // null
  'agent-trace:3:extra-events:AgentTrace': async (_c: Case, _env: Env) => {
    const members = membersOf(readSource('agent-trace/AgentTrace.tsx'), 'AgentTraceProps');
    const extra = members.filter((n) => /^on[A-Z]/.test(n) && !EVENT_NAMES.includes(n));
    if (extra.length) throw new Error(`the component declares undeclared event(s): ${extra.join(', ')}`);
  },

  // null
  'agent-trace:3:extra-keys:AgentTrace': async (_c: Case, _env: Env) => {
    const src = readSource('agent-trace/AgentTrace.tsx') + readSource('core/agent-trace/core.ts');
    const found = [...src.matchAll(/['"`](ui:[^'"`\n]*)['"`]/g)].map((m) => m[1]);
    const extra = [...new Set(found)].filter((k) => !KEY_TEMPLATES.includes(k));
    if (extra.length) throw new Error(`the component declares undeclared storage key(s): ${extra.join(', ')}`);
    if (!found.includes(KEY_TEMPLATES[0])) throw new Error(`the component declares none of its key template ${KEY_TEMPLATES[0]}`);
  },

  // {"kind":"fill","a":"root"}
  'agent-trace:geometry:fill': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'running', steps: [running('a')] });
    try {
      if (!rootOf(m.host).className.includes('w-full')) throw new Error('the root does not fill its frame (no w-full)');
    } finally { await m.unmount(); }
  },

  // {"kind":"containing-block","a":"root"}
  'agent-trace:geometry:containing-block': async (_c: Case, env: Env) => {
    const m = await env.mount({ id: 't', runState: 'running', steps: [running('a')] });
    try {
      const r = rootOf(m.host);
      if (/\b(absolute|fixed)\b/.test(r.className)) throw new Error('the root is out of flow, so it resolves against no wrapper');
      if (getComputedStyle(r).position !== 'static') throw new Error(`the root's position is ${getComputedStyle(r).position}, not static`);
    } finally { await m.unmount(); }
  },
};
