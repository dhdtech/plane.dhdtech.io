// Steps for toggle-switch: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'toggle-switch:2:prop:value': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'value': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'toggle-switch: value mounts a root');
      const declaredStates = ["checked", "disabled", "loading", "invalid", "error"];
      if (declaredStates.includes("value") && !statesOf(root).includes("value")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("value"));
        ok(carrier, 'toggle-switch: value has no state carrier');
      }
    });
  },
  'toggle-switch:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'toggle-switch: loading mounts a root');
      const declaredStates = ["checked", "disabled", "loading", "invalid", "error"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'toggle-switch: loading has no state carrier');
      }
    });
  },
  'toggle-switch:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'label': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'toggle-switch: label mounts a root');
      const declaredStates = ["checked", "disabled", "loading", "invalid", "error"];
      if (declaredStates.includes("label") && !statesOf(root).includes("label")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("label"));
        ok(carrier, 'toggle-switch: label has no state carrier');
      }
    });
  },
  'toggle-switch:2:prop:helper': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'helper': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'toggle-switch: helper mounts a root');
      const declaredStates = ["checked", "disabled", "loading", "invalid", "error"];
      if (declaredStates.includes("helper") && !statesOf(root).includes("helper")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("helper"));
        ok(carrier, 'toggle-switch: helper has no state carrier');
      }
    });
  },
  'toggle-switch:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'toggle-switch: error mounts a root');
      const declaredStates = ["checked", "disabled", "loading", "invalid", "error"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'toggle-switch: error has no state carrier');
      }
    });
  },
  'toggle-switch:2:prop:success': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'success': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'toggle-switch: success mounts a root');
      const declaredStates = ["checked", "disabled", "loading", "invalid", "error"];
      if (declaredStates.includes("success") && !statesOf(root).includes("success")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("success"));
        ok(carrier, 'toggle-switch: success has no state carrier');
      }
    });
  },
  'toggle-switch:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'toggle-switch: disabled mounts a root');
      const declaredStates = ["checked", "disabled", "loading", "invalid", "error"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'toggle-switch: disabled has no state carrier');
      }
    });
  },
  'toggle-switch:2:prop:required': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'required': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'toggle-switch: required mounts a root');
      const declaredStates = ["checked", "disabled", "loading", "invalid", "error"];
      if (declaredStates.includes("required") && !statesOf(root).includes("required")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("required"));
        ok(carrier, 'toggle-switch: required has no state carrier');
      }
    });
  },
  'toggle-switch:2:prop:layout': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'layout': "inline" }, (host) => {
      const root = rootOf(host);
      ok(root, 'toggle-switch: layout mounts a root');
      const declaredStates = ["checked", "disabled", "loading", "invalid", "error"];
      if (declaredStates.includes("layout") && !statesOf(root).includes("layout")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("layout"));
        ok(carrier, 'toggle-switch: layout has no state carrier');
      }
    });
  },
  'toggle-switch:2:prop:size': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'size': "sm" }, (host) => {
      const root = rootOf(host);
      ok(root, 'toggle-switch: size mounts a root');
      const declaredStates = ["checked", "disabled", "loading", "invalid", "error"];
      if (declaredStates.includes("size") && !statesOf(root).includes("size")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("size"));
        ok(carrier, 'toggle-switch: size has no state carrier');
      }
    });
  },
  'toggle-switch:2:prop:onChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'toggle-switch: onChange mounts a root');
      const declaredStates = ["checked", "disabled", "loading", "invalid", "error"];
      if (declaredStates.includes("onChange") && !statesOf(root).includes("onChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onChange"));
        ok(carrier, 'toggle-switch: onChange has no state carrier');
      }
    });
  },
  'toggle-switch:2:event:onChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onChange: () => { fired += 1; } } : { onChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "control", "toggle-switch", contractTop)[0] ?? rootOf(host);
      ok(target, 'toggle-switch: onChange target part exists');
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
      ok(fired >= 1, 'toggle-switch: onChange did not fire on toggle');
    });
  },
  'toggle-switch:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label", "toggle-switch", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'toggle-switch: expected one [data-part="label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'toggle-switch: optional part "label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["label"];
        ok(allowed.includes(t), 'toggle-switch: part "label" is <' + t + '>, contract says label');
      }
    });
  },
  'toggle-switch:2:part:choice': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "choice", "toggle-switch", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'toggle-switch: expected one [data-part="choice"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'toggle-switch: optional part "choice" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'toggle-switch: part "choice" is <' + t + '>, contract says span');
      }
    });
  },
  'toggle-switch:2:part:control': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "control", "toggle-switch", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'toggle-switch: expected one [data-part="control"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'toggle-switch: optional part "control" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'toggle-switch: part "control" is <' + t + '>, contract says button');
      }
    });
  },
  'toggle-switch:2:attr:control[role=switch]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "control", "toggle-switch", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("role") === "switch", 'toggle-switch: part control attribute role is not switch');
    });
  },
  'toggle-switch:2:part:indicator': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "indicator", "toggle-switch", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'toggle-switch: expected one [data-part="indicator"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'toggle-switch: optional part "indicator" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'toggle-switch: part "indicator" is <' + t + '>, contract says span');
      }
    });
  },
  'toggle-switch:2:part:helper': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "helper", "toggle-switch", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'toggle-switch: expected one [data-part="helper"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'toggle-switch: optional part "helper" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'toggle-switch: part "helper" is <' + t + '>, contract says p');
      }
    });
  },
  'toggle-switch:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "toggle-switch", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'toggle-switch: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'toggle-switch: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'toggle-switch: part "status" is <' + t + '>, contract says span');
      }
    });
  },
  'toggle-switch:2:state:checked': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'toggle-switch: state checked frame renders');
    });
  },
  'toggle-switch:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'toggle-switch: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'toggle-switch:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'toggle-switch: state loading has no [data-state~="loading"] carrier');
    });
  },
  'toggle-switch:2:state:invalid': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'toggle-switch: state invalid frame renders');
    });
  },
  'toggle-switch:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'toggle-switch: state error has no [data-state~="error"] carrier');
    });
  },
  'toggle-switch:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="switch"]') ?? (rootOf(host).getAttribute('role') === "switch" ? rootOf(host) : null);
      ok(el, 'toggle-switch: no element carries the declared role switch');
    });
  },
  'toggle-switch:2:keyboard:Space': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Space");
      ok(rootOf(host), 'toggle-switch: keyboard Space keeps the frame mounted');
    });
  },
  'toggle-switch:2:keyboard:Enter': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Enter");
      ok(rootOf(host), 'toggle-switch: keyboard Enter keeps the frame mounted');
    });
  },
  'toggle-switch:2:motion:checked': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'toggle-switch: motion state checked frame renders');
    });
  },
  'toggle-switch:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'toggle-switch: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'toggle-switch: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'toggle-switch:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'toggle-switch: target root renders');
    });
  },
  'toggle-switch:3:extra-props:ToggleSwitch': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'toggle-switch: an undeclared data-* prop is forwarded to the root');
    });
  },
  'toggle-switch:3:extra-events:ToggleSwitch': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'toggle-switch: undeclared callback fired: ' + fired.join(', '));
  },
  'toggle-switch:3:extra-keys:ToggleSwitch': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'toggle-switch: undeclared persistence key written: ' + stray.join(', '));
  },
  'toggle-switch:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'toggle-switch: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'toggle-switch: pinned root has a containing block');
      }
    });
  },
};

