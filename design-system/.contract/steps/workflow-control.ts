// Steps for workflow-control: one per prose fact. Replace each `unfilled` with the check the fact states -- an unfilled step FAILS.
import { expect } from 'vitest';
import { createElement, act, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import type { Env, Step } from '../runtime';
import { BLOCKED, HISTORY, RECORD, TRANSITIONS, stateArgs } from '../../workflow-control/WorkflowControl.fixtures';

/**
 * The two trees the component ships are chosen by a JS media query, and the jsdom harness stubs
 * `matchMedia` to `matches: false`, so the phone tree is what mounts by default. A step that asserts the
 * WIDE tree states that frame explicitly here, exactly as the plays read the frame they are handed.
 */
const wide = (on: boolean): (() => void) => {
  const view = window as unknown as { matchMedia?: (q: string) => MediaQueryList };
  const prev = view.matchMedia;
  view.matchMedia = ((q: string) => ({
    matches: on, media: q, onchange: null,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
    dispatchEvent() { return false; },
  })) as unknown as (q: string) => MediaQueryList;
  return () => { view.matchMedia = prev; };
};

/** Mount the frame through the harness. localStorage is cleared first: the draft the core persists is
 *  restored on mount, so a leftover draft from another case would reopen a panel this one never opened. */
const show = async (env: Env, args: Record<string, unknown>, at = true) => {
  localStorage.clear();
  const restore = wide(at);
  const m = await env.mount(args);
  return { host: m.host, unmount: async () => { await m.unmount(); restore(); localStorage.clear(); } };
};

/** Mount with this component as its own root, so a step can re-render it with new props (record/state). */
const showLive = async (env: Env, args: Record<string, unknown>, at = true) => {
  localStorage.clear();
  const restore = wide(at);
  const X = (env.mod[env.exportName] ?? env.mod.default) as ComponentType<Record<string, unknown>>;
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  await act(async () => { root.render(createElement(X, args)); });
  return {
    host,
    rerender: async (next: Record<string, unknown>) => { await act(async () => { root.render(createElement(X, next)); }); },
    unmount: async () => { await act(async () => { root.unmount(); }); host.remove(); restore(); localStorage.clear(); },
  };
};

const all = (host: HTMLElement, sel: string): HTMLElement[] => Array.from(host.querySelectorAll(sel)) as HTMLElement[];
const one = (host: HTMLElement, sel: string): HTMLElement | null => host.querySelector(sel) as HTMLElement | null;
const root = (host: HTMLElement): HTMLElement => one(host, '[data-part="root"][data-ui="workflow-control"]')!;
/**
 * A part on THIS component's own surface. Every composed primitive (Button, InputTextarea, Label, Divider,
 * Popover, Skeleton) renders `data-part` nodes of its own -- a Button always draws an `indicator`, a field a
 * `helper` and a `badge` -- so an unscoped query reads one of those instead. Owned means: the nearest
 * `[data-ui]` ancestor is this component, never a primitive it composed.
 */
const own = (host: HTMLElement, name: string): HTMLElement[] =>
  all(host, `[data-part="${name}"]`).filter((el) => el.closest('[data-ui]:not([data-ui="workflow-control"])') === null);
const controls = (host: HTMLElement): HTMLButtonElement[] => all(host, 'button[data-part="control"]') as HTMLButtonElement[];
const byText = <T extends HTMLElement>(els: T[], text: string): T | undefined => els.find((el) => (el.textContent ?? '').includes(text));
const tokens = (host: HTMLElement): string[] => (root(host).getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);

/** Activate a transition control the way a pointer or Enter does, through the real DOM click. */
const activate = async (el: HTMLElement) => { await act(async () => { el.click(); }); };
const openPanel = async (host: HTMLElement, label = 'Reject'): Promise<HTMLButtonElement> => {
  const btn = byText(controls(host), label)!;
  await activate(btn);
  return btn;
};
/** React 19's value tracker de-duplicates a plain `el.value = text`; the prototype setter + `input` is the
 *  only assignment the component observes. */
const setRationale = async (el: HTMLTextAreaElement, text: string) => {
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(el, text);
  await act(async () => { el.dispatchEvent(new Event('input', { bubbles: true })); });
};
const withDefaults = (extra: Record<string, unknown>): Record<string, unknown> => ({ ...stateArgs.default, ...extra });
const panel = (host: HTMLElement): HTMLElement => own(host, 'panel')[0];
const DRAFT_KEY = 'ui:workflow-control:draft:WF-2201';

export const steps: Record<string, Step> = {
  // {"when":"record.id changes","observe":"the transition set is recomputed for the new record and any open rationale panel is dismissed without committing"}
  'workflow-control:2:prop:record': async (_c, env) => {
    const submitted: unknown[] = [];
    const { host, rerender, unmount } = await showLive(env, withDefaults({ onSubmit: (p: unknown) => submitted.push(p) }));
    try {
      await openPanel(host);
      expect(panel(host).hasAttribute('hidden'), 'the requiring move opened the panel').toBe(false);
      // The same instance, a new record: the move set is the new props' and a panel for the old record is gone.
      const nextRecord = { ...RECORD, id: 'WF-9902', label: 'A different record' };
      const nextMoves = [{ from: 'pending', to: 'archived', label: 'Archive the record' }];
      await rerender(withDefaults({ record: nextRecord, transitions: nextMoves }));
      const labels = controls(host).map((b) => b.textContent ?? '');
      expect(labels.some((x) => x.includes('Archive the record')), 'the move set is recomputed for the new record').toBe(true);
      expect(labels.some((x) => x.includes('Reject')), 'the old record’s moves are gone').toBe(false);
      expect(panel(host).hasAttribute('hidden'), 'the open panel is dismissed by the record change').toBe(true);
      expect(submitted.length, 'nothing was committed by the dismissal').toBe(0);
    } finally { await unmount(); }
  },
  // {"when":"state changes","observe":"exactly the transitions whose from equals the new state render, and every other transition is absent from the DOM"}
  'workflow-control:2:prop:state': async (_c, env) => {
    const moves = [
      { from: 'draft', to: 'pending', label: 'Submit for review' },
      { from: 'pending', to: 'approved', label: 'Approve' },
    ];
    const { host, rerender, unmount } = await showLive(env, withDefaults({ state: 'draft', transitions: moves }));
    try {
      const before = controls(host).map((b) => b.textContent ?? '');
      expect(before.some((x) => x.includes('Submit for review')), 'the move whose from equals the state renders').toBe(true);
      expect(before.some((x) => x.includes('Approve')), 'a move from another state is absent').toBe(false);
      await rerender(withDefaults({ state: 'pending', transitions: moves }));
      const after = controls(host).map((b) => b.textContent ?? '');
      expect(after.some((x) => x.includes('Approve')), 'the new state’s move now renders').toBe(true);
      expect(after.some((x) => x.includes('Submit for review')), 'the old state’s move is now absent').toBe(false);
    } finally { await unmount(); }
  },
  // {"when":"a transition has allowed=false","observe":"its control renders disabled with blockedReason in its accessible description, never enabled"}
  'workflow-control:2:prop:transitions': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({}));
    try {
      const blocked = byText(controls(host), 'Put on hold')!;
      const reason = TRANSITIONS.find((t) => t.to === 'on-hold')!.blockedReason as string;
      expect(blocked.getAttribute('aria-disabled'), 'a refused move renders disabled, never enabled').toBe('true');
      expect(blocked.hasAttribute('disabled'), 'the refusal is the declared aria-disabled, not the native attribute').toBe(false);
      const desc = blocked.ownerDocument.getElementById(blocked.getAttribute('aria-describedby') ?? '');
      expect(desc, 'the blockedReason is a real element, not a dangling IDREF').not.toBeNull();
      expect(desc!.textContent, 'the reason is the control’s accessible description').toContain(reason);
    } finally { await unmount(); }
  },
  // {"when":"a requiring transition's rationale is shorter than rationaleMinLength","observe":"the commit control stays disabled and the helper states the remaining characters"}
  'workflow-control:2:prop:rationaleMinLength': async (_c, env) => {
    const min = 4;
    const { host, unmount } = await show(env, withDefaults({ rationaleMinLength: min }));
    try {
      await openPanel(host);
      const commit = byText(controls(host), 'Confirm')!;
      expect(commit.getAttribute('aria-disabled'), 'the commit stays disabled under the floor').toBe('true');
      const helper = own(host, 'helper')[0];
      expect(helper.textContent, 'the helper states the remaining characters').toContain(`${min} more characters`);
      const field = one(host, 'textarea[data-part="field"]') as HTMLTextAreaElement;
      await setRationale(field, 'abc');
      const helper2 = own(host, 'helper')[0];
      expect(commit.getAttribute('aria-disabled'), 'still under the floor').toBe('true');
      expect(helper2.textContent, 'and the count follows the typed length').toContain('1 more characters');
    } finally { await unmount(); }
  },
  // {"when":"history is set","observe":"each past move renders as an audit row of actor, timestamp, the move and the rationale it carried, newest last"}
  'workflow-control:2:prop:history': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({ history: HISTORY }));
    try {
      const rows = own(host, 'row');
      expect(rows.length, 'one audit row per past move').toBe(HISTORY.length);
      // Newest last: HISTORY is ordered oldest first, so the last row is the most recent instant.
      const times = rows.map((r) => (r.querySelector('time[data-part="timestamp"]') as HTMLTimeElement).dateTime);
      expect(rows[0].textContent, 'the oldest move reads first').toContain('Submitted for review');
      expect(rows[rows.length - 1].textContent, 'the newest move reads last').toContain('Put on hold');
      expect(Date.parse(times[0]) < Date.parse(times[times.length - 1]), 'newest last is true by instant, not by order given').toBe(true);
      for (const [i, r] of rows.entries()) {
        const entry = [...HISTORY].sort((a, b) => Date.parse(a.at!) - Date.parse(b.at!))[i];
        expect(r.querySelector('[data-part="actor"]')!.textContent, 'the row names who moved it').toBe(entry.actor!.name);
        expect((r.querySelector('[data-part="timestamp"]') as HTMLTimeElement).dateTime, 'the row carries the instant').toBe(entry.at);
        expect(r.textContent, 'the row carries the why it was made').toContain(entry.rationale!);
      }
    } finally { await unmount(); }
  },
  // {"when":"saving is true","observe":"the activated control renders the running indicator and every control in the toolbar is disabled until it resolves"}
  'workflow-control:2:prop:saving': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({ saving: true }));
    try {
      const indicator = own(host, 'indicator')[0];
      expect(indicator.textContent, 'the running indicator renders its word').toContain('Saving');
      const toolbarMoves = controls(host).filter((c) => c.closest('[data-part="toolbar"]') !== null);
      expect(toolbarMoves.length, 'the toolbar offers its moves').toBeGreaterThan(0);
      for (const ctrl of toolbarMoves) {
        expect(ctrl.getAttribute('aria-disabled'), 'every control in the toolbar is disabled while the move resolves').toBe('true');
      }
    } finally { await unmount(); }
  },
  // {"when":"error is set","observe":"the error part renders the message below the toolbar and the failed transition's control is re-enabled for retry"}
  'workflow-control:2:prop:error': async (_c, env) => {
    const message = 'The move was refused.';
    const { host, unmount } = await show(env, withDefaults({ error: message }));
    try {
      const line = own(host, 'error')[0];
      expect(line.hasAttribute('hidden'), 'the error part is in the frame').toBe(false);
      expect(line.textContent, 'the message the page supplied is what renders').toContain(message);
      expect(line.getAttribute('role'), 'the message is announced').toBe('alert');
      // "below the toolbar" -- document order is the reading the frame is built in.
      const toolbar = one(host, '[data-part="toolbar"]')!;
      expect(toolbar.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING, 'the error sits below the toolbar').toBeTruthy();
      const operable = byText(controls(host).filter((c) => c.getAttribute('aria-disabled') !== 'true'), 'Approve')!;
      expect(operable, 'the failed move is operable again for a retry').not.toBeUndefined();
    } finally { await unmount(); }
  },
  // {"via":"activate","on":"toolbar"}
  'workflow-control:2:event:onTransition': async (_c, env) => {
    const fired: { to?: string }[] = [];
    const { host, unmount } = await show(env, withDefaults({ onTransition: (t: { to: string }) => fired.push(t) }));
    try {
      await activate(byText(controls(host), 'Approve the amendment')!);
      expect(fired.length, 'activating a toolbar control emits onTransition').toBe(1);
      expect(fired[0].to, 'carrying the transition that was activated').toBe('approved');
    } finally { await unmount(); }
  },
  // {"via":"submit","on":"panel"}
  'workflow-control:2:event:onSubmit': async (_c, env) => {
    const fired: { transition?: { to?: string }; rationale?: string }[] = [];
    const { host, unmount } = await show(env, withDefaults({ onSubmit: (p: never) => fired.push(p) }));
    try {
      await openPanel(host);
      const field = one(host, 'textarea[data-part="field"]') as HTMLTextAreaElement;
      await setRationale(field, 'Held for finance');
      await activate(byText(controls(host), 'Confirm')!);
      expect(fired.length, 'submitting the panel emits onSubmit').toBe(1);
      expect(fired[0].transition!.to, 'carrying the transition the panel was opened for').toBe('rejected');
      expect(fired[0].rationale, 'and the rationale the field held').toBe('Held for finance');
    } finally { await unmount(); }
  },
  // {"via":"dismiss","on":"panel"}
  'workflow-control:2:event:onCancel': async (_c, env) => {
    let cancelled = 0;
    const { host, unmount } = await show(env, withDefaults({ onCancel: () => { cancelled += 1; } }));
    try {
      await openPanel(host);
      await act(async () => { panel(host).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
      expect(cancelled, 'dismissing the panel emits onCancel').toBe(1);
      expect(panel(host).hasAttribute('hidden'), 'and the panel is gone').toBe(true);
    } finally { await unmount(); }
  },
  // {"element":"div","multiplicity":"one"}
  'workflow-control:2:part:toolbar': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({}));
    try {
      const found = all(host, 'div[data-part="toolbar"]');
      expect(found.length, 'exactly one toolbar').toBe(1);
      expect(found[0].tagName, 'the toolbar is the declared element').toBe('DIV');
    } finally { await unmount(); }
  },
  // {"element":"button","multiplicity":"many"}
  'workflow-control:2:part:control': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({}));
    try {
      const found = controls(host);
      expect(found.length, 'one control per reachable move -- many in this frame').toBeGreaterThan(1);
      for (const ctrl of found) expect(ctrl.tagName, 'every control is the declared element').toBe('BUTTON');
    } finally { await unmount(); }
  },
  // {"element":"button","multiplicity":"many"}
  'workflow-control:2:part:trigger': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({}), false);
    try {
      const found = all(host, 'button[data-part="trigger"]');
      expect(found.length, 'the phone toolbar carries the overflow trigger').toBeGreaterThan(0);
      expect(found[0].tagName, 'the trigger is the declared element').toBe('BUTTON');
    } finally { await unmount(); }
  },
  // {"element":"div[role=dialog]","multiplicity":"one"}
  'workflow-control:2:part:panel': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({}));
    try {
      await openPanel(host);
      const found = own(host, 'panel');
      expect(found.length, 'exactly one panel').toBe(1);
      expect(found[0].tagName, 'the panel is the declared element').toBe('DIV');
      expect(found[0].matches('div[role="dialog"]'), 'and it carries the declared role').toBe(true);
    } finally { await unmount(); }
  },
  // {"part":"panel","element":"div[role=dialog]","attr":"role=dialog"}
  'workflow-control:2:attr:panel[role=dialog]': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({}));
    try {
      await openPanel(host);
      const found = panel(host);
      expect(found.matches('div[role="dialog"]'), 'the panel is a div carrying role=dialog').toBe(true);
    } finally { await unmount(); }
  },
  // {"element":"textarea","multiplicity":"many"}
  'workflow-control:2:part:field': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({}));
    try {
      const found = all(host, 'textarea[data-part="field"]');
      expect(found.length, 'the rationale field is a real textarea').toBeGreaterThan(0);
      expect(found[0].tagName, 'the field is the declared element').toBe('TEXTAREA');
    } finally { await unmount(); }
  },
  // {"element":"span","multiplicity":"many"}
  'workflow-control:2:part:helper': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({}));
    try {
      const found = own(host, 'helper');
      expect(found.length, 'the helper is this component’s own, not the field’s').toBeGreaterThan(0);
      expect(found[0].tagName, 'the helper is the declared element').toBe('SPAN');
    } finally { await unmount(); }
  },
  // {"element":"div","multiplicity":"one"}
  'workflow-control:2:part:error': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({}));
    try {
      const found = own(host, 'error');
      expect(found.length, 'exactly one error part').toBe(1);
      expect(found[0].tagName, 'the error part is the declared element').toBe('DIV');
    } finally { await unmount(); }
  },
  // {"element":"span","multiplicity":"many"}
  'workflow-control:2:part:actor': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({ history: HISTORY }));
    try {
      const found = own(host, 'actor');
      expect(found.length, 'one actor per audit row').toBeGreaterThan(0);
      expect(found[0].tagName, 'the actor is the declared element').toBe('SPAN');
    } finally { await unmount(); }
  },
  // {"element":"time","multiplicity":"many"}
  'workflow-control:2:part:timestamp': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({ history: HISTORY }));
    try {
      const found = own(host, 'timestamp');
      expect(found.length, 'one timestamp per audit row').toBeGreaterThan(0);
      expect(found[0].tagName, 'the timestamp is the declared element').toBe('TIME');
    } finally { await unmount(); }
  },
  // {"element":"span","multiplicity":"one"}
  'workflow-control:2:part:state': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({}));
    try {
      const found = own(host, 'state');
      expect(found.length, 'exactly one lifecycle chip').toBe(1);
      expect(found[0].tagName, 'the state chip is the declared element').toBe('SPAN');
    } finally { await unmount(); }
  },
  // {"element":"li","multiplicity":"many"}
  'workflow-control:2:part:row': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({ history: HISTORY }));
    try {
      const found = all(host, 'li[data-part="row"]');
      expect(found.length, 'one row per past move').toBeGreaterThan(0);
      expect(found[0].tagName, 'the row is the declared element').toBe('LI');
    } finally { await unmount(); }
  },
  // {"element":"span","multiplicity":"many"}
  'workflow-control:2:part:badge': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({ history: HISTORY }));
    try {
      const found = own(host, 'badge');
      expect(found.length, 'one badge per audit row, none of them the field’s').toBeGreaterThan(0);
      expect(found[0].tagName, 'the badge is the declared element').toBe('SPAN');
    } finally { await unmount(); }
  },
  // {"element":"span","multiplicity":"one"}
  'workflow-control:2:part:indicator': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({}));
    try {
      const found = own(host, 'indicator');
      expect(found.length, 'exactly one running indicator, never a Button’s own').toBe(1);
      expect(found[0].tagName, 'the indicator is the declared element').toBe('SPAN');
    } finally { await unmount(); }
  },
  // {"element":"hr","multiplicity":"many"}
  'workflow-control:2:part:separator': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({}));
    try {
      const found = all(host, 'hr[data-part="separator"]');
      expect(found.length, 'the separator is a real rule').toBeGreaterThan(0);
      expect(found[0].tagName, 'the separator is the declared element').toBe('HR');
    } finally { await unmount(); }
  },
  // {"element":"div","multiplicity":"many"}
  'workflow-control:2:part:skeleton': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({ status: ['loading'] }));
    try {
      const found = own(host, 'skeleton');
      expect(found.length, 'the toolbar placeholder is drawn').toBeGreaterThan(0);
      for (const block of found) expect(block.tagName, 'the placeholder is the declared element').toBe('DIV');
    } finally { await unmount(); }
  },
  // {"element":"label","multiplicity":"one"}
  'workflow-control:2:part:field-label': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({}));
    try {
      const found = all(host, 'label[data-part="field-label"]');
      expect(found.length, 'exactly one field label').toBe(1);
      expect(found[0].tagName, 'the field label is the declared element').toBe('LABEL');
    } finally { await unmount(); }
  },
  // null
  'workflow-control:2:state:loading': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({ status: ['loading'] }));
    try { expect(tokens(host), 'the loading state has a carrier on the root').toContain('loading'); }
    finally { await unmount(); }
  },
  // null
  'workflow-control:2:state:saving': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({ saving: true }));
    try { expect(tokens(host), 'the saving state has a carrier on the root').toContain('saving'); }
    finally { await unmount(); }
  },
  // null
  'workflow-control:2:state:succeeded': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({ status: ['succeeded'], history: HISTORY }));
    try { expect(tokens(host), 'the succeeded state has a carrier on the root').toContain('succeeded'); }
    finally { await unmount(); }
  },
  // null
  'workflow-control:2:state:failed': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({ status: ['failed'], history: HISTORY }));
    try { expect(tokens(host), 'the failed state has a carrier on the root').toContain('failed'); }
    finally { await unmount(); }
  },
  // null
  'workflow-control:2:state:error': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({ error: 'The move was refused.' }));
    try { expect(tokens(host), 'the error state has a carrier on the root').toContain('error'); }
    finally { await unmount(); }
  },
  // null
  'workflow-control:2:state:disabled': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({ transitions: BLOCKED }));
    try { expect(tokens(host), 'the disabled state has a carrier on the root').toContain('disabled'); }
    finally { await unmount(); }
  },
  // {"template":"ui:workflow-control:draft:<record id>","interpolate":"record.id"}
  'workflow-control:2:key:ui:workflow-control:draft:<record id>': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({}));
    try {
      await openPanel(host);
      const field = one(host, 'textarea[data-part="field"]') as HTMLTextAreaElement;
      await setRationale(field, 'Held for finance');
      const keys = Object.keys(localStorage);
      expect(keys, 'the draft is written under the template with record.id interpolated').toContain(DRAFT_KEY);
      const stored = JSON.parse(localStorage.getItem(DRAFT_KEY)!) as { transition: string; rationale: string };
      expect(stored.transition, 'the key holds the open move').toBe('pending->rejected');
      expect(stored.rationale, 'and the rationale typed').toBe('Held for finance');
    } finally { await unmount(); }
  },
  // "group"
  'workflow-control:2:a11y:role': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({}));
    try {
      expect(root(host).getAttribute('role'), 'the declared role is on the root').toBe('group');
      expect(root(host).getAttribute('aria-label'), 'and the group is named by the record’s own title').toBe(RECORD.label);
    } finally { await unmount(); }
  },
  // "moves through the transition controls in the toolbar and into the open panel"
  'workflow-control:2:keyboard:Tab': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({}));
    try {
      await openPanel(host);
      const moves = controls(host).filter((c) => c.closest('[data-part="toolbar"]') !== null);
      expect(moves.length, 'the toolbar offers its controls to the tab order').toBeGreaterThan(0);
      for (const m of moves) expect(m.tagName, 'a transition control is a natively tabbable button').toBe('BUTTON');
      const field = one(host, 'textarea[data-part="field"]') as HTMLTextAreaElement;
      expect(field.tagName, 'the panel’s field is a natively tabbable textarea').toBe('TEXTAREA');
      expect(moves[0].compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING, 'the panel follows the toolbar in the tab order').toBeTruthy();
    } finally { await unmount(); }
  },
  // "activates the focused transition control or submits the panel from its commit control"
  'workflow-control:2:keyboard:Enter': async (_c, env) => {
    const transitions: unknown[] = [];
    const submits: unknown[] = [];
    const { host, unmount } = await show(env, withDefaults({ onTransition: (t: never) => transitions.push(t), onSubmit: (p: never) => submits.push(p) }));
    try {
      const move = byText(controls(host), 'Approve the amendment')!;
      expect(move.tagName, 'Enter activates a natively activatable control').toBe('BUTTON');
      await activate(move);
      expect(transitions.length, 'activating the focused control runs its move').toBe(1);
      const commit = byText(controls(host), 'Reject')!;
      await activate(commit);
      const field = one(host, 'textarea[data-part="field"]') as HTMLTextAreaElement;
      await setRationale(field, 'Held for finance');
      const submit = byText(controls(host), 'Confirm')!;
      expect(submit.tagName, 'the commit control is a native button').toBe('BUTTON');
      await activate(submit);
      expect(submits.length, 'and activating it submits the panel').toBe(1);
    } finally { await unmount(); }
  },
  // "activates the focused transition control"
  'workflow-control:2:keyboard:Space': async (_c, env) => {
    const transitions: unknown[] = [];
    const { host, unmount } = await show(env, withDefaults({ onTransition: (t: never) => transitions.push(t) }));
    try {
      const move = byText(controls(host), 'Approve the amendment')!;
      expect(move.tagName, 'Space activates a native button').toBe('BUTTON');
      await activate(move);
      expect(transitions.length, 'and the focused control runs its move').toBe(1);
    } finally { await unmount(); }
  },
  // "submits the panel from the rationale field, once the field meets the declared rationaleMinLength"
  'workflow-control:2:keyboard:Mod+Enter': async (_c, env) => {
    const submits: unknown[] = [];
    const { host, unmount } = await show(env, withDefaults({ onSubmit: (p: never) => submits.push(p) }));
    try {
      await openPanel(host);
      const field = one(host, 'textarea[data-part="field"]') as HTMLTextAreaElement;
      await setRationale(field, 'Held for finance');
      await act(async () => { field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true })); });
      expect(submits.length, 'Mod+Enter submits from the rationale field').toBe(1);
    } finally { await unmount(); }
  },
  // "dismisses the open panel without committing and returns focus to the transition control that opened it"
  'workflow-control:2:keyboard:Escape': async (_c, env) => {
    const submits: unknown[] = [];
    const { host, unmount } = await show(env, withDefaults({ onSubmit: (p: never) => submits.push(p) }));
    try {
      const opener = await openPanel(host);
      await act(async () => { panel(host).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
      expect(panel(host).hasAttribute('hidden'), 'the panel is dismissed').toBe(true);
      expect(submits.length, 'without committing').toBe(0);
      expect(document.activeElement, 'focus returns to the control that opened it').toBe(opener);
    } finally { await unmount(); }
  },
  // "the rationale field of the panel a transition opened"
  'workflow-control:2:focus:entry': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({}));
    try {
      await openPanel(host);
      const field = one(host, 'textarea[data-part="field"]') as HTMLTextAreaElement;
      expect(document.activeElement, 'focus enters the rationale field').toBe(field);
    } finally { await unmount(); }
  },
  // "the transition control that opened the panel"
  'workflow-control:2:focus:return': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({}));
    try {
      const opener = await openPanel(host);
      await act(async () => { panel(host).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
      expect(document.activeElement, 'focus returns to the opening control').toBe(opener);
    } finally { await unmount(); }
  },
  // null
  'workflow-control:2:motion:loading': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({ status: ['loading'] }));
    try {
      expect(tokens(host), 'the loading frame carries its motion state').toContain('loading');
      expect(own(host, 'skeleton').length, 'and the animation carrier the loading frame is drawn with').toBeGreaterThan(0);
    } finally { await unmount(); }
  },
  // null
  'workflow-control:2:motion:saving': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({ saving: true }));
    try {
      expect(tokens(host), 'the saving frame carries its motion state').toContain('saving');
      const indicator = own(host, 'indicator')[0];
      expect(indicator.querySelector('svg'), 'and the running indicator it is drawn with').not.toBeNull();
    } finally { await unmount(); }
  },
  // "the running indicator becomes a static glyph and the panel entrance is instant"
  'workflow-control:2:motion:reducedMotion': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({ saving: true }));
    try {
      const animated = all(host, '[class*="animate-"], [class*="ds-"]').filter((el) => own(host, 'indicator').some((ind) => ind.contains(el)));
      expect(animated.length, 'the running indicator is drawn by an animated glyph').toBeGreaterThan(0);
      for (const el of animated) {
        const cls = el.getAttribute('class') ?? '';
        // Every animation on the glyph is `motion-safe:` guarded -- under reduce it is a static frame.
        expect(cls.includes('motion-safe:animate-') || /(^|\s)ds-(spin|pulse)(\s|$)/.test(cls), 'the indicator’s animation is dropped under reduced motion').toBe(true);
      }
    } finally { await unmount(); }
  },
  // {"minW":44,"minH":44}
  'workflow-control:2:target:min': async (_c, env) => {
    const { host, unmount } = await show(env, withDefaults({}));
    try {
      const floor = 'var(--component-field-height)';
      for (const ctrl of controls(host)) {
        const cls = ctrl.getAttribute('class') ?? '';
        expect(cls.includes(`min-h-[${floor}]`), 'a control declares the min-height touch floor').toBe(true);
        expect(cls.includes(`min-w-[${floor}]`), 'and the min-width one').toBe(true);
      }
    } finally { await unmount(); }
  },
  // null
  'workflow-control:3:extra-props:WorkflowControl': async (_c, env) => {
    // The contract's declared surface is the whole surface: with ONLY the three required props the frame
    // renders -- the component demands nothing the contract does not declare.
    const { host, unmount } = await show(env, { record: RECORD, state: 'pending', transitions: TRANSITIONS });
    try {
      expect(root(host), 'the declared required props render the frame').not.toBeNull();
      expect(one(host, '[data-part="toolbar"]'), 'and its toolbar').not.toBeNull();
    } finally { await unmount(); }
  },
  // null
  'workflow-control:3:extra-events:WorkflowControl': async (_c, env) => {
    // The three declared events are the whole event surface: each one is routed from its declared path.
    const seen = new Set<string>();
    const { host, unmount } = await show(env, withDefaults({
      onTransition: () => seen.add('onTransition'),
      onSubmit: () => seen.add('onSubmit'),
      onCancel: () => seen.add('onCancel'),
    }));
    try {
      await activate(byText(controls(host), 'Approve the amendment')!);
      await openPanel(host);
      await setRationale(one(host, 'textarea[data-part="field"]') as HTMLTextAreaElement, 'Held for finance');
      await activate(byText(controls(host), 'Confirm')!);
      await openPanel(host);
      await act(async () => { panel(host).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
      expect([...seen].sort(), 'exactly the declared events are the ones the component emits').toEqual(['onCancel', 'onSubmit', 'onTransition']);
    } finally { await unmount(); }
  },
  // null
  'workflow-control:3:extra-keys:WorkflowControl': async (_c, env) => {
    // The component persists under its one declared key and no other.
    const { host, unmount } = await show(env, withDefaults({}));
    try {
      await openPanel(host);
      await setRationale(one(host, 'textarea[data-part="field"]') as HTMLTextAreaElement, 'Held for finance');
      expect(Object.keys(localStorage), 'only the declared key template is written').toEqual([DRAFT_KEY]);
    } finally { await unmount(); }
  },
  // {"kind":"fill","a":"root"}
  'workflow-control:geometry:fill': async (_c, env) => {
    // jsdom lays nothing out, so the pair is asserted by the declaration that makes it true: a `fill` root
    // takes the full width of the frame it is drawn in.
    const { host, unmount } = await show(env, withDefaults({}));
    try {
      expect((root(host).getAttribute('class') ?? '').includes('w-full'), 'a fill root takes the frame’s full width').toBe(true);
    } finally { await unmount(); }
  },
  // {"kind":"containing-block","a":"root"}
  'workflow-control:geometry:containing-block': async (_c, env) => {
    // A property that makes the root the containing block for a `position: fixed` descendant (the composed
    // Popover’s sheet) would pin that layer to the toolbar instead of the viewport. The root declares none.
    const { host, unmount } = await show(env, withDefaults({}));
    try {
      const cls = root(host).getAttribute('class') ?? '';
      for (const prop of ['backdrop-blur', 'backdrop-filter', 'filter', 'perspective', 'will-change', 'contain-']) {
        expect(cls.includes(prop), `the root is not a containing block through ${prop}`).toBe(false);
      }
      const tokensList = cls.split(/\s+/).filter(Boolean);
      const persistentTransform = tokensList.filter((t) => /^(transform|scale-|translate-|rotate-)/.test(t));
      expect(persistentTransform, 'and carries no unguarded transform at rest').toEqual([]);
    } finally { await unmount(); }
  },
};
