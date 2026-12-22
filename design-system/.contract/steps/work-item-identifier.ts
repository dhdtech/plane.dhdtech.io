// Steps for work-item-identifier: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'work-item-identifier:2:prop:identifier': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'identifier': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-identifier: identifier mounts a root');
      const declaredStates = ["loading", "saved", "error"];
      if (declaredStates.includes("identifier") && !statesOf(root).includes("identifier")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("identifier"));
        ok(carrier, 'work-item-identifier: identifier has no state carrier');
      }
    });
  },
  'work-item-identifier:2:prop:ticketType': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'ticketType': "bug" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-identifier: ticketType mounts a root');
      const declaredStates = ["loading", "saved", "error"];
      if (declaredStates.includes("ticketType") && !statesOf(root).includes("ticketType")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("ticketType"));
        ok(carrier, 'work-item-identifier: ticketType has no state carrier');
      }
    });
  },
  'work-item-identifier:2:prop:layoutIcon': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'layoutIcon': "list" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-identifier: layoutIcon mounts a root');
      const declaredStates = ["loading", "saved", "error"];
      if (declaredStates.includes("layoutIcon") && !statesOf(root).includes("layoutIcon")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("layoutIcon"));
        ok(carrier, 'work-item-identifier: layoutIcon has no state carrier');
      }
    });
  },
  'work-item-identifier:2:prop:saveStatus': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'saveStatus': "loading" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-identifier: saveStatus mounts a root');
      const declaredStates = ["loading", "saved", "error"];
      if (declaredStates.includes("saveStatus") && !statesOf(root).includes("saveStatus")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("saveStatus"));
        ok(carrier, 'work-item-identifier: saveStatus has no state carrier');
      }
    });
  },
  'work-item-identifier:2:prop:maxWidth': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'maxWidth': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-identifier: maxWidth mounts a root');
      const declaredStates = ["loading", "saved", "error"];
      if (declaredStates.includes("maxWidth") && !statesOf(root).includes("maxWidth")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("maxWidth"));
        ok(carrier, 'work-item-identifier: maxWidth has no state carrier');
      }
    });
  },
  'work-item-identifier:2:event:onRetry': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRetry: () => { fired += 1; } } : { onRetry: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "retry", "work-item-identifier", contractTop)[0] ?? rootOf(host);
      ok(target, 'work-item-identifier: onRetry target part exists');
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
      ok(fired >= 1, 'work-item-identifier: onRetry did not fire on click');
    });
  },
  'work-item-identifier:2:part:ticket-type-icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "ticket-type-icon", "work-item-identifier", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-identifier: expected one [data-part="ticket-type-icon"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-identifier: optional part "ticket-type-icon" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'work-item-identifier: part "ticket-type-icon" is <' + t + '>, contract says span');
      }
    });
  },
  'work-item-identifier:2:part:identifier': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "identifier", "work-item-identifier", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-identifier: expected one [data-part="identifier"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-identifier: optional part "identifier" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'work-item-identifier: part "identifier" is <' + t + '>, contract says span');
      }
    });
  },
  'work-item-identifier:2:part:layout-icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "layout-icon", "work-item-identifier", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-identifier: expected one [data-part="layout-icon"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-identifier: optional part "layout-icon" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'work-item-identifier: part "layout-icon" is <' + t + '>, contract says span');
      }
    });
  },
  'work-item-identifier:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "work-item-identifier", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-identifier: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-identifier: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'work-item-identifier: part "status" is <' + t + '>, contract says span');
      }
    });
  },
  'work-item-identifier:2:part:retry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "retry", "work-item-identifier", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-identifier: expected one [data-part="retry"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-identifier: optional part "retry" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'work-item-identifier: part "retry" is <' + t + '>, contract says button');
      }
    });
  },
  'work-item-identifier:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "work-item-identifier", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'work-item-identifier: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-identifier: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'work-item-identifier: part "error" is <' + t + '>, contract says span');
      }
    });
  },
  'work-item-identifier:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'work-item-identifier: state loading frame renders');
    });
  },
  'work-item-identifier:2:state:saved': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'work-item-identifier: state saved frame renders');
    });
  },
  'work-item-identifier:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'work-item-identifier: state error frame renders');
    });
  },
  'work-item-identifier:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="group"]') ?? (rootOf(host).getAttribute('role') === "group" ? rootOf(host) : null);
      ok(el, 'work-item-identifier: no element carries the declared role group');
    });
  },
  'work-item-identifier:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-identifier: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'work-item-identifier: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'work-item-identifier:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'work-item-identifier: target root renders');
    });
  },
  'work-item-identifier:3:extra-props:WorkItemIdentifier': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'work-item-identifier: an undeclared data-* prop is forwarded to the root');
    });
  },
  'work-item-identifier:3:extra-events:WorkItemIdentifier': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'work-item-identifier: undeclared callback fired: ' + fired.join(', '));
  },
  'work-item-identifier:3:extra-keys:WorkItemIdentifier': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'work-item-identifier: undeclared persistence key written: ' + stray.join(', '));
  },
  'work-item-identifier:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-identifier: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'work-item-identifier: pinned root has a containing block');
      }
    });
  },
};

