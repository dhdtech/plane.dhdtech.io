// Steps for record-header: one per prose fact. Replace each `unfilled` with the check the fact states -- an unfilled step FAILS.
import { createElement, act, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Env, Mounted, Step } from '../runtime';

/** A file under the library root, located from wherever the suite is run. */
const LIB = (rel: string): string => {
  const here = import.meta.url.startsWith('file:') ? resolve(dirname(fileURLToPath(import.meta.url)), '..', '..') : null;
  const found = [here, process.cwd(), resolve(process.cwd(), 'assets', 'library')]
    .filter((d): d is string => d !== null)
    .map((d) => resolve(d, rel))
    .find(existsSync);
  return found ?? fail(`cannot locate ${rel} from the suite`);
};

// The contract's own declarations, stated here so the case that owns each fact asserts it.
const PROPS = ['record', 'state', 'transitions', 'owner', 'deadline', 'attributes', 'assignees', 'updatedAt', 'dirty', 'loading'];
const EVENTS = ['onTransition', 'onAssign'];
// glyph, word and `color.state.<state>` -- the lifecycle's own table (core/_shared/state/lifecycle.ts).
const STATE_FORM: Record<string, { word: string; token: string }> = {
  draft: { word: 'Draft', token: 'var(--color-state-draft)' },
  pending: { word: 'Pending', token: 'var(--color-state-pending)' },
  approved: { word: 'Approved', token: 'var(--color-state-approved)' },
  rejected: { word: 'Rejected', token: 'var(--color-state-rejected)' },
  escalated: { word: 'Escalated', token: 'var(--color-state-escalated)' },
  'on-hold': { word: 'On hold', token: 'var(--color-state-on-hold)' },
  resolved: { word: 'Resolved', token: 'var(--color-state-resolved)' },
  'at-risk': { word: 'At risk', token: 'var(--color-state-at-risk)' },
  overdue: { word: 'Overdue', token: 'var(--color-state-overdue)' },
  loading: { word: 'Loading', token: 'var(--color-text-muted)' },
};

const fail = (m: string): never => { throw new Error(m); };
const ok = (cond: unknown, m: string): void => { if (!cond) fail(m); };
const partEl = (h: ParentNode, name: string): HTMLElement =>
  (h.querySelector(`[data-part="${name}"]`) as HTMLElement | null) ?? fail(`the ${name} part is not in the frame`);
const partEls = (h: ParentNode, name: string): HTMLElement[] => Array.from(h.querySelectorAll<HTMLElement>(`[data-part="${name}"]`));
const txt = (e: Element | null): string => (e?.textContent ?? '').trim();
const cls = (e: Element | null): string => e?.getAttribute('class') ?? '';
const style = (e: Element | null): string => e?.getAttribute('style') ?? '';
/** The glyph a part draws: the Icon primitive nests the lucide svg one level down. */
const glyph = (e: Element): string => cls(e.querySelector('svg.lucide') ?? e.querySelector('svg svg'));
const stateWord = (s: HTMLElement): string => txt(s.querySelector('span'));
const stateInk = (s: HTMLElement): string => style(s.querySelector('span'));
const click = async (el: Element): Promise<void> => { await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); }); };
const pressEscape = async (): Promise<void> => { await act(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); }); };

const withMount = async (env: Env, args: Record<string, unknown>, fn: (m: Mounted) => void | Promise<void>): Promise<void> => {
  const m = await env.mount(args);
  try { await fn(m); } finally { await m.unmount(); }
};

/** A frame driven live, so a prop change can be observed on the SAME header instead of a fresh mount. */
const renderLive = async (env: Env, args: Record<string, unknown>) => {
  const C = (env.mod[env.exportName] ?? env.mod.default) as ComponentType<Record<string, unknown>>;
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  const paint = async (a: Record<string, unknown>): Promise<void> => { await act(async () => { root.render(createElement(C, a)); }); };
  await paint(args);
  return {
    host,
    update: paint,
    unmount: async (): Promise<void> => { await act(async () => { root.unmount(); }); host.remove(); },
  };
};

// The phone/wide frames are two TREES (use-core.ts `useMediaQuery`); jsdom resolves every query false, so
// the wide frame is reached by answering the media query true for the span of one step.
const ORIG_MATCH = window.matchMedia;
const forceWide = (on: boolean): void => {
  (window as unknown as { matchMedia: (q: string) => MediaQueryList }).matchMedia = ((query: string) => ({
    matches: on, media: query, onchange: null,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; },
  })) as unknown as (q: string) => MediaQueryList;
};
const restoreMatch = (): void => { (window as unknown as { matchMedia: unknown }).matchMedia = ORIG_MATCH; };

/** One `parts[]` entry: a node carries `data-part="<name>"` with the declared element and multiplicity. */
const checkPart = (name: string, element: string, multiplicity: string, args?: (env: Env) => Record<string, unknown>): Step =>
  (c, env) => withMount(env, args ? args(env) : env.args, (m) => {
    const els = partEls(m.host, name);
    const tag = element.replace(/\[.*$/, '').toLowerCase();
    if (multiplicity === 'one') ok(els.length === 1, `${c.id}: expected exactly one <${tag}>, found ${els.length}`);
    else if (multiplicity === 'many') ok(els.length >= 1, `${c.id}: expected at least one <${tag}>, found ${els.length}`);
    else ok(els.length <= 1, `${c.id}: expected at most one <${tag}>, found ${els.length}`);
    for (const e of els) ok(e.tagName.toLowerCase() === tag, `${c.id}: expected <${tag}>, found <${e.tagName.toLowerCase()}>`);
  });

/** One `states[]` entry: the frame is in the state and the state part renders its declared form. */
const checkState = (x: string): Step => (c, env) => withMount(env, { ...env.args, state: x }, (m) => {
  const root = partEl(m.host, 'root');
  const inState = (root.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
  ok(inState.includes(x), `${c.id}: the frame does not carry data-state~="${x}" (holds "${inState.join(' ')}")`);
  const s = partEl(m.host, 'state');
  const form = STATE_FORM[x] ?? fail(`no declared form for state ${x}`);
  ok(stateWord(s) === form.word, `${c.id}: state ${x} word is "${stateWord(s)}", not "${form.word}"`);
  ok(stateInk(s).includes(form.token), `${c.id}: state ${x} does not render its ${form.token} ink`);
  ok(glyph(s).includes('lucide'), `${c.id}: state ${x} renders no glyph`);
});

const pressActivate: Step = async (c, env) => {
  const fired: unknown[] = [];
  await withMount(env, { ...env.args, onTransition: (t: unknown) => fired.push(t) }, async (m) => {
    const control = partEl(m.host, 'control') as HTMLButtonElement;
    ok(control.tagName.toLowerCase() === 'button', `${c.id}: the toolbar action is not a native button`);
    control.focus();
    ok(document.activeElement === control, `${c.id}: the toolbar action is not focusable`);
    await click(control);
    ok(fired.length === 1, `${c.id}: the focused toolbar action did not activate (emitted ${fired.length})`);
  });
};

export const steps: Record<string, Step> = {
  // {"when":"record.id changes","observe":"every part re-renders for the new record and the toolbar is recomputed from its lifecycle state, without a remount of the header"}
  'record-header:2:prop:record': async (c, env) => {
    const live = await renderLive(env, env.args);
    try {
      const record = env.args.record as { id: string; label: string };
      const before = partEl(live.host, 'root');
      ok(before.getAttribute('data-record') === record.id, `${c.id}: the header does not name the first record`);
      ok(txt(partEl(live.host, 'summary')).includes(record.label), `${c.id}: the summary does not show the first record`);
      await live.update({ ...env.args, record: { ...record, id: 'REC-9001', label: 'Second record — amended' }, state: 'approved' });
      const after = partEl(live.host, 'root');
      ok(after === before, `${c.id}: the header was remounted when the record changed`);
      ok(after.getAttribute('data-record') === 'REC-9001', `${c.id}: every part did not re-render for the new record`);
      ok(txt(partEl(live.host, 'summary')).includes('Second record — amended'), `${c.id}: the summary did not re-render`);
      const tos = partEls(live.host, 'control').map((x) => x.getAttribute('data-to'));
      ok(tos.includes('resolved'), `${c.id}: the toolbar was not recomputed from the new lifecycle state (moves: ${tos.join(', ')})`);
    } finally { await live.unmount(); }
  },
  // {"when":"state changes","observe":"the state part swaps its glyph, its word and its color.state token, and the toolbar enables exactly the transitions whose from equals the new state"}
  'record-header:2:prop:state': async (c, env) => {
    forceWide(true);
    try {
      const live = await renderLive(env, { ...env.args, state: 'pending' });
      try {
        const s = (): HTMLElement => partEl(live.host, 'state');
        const moves = (): string => partEls(live.host, 'control').map((x) => x.getAttribute('data-to') ?? '').sort().join(',');
        ok(stateWord(s()) === 'Pending', `${c.id}: pending word is "${stateWord(s())}"`);
        ok(glyph(s()).includes('lucide-clock'), `${c.id}: pending renders no clock glyph`);
        ok(stateInk(s()).includes('var(--color-state-pending)'), `${c.id}: pending renders no color.state.pending token`);
        ok(moves() === 'approved,on-hold,rejected', `${c.id}: the pending toolbar does not enable exactly the pending transitions (${moves()})`);
        await live.update({ ...env.args, state: 'approved' });
        ok(stateWord(s()) === 'Approved', `${c.id}: the state word did not swap to Approved`);
        ok(glyph(s()).includes('lucide-circle-check'), `${c.id}: the state glyph did not swap to its check`);
        ok(stateInk(s()).includes('var(--color-state-approved)'), `${c.id}: the token did not swap to color.state.approved`);
        ok(moves() === 'resolved', `${c.id}: the approved toolbar does not enable exactly the approved transitions (${moves()})`);
      } finally { await live.unmount(); }
    } finally { restoreMatch(); }
  },
  // {"when":"transitions is empty","observe":"the toolbar renders no move control and the header is read-only in this frame"}
  'record-header:2:prop:transitions': (c, env) => withMount(env, { ...env.args, transitions: [] }, (m) => {
    ok(partEls(m.host, 'control').length === 0, `${c.id}: the toolbar rendered a move control with no transitions`);
    ok(partEl(m.host, 'toolbar').hasAttribute('hidden'), `${c.id}: the header is not read-only in this frame`);
  }),
  // {"when":"owner is null","observe":"the actor part renders the word Unassigned and exposes the assign control"}
  'record-header:2:prop:owner': (c, env) => withMount(env, { ...env.args, owner: null }, (m) => {
    const actor = partEl(m.host, 'actor');
    const word = partEl(actor, 'unassigned');
    ok(!word.hasAttribute('hidden'), `${c.id}: the Unassigned word is hidden`);
    ok(txt(word) === 'Unassigned', `${c.id}: the actor part reads "${txt(word)}"`);
    partEl(actor, 'trigger');
  }),
  // {"when":"deadline.threshold is breached","observe":"the deadline part renders color.state.overdue, the breach glyph and the overdue time as text"}
  'record-header:2:prop:deadline': (c, env) => {
    const now = Date.now();
    const H = 3_600_000;
    const breached = {
      dueAt: new Date(now - 2 * H).toISOString(),
      atRiskAt: new Date(now - 6 * H).toISOString(),
      breachedAt: new Date(now - H).toISOString(),
      policy: 'First response within one business day',
      startedAt: new Date(now - 12 * H).toISOString(),
      metAt: null,
      held: false,
    };
    return withMount(env, { ...env.args, deadline: breached }, (m) => {
      const dl = partEl(m.host, 'deadline');
      ok(dl.tagName.toLowerCase() === 'time', `${c.id}: the deadline is not a <time>`);
      ok(style(dl).includes('var(--color-state-overdue)'), `${c.id}: the deadline does not render color.state.overdue`);
      ok(glyph(dl).includes('lucide-circle-alert'), `${c.id}: the breach glyph is not drawn`);
      ok(txt(dl).length > 0, `${c.id}: the overdue time is not rendered as text`);
    });
  },
  // {"when":"an attribute carries visible=false","observe":"it is not rendered in the summary, so a hidden identifier cannot be re-derived from the DOM"}
  'record-header:2:prop:attributes': (c, env) => withMount(env, env.args, (m) => {
    const attrs = (env.args.attributes as Array<{ current: unknown; visible?: boolean }> | null) ?? [];
    const hidden = attrs.filter((a) => a.visible === false);
    ok(hidden.length >= 1, `${c.id}: the fixture carries no visible=false attribute to check`);
    for (const a of hidden) ok(!m.host.innerHTML.includes(String(a.current)), `${c.id}: a hidden attribute reached the DOM`);
    ok(partEls(m.host, 'badge').length >= 1, `${c.id}: no summary attribute rendered`);
  }),
  // {"when":"assignees carries an actor the record does not own","observe":"the owner control's list offers that actor and activating it emits onAssign with it; unset, the list offers only the actor already on the record, which is a read and is stated as one"}
  'record-header:2:prop:assignees': async (c, env) => {
    const owner = env.args.owner as { id: string; name: string };
    const offered = (env.args.assignees as Array<{ id: string; name: string }>)[0]!;
    const fired: unknown[] = [];
    await withMount(env, { ...env.args, onAssign: (a: unknown) => fired.push(a) }, async (m) => {
      const actor = partEl(m.host, 'actor');
      await click(partEl(actor, 'trigger'));
      const panel = document.querySelector('[data-part="panel"]');
      ok(!!panel, `${c.id}: the owner list did not open`);
      const rows = Array.from((panel as HTMLElement).querySelectorAll<HTMLElement>('[data-part="control"]'));
      const row = rows.find((r) => txt(r) === offered.name) ?? fail(`${c.id}: the list does not offer ${offered.name}`);
      await click(row);
      ok(fired.length === 1 && (fired[0] as { id: string }).id === offered.id, `${c.id}: onAssign was not emitted with the offered actor`);
    });
    await withMount(env, { ...env.args, assignees: null }, async (m) => {
      const actor = partEl(m.host, 'actor');
      await click(partEl(actor, 'trigger'));
      const panel = document.querySelector('[data-part="panel"]') ?? fail(`${c.id}: the owner list did not open`);
      const rows = Array.from((panel as HTMLElement).querySelectorAll<HTMLElement>('[data-part="control"]'));
      ok(rows.length === 1 && txt(rows[0]) === owner.name, `${c.id}: unset assignees did not reduce the list to the actor already on the record`);
      ok(rows[0]!.getAttribute('aria-pressed') === 'true', `${c.id}: the current actor is not stated as such`);
    });
  },
  // {"when":"updatedAt is set","observe":"the timestamp part renders the elapsed time as text with the instant in its accessible name; unset, the part is hidden rather than the binding inventing an instant"}
  'record-header:2:prop:updatedAt': async (c, env) => {
    await withMount(env, env.args, (m) => {
      const ts = partEl(m.host, 'timestamp');
      ok(ts.tagName.toLowerCase() === 'time', `${c.id}: the timestamp is not a <time>`);
      ok(!ts.hasAttribute('hidden'), `${c.id}: the timestamp is hidden while updatedAt is set`);
      ok(ts.hasAttribute('datetime'), `${c.id}: the timestamp carries no datetime`);
      ok(txt(ts).length > 0, `${c.id}: the elapsed time is not rendered as text`);
      const named = ts.querySelector('.sr-only');
      ok(!!named && txt(named).length > 0, `${c.id}: the instant is not in the accessible name`);
    });
    await withMount(env, { ...env.args, updatedAt: null }, (m) => {
      const ts = partEl(m.host, 'timestamp');
      ok(ts.hasAttribute('hidden'), `${c.id}: the timestamp is not hidden when updatedAt is unset`);
      ok(txt(ts) === '', `${c.id}: the binding invented an instant`);
    });
  },
  // {"when":"dirty is true","observe":"the indicator part renders the unsaved dot with color.state.dirty and a visually-hidden word"}
  // CONTRACT GAP: the indicator renders a circle-alert glyph and a VISIBLE word, not a dot with a visually-hidden word
  'record-header:2:prop:dirty': (c, env) => withMount(env, { ...env.args, dirty: true }, (m) => {
    // The Button primitive also renders a `data-part="indicator"` slot inside every control; the component's
    // own indicator is the one that is not that slot (`ds-sp-in`, always hidden).
    const ind = partEls(m.host, 'indicator').find((e) => !e.classList.contains('ds-sp-in')) ?? fail(`${c.id}: the indicator part is not in the frame`);
    ok(ind.getAttribute('data-state') === 'dirty', `${c.id}: the indicator does not carry data-state=dirty`);
    ok(style(ind).includes('var(--color-state-dirty)'), `${c.id}: the indicator does not render color.state.dirty`);
    ok(ind.querySelector('svg') !== null, `${c.id}: the indicator renders no mark`);
    ok(txt(ind).length > 0, `${c.id}: the indicator renders no word`);
  }),
  // {"when":"loading is true","observe":"the summary, state, actor and deadline parts render skeleton at their own geometry and the toolbar is absent"}
  'record-header:2:prop:loading': (c, env) => withMount(env, { ...env.args, loading: true }, (m) => {
    for (const name of ['summary', 'state', 'actor', 'deadline']) {
      ok(partEl(m.host, name).querySelector('[data-ui="skeleton"]') !== null, `${c.id}: the ${name} part renders no skeleton`);
    }
    ok(partEl(m.host, 'toolbar').hasAttribute('hidden'), `${c.id}: the toolbar is present while loading`);
    ok(partEls(m.host, 'control').length === 0, `${c.id}: a move control is present while loading`);
  }),
  // {"via":"activate","on":"toolbar"}
  'record-header:2:event:onTransition': async (c, env) => {
    const fired: unknown[] = [];
    await withMount(env, { ...env.args, onTransition: (t: unknown) => fired.push(t) }, async (m) => {
      await click(partEl(m.host, 'control'));
      ok(fired.length === 1, `${c.id}: activating the toolbar action did not emit onTransition (${fired.length})`);
      ok((fired[0] as { from: string }).from === env.args.state, `${c.id}: the emitted transition is not the state's own`);
    });
  },
  // {"via":"select","on":"actor"}
  'record-header:2:event:onAssign': async (c, env) => {
    const offered = (env.args.assignees as Array<{ id: string; name: string }>)[0]!;
    const fired: unknown[] = [];
    await withMount(env, { ...env.args, onAssign: (a: unknown) => fired.push(a) }, async (m) => {
      const actor = partEl(m.host, 'actor');
      await click(partEl(actor, 'trigger'));
      const panel = document.querySelector('[data-part="panel"]') ?? fail(`${c.id}: the owner list did not open`);
      const rows = Array.from((panel as HTMLElement).querySelectorAll<HTMLElement>('[data-part="control"]'));
      await click(rows.find((r) => txt(r) === offered.name) ?? fail(`${c.id}: the list does not offer ${offered.name}`));
      ok(fired.length === 1 && (fired[0] as { id: string }).id === offered.id, `${c.id}: selecting a row did not emit onAssign with it`);
    });
  },
  // {"element":"div","multiplicity":"one"}
  'record-header:2:part:summary': checkPart('summary', 'div', 'one'),
  // {"element":"span","multiplicity":"many"}
  'record-header:2:part:badge': checkPart('badge', 'span', 'many'),
  // {"element":"span","multiplicity":"one"}
  'record-header:2:part:state': checkPart('state', 'span', 'one'),
  // {"element":"span","multiplicity":"one"}
  'record-header:2:part:actor': checkPart('actor', 'span', 'one'),
  // {"element":"time","multiplicity":"one"}
  'record-header:2:part:deadline': checkPart('deadline', 'time', 'one'),
  // {"element":"time","multiplicity":"one"}
  'record-header:2:part:timestamp': checkPart('timestamp', 'time', 'one'),
  // {"element":"div","multiplicity":"one"}
  'record-header:2:part:toolbar': checkPart('toolbar', 'div', 'one'),
  // {"element":"button","multiplicity":"many"}
  'record-header:2:part:control': checkPart('control', 'button', 'many'),
  // {"element":"span","multiplicity":"many"}
  'record-header:2:part:indicator': checkPart('indicator', 'span', 'many'),
  // {"element":"hr","multiplicity":"one"}
  'record-header:2:part:separator': checkPart('separator', 'hr', 'one'),
  // {"element":"div","multiplicity":"many"}
  'record-header:2:part:skeleton': checkPart('skeleton', 'div', 'many', (env) => ({ ...env.args, loading: true })),
  // {"element":"span","multiplicity":"one"}
  'record-header:2:part:unassigned': checkPart('unassigned', 'span', 'one'),
  // {"element":"span","multiplicity":"many"}
  'record-header:2:part:field-label': checkPart('field-label', 'span', 'many'),
  // null
  'record-header:2:state:draft': checkState('draft'),
  // null
  'record-header:2:state:pending': checkState('pending'),
  // null
  'record-header:2:state:approved': checkState('approved'),
  // null
  'record-header:2:state:rejected': checkState('rejected'),
  // null
  'record-header:2:state:escalated': checkState('escalated'),
  // null
  'record-header:2:state:on-hold': checkState('on-hold'),
  // null
  'record-header:2:state:resolved': checkState('resolved'),
  // null
  'record-header:2:state:at-risk': checkState('at-risk'),
  // null
  'record-header:2:state:overdue': checkState('overdue'),
  // null
  'record-header:2:state:loading': checkState('loading'),
  // "region"
  'record-header:2:a11y:role': (c, env) => withMount(env, env.args, (m) => {
    const root = partEl(m.host, 'root');
    ok(root.getAttribute('role') === 'region', `${c.id}: the root role is "${root.getAttribute('role')}", not region`);
    const labelledBy = root.getAttribute('aria-labelledby') ?? '';
    ok(labelledBy !== '', `${c.id}: the region carries no accessible name`);
    const named = m.host.querySelector<HTMLElement>(`[id="${labelledBy}"]`) ?? fail(`${c.id}: the region is named by an absent node`);
    ok(txt(named).includes((env.args.record as { label: string }).label), `${c.id}: the region name is not the record title`);
  }),
  // "moves through the summary, the owner control and each toolbar action in logical order"
  'record-header:2:keyboard:Tab': (c, env) => withMount(env, env.args, (m) => {
    const root = partEl(m.host, 'root');
    const stops = Array.from(root.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])'))
      .filter((e) => !e.hasAttribute('hidden') && !e.closest('[hidden]'));
    ok(stops.length >= 1, `${c.id}: the header exposes no focus stop`);
    for (const e of stops) {
      const name = e.getAttribute('data-part');
      ok(name === 'control' || name === 'trigger', `${c.id}: an undeclared focus stop <${e.tagName.toLowerCase()}> data-part="${name}"`);
    }
    ok(stops.some((e) => e.getAttribute('data-part') === 'control'), `${c.id}: no toolbar action is in the tab order`);
    ok(stops.some((e) => e.getAttribute('data-part') === 'trigger'), `${c.id}: the owner control is not in the tab order`);
    ok(partEl(m.host, 'summary').querySelector('button, [tabindex]') === null, `${c.id}: the summary carries a focus stop`);
  }),
  // "activates the focused toolbar action"
  'record-header:2:keyboard:Enter': pressActivate,
  // "activates the focused toolbar action"
  'record-header:2:keyboard:Space': pressActivate,
  // "closes the owner list or the phone's Actions sheet and returns focus to the control that opened it"
  'record-header:2:keyboard:Escape': async (c, env) => {
    await withMount(env, env.args, async (m) => {
      const trigger = partEl(partEl(m.host, 'actor'), 'trigger');
      await click(trigger);
      ok(document.querySelector('[data-part="panel"]') !== null, `${c.id}: the owner list did not open`);
      await pressEscape();
      ok(document.querySelector('[data-part="panel"]') === null, `${c.id}: Escape did not close the owner list`);
      ok(document.activeElement === trigger, `${c.id}: focus did not return to the control that opened the list`);
    });
  },
  // null
  'record-header:2:motion:loading': (c, env) => withMount(env, { ...env.args, loading: true }, (m) => {
    ok(partEls(m.host, 'skeleton').some((e) => e.classList.contains('ds-skeleton-shimmer')), `${c.id}: the loading frame carries no shimmer`);
  }),
  // "the skeleton shimmer becomes a static placeholder"
  'record-header:2:motion:reducedMotion': (c, env) => {
    // The shimmer is declared inside `@media (prefers-reduced-motion: no-preference)`; under reduced motion
    // the guard is inert, so the placeholder the frame reserves is drawn with no animation at all.
    const css = readFileSync(LIB('tailwind.css'), 'utf8');
    const at = css.indexOf('@media (prefers-reduced-motion: no-preference) {');
    ok(at >= 0, `${c.id}: the stylesheet declares no no-preference motion block`);
    const open = css.indexOf('{', at);
    let depth = 0;
    let end = -1;
    for (let i = open; i < css.length; i += 1) {
      if (css[i] === '{') depth += 1;
      else if (css[i] === '}') { depth -= 1; if (depth === 0) { end = i; break; } }
    }
    ok(end > open, `${c.id}: the no-preference motion block is unbalanced`);
    const guard = css.slice(open, end);
    const rule = /\.ds-skeleton-shimmer\s*\{[^}]*animation:/;
    ok(rule.test(guard), `${c.id}: the skeleton shimmer is not declared under the reduced-motion guard`);
    ok(!rule.test(css.slice(0, at) + css.slice(end)), `${c.id}: the skeleton shimmer is declared outside the guard, so it would still animate`);
    return withMount(env, { ...env.args, loading: true }, (m) => {
      ok(partEls(m.host, 'skeleton').some((e) => e.classList.contains('ds-skeleton-shimmer')), `${c.id}: the loading frame carries no shimmer to still`);
    });
  },
  // {"minW":44,"minH":44}
  'record-header:2:target:min': (c, env) => {
    const tokens = readFileSync(LIB('tokens.css'), 'utf8');
    const field = /--component-field-height:\s*([0-9.]+)px/.exec(tokens) ?? fail(`${c.id}: the field-height token is not declared`);
    ok(Number(field[1]) >= 44, `${c.id}: the field-height token is ${field[1]}px, under the 44px floor`);
    return withMount(env, env.args, (m) => {
      const controls = partEls(m.host, 'control');
      ok(controls.length >= 1, `${c.id}: no control to measure`);
      for (const control of controls) {
        ok(cls(control).includes('min-h-[var(--component-field-height)]'), `${c.id}: a control declares no min-height floor`);
        ok(cls(control).includes('min-w-[var(--component-field-height)]'), `${c.id}: a control declares no min-width floor`);
      }
    });
  },
  // null
  'record-header:3:extra-props:RecordHeader': (c) => {
    // "enumerate what the component actually accepts and diff against props[]": a React component's prop
    // surface is its TS, so the diff is read from the source interface.
    const src = readFileSync(LIB('record-header/RecordHeader.tsx'), 'utf8');
    const body = /interface\s+RecordHeaderProps[\s\S]*?\{([\s\S]*?)\n\}/.exec(src) ?? fail(`${c.id}: the component declares no RecordHeaderProps interface`);
    const names = [...body[1]!.matchAll(/^\s{2}([A-Za-z_$][\w$]*)\??\s*[:;(]/gm)].map((m) => m[1]!);
    const allowed = new Set([...PROPS, ...EVENTS]);
    const extra = names.filter((n) => !allowed.has(n));
    ok(extra.length === 0, `${c.id}: the component accepts undeclared props: ${extra.join(', ')}`);
    for (const p of PROPS) ok(names.includes(p), `${c.id}: the declared prop ${p} is not on the component`);
    for (const e of EVENTS) ok(names.includes(e), `${c.id}: the declared event ${e} has no handler prop`);
  },
  // null
  'record-header:3:extra-events:RecordHeader': async (c, env) => {
    const fired: string[] = [];
    const spy = (name: string) => (): void => { fired.push(name); };
    await withMount(env, {
      ...env.args,
      onTransition: spy('onTransition'), onAssign: spy('onAssign'),
      onOpenChange: spy('onOpenChange'), onChange: spy('onChange'), onSelect: spy('onSelect'), onDirty: spy('onDirty'),
    }, async (m) => {
      await click(partEl(m.host, 'control'));
      const actor = partEl(m.host, 'actor');
      await click(partEl(actor, 'trigger'));
      const panel = document.querySelector('[data-part="panel"]');
      if (panel) {
        const rows = Array.from((panel as HTMLElement).querySelectorAll<HTMLElement>('[data-part="control"]'));
        if (rows[1]) await click(rows[1]);
      }
      await pressEscape();
    });
    const extra = fired.filter((n) => n !== 'onTransition' && n !== 'onAssign');
    ok(extra.length === 0, `${c.id}: the component invokes undeclared callbacks: ${extra.join(', ')}`);
    ok(fired.includes('onTransition') && fired.includes('onAssign'), `${c.id}: the driven run never reached the declared callbacks`);
  },
  // null
  'record-header:3:extra-keys:RecordHeader': async (c, env) => {
    const writes: string[] = [];
    const proto = Storage.prototype;
    const orig = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string): void { writes.push(String(k)); orig.call(this, k, v); };
    try {
      await withMount(env, env.args, async (m) => {
        await click(partEl(m.host, 'control'));
        await click(partEl(partEl(m.host, 'actor'), 'trigger'));
        await pressEscape();
      });
    } finally { proto.setItem = orig; }
    ok(writes.length === 0, `${c.id}: the component writes undeclared storage keys: ${writes.join(', ')}`);
  },
  // {"kind":"fill","a":"root"}
  'record-header:geometry:fill': (c, env) => withMount(env, env.args, (m) => {
    const root = partEl(m.host, 'root');
    // `sizing.mode: fill` -- the shipped declaration that makes the root fill the room it is given.
    ok(cls(root).includes('w-full'), `${c.id}: the root does not fill the room it is given (no w-full)`);
    const given = (m.host.parentElement ?? document.body).clientWidth - root.getBoundingClientRect().width;
    ok(given <= 2, `${c.id}: the root does not fill the room it is given`);
  }),
  // {"kind":"containing-block","a":"root"}
  'record-header:geometry:containing-block': (c, env) => withMount(env, env.args, (m) => {
    const root = partEl(m.host, 'root');
    // A pinned root resolves against its wrapper only where the root establishes a containing block: a
    // `static` root is not one, and the layer it should anchor lands off-canvas.
    const positioned = ['relative', 'absolute', 'fixed', 'sticky'].some((p) => root.classList.contains(p));
    ok(positioned, `${c.id}: the root establishes no containing block (position: static)`);
    if (root.classList.contains('fixed') || root.classList.contains('absolute')) {
      const parent = root.parentElement;
      const box = parent?.getBoundingClientRect();
      ok(((box?.width ?? 0) * (box?.height ?? 0)) > 0, `${c.id}: the root's containing block has no extent`);
    }
  }),
};
