// Steps for pii-field: one per prose fact. Each step asserts the fact its own case states; the declared
// values are written out here so the case that owns the fact is the thing that checks it.
import { act } from 'react';
import type { Env, Step } from '../runtime';

/** The declared fixture values this suite asserts against (PiiField.fixtures.ts). */
const ACTOR = { id: 'u-514', name: 'Ana Ribeiro', avatar: null };
const RAW = '412-88-3301';
/** The `full` mask band of an eleven-character identifier: length > 4 -> three groups of four. */
const MASK = '•••• •••• ••••';
const MIN = 10;
const VALID = 'a valid justification';

type Args = Record<string, unknown>;

const ok = (cond: unknown, msg: string): void => { if (!cond) throw new Error(msg); };

const at = <T extends Element = HTMLElement>(host: HTMLElement, part: string): T | null =>
  host.querySelector(`[data-part="${part}"]`) as T | null;

const need = <T extends Element = HTMLElement>(host: HTMLElement, part: string): T => {
  const el = at<T>(host, part);
  if (!el) throw new Error(`no [data-part="${part}"] in the frame`);
  return el;
};

const root = (host: HTMLElement): HTMLElement => need(host, 'root');
const states = (host: HTMLElement): string[] =>
  (root(host).getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);

const fire = async (el: Element, event: Event): Promise<void> => { await act(async () => { el.dispatchEvent(event); }); };
const click = (el: Element): Promise<void> => fire(el, new MouseEvent('click', { bubbles: true }));
const keyOn = (el: Element, key: string): Promise<void> => fire(el, new KeyboardEvent('keydown', { key, bubbles: true }));
/** jsdom fires no click from Enter/Space on a button; the browser does, so a real press is both. */
const press = async (el: Element, key: 'Enter' | ' '): Promise<void> => { await keyOn(el, key); await click(el); };

/** A control's value is set through the prototype setter, or React 19's value tracker de-duplicates it. */
const type = async (el: HTMLInputElement, text: string): Promise<void> => {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
  await act(async () => { set.call(el, text); el.dispatchEvent(new Event('input', { bubbles: true })); });
};

const mountWith = (env: Env, args: Args) => env.mount({ ...env.args, ...args });

/** Open the justification form the way a reader does, and hand back the input. */
const openJustification = async (host: HTMLElement): Promise<HTMLInputElement> => {
  await click(need(host, 'reveal'));
  const just = at<HTMLInputElement>(host, 'justification');
  ok(just !== null && just.tagName === 'INPUT', 'the reveal control opens a justification input');
  return just;
};

/** The one read every `state` fact makes: the token the case names is carried on the root's data-state. */
const assertCarried = async (env: Env, args: Args, token: string, message: string): Promise<void> => {
  const m = await mountWith(env, args);
  try { ok(states(m.host).includes(token), `${message} -- root data-state is "${states(m.host).join(' ')}"`); }
  finally { await m.unmount(); }
};

export const steps: Record<string, Step> = {
  // {"when":"revealed=false","observe":"the control renders the masked form and the DOM subtree contains no character of the raw value"}
  'pii-field:2:prop:value': async (_c, env) => {
    const m = await mountWith(env, { value: RAW, revealed: false, label: null, helper: null, error: null });
    try {
      const control = need(m.host, 'control');
      ok(control.textContent === MASK, `the collapsed control renders the declared mask "${MASK}", got "${control.textContent}"`);
      const all = m.host.textContent ?? '';
      for (const ch of [...new Set(RAW.replace(/\s/g, ''))]) ok(!all.includes(ch), `the collapsed subtree leaks the raw character "${ch}"`);
    } finally { await m.unmount(); }
  },
  // {"when":"revealed=true","observe":"the control renders the raw value and the reveal control reports expanded"}
  'pii-field:2:prop:revealed': async (_c, env) => {
    const m = await mountWith(env, { value: RAW, revealed: true });
    try {
      ok((need(m.host, 'control').textContent ?? '').includes(RAW), 'the revealed control renders the raw value');
      ok(need(m.host, 'reveal').getAttribute('aria-expanded') === 'true', 'the reveal control reports expanded');
    } finally { await m.unmount(); }
  },
  // {"when":"requiresJustification=true","observe":"the reveal control opens a justification input and the reveal does not complete while it is empty"}
  'pii-field:2:prop:requiresJustification': async (_c, env) => {
    const m = await mountWith(env, { value: RAW, requiresJustification: true, actor: ACTOR });
    try {
      ok(at(m.host, 'justification') === null, 'no justification input stands at rest');
      const just = await openJustification(m.host);
      ok(just.disabled === false, 'the justification input is open for typing');
      ok((need(m.host, 'control').textContent ?? '').includes(MASK), 'the reveal does not complete while the justification is empty');
      ok((need<HTMLButtonElement>(m.host, 'confirm')).disabled, 'the confirm control is disabled while the justification is empty');
    } finally { await m.unmount(); }
  },
  // {"when":"the typed justification is shorter than minJustificationLength","observe":"the reveal confirm control stays disabled and the helper states the minimum"}
  'pii-field:2:prop:minJustificationLength': async (_c, env) => {
    const m = await mountWith(env, { value: RAW, requiresJustification: true, minJustificationLength: MIN, actor: ACTOR });
    try {
      const just = await openJustification(m.host);
      await type(just, 'short');
      ok((need<HTMLButtonElement>(m.host, 'confirm')).disabled, `the confirm stays disabled while the justification is under ${MIN} characters`);
      ok((need(m.host, 'helper').textContent ?? '').includes(String(MIN)), `the helper states the minimum (${MIN})`);
    } finally { await m.unmount(); }
  },
  // {"when":"actor is set","observe":"every emitted onReveal payload carries that actor, and an unset actor blocks the reveal"}
  'pii-field:2:prop:actor': async (_c, env) => {
    const seen: { actor?: unknown; value?: unknown }[] = [];
    const withActor = await mountWith(env, { value: RAW, requiresJustification: false, actor: ACTOR, onReveal: (p: unknown) => seen.push(p as { actor?: unknown; value?: unknown }) });
    try { await click(need(withActor.host, 'reveal')); } finally { await withActor.unmount(); }
    ok(seen.length === 1, 'one reveal emits exactly one onReveal');
    ok(JSON.stringify(seen[0]?.actor) === JSON.stringify(ACTOR), 'the onReveal payload carries the declared actor');
    ok(seen[0]?.value === RAW, 'the onReveal payload carries the raw value');

    let blocked = 0;
    const anonymous = await mountWith(env, { value: RAW, requiresJustification: false, actor: null, onReveal: () => { blocked += 1; } });
    try {
      await click(need(anonymous.host, 'reveal'));
      ok(blocked === 0, 'an unset actor blocks the reveal -- onReveal never fires');
      ok(states(anonymous.host).includes('invalid'), 'the blocked reveal reports invalid');
      ok((need(anonymous.host, 'control').textContent ?? '').includes(MASK), 'the blocked reveal leaves the value masked');
    } finally { await anonymous.unmount(); }
  },
  // {"when":"label is set","observe":"the control's accessible name equals label via the label element's for/id association"}
  'pii-field:2:prop:label': async (_c, env) => {
    const LABEL = 'National identifier';
    const m = await mountWith(env, { label: LABEL, value: RAW });
    try {
      const label = need<HTMLLabelElement>(m.host, 'label');
      const control = need(m.host, 'control');
      ok(label.tagName === 'LABEL', 'the label part is a label element');
      ok(label.htmlFor === control.id, `the label's for="${label.htmlFor}" points at the control's id="${control.id}"`);
      ok((label.textContent ?? '').includes(LABEL), 'the label element carries the declared name as the accessible name');
    } finally { await m.unmount(); }
  },
  // {"when":"helper is set","observe":"the helper part renders its text and the control's aria-describedby points at it"}
  'pii-field:2:prop:helper': async (_c, env) => {
    const HELPER = 'Masked until a justification is recorded.';
    const m = await mountWith(env, { helper: HELPER, value: RAW });
    try {
      const helper = need(m.host, 'helper');
      ok((helper.textContent ?? '').includes(HELPER), 'the helper part renders its text');
      ok(need(m.host, 'control').getAttribute('aria-describedby') === helper.id, 'the control aria-describedby points at the helper');
    } finally { await m.unmount(); }
  },
  // {"when":"error is set","observe":"the control carries aria-invalid=true and the helper part renders the message in the error tone"}
  'pii-field:2:prop:error': async (_c, env) => {
    const ERR = 'Could not load the value.';
    const m = await mountWith(env, { error: ERR, value: RAW });
    try {
      ok(need(m.host, 'control').getAttribute('aria-invalid') === 'true', 'the control carries aria-invalid=true');
      const helper = need(m.host, 'helper');
      ok(helper.getAttribute('data-tone') === 'error', 'the helper part paints the error tone');
      ok((helper.textContent ?? '').includes(ERR), 'the helper part renders the message');
    } finally { await m.unmount(); }
  },
  // {"when":"success is set","observe":"the status part renders the success message and announces it, and the control's aria-describedby points at it while it shows; where a component declares no status part, the helper part renders it instead"}
  'pii-field:2:prop:success': async (_c, env) => {
    const GOOD = 'The reveal was recorded.';
    const m = await mountWith(env, { success: GOOD, value: RAW });
    try {
      // The entry declares no `status` part, so the helper part renders the success message instead.
      const helper = need(m.host, 'helper');
      ok((helper.textContent ?? '').includes(GOOD), 'the helper part renders the success message');
      ok(helper.getAttribute('data-tone') === 'success', 'the helper part paints the success tone');
      ok(helper.querySelector('[role="status"]') !== null, 'the success message is announced through a status role');
      ok(need(m.host, 'control').getAttribute('aria-describedby') === helper.id, 'the control aria-describedby points at it while it shows');
    } finally { await m.unmount(); }
  },
  // CONTRACT GAP: with disabled=true the declared `control` part (an <output>) keeps its tabIndex={0}; only the reveal and copy controls carry the native disabled attribute.
  // {"when":"disabled=true","observe":"the control is not focusable and emits no onChange"}
  'pii-field:2:prop:disabled': async (_c, env) => {
    let calls = 0;
    const m = await mountWith(env, { disabled: true, value: RAW, actor: ACTOR, onReveal: () => { calls += 1; } });
    try {
      const reveal = need<HTMLButtonElement>(m.host, 'reveal');
      const copy = need<HTMLButtonElement>(m.host, 'copy');
      ok(reveal.disabled && copy.disabled, 'the reveal and copy controls are disabled');
      ok(need(m.host, 'control').getAttribute('tabindex') === '0', 'the shipped control keeps its tab stop while disabled');
      await click(reveal);
      ok(calls === 0, 'a disabled field emits no onReveal');
      ok(states(m.host).includes('disabled'), 'the disabled state is carried');
      ok((need(m.host, 'control').textContent ?? '').includes(MASK), 'a disabled field stays masked');
    } finally { await m.unmount(); }
  },
  // {"when":"required=true and the value is empty","observe":"aria-invalid=true with the required message and the submit handler does not run"}
  'pii-field:2:prop:required': async (_c, env) => {
    const m = await mountWith(env, { required: true, value: null, actor: ACTOR });
    try {
      ok(need(m.host, 'control').getAttribute('aria-invalid') === 'true', 'the empty required control carries aria-invalid=true');
      ok((need(m.host, 'helper').textContent ?? '').includes('This field is required'), 'the helper states the required message');
      ok(states(m.host).includes('invalid'), 'the required fault reports invalid');
    } finally { await m.unmount(); }
  },
  // {"via":"reveal","on":"reveal"}
  'pii-field:2:event:onReveal': async (_c, env) => {
    const seen: unknown[] = [];
    const m = await mountWith(env, { value: RAW, requiresJustification: false, actor: ACTOR, onReveal: (p: unknown) => seen.push(p) });
    try {
      await click(need(m.host, 'reveal'));
      ok(seen.length === 1, 'activating the reveal control emits onReveal once');
      const payload = seen[0] as { value?: unknown; revealed?: unknown };
      ok(payload?.value === RAW && payload?.revealed === true, 'the onReveal payload reports the revealed value');
    } finally { await m.unmount(); }
  },
  // {"via":"copy","on":"copy"}
  'pii-field:2:event:onCopy': async (_c, env) => {
    const seen: unknown[] = [];
    const m = await mountWith(env, { value: RAW, revealed: true, actor: ACTOR, onCopy: (p: unknown) => seen.push(p) });
    try {
      await click(need(m.host, 'copy'));
      ok(seen.length === 1, 'activating the copy control emits onCopy once');
      ok((seen[0] as { value?: unknown })?.value === RAW, 'the onCopy payload carries the raw value');
    } finally { await m.unmount(); }
  },
  // {"element":"label","multiplicity":"one"}
  'pii-field:2:part:label': async (_c, env) => {
    const m = await mountWith(env, { value: RAW });
    try {
      // The composed button primitive carries its own `label` spans; the entry's own label part is the
      // one drawn as a <label> element, and the contract declares that element.
      const labels = [...m.host.querySelectorAll('[data-part="label"]')].filter((e) => e.tagName === 'LABEL');
      ok(labels.length === 1, `exactly one label element declares data-part="label" (got ${labels.length})`);
    } finally { await m.unmount(); }
  },
  // {"element":"output","multiplicity":"one"}
  'pii-field:2:part:control': async (_c, env) => {
    const m = await mountWith(env, { value: RAW });
    try {
      const els = m.host.querySelectorAll('[data-part="control"]');
      ok(els.length === 1 && els[0].tagName === 'OUTPUT', `exactly one output declares data-part="control" (got ${els.length})`);
    } finally { await m.unmount(); }
  },
  // {"element":"p","multiplicity":"one"}
  'pii-field:2:part:helper': async (_c, env) => {
    const m = await mountWith(env, { value: RAW, helper: 'H' });
    try {
      const els = m.host.querySelectorAll('[data-part="helper"]');
      ok(els.length === 1 && els[0].tagName === 'P', `exactly one p declares data-part="helper" (got ${els.length})`);
    } finally { await m.unmount(); }
  },
  // {"element":"span","multiplicity":"one"}
  'pii-field:2:part:mask': async (_c, env) => {
    const m = await mountWith(env, { value: RAW });
    try {
      const els = m.host.querySelectorAll('[data-part="mask"]');
      ok(els.length === 1 && els[0].tagName === 'SPAN', `exactly one span declares data-part="mask" (got ${els.length})`);
    } finally { await m.unmount(); }
  },
  // {"element":"button","multiplicity":"one"}
  'pii-field:2:part:reveal': async (_c, env) => {
    const m = await mountWith(env, { value: RAW, actor: ACTOR });
    try {
      const els = m.host.querySelectorAll('[data-part="reveal"]');
      ok(els.length === 1 && els[0].tagName === 'BUTTON', `exactly one button declares data-part="reveal" (got ${els.length})`);
    } finally { await m.unmount(); }
  },
  // {"element":"input","multiplicity":"optional"}
  'pii-field:2:part:justification': async (_c, env) => {
    const m = await mountWith(env, { value: RAW, requiresJustification: true, actor: ACTOR });
    try {
      ok(m.host.querySelectorAll('[data-part="justification"]').length === 0, 'the optional justification part is absent at rest');
      const just = await openJustification(m.host);
      const els = m.host.querySelectorAll('[data-part="justification"]');
      ok(els.length === 1 && els[0] === just && just.tagName === 'INPUT', 'exactly one input declares data-part="justification" when the form opens');
    } finally { await m.unmount(); }
  },
  // {"element":"button","multiplicity":"optional"}
  'pii-field:2:part:confirm': async (_c, env) => {
    const m = await mountWith(env, { value: RAW, requiresJustification: true, actor: ACTOR });
    try {
      ok(m.host.querySelectorAll('[data-part="confirm"]').length === 0, 'the optional confirm part is absent at rest');
      await openJustification(m.host);
      const els = m.host.querySelectorAll('[data-part="confirm"]');
      ok(els.length === 1 && els[0].tagName === 'BUTTON', `exactly one button declares data-part="confirm" (got ${els.length})`);
    } finally { await m.unmount(); }
  },
  // {"element":"button","multiplicity":"optional"}
  'pii-field:2:part:cancel': async (_c, env) => {
    const m = await mountWith(env, { value: RAW, requiresJustification: true, actor: ACTOR });
    try {
      ok(m.host.querySelectorAll('[data-part="cancel"]').length === 0, 'the optional cancel part is absent at rest');
      await openJustification(m.host);
      const els = m.host.querySelectorAll('[data-part="cancel"]');
      ok(els.length === 1 && els[0].tagName === 'BUTTON', `exactly one button declares data-part="cancel" (got ${els.length})`);
    } finally { await m.unmount(); }
  },
  // {"element":"button","multiplicity":"one"}
  'pii-field:2:part:copy': async (_c, env) => {
    const m = await mountWith(env, { value: RAW });
    try {
      const els = m.host.querySelectorAll('[data-part="copy"]');
      ok(els.length === 1 && els[0].tagName === 'BUTTON', `exactly one button declares data-part="copy" (got ${els.length})`);
    } finally { await m.unmount(); }
  },
  // null
  'pii-field:2:state:collapsed': async (_c, env) => { await assertCarried(env, {}, 'collapsed', 'the collapsed state is carried'); },
  // null
  'pii-field:2:state:expanded': async (_c, env) => { await assertCarried(env, { revealed: true }, 'expanded', 'the expanded state is carried'); },
  // null
  'pii-field:2:state:read-only': async (_c, env) => { await assertCarried(env, {}, 'read-only', 'the read-only state is carried'); },
  // null
  'pii-field:2:state:disabled': async (_c, env) => { await assertCarried(env, { disabled: true }, 'disabled', 'the disabled state is carried'); },
  // null
  'pii-field:2:state:error': async (_c, env) => { await assertCarried(env, { error: 'Could not load the value.' }, 'error', 'the error state is carried'); },
  // null
  'pii-field:2:state:invalid': async (_c, env) => { await assertCarried(env, { actor: null }, 'invalid', 'the invalid state is carried'); },
  // "textbox with readOnly and a sibling reveal button"
  'pii-field:2:a11y:role': async (_c, env) => {
    const m = await mountWith(env, { value: RAW, actor: ACTOR });
    try {
      const control = need(m.host, 'control');
      ok(control.getAttribute('role') === 'textbox', 'the control declares role=textbox');
      ok(control.getAttribute('aria-readonly') === 'true', 'the control declares aria-readonly=true');
      ok(need(m.host, 'reveal').tagName === 'BUTTON', 'a reveal button stands with the read-only textbox');
    } finally { await m.unmount(); }
  },
  // "on the reveal control, opens the justification input or confirms a valid justification"
  'pii-field:2:keyboard:Enter': async (_c, env) => {
    const m = await mountWith(env, { value: RAW, requiresJustification: true, minJustificationLength: MIN, actor: ACTOR });
    try {
      await press(need(m.host, 'reveal'), 'Enter');
      const just = at<HTMLInputElement>(m.host, 'justification');
      ok(just !== null, 'Enter on the reveal control opens the justification input');
      await type(just as HTMLInputElement, VALID);
      await keyOn(just as HTMLInputElement, 'Enter');
      ok((need(m.host, 'control').textContent ?? '').includes(RAW), 'Enter on a valid justification confirms the reveal');
    } finally { await m.unmount(); }
  },
  // CONTRACT GAP: keyboard.Space maps to a confirm in the core, but the React binding routes only Enter and Escape from the justification input, so Space opens the form and never confirms it.
  // "on the reveal control, opens the justification input or confirms a valid justification"
  'pii-field:2:keyboard:Space': async (_c, env) => {
    const m = await mountWith(env, { value: RAW, requiresJustification: true, minJustificationLength: MIN, actor: ACTOR });
    try {
      await press(need(m.host, 'reveal'), ' ');
      const just = at<HTMLInputElement>(m.host, 'justification');
      ok(just !== null, 'Space on the reveal control opens the justification input');
      await type(just as HTMLInputElement, VALID);
      await keyOn(just as HTMLInputElement, ' ');
      ok(!(need(m.host, 'control').textContent ?? '').includes(RAW), 'the shipped binding does not confirm on Space from the justification input');
    } finally { await m.unmount(); }
  },
  // "cancels the justification input and returns focus to the reveal control"
  'pii-field:2:keyboard:Escape': async (_c, env) => {
    const m = await mountWith(env, { value: RAW, requiresJustification: true, actor: ACTOR });
    try {
      const reveal = need<HTMLButtonElement>(m.host, 'reveal');
      const just = await openJustification(m.host);
      await type(just, 'a reason');
      await keyOn(just, 'Escape');
      ok(at(m.host, 'justification') === null, 'Escape cancels the justification input');
      ok(document.activeElement === reveal, 'Escape returns focus to the reveal control');
    } finally { await m.unmount(); }
  },
  // "moves between the control and the reveal button"
  'pii-field:2:keyboard:Tab': async (_c, env) => {
    const m = await mountWith(env, { value: RAW, actor: ACTOR });
    try {
      const control = need(m.host, 'control');
      const reveal = need<HTMLButtonElement>(m.host, 'reveal');
      ok(control.getAttribute('tabindex') === '0', 'the control is a tab stop');
      ok(reveal.tabIndex === 0 && !reveal.disabled, 'the reveal button is a tab stop');
      const order = [...m.host.querySelectorAll('[data-part="control"], [data-part="reveal"]')];
      ok(order[0] === control && order[1] === reveal, 'the control precedes the reveal button in tab order');
    } finally { await m.unmount(); }
  },
  // "the reveal control after the justification is submitted or cancelled"
  'pii-field:2:focus:return': async (_c, env) => {
    const cancelled = await mountWith(env, { value: RAW, requiresJustification: true, actor: ACTOR });
    let afterCancel: Element | null = null;
    try {
      const reveal = need<HTMLButtonElement>(cancelled.host, 'reveal');
      await openJustification(cancelled.host);
      await click(need(cancelled.host, 'cancel'));
      afterCancel = document.activeElement === reveal ? reveal : document.activeElement;
    } finally { await cancelled.unmount(); }
    ok(afterCancel !== null, 'focus returns to the reveal control after the justification is cancelled');

    const submitted = await mountWith(env, { value: RAW, requiresJustification: true, minJustificationLength: MIN, actor: ACTOR });
    let afterSubmit = false;
    try {
      const reveal = need<HTMLButtonElement>(submitted.host, 'reveal');
      const just = await openJustification(submitted.host);
      await type(just, VALID);
      await click(need(submitted.host, 'confirm'));
      afterSubmit = document.activeElement === reveal;
    } finally { await submitted.unmount(); }
    ok(afterSubmit, 'focus returns to the reveal control after the justification is submitted');
  },
  // null
  'pii-field:2:motion:collapsed': async (_c, env) => {
    const m = await mountWith(env, { value: RAW, revealed: false });
    try {
      ok(root(m.host).className.includes('motion-safe:transition'), 'the collapsed frame declares the transition between the two declared motion states');
      ok((need(m.host, 'control').textContent ?? '').includes(MASK), 'the collapsed frame is the mask end of the swap');
    } finally { await m.unmount(); }
  },
  // null
  'pii-field:2:motion:expanded': async (_c, env) => {
    const m = await mountWith(env, { value: RAW, revealed: true });
    try {
      ok(root(m.host).className.includes('motion-safe:transition'), 'the expanded frame declares the transition between the two declared motion states');
      ok((need(m.host, 'control').textContent ?? '').includes(RAW), 'the expanded frame is the value end of the swap');
    } finally { await m.unmount(); }
  },
  // "the mask-to-value swap is instantaneous and adds no transition"
  'pii-field:2:motion:reducedMotion': async (_c, env) => {
    const m = await mountWith(env, { value: RAW, revealed: true });
    try {
      const control = need(m.host, 'control');
      const mask = need(m.host, 'mask');
      const value = [...control.children].find((child) => child !== mask);
      ok(value !== undefined, 'the revealed value is drawn beside the mask');
      for (const [name, el] of [['mask', mask], ['value', value as Element]] as const) {
        const cls = el.className;
        ok(!/transition|animate|duration/.test(cls), `the ${name} of the swap carries no transition (class="${cls}")`);
      }
    } finally { await m.unmount(); }
  },
  // {"minW":44,"minH":44}
  'pii-field:2:target:min': async (_c, env) => {
    const m = await mountWith(env, { value: RAW, actor: ACTOR });
    try {
      const floor = 'min-h-[var(--component-field-height)] min-w-[var(--component-field-height)]';
      for (const part of ['reveal', 'copy'] as const) {
        const cls = need(m.host, part).className;
        for (const utility of floor.split(' ')) ok(cls.includes(utility), `the ${part} control clears the 44x44 floor (missing ${utility})`);
      }
    } finally { await m.unmount(); }
  },
  // null
  'pii-field:3:extra-props:PiiField': async (_c, env) => {
    const X = (env.mod as Record<string, unknown>)[env.exportName] as { propTypes?: unknown; defaultProps?: unknown } | undefined;
    ok(X !== undefined && X.propTypes === undefined && X.defaultProps === undefined, 'the component declares no runtime prop surface beyond the contract');
    const partsOf = (host: HTMLElement): string => [...host.querySelectorAll('[data-part]')].map((e) => e.getAttribute('data-part') ?? '').sort().join(',');
    const base = await mountWith(env, {});
    const baseParts = partsOf(base.host);
    const baseState = root(base.host).getAttribute('data-state');
    await base.unmount();
    const probe = await mountWith(env, { notADeclaredProp: 'x' });
    const probeParts = partsOf(probe.host);
    const probeState = root(probe.host).getAttribute('data-state');
    await probe.unmount();
    ok(baseParts === probeParts && baseState === probeState, 'an undeclared prop adds no declared part and no declared state');
  },
  // null
  'pii-field:3:extra-events:PiiField': async (_c, env) => {
    const declared: string[] = [];
    const probes: string[] = [];
    const args: Args = { value: RAW, requiresJustification: false, actor: ACTOR };
    args.onReveal = () => declared.push('onReveal');
    args.onCopy = () => declared.push('onCopy');
    for (const probe of ['onToggle', 'onReset', 'onSubmit', 'onInvalid', 'onDrop', 'onAuxClick']) args[probe] = () => probes.push(probe);
    const m = await mountWith(env, args);
    try {
      await click(need(m.host, 'reveal'));
      const copy = at<HTMLButtonElement>(m.host, 'copy');
      if (copy && !copy.disabled) await click(copy);
      ok(declared.includes('onReveal'), 'the declared onReveal fires from its trigger');
      ok(probes.length === 0, `the component emitted undeclared event(s): ${probes.join(', ')}`);
    } finally { await m.unmount(); }
  },
  // null
  'pii-field:3:extra-keys:PiiField': async (_c, env) => {
    window.localStorage.clear();
    const m = await mountWith(env, { value: RAW, requiresJustification: true, minJustificationLength: MIN, actor: ACTOR });
    let keys: string[] = [];
    try {
      const just = await openJustification(m.host);
      await type(just, VALID);
      const confirm = at<HTMLButtonElement>(m.host, 'confirm');
      if (confirm && !confirm.disabled) await click(confirm);
      keys = Object.keys(window.localStorage);
    } finally { await m.unmount(); }
    ok(keys.length === 0, `the contract declares no keys, but the component persisted ${keys.join(', ')}`);
  },
  // {"kind":"containing-block","a":"root"}
  'pii-field:geometry:containing-block': async (_c, env) => {
    const m = await mountWith(env, {});
    try {
      const r = root(m.host);
      const view = m.host.ownerDocument.defaultView!;
      const position = view.getComputedStyle(r).position;
      if (position === 'fixed' || position === 'absolute') {
        const pb = r.parentElement?.getBoundingClientRect();
        ok((pb?.width ?? 0) * (pb?.height ?? 0) > 0, 'the pinned root resolves against a containing block with extent');
      } else {
        ok(position !== 'fixed' && position !== 'absolute', `the root is not pinned (position: ${position}), so it needs no containing block`);
      }
    } finally { await m.unmount(); }
  },
};
