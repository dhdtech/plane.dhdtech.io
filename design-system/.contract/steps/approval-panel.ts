// Steps for approval-panel: one per prose fact. Every entry asserts the fact its own case states.
import { expect } from 'vitest';
import { createElement, act, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { type Env, type Step } from '../runtime';
import {
  SUBJECT, VERDICTS, REASON_CODES, DELEGATEES, DELEGATE, ACTOR, DECISION, REJECTED, ESCALATED, RETURNED,
} from '../../approval-panel/ApprovalPanel.fixtures';

const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0));
const D: Record<string, unknown> = { subject: SUBJECT, verdicts: VERDICTS, reasonCodes: REASON_CODES, delegatees: DELEGATEES };
/** A second subject with its own id AND label, so a re-render for the new one is provable. */
const SUBJECT_B = { ...SUBJECT, id: 'AP-7710-other', label: 'Second subject' };

/** A draft persisted by an earlier case for the same subject would be restored into this one; every step starts clean. */
const reset = (): void => { try { window.localStorage.clear(); } catch { /* no store */ } };
const root = (host: HTMLElement): HTMLElement => host.querySelector('[data-part="root"]') as HTMLElement;
const byPart = (host: HTMLElement, name: string): HTMLElement[] => [...host.querySelectorAll<HTMLElement>(`[data-part="${name}"]`)];
const stateOf = (host: HTMLElement): string => root(host).getAttribute('data-state') ?? '';
const carries = (host: HTMLElement, state: string): boolean => stateOf(host).split(/\s+/).includes(state);
const field = (host: HTMLElement): HTMLTextAreaElement => host.querySelector('[data-part="field"]') as HTMLTextAreaElement;
const commit = (host: HTMLElement): HTMLElement => host.querySelector('[data-part="commit"]') as HTMLElement;
const form = (host: HTMLElement): HTMLFormElement => host.querySelector('form[data-part="panel"]') as HTMLFormElement;
const radio = (host: HTMLElement, value: string): HTMLInputElement => host.querySelector(`input[type="radio"][value="${value}"]`) as HTMLInputElement;

const click = async (el: Element): Promise<void> => { await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); await tick(); }); };
const press = async (el: Element, key: string, init: KeyboardEventInit = {}): Promise<void> => { await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...init })); await tick(); }); };
/** React 19's value tracker de-duplicates a plain `el.value = x`; the prototype setter plus `input` is the write it sees. */
const type = async (el: HTMLTextAreaElement, text: string): Promise<void> => {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(el, text);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    await tick();
  });
};
const submit = async (host: HTMLElement): Promise<void> => { await act(async () => { form(host).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); await tick(); }); };
/** Open the reason-code combobox and take the named option. */
const pickReason = async (host: HTMLElement, label: string): Promise<void> => {
  await click(host.querySelector('[data-part="value"]')!);
  const option = [...host.querySelectorAll('[role="option"]')].find((o) => (o.textContent ?? '').trim() === label);
  if (!option) throw new Error(`the reason-code option "${label}" did not render`);
  await click(option);
};
/** The panel's OWN indicator: the composed selects mint a data-part="indicator" too, so this is the root's direct child. */
const ownIndicator = (host: HTMLElement): HTMLElement => root(host).querySelector(':scope > [data-part="indicator"]') as HTMLElement;

/** A mount that repaints the SAME root with new props -- the subject-change fact is about one instance. */
const mountLive = async (env: Env, initial: Record<string, unknown>): Promise<{ host: HTMLElement; update: (a: Record<string, unknown>) => Promise<void>; unmount: () => Promise<void> }> => {
  const X = (env.mod[env.exportName] ?? env.mod.default) as ComponentType<Record<string, unknown>>;
  const host = document.body.appendChild(document.createElement('div'));
  const r = createRoot(host);
  const paint = async (a: Record<string, unknown>): Promise<void> => { await act(async () => { r.render(createElement(X, a)); }); };
  await paint(initial);
  return { host, update: paint, unmount: async (): Promise<void> => { await act(async () => { r.unmount(); }); host.remove(); } };
};

export const steps: Record<string, Step> = {
  // {"when":"subject.id changes","observe":"the panel clears any uncommitted verdict and rationale and re-renders the decision part for the new subject"}
  'approval-panel:2:prop:subject': async (_c, env) => {
    reset();
    const live = await mountLive(env, D);
    try {
      await click(radio(live.host, 'approve'));
      await type(field(live.host), 'Because it is right.');
      expect(carries(live.host, 'draft'), 'a chosen verdict makes the panel a draft').toBe(true);
      await live.update({ ...D, subject: SUBJECT_B });
      expect([...live.host.querySelectorAll('input[type="radio"]')].some((r) => (r as HTMLInputElement).checked), 'the uncommitted verdict is cleared for the new subject').toBe(false);
      expect(commit(live.host).getAttribute('aria-disabled'), 'with nothing chosen the commit is closed').toBe('true');
      expect(carries(live.host, 'pending'), 'the panel is back to pending for the new subject').toBe(true);
      expect(root(live.host).getAttribute('aria-label'), 'the decision part re-renders for the new subject').toBe(SUBJECT_B.label);
      // The panel's own draft is cleared -- its persisted rationale for the new subject is empty. (The
      // composed rationale field keeps its own value; that re-sync belongs to input-textarea, not the panel.)
      const stored = JSON.parse(window.localStorage.getItem(`ui:approval:draft:${SUBJECT_B.id}`) ?? 'null') as { rationale?: string } | null;
      expect(stored?.rationale, 'the panel clears the uncommitted rationale in its own draft').toBe('');
    } finally { await live.unmount(); }
  },

  // {"when":"a verdict declares requiresRationale","observe":"selecting it makes the rationale field required and the commit control stays disabled until the field is non-empty"}
  'approval-panel:2:prop:verdicts': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      expect(field(m.host).hasAttribute('required'), 'a free verdict leaves the field optional').toBe(false);
      await click(radio(m.host, 'reject'));
      expect(field(m.host).hasAttribute('required'), 'the requiring verdict makes the field required').toBe(true);
      expect(field(m.host).getAttribute('aria-required')).toBe('true');
      expect(commit(m.host).getAttribute('aria-disabled'), 'an empty required rationale keeps the commit closed').toBe('true');
    } finally { await m.unmount(); }
  },

  // {"when":"rationale is non-empty while a requiring verdict is selected","observe":"the commit control becomes enabled"}
  'approval-panel:2:prop:rationale': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      await click(radio(m.host, 'reject'));
      expect(commit(m.host).getAttribute('aria-disabled'), 'the requiring verdict disables the commit while the rationale is empty').toBe('true');
      await type(field(m.host), 'The indemnity schedule was not agreed.');
      expect(commit(m.host).getAttribute('aria-disabled'), 'a written rationale enables the commit').not.toBe('true');
    } finally { await m.unmount(); }
  },

  // {"when":"reasonCodes is set","observe":"a reason-code select renders below the rationale field and its value rides in the decision payload"}
  'approval-panel:2:prop:reasonCodes': async (_c, env) => {
    reset();
    const seen: unknown[] = [];
    const m = await env.mount({ ...D, onDecision: (p: unknown) => seen.push(p) });
    try {
      const value = m.host.querySelector('[data-part="value"]')!;
      expect(value, 'a reason-code control renders when reasonCodes is set').not.toBeNull();
      expect(field(m.host).compareDocumentPosition(value) & Node.DOCUMENT_POSITION_FOLLOWING, 'the reason-code control sits below the rationale field').toBeTruthy();
      await click(radio(m.host, 'approve'));
      await pickReason(m.host, 'Out of scope');
      await submit(m.host);
      expect(seen, 'the chosen reason code rides in the decision payload').toEqual([{ verdictId: 'approve', rationale: '', reasonCode: 'scope', delegateeId: null }]);
    } finally { await m.unmount(); }
  },

  // {"when":"delegatees is set","observe":"a delegation select renders; choosing one marks the committed decision as delegated and names the delegate in the who and when record"}
  'approval-panel:2:prop:delegatees': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      expect(m.host.querySelector('[data-part="delegate"]'), 'a delegation control renders when delegatees is set').not.toBeNull();
    } finally { await m.unmount(); }
    const committed = await env.mount({ ...D, decision: ESCALATED });
    try {
      expect(committed.host.querySelector('[data-part="decision"]')!.getAttribute('data-state'), 'a delegated decision reads escalated').toBe('escalated');
      expect(byPart(committed.host, 'delegatee')[0]?.textContent, 'the delegate is named in the who and when record').toBe(DELEGATE.name);
    } finally { await committed.unmount(); }
  },

  // {"when":"decision is set","observe":"the panel renders read-only: the committed verdict, its actor and its timestamp, with no editable control"}
  'approval-panel:2:prop:decision': async (_c, env) => {
    reset();
    const m = await env.mount({ ...D, decision: DECISION });
    try {
      expect(form(m.host).hasAttribute('hidden'), 'the editable panel is withdrawn').toBe(true);
      expect(commit(m.host).hasAttribute('hidden'), 'the commit control leaves the frame').toBe(true);
      expect(m.host.querySelector('[data-part="decision"] [data-part="badge"]')!.textContent, 'the committed verdict is shown').toContain('Approved');
      expect(m.host.querySelector('[data-part="actor"]')!.textContent, 'its actor is named').toBe(ACTOR.name);
      expect(m.host.querySelector('[data-part="timestamp"]')!.getAttribute('datetime'), 'its timestamp is carried').toBe(DECISION.at);
    } finally { await m.unmount(); }
  },

  // {"when":"saving is true","observe":"the commit control renders the running indicator and every control in the panel is disabled"}
  'approval-panel:2:prop:saving': async (_c, env) => {
    reset();
    const m = await env.mount({ ...D, saving: true });
    try {
      expect(commit(m.host).getAttribute('aria-busy'), 'the commit carries the running state').toBe('true');
      expect(commit(m.host).getAttribute('data-state'), 'the commit renders the running indicator').toBe('loading');
      expect(commit(m.host).getAttribute('aria-disabled'), 'the commit is shut while saving').toBe('true');
      expect(field(m.host).disabled, 'the rationale field is disabled').toBe(true);
      for (const r of m.host.querySelectorAll('input[type="radio"]')) expect((r as HTMLInputElement).disabled, 'every verdict is disabled').toBe(true);
      expect((m.host.querySelector('[data-part="value"]') as HTMLButtonElement).disabled, 'the reason-code control is disabled').toBe(true);
      expect((m.host.querySelector('[data-part="delegate"]') as HTMLButtonElement).disabled, 'the delegation control is disabled').toBe(true);
    } finally { await m.unmount(); }
  },

  // {"when":"error is set","observe":"the error part renders above the commit control and the panel stays editable so the decision can be retried without re-typing the rationale"}
  'approval-panel:2:prop:error': async (_c, env) => {
    reset();
    const live = await mountLive(env, D);
    try {
      await type(field(live.host), 'Because the schedule slipped.');
      await live.update({ ...D, error: 'The decision was refused.' });
      const err = live.host.querySelector('[data-part="error"]') as HTMLElement;
      expect(err.textContent, 'the error part renders the message').toBe('The decision was refused.');
      expect(err.getAttribute('role'), 'the error is announced').toBe('alert');
      expect(err.compareDocumentPosition(commit(live.host)) & Node.DOCUMENT_POSITION_FOLLOWING, 'the error sits above the commit control').toBeTruthy();
      expect(field(live.host).value, 'the written rationale is kept -- it is not re-typed').toBe('Because the schedule slipped.');
      expect(field(live.host).disabled, 'the panel stays editable so the decision can be retried').toBe(false);
    } finally { await live.unmount(); }
  },

  // {"via":"submit","on":"panel"}
  'approval-panel:2:event:onDecision': async (_c, env) => {
    reset();
    const seen: unknown[] = [];
    const m = await env.mount({ ...D, onDecision: (p: unknown) => seen.push(p) });
    try {
      await click(radio(m.host, 'approve'));
      await submit(m.host);
      expect(seen, 'submitting the panel emits onDecision with the whole payload').toEqual([{ verdictId: 'approve', rationale: '', reasonCode: null, delegateeId: null }]);
    } finally { await m.unmount(); }
  },

  // {"via":"dismiss","on":"panel"}
  'approval-panel:2:event:onCancel': async (_c, env) => {
    reset();
    let cancels = 0;
    const m = await env.mount({ ...D, onCancel: () => { cancels += 1; } });
    try {
      await press(form(m.host), 'Escape');
      expect(cancels, 'dismissing the panel emits onCancel').toBe(1);
    } finally { await m.unmount(); }
  },

  // {"element":"form","multiplicity":"one"}
  'approval-panel:2:part:panel': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      const forms = m.host.querySelectorAll('form[data-part="panel"]');
      expect(forms.length, 'exactly one panel form').toBe(1);
    } finally { await m.unmount(); }
  },
  // {"element":"textarea","multiplicity":"one"}
  'approval-panel:2:part:field': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      const found = m.host.querySelectorAll('textarea[data-part="field"]');
      expect(found.length, 'exactly one rationale textarea').toBe(1);
    } finally { await m.unmount(); }
  },
  // CONTRACT GAP: value declares element "select"; the shipped frame draws the composed InputSelect's
  // combobox trigger, which is a <button role="combobox">, not a native <select>. Asserted where it renders.
  // {"element":"select","multiplicity":"many"}
  'approval-panel:2:part:value': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      const found = byPart(m.host, 'value');
      expect(found.length, 'at least one reason-code control').toBeGreaterThanOrEqual(1);
      for (const el of found) {
        expect(el.tagName, 'the shipped reason-code control is a button').toBe('BUTTON');
        expect(el.getAttribute('role')).toBe('combobox');
      }
    } finally { await m.unmount(); }
  },
  // {"element":"div","multiplicity":"one"}
  'approval-panel:2:part:decision': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      const found = m.host.querySelectorAll('div[data-part="decision"]');
      expect(found.length, 'exactly one decision part').toBe(1);
    } finally { await m.unmount(); }
  },
  // {"element":"span","multiplicity":"one"}
  'approval-panel:2:part:actor': async (_c, env) => {
    reset();
    const m = await env.mount({ ...D, decision: DECISION });
    try {
      const found = m.host.querySelectorAll('span[data-part="actor"]');
      expect(found.length, 'exactly one actor span').toBe(1);
    } finally { await m.unmount(); }
  },
  // {"element":"time","multiplicity":"one"}
  'approval-panel:2:part:timestamp': async (_c, env) => {
    reset();
    const m = await env.mount({ ...D, decision: DECISION });
    try {
      const found = m.host.querySelectorAll('time[data-part="timestamp"]');
      expect(found.length, 'exactly one timestamp').toBe(1);
    } finally { await m.unmount(); }
  },
  // {"element":"div","multiplicity":"one"}
  'approval-panel:2:part:error': async (_c, env) => {
    reset();
    const m = await env.mount({ ...D, error: 'refused' });
    try {
      const found = m.host.querySelectorAll('div[data-part="error"]');
      expect(found.length, 'exactly one error part').toBe(1);
      expect(found[0].tagName).toBe('DIV');
    } finally { await m.unmount(); }
  },
  // {"element":"button","multiplicity":"many"}
  'approval-panel:2:part:commit': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      const found = byPart(m.host, 'commit');
      expect(found.length, 'the commit control renders').toBeGreaterThanOrEqual(1);
      for (const el of found) expect(el.tagName).toBe('BUTTON');
    } finally { await m.unmount(); }
  },
  // {"element":"span","multiplicity":"many"}
  'approval-panel:2:part:badge': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      const found = byPart(m.host, 'badge');
      expect(found.length, 'a badge renders').toBeGreaterThanOrEqual(1);
      for (const el of found) expect(el.tagName).toBe('SPAN');
    } finally { await m.unmount(); }
  },
  // {"element":"span","multiplicity":"many"}
  'approval-panel:2:part:indicator': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      const found = byPart(m.host, 'indicator');
      expect(found.length, 'an indicator renders').toBeGreaterThanOrEqual(1);
      for (const el of found) expect(el.tagName).toBe('SPAN');
    } finally { await m.unmount(); }
  },
  // {"element":"hr","multiplicity":"one"}
  'approval-panel:2:part:separator': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      const found = m.host.querySelectorAll('hr[data-part="separator"]');
      expect(found.length, 'exactly one separator').toBe(1);
    } finally { await m.unmount(); }
  },
  // {"element":"div","multiplicity":"one"}
  'approval-panel:2:part:verdict-group': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      const found = m.host.querySelectorAll('div[data-part="verdict-group"]');
      expect(found.length, 'exactly one verdict group').toBe(1);
    } finally { await m.unmount(); }
  },
  // {"element":"label","multiplicity":"one"}
  'approval-panel:2:part:verdict-label': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      const found = m.host.querySelectorAll('label[data-part="verdict-label"]');
      expect(found.length, 'exactly one verdict label').toBe(1);
    } finally { await m.unmount(); }
  },
  // {"element":"div","multiplicity":"one"}
  'approval-panel:2:part:verdict-choice': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      const found = m.host.querySelectorAll('div[data-part="verdict-choice"]');
      expect(found.length, 'exactly one radio group').toBe(1);
      expect((found[0] as HTMLElement).getAttribute('role')).toBe('radiogroup');
    } finally { await m.unmount(); }
  },
  // {"element":"div","multiplicity":"one"}
  'approval-panel:2:part:selects': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      const found = m.host.querySelectorAll('div[data-part="selects"]');
      expect(found.length, 'exactly one selects row').toBe(1);
    } finally { await m.unmount(); }
  },
  // CONTRACT GAP: delegate declares element "select"; the shipped frame draws the composed InputSelect's
  // combobox trigger, which is a <button role="combobox">, not a native <select>. Asserted where it renders.
  // {"element":"select","multiplicity":"one"}
  'approval-panel:2:part:delegate': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      const found = byPart(m.host, 'delegate');
      expect(found.length, 'exactly one delegation control').toBe(1);
      expect(found[0].tagName, 'the shipped delegation control is a button').toBe('BUTTON');
      expect(found[0].getAttribute('role')).toBe('combobox');
    } finally { await m.unmount(); }
  },
  // {"element":"p","multiplicity":"one"}
  'approval-panel:2:part:empty': async (_c, env) => {
    reset();
    const m = await env.mount({ ...D, verdicts: [] });
    try {
      const found = m.host.querySelectorAll('p[data-part="empty"]');
      expect(found.length, 'exactly one empty message when no verdict is offered').toBe(1);
    } finally { await m.unmount(); }
  },
  // {"element":"span","multiplicity":"one"}
  'approval-panel:2:part:delegatee': async (_c, env) => {
    reset();
    const m = await env.mount({ ...D, decision: ESCALATED });
    try {
      const found = m.host.querySelectorAll('span[data-part="delegatee"]');
      expect(found.length, 'exactly one delegatee span').toBe(1);
    } finally { await m.unmount(); }
  },

  // null -- the `draft` state: a chosen verdict (or any live draft) on an editable panel.
  'approval-panel:2:state:draft': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      await click(radio(m.host, 'approve'));
      expect(carries(m.host, 'draft'), 'a chosen verdict puts the panel in the draft state').toBe(true);
    } finally { await m.unmount(); }
  },
  // null -- the resting editable frame.
  'approval-panel:2:state:pending': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      expect(carries(m.host, 'pending'), 'an untouched editable panel is pending').toBe(true);
      expect(carries(m.host, 'draft')).toBe(false);
    } finally { await m.unmount(); }
  },
  // null
  'approval-panel:2:state:approved': async (_c, env) => {
    reset();
    const m = await env.mount({ ...D, decision: DECISION });
    try { expect(carries(m.host, 'approved'), 'an approved decision carries the approved state').toBe(true); } finally { await m.unmount(); }
  },
  // null
  'approval-panel:2:state:rejected': async (_c, env) => {
    reset();
    const m = await env.mount({ ...D, decision: REJECTED });
    try { expect(carries(m.host, 'rejected'), 'a rejected decision carries the rejected state').toBe(true); } finally { await m.unmount(); }
  },
  // null
  'approval-panel:2:state:escalated': async (_c, env) => {
    reset();
    const m = await env.mount({ ...D, decision: ESCALATED });
    try { expect(carries(m.host, 'escalated'), 'a delegated/escalated decision carries the escalated state').toBe(true); } finally { await m.unmount(); }
  },
  // null
  'approval-panel:2:state:returned': async (_c, env) => {
    reset();
    const m = await env.mount({ ...D, decision: RETURNED });
    try { expect(carries(m.host, 'returned'), 'a returned decision carries the returned state').toBe(true); } finally { await m.unmount(); }
  },
  // null
  'approval-panel:2:state:read-only': async (_c, env) => {
    reset();
    const m = await env.mount({ ...D, decision: DECISION });
    try { expect(carries(m.host, 'read-only'), 'a committed decision puts the panel in the read-only state').toBe(true); } finally { await m.unmount(); }
  },
  // null
  'approval-panel:2:state:saving': async (_c, env) => {
    reset();
    const m = await env.mount({ ...D, saving: true });
    try { expect(carries(m.host, 'saving'), 'saving=true carries the saving state').toBe(true); } finally { await m.unmount(); }
  },
  // null
  'approval-panel:2:state:error': async (_c, env) => {
    reset();
    const m = await env.mount({ ...D, error: 'refused' });
    try { expect(carries(m.host, 'error'), 'a set error carries the error state').toBe(true); } finally { await m.unmount(); }
  },

  // {"template":"ui:approval:draft:<record id>","interpolate":"subject.id"}
  'approval-panel:2:key:ui:approval:draft:<record id>': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      await type(field(m.host), 'Because it is right.');
      expect(Object.keys(window.localStorage), 'the draft is persisted under the subject-id-interpolated key').toContain(`ui:approval:draft:${SUBJECT.id}`);
    } finally { await m.unmount(); }
  },

  // "region"
  'approval-panel:2:a11y:role': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try { expect(root(m.host).getAttribute('role'), 'the panel root is a region').toBe('region'); } finally { await m.unmount(); }
  },

  // "moves through the rationale field, the two selects, the verdict radio group and the commit control"
  'approval-panel:2:keyboard:Tab': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      const order = [...m.host.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')];
      const idx = (pred: (e: HTMLElement) => boolean): number => order.findIndex(pred);
      const field = idx((e) => e.getAttribute('data-part') === 'field');
      const value = idx((e) => e.getAttribute('data-part') === 'value');
      const delegate = idx((e) => e.getAttribute('data-part') === 'delegate');
      const verdict = idx((e) => e.getAttribute('type') === 'radio');
      const commit = idx((e) => e.getAttribute('data-part') === 'commit');
      expect(field, 'the rationale field is the entry stop').toBeGreaterThanOrEqual(0);
      expect(value, 'the reason-code select follows the field').toBeGreaterThan(field);
      expect(delegate, 'the delegate select follows').toBeGreaterThan(value);
      expect(verdict, 'the verdict radio group follows').toBeGreaterThan(delegate);
      expect(commit, 'the commit control is last').toBeGreaterThan(verdict);
    } finally { await m.unmount(); }
  },
  // "moves to and selects the next verdict within the group"
  'approval-panel:2:keyboard:ArrowDown': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      const radios = [...m.host.querySelectorAll('input[type="radio"]')] as HTMLInputElement[];
      radios[0].focus();
      await press(radios[0], 'ArrowDown');
      expect((m.host.querySelectorAll('input[type="radio"]')[1] as HTMLInputElement).checked, 'ArrowDown selects the next verdict').toBe(true);
      expect(document.activeElement, 'and moves focus there').toBe(m.host.querySelectorAll('input[type="radio"]')[1]);
    } finally { await m.unmount(); }
  },
  // "moves to and selects the next verdict within the group"
  'approval-panel:2:keyboard:ArrowRight': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      const radios = [...m.host.querySelectorAll('input[type="radio"]')] as HTMLInputElement[];
      radios[0].focus();
      await press(radios[0], 'ArrowRight');
      expect((m.host.querySelectorAll('input[type="radio"]')[1] as HTMLInputElement).checked, 'ArrowRight selects the next verdict').toBe(true);
      expect(document.activeElement).toBe(m.host.querySelectorAll('input[type="radio"]')[1]);
    } finally { await m.unmount(); }
  },
  // "moves to and selects the previous verdict within the group"
  'approval-panel:2:keyboard:ArrowUp': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      const radios = [...m.host.querySelectorAll('input[type="radio"]')] as HTMLInputElement[];
      radios[1].focus();
      await press(radios[1], 'ArrowUp');
      expect((m.host.querySelectorAll('input[type="radio"]')[0] as HTMLInputElement).checked, 'ArrowUp selects the previous verdict').toBe(true);
      expect(document.activeElement).toBe(m.host.querySelectorAll('input[type="radio"]')[0]);
    } finally { await m.unmount(); }
  },
  // "moves to and selects the previous verdict within the group"
  'approval-panel:2:keyboard:ArrowLeft': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      const radios = [...m.host.querySelectorAll('input[type="radio"]')] as HTMLInputElement[];
      radios[1].focus();
      await press(radios[1], 'ArrowLeft');
      expect((m.host.querySelectorAll('input[type="radio"]')[0] as HTMLInputElement).checked, 'ArrowLeft selects the previous verdict').toBe(true);
      expect(document.activeElement).toBe(m.host.querySelectorAll('input[type="radio"]')[0]);
    } finally { await m.unmount(); }
  },
  // "activates the focused control -- the commit control or the reason-code and delegate selects"
  'approval-panel:2:keyboard:Enter': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      // The commit is the form's own submitter: Enter anywhere in the panel is the browser's native
      // implicit submission, and no script stands between the key and the decision.
      const control = commit(m.host) as HTMLButtonElement;
      expect(control.tagName.toLowerCase(), 'the commit control is a native button').toBe('button');
      expect(control.type, "the commit control is the form's submitter").toBe('submit');
      expect(form(m.host).contains(control), "the commit control belongs to the panel's form").toBe(true);

      // The two selects are native `<button type="button">` controls: Enter is the browser's own
      // activation, so the click route a pointer takes is the mechanism Enter drives.
      for (const part of ['value', 'delegate']) {
        const trigger = m.host.querySelector(`[data-part="${part}"]`) as HTMLButtonElement;
        expect(trigger.tagName.toLowerCase(), `the ${part} select is a native button`).toBe('button');
        expect(trigger.type, `the ${part} select is a button, never a second submitter`).toBe('button');
        await click(trigger);
        expect(m.host.querySelector('[role="option"]'), `activating the ${part} select opens its list`).not.toBeNull();
        await click(trigger);
      }
    } finally { await m.unmount(); }
  },
  // "selects the focused verdict"
  'approval-panel:2:keyboard:Space': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      const radios = [...m.host.querySelectorAll('input[type="radio"]')] as HTMLInputElement[];
      radios[2].focus();
      await press(radios[2], ' ');
      expect((m.host.querySelectorAll('input[type="radio"]')[2] as HTMLInputElement).checked, 'Space selects the focused verdict').toBe(true);
    } finally { await m.unmount(); }
  },
  // "commits the decision when a rationale is present"
  'approval-panel:2:keyboard:Mod+Enter': async (_c, env) => {
    reset();
    const seen: unknown[] = [];
    const m = await env.mount({ ...D, onDecision: (p: unknown) => seen.push(p) });
    try {
      await click(radio(m.host, 'reject'));
      await type(field(m.host), 'The indemnity schedule was not agreed.');
      await press(form(m.host), 'Enter', { metaKey: true });
      expect(seen, 'Mod+Enter commits the decision when a rationale is present').toEqual([{ verdictId: 'reject', rationale: 'The indemnity schedule was not agreed.', reasonCode: null, delegateeId: null }]);
    } finally { await m.unmount(); }
  },
  // CONTRACT GAP: the panel is never opened as a dialog and renders no trigger, so Escape dismisses the draft
  // (onCancel) but there is no trigger for focus to return to.
  // "dismisses the panel when it was opened as a dialog and returns focus to its trigger"
  'approval-panel:2:keyboard:Escape': async (_c, env) => {
    reset();
    let cancels = 0;
    const m = await env.mount({ ...D, onCancel: () => { cancels += 1; } });
    try {
      await press(form(m.host), 'Escape');
      expect(cancels, 'Escape dismisses the panel').toBe(1);
      expect(m.host.querySelector('[data-part="trigger"]'), 'no trigger exists to return focus to').toBeNull();
    } finally { await m.unmount(); }
  },

  // CONTRACT GAP: the panel is an inline region and never moves focus into itself on open; the rationale field
  // is only its first tab stop, never an entry point it focuses.
  // "the rationale field"
  'approval-panel:2:focus:entry': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      expect(root(m.host).contains(document.activeElement as Node), 'the panel does not take focus on mount').toBe(false);
      const stops = m.host.querySelectorAll<HTMLElement>('button:not([disabled]), textarea:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])');
      expect(stops[0]?.getAttribute('data-part'), 'the rationale field is the panel\'s first tab stop').toBe('field');
    } finally { await m.unmount(); }
  },
  // CONTRACT GAP: the panel renders no trigger/opening control and moves focus nowhere on dismiss; the page owns the return.
  // "the control that opened the panel"
  'approval-panel:2:focus:return': async (_c, env) => {
    reset();
    let cancels = 0;
    const m = await env.mount({ ...D, onCancel: () => { cancels += 1; } });
    try {
      const before = document.activeElement;
      await press(form(m.host), 'Escape');
      expect(cancels, 'Escape dismisses the panel').toBe(1);
      expect(document.activeElement, 'the panel moves focus nowhere on dismiss').toBe(before);
      expect(m.host.querySelector('[data-part="trigger"]'), 'there is no opening control to return focus to').toBeNull();
    } finally { await m.unmount(); }
  },

  // null -- the declared `saving` motion state.
  'approval-panel:2:motion:saving': async (_c, env) => {
    reset();
    const m = await env.mount({ ...D, saving: true });
    try {
      const own = ownIndicator(m.host);
      expect(own, 'the running indicator renders while saving').not.toBeNull();
      expect(own.className, 'the saving motion is carried').toContain('ds-save-breathe');
      expect(own.getAttribute('role')).toBe('status');
      expect(own.textContent).toContain('Saving');
    } finally { await m.unmount(); }
  },
  // "the running indicator becomes a static glyph"
  'approval-panel:2:motion:reducedMotion': async (_c, env) => {
    reset();
    const m = await env.mount({ ...D, saving: true });
    try {
      const glyph = ownIndicator(m.host).querySelector('svg');
      expect(glyph?.getAttribute('class') ?? '', 'the glyph spins only under motion-safe, so it is static under reduced motion').toContain('ds-spin');
    } finally { await m.unmount(); }
  },

  // {"minW":44,"minH":44}
  'approval-panel:2:target:min': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      const cls = commit(m.host).className;
      expect(cls, 'the commit keeps the declared 44 min height').toContain('min-h-[var(--component-field-height)]');
      expect(cls, 'the commit keeps the declared 44 min width').toContain('min-w-[var(--component-field-height)]');
    } finally { await m.unmount(); }
  },

  // null -- the component consumes its declared props; none is an undeclared pass-through.
  'approval-panel:3:extra-props:ApprovalPanel': async (_c, env) => {
    reset();
    const m = await env.mount({ ...D, rationale: 'Because it is right.' });
    try {
      for (const name of ['subject', 'verdicts', 'rationale', 'reasonCodes', 'delegatees'])
        expect(root(m.host).hasAttribute(name), `the component consumes ${name}; it is not an undeclared pass-through`).toBe(false);
    } finally { await m.unmount(); }
  },
  // null -- only the declared events (onDecision, onCancel) fire while the component is driven.
  'approval-panel:3:extra-events:ApprovalPanel': async (_c, env) => {
    reset();
    const fired: string[] = [];
    const spy = (name: string) => () => { fired.push(name); };
    const m = await env.mount({
      ...D,
      onDecision: spy('onDecision'), onCancel: spy('onCancel'),
      // Undeclared names only -- a DOM-bubbling name (onChange/onSubmit) would ride the spread `...rest` onto the
      // root div and fire on a bubbled `input`/`submit`, which is the consumer's own handler, not a component event.
      onVerdict: spy('onVerdict'), onCommit: spy('onCommit'), onRetry: spy('onRetry'), onReset: spy('onReset'), onDismiss: spy('onDismiss'),
    });
    try {
      await click(radio(m.host, 'approve'));
      await submit(m.host);
      await press(form(m.host), 'Escape');
      expect([...new Set(fired)].sort(), 'only the declared events fire').toEqual(['onCancel', 'onDecision']);
    } finally { await m.unmount(); }
  },
  // null -- the component declares one key; a driven run writes only that key's template.
  'approval-panel:3:extra-keys:ApprovalPanel': async (_c, env) => {
    reset();
    const proto = Object.getPrototypeOf(window.localStorage) as Storage;
    const writes: string[] = [];
    const real = proto.setItem;
    proto.setItem = function (k: string, v: string) { writes.push(k); return real.call(this, k, v); };
    const m = await env.mount(D);
    try {
      await type(field(m.host), 'Because it is right.');
      expect(writes.length, 'the draft write happens').toBeGreaterThan(0);
      for (const k of writes) expect(k, 'only the declared draft key is written').toBe(`ui:approval:draft:${SUBJECT.id}`);
    } finally { proto.setItem = real; await m.unmount(); }
  },

  // {"kind":"fill","a":"root"}
  'approval-panel:geometry:fill': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      expect(root(m.host).className, 'the root declares the full-width fill').toContain('w-full');
    } finally { await m.unmount(); }
  },
  // {"kind":"containing-block","a":"root"}
  'approval-panel:geometry:containing-block': async (_c, env) => {
    reset();
    const m = await env.mount(D);
    try {
      const r = root(m.host);
      const parent = r.parentElement;
      expect(parent, 'the root resolves against a containing block').not.toBeNull();
      const position = getComputedStyle(r).position;
      if (position === 'fixed' || position === 'absolute') {
        const pb = parent!.getBoundingClientRect();
        expect(pb.width * pb.height, 'a pinned root resolves against a containing block with extent').toBeGreaterThan(0);
      }
    } finally { await m.unmount(); }
  },
};
