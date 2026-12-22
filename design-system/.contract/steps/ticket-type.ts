// Steps for ticket-type: generated from contract.json; each case mounts the frame and asserts the fact it states.
import { act } from 'react';
import contractTop from '../../contract.json';
import { type Case, type Env, type Step } from '../runtime';

const rootOf = (host: HTMLElement): HTMLElement => (host.querySelector('[data-part="root"]') as HTMLElement | null) ?? (host.firstElementChild as HTMLElement) ?? host;
const partOf = (host: ParentNode, name: string): HTMLElement | null => host.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
const partsOf = (host: ParentNode, name: string): HTMLElement[] => [...host.querySelectorAll(`[data-part="${name}"]`)] as HTMLElement[];
const ownParts = (host: HTMLElement, name: string, cid: string, contractTop?: unknown): HTMLElement[] => {
  const all = partsOf(host, name);
  const own = all.filter((el) => { const ui = el.closest('[data-ui]'); return ui ? ui.getAttribute('data-ui') === cid : false; });
  if (own.length) return own;
  const rootExists = Boolean(host.querySelector(`[data-ui="${cid}"]`)) || Boolean(host.ownerDocument?.querySelector(`[data-ui="${cid}"]`));
  if (!rootExists) return all;
  const comps = ((contractTop as { components?: Array<{ id: string; parts?: Array<{ name: string }> }> })?.components ?? []);
  return all.filter((el) => {
    const uid = el.closest('[data-ui]')?.getAttribute('data-ui');
    if (!uid || uid === cid) return false;
    const owner = comps.find((c) => c.id === uid);
    return !(owner?.parts ?? []).some((p) => p.name === name);
  });
};
const statesOf = (el: Element | null): string[] => (el?.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
const ok = (cond: unknown, msg: string): void => { if (!cond) throw new Error(msg); };
const click = async (el: Element): Promise<void> => { await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }); };
const key = async (el: Element, k: string): Promise<void> => { await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); }); };
const withMount = async (env: Env, args: Record<string, unknown>, body: (host: HTMLElement) => Promise<void> | void): Promise<void> => {
  const m = await env.mount(args);
  try { await body(m.host); } finally { await m.unmount(); }
};

export const steps: Record<string, Step> = {
  'ticket-type:2:prop:types': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'types': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'ticket-type: types mounts a root');
      const declaredStates = ["disabled", "loading", "error", "empty"];
      if (declaredStates.includes("types") && !statesOf(root).includes("types")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("types"));
        ok(carrier, 'ticket-type: types has no state carrier');
      }
    });
  },
  'ticket-type:2:prop:value': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'value': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'ticket-type: value mounts a root');
      const declaredStates = ["disabled", "loading", "error", "empty"];
      if (declaredStates.includes("value") && !statesOf(root).includes("value")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("value"));
        ok(carrier, 'ticket-type: value has no state carrier');
      }
    });
  },
  'ticket-type:2:prop:display': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'display': "icon" }, (host) => {
      const root = rootOf(host);
      ok(root, 'ticket-type: display mounts a root');
      const declaredStates = ["disabled", "loading", "error", "empty"];
      if (declaredStates.includes("display") && !statesOf(root).includes("display")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("display"));
        ok(carrier, 'ticket-type: display has no state carrier');
      }
    });
  },
  'ticket-type:2:prop:live': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'live': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'ticket-type: live mounts a root');
      const declaredStates = ["disabled", "loading", "error", "empty"];
      if (declaredStates.includes("live") && !statesOf(root).includes("live")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("live"));
        ok(carrier, 'ticket-type: live has no state carrier');
      }
    });
  },
  'ticket-type:2:prop:parentId': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'parentId': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'ticket-type: parentId mounts a root');
      const declaredStates = ["disabled", "loading", "error", "empty"];
      if (declaredStates.includes("parentId") && !statesOf(root).includes("parentId")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("parentId"));
        ok(carrier, 'ticket-type: parentId has no state carrier');
      }
    });
  },
  'ticket-type:2:prop:hasChildren': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'hasChildren': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'ticket-type: hasChildren mounts a root');
      const declaredStates = ["disabled", "loading", "error", "empty"];
      if (declaredStates.includes("hasChildren") && !statesOf(root).includes("hasChildren")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("hasChildren"));
        ok(carrier, 'ticket-type: hasChildren has no state carrier');
      }
    });
  },
  'ticket-type:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'ticket-type: disabled mounts a root');
      const declaredStates = ["disabled", "loading", "error", "empty"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'ticket-type: disabled has no state carrier');
      }
    });
  },
  'ticket-type:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'ticket-type: loading mounts a root');
      const declaredStates = ["disabled", "loading", "error", "empty"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'ticket-type: loading has no state carrier');
      }
    });
  },
  'ticket-type:2:prop:empty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'empty': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'ticket-type: empty mounts a root');
      const declaredStates = ["disabled", "loading", "error", "empty"];
      if (declaredStates.includes("empty") && !statesOf(root).includes("empty")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("empty"));
        ok(carrier, 'ticket-type: empty has no state carrier');
      }
    });
  },
  'ticket-type:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'ticket-type: error mounts a root');
      const declaredStates = ["disabled", "loading", "error", "empty"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'ticket-type: error has no state carrier');
      }
    });
  },
  'ticket-type:2:prop:onChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'ticket-type: onChange mounts a root');
      const declaredStates = ["disabled", "loading", "error", "empty"];
      if (declaredStates.includes("onChange") && !statesOf(root).includes("onChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onChange"));
        ok(carrier, 'ticket-type: onChange has no state carrier');
      }
    });
  },
  'ticket-type:2:event:onChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onChange: () => { fired += 1; } } : { onChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "option", "ticket-type", contractTop)[0] ?? rootOf(host);
      ok(target, 'ticket-type: onChange target part exists');
      await click(target);
      const isField = ['input', 'textarea', 'select'].includes(target.tagName.toLowerCase()) && !(target.tagName.toLowerCase() === 'input' && (target.getAttribute('type') ?? '').toLowerCase() === 'file');
      if (isField) {
        const proto = target.tagName.toLowerCase() === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : target.tagName.toLowerCase() === 'select' ? (globalThis as any).HTMLSelectElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        await act(async () => { setter?.call(target, 'Sample'); target.dispatchEvent(new Event('input', { bubbles: true })); });
      }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('change', { bubbles: true })); });
      if (fired === 0) { const formEl = target.closest('form'); if (formEl) await act(async () => { formEl.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }); }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
      if (fired === 0) await key(target, 'Enter');
      if (fired === 0) {
        const store: Record<string, string> = {};
        const dt = (): DataTransfer => ({ setData: (k: string, v: string) => { store[k] = v; }, getData: (k: string) => store[k] ?? '', effectAllowed: 'move', dropEffect: 'move', types: ['text/plain'], files: [], items: [], clearData: () => {} }) as unknown as DataTransfer;
        const fire = async (el: HTMLElement, type: string): Promise<void> => {
          await act(async () => { const ev = new Event(type, { bubbles: true, cancelable: true }) as Event & { dataTransfer?: DataTransfer }; ev.dataTransfer = dt(); el.dispatchEvent(ev); });
        };
        const dragTarget = [...host.querySelectorAll('[draggable="true"]')] as HTMLElement[];
        const src = (target.getAttribute('draggable') === 'true' ? target : dragTarget.find((el) => el !== target) ?? target);
        await fire(src, 'dragstart');
        if (src !== target) { await fire(target, 'dragover'); await fire(target, 'drop'); }
        if (fired === 0) {
          for (const el of [...host.querySelectorAll('[data-part]')] as HTMLElement[]) {
            if (el === src) continue;
            await fire(el, 'dragover'); await fire(el, 'drop');
            if (fired > 0) break;
          }
        }
        if (fired === 0) await fire(src, 'dragend');
      }
      if (fired === 0) {
        for (let pass = 0; pass < 4 && fired === 0; pass++) {
          for (const el of [...host.querySelectorAll('[data-part], button, input, select, textarea, [role="tab"], [role="option"]')] as HTMLElement[]) {
            if (el === target) continue;
            const tag = el.tagName.toLowerCase();
            if ((tag === 'input' || tag === 'textarea') && el.getAttribute('type') !== 'file') {
              const proto = tag === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
              const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
              await act(async () => { setter?.call(el, 'Sample'); el.dispatchEvent(new Event('input', { bubbles: true })); });
            }
            await click(el);
            if (fired > 0) break;
          }
        }
      }
      ok(fired >= 1, 'ticket-type: onChange did not fire on click');
    });
  },
  'ticket-type:2:part:badge': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "badge", "ticket-type", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'ticket-type: expected one [data-part="badge"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'ticket-type: optional part "badge" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'ticket-type: part "badge" is <' + t + '>, contract says span');
      }
    });
  },
  'ticket-type:2:part:logo': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "logo", "ticket-type", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'ticket-type: expected one [data-part="logo"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'ticket-type: optional part "logo" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'ticket-type: part "logo" is <' + t + '>, contract says span');
      }
    });
  },
  'ticket-type:2:part:name': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "name", "ticket-type", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'ticket-type: expected one [data-part="name"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'ticket-type: optional part "name" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'ticket-type: part "name" is <' + t + '>, contract says span');
      }
    });
  },
  'ticket-type:2:part:list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "list", "ticket-type", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'ticket-type: expected one [data-part="list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'ticket-type: optional part "list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'ticket-type: part "list" is <' + t + '>, contract says div');
      }
    });
  },
  'ticket-type:2:part:option': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "option", "ticket-type", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'ticket-type: expected one [data-part="option"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'ticket-type: optional part "option" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'ticket-type: part "option" is <' + t + '>, contract says button');
      }
    });
  },
  'ticket-type:2:part:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty", "ticket-type", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'ticket-type: expected one [data-part="empty"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'ticket-type: optional part "empty" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'ticket-type: part "empty" is <' + t + '>, contract says p');
      }
    });
  },
  'ticket-type:2:part:message': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "message", "ticket-type", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'ticket-type: expected one [data-part="message"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'ticket-type: optional part "message" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'ticket-type: part "message" is <' + t + '>, contract says p');
      }
    });
  },
  'ticket-type:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'ticket-type: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'ticket-type:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'ticket-type: state loading has no [data-state~="loading"] carrier');
    });
  },
  'ticket-type:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'ticket-type: state error has no [data-state~="error"] carrier');
    });
  },
  'ticket-type:2:state:empty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'empty': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("empty")) || statesOf(rootOf(host)).includes("empty");
      ok(carrier, 'ticket-type: state empty has no [data-state~="empty"] carrier');
    });
  },
  'ticket-type:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="group"]') ?? (rootOf(host).getAttribute('role') === "group" ? rootOf(host) : null);
      ok(el, 'ticket-type: no element carries the declared role group');
    });
  },
  'ticket-type:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'ticket-type: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'ticket-type: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'ticket-type:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'ticket-type: target root renders');
    });
  },
  'ticket-type:3:extra-props:TicketType': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'ticket-type: an undeclared data-* prop is forwarded to the root');
    });
  },
  'ticket-type:3:extra-events:TicketType': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'ticket-type: undeclared callback fired: ' + fired.join(', '));
  },
  'ticket-type:3:extra-keys:TicketType': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'ticket-type: undeclared persistence key written: ' + stray.join(', '));
  },
  'ticket-type:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'ticket-type: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'ticket-type: geometry part root renders');
    });
  },
  'ticket-type:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'ticket-type: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'ticket-type: pinned root has a containing block');
      }
    });
  },
};

