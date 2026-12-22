// Steps for work-item-property: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'work-item-property:2:prop:kind': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'kind': "priority" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-property: kind mounts a root');
      const declaredStates = ["disabled", "overdue", "selected"];
      if (declaredStates.includes("kind") && !statesOf(root).includes("kind")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("kind"));
        ok(carrier, 'work-item-property: kind has no state carrier');
      }
    });
  },
  'work-item-property:2:prop:value': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'value': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-property: value mounts a root');
      const declaredStates = ["disabled", "overdue", "selected"];
      if (declaredStates.includes("value") && !statesOf(root).includes("value")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("value"));
        ok(carrier, 'work-item-property: value has no state carrier');
      }
    });
  },
  'work-item-property:2:prop:mode': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'mode': "icon" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-property: mode mounts a root');
      const declaredStates = ["disabled", "overdue", "selected"];
      if (declaredStates.includes("mode") && !statesOf(root).includes("mode")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("mode"));
        ok(carrier, 'work-item-property: mode has no state carrier');
      }
    });
  },
  'work-item-property:2:prop:meta': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'meta': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-property: meta mounts a root');
      const declaredStates = ["disabled", "overdue", "selected"];
      if (declaredStates.includes("meta") && !statesOf(root).includes("meta")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("meta"));
        ok(carrier, 'work-item-property: meta has no state carrier');
      }
    });
  },
  'work-item-property:2:prop:overdue': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'overdue': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-property: overdue mounts a root');
      const declaredStates = ["disabled", "overdue", "selected"];
      if (declaredStates.includes("overdue") && !statesOf(root).includes("overdue")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("overdue"));
        ok(carrier, 'work-item-property: overdue has no state carrier');
      }
    });
  },
  'work-item-property:2:prop:selected': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'selected': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-property: selected mounts a root');
      const declaredStates = ["disabled", "overdue", "selected"];
      if (declaredStates.includes("selected") && !statesOf(root).includes("selected")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("selected"));
        ok(carrier, 'work-item-property: selected has no state carrier');
      }
    });
  },
  'work-item-property:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-property: disabled mounts a root');
      const declaredStates = ["disabled", "overdue", "selected"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'work-item-property: disabled has no state carrier');
      }
    });
  },
  'work-item-property:2:event:onActivate': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onActivate: () => { fired += 1; } } : { onActivate: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "trigger", "work-item-property", contractTop)[0] ?? rootOf(host);
      ok(target, 'work-item-property: onActivate target part exists');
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
      ok(fired >= 1, 'work-item-property: onActivate did not fire on click');
    });
  },
  'work-item-property:2:part:trigger': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "trigger", "work-item-property", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-property: expected one [data-part="trigger"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-property: optional part "trigger" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'work-item-property: part "trigger" is <' + t + '>, contract says button');
      }
    });
  },
  'work-item-property:2:part:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "icon", "work-item-property", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-property: expected one [data-part="icon"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-property: optional part "icon" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'work-item-property: part "icon" is <' + t + '>, contract says span');
      }
    });
  },
  'work-item-property:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label", "work-item-property", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-property: expected one [data-part="label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-property: optional part "label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'work-item-property: part "label" is <' + t + '>, contract says span');
      }
    });
  },
  'work-item-property:2:part:value': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "value", "work-item-property", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-property: expected one [data-part="value"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-property: optional part "value" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'work-item-property: part "value" is <' + t + '>, contract says span');
      }
    });
  },
  'work-item-property:2:part:meta': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "meta", "work-item-property", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'work-item-property: expected one [data-part="meta"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-property: optional part "meta" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'work-item-property: part "meta" is <' + t + '>, contract says span');
      }
    });
  },
  'work-item-property:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'work-item-property: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'work-item-property:2:state:overdue': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'overdue': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("overdue")) || statesOf(rootOf(host)).includes("overdue");
      ok(carrier, 'work-item-property: state overdue has no [data-state~="overdue"] carrier');
    });
  },
  'work-item-property:2:state:selected': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'selected': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("selected")) || statesOf(rootOf(host)).includes("selected");
      ok(carrier, 'work-item-property: state selected has no [data-state~="selected"] carrier');
    });
  },
  'work-item-property:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="group"]') ?? (rootOf(host).getAttribute('role') === "group" ? rootOf(host) : null);
      ok(el, 'work-item-property: no element carries the declared role group');
    });
  },
  'work-item-property:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-property: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'work-item-property: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'work-item-property:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'work-item-property: target root renders');
    });
  },
  'work-item-property:3:extra-props:WorkItemProperty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'work-item-property: an undeclared data-* prop is forwarded to the root');
    });
  },
  'work-item-property:3:extra-events:WorkItemProperty': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'work-item-property: undeclared callback fired: ' + fired.join(', '));
  },
  'work-item-property:3:extra-keys:WorkItemProperty': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'work-item-property: undeclared persistence key written: ' + stray.join(', '));
  },
  'work-item-property:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-property: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'work-item-property: pinned root has a containing block');
      }
    });
  },
};

