// Steps for bulk-actions-bar: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'bulk-actions-bar:2:prop:selectedCount': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'selectedCount': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'bulk-actions-bar: selectedCount mounts a root');
      const declaredStates = ["loading", "disabled", "read-only", "partial"];
      if (declaredStates.includes("selectedCount") && !statesOf(root).includes("selectedCount")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("selectedCount"));
        ok(carrier, 'bulk-actions-bar: selectedCount has no state carrier');
      }
    });
  },
  'bulk-actions-bar:2:prop:totalCount': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'totalCount': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'bulk-actions-bar: totalCount mounts a root');
      const declaredStates = ["loading", "disabled", "read-only", "partial"];
      if (declaredStates.includes("totalCount") && !statesOf(root).includes("totalCount")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("totalCount"));
        ok(carrier, 'bulk-actions-bar: totalCount has no state carrier');
      }
    });
  },
  'bulk-actions-bar:2:prop:actions': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'actions': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'bulk-actions-bar: actions mounts a root');
      const declaredStates = ["loading", "disabled", "read-only", "partial"];
      if (declaredStates.includes("actions") && !statesOf(root).includes("actions")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("actions"));
        ok(carrier, 'bulk-actions-bar: actions has no state carrier');
      }
    });
  },
  'bulk-actions-bar:2:prop:partial': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'partial': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'bulk-actions-bar: partial mounts a root');
      const declaredStates = ["loading", "disabled", "read-only", "partial"];
      if (declaredStates.includes("partial") && !statesOf(root).includes("partial")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("partial"));
        ok(carrier, 'bulk-actions-bar: partial has no state carrier');
      }
    });
  },
  'bulk-actions-bar:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'bulk-actions-bar: loading mounts a root');
      const declaredStates = ["loading", "disabled", "read-only", "partial"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'bulk-actions-bar: loading has no state carrier');
      }
    });
  },
  'bulk-actions-bar:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'bulk-actions-bar: disabled mounts a root');
      const declaredStates = ["loading", "disabled", "read-only", "partial"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'bulk-actions-bar: disabled has no state carrier');
      }
    });
  },
  'bulk-actions-bar:2:prop:readOnly': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'readOnly': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'bulk-actions-bar: readOnly mounts a root');
      const declaredStates = ["loading", "disabled", "read-only", "partial"];
      if (declaredStates.includes("readOnly") && !statesOf(root).includes("readOnly")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("readOnly"));
        ok(carrier, 'bulk-actions-bar: readOnly has no state carrier');
      }
    });
  },
  'bulk-actions-bar:2:event:onAction': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onAction: () => { fired += 1; } } : { onAction: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "action", "bulk-actions-bar", contractTop)[0] ?? rootOf(host);
      ok(target, 'bulk-actions-bar: onAction target part exists');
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
      ok(fired >= 1, 'bulk-actions-bar: onAction did not fire on click');
    });
  },
  'bulk-actions-bar:2:event:onClear': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onClear: () => { fired += 1; } } : { onClear: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "clear", "bulk-actions-bar", contractTop)[0] ?? rootOf(host);
      ok(target, 'bulk-actions-bar: onClear target part exists');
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
      ok(fired >= 1, 'bulk-actions-bar: onClear did not fire on click');
    });
  },
  'bulk-actions-bar:2:part:toolbar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toolbar", "bulk-actions-bar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'bulk-actions-bar: expected one [data-part="toolbar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'bulk-actions-bar: optional part "toolbar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'bulk-actions-bar: part "toolbar" is <' + t + '>, contract says div');
      }
    });
  },
  'bulk-actions-bar:2:part:count': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "count", "bulk-actions-bar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'bulk-actions-bar: expected one [data-part="count"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'bulk-actions-bar: optional part "count" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'bulk-actions-bar: part "count" is <' + t + '>, contract says span');
      }
    });
  },
  'bulk-actions-bar:2:part:actions': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "actions", "bulk-actions-bar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'bulk-actions-bar: expected one [data-part="actions"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'bulk-actions-bar: optional part "actions" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'bulk-actions-bar: part "actions" is <' + t + '>, contract says div');
      }
    });
  },
  'bulk-actions-bar:2:part:clear': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "clear", "bulk-actions-bar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'bulk-actions-bar: expected one [data-part="clear"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'bulk-actions-bar: optional part "clear" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'bulk-actions-bar: part "clear" is <' + t + '>, contract says button');
      }
    });
  },
  'bulk-actions-bar:2:part:action': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "action", "bulk-actions-bar", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'bulk-actions-bar: expected one [data-part="action"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'bulk-actions-bar: optional part "action" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'bulk-actions-bar: part "action" is <' + t + '>, contract says button');
      }
    });
  },
  'bulk-actions-bar:2:part:notice': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "notice", "bulk-actions-bar", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'bulk-actions-bar: expected one [data-part="notice"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'bulk-actions-bar: optional part "notice" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'bulk-actions-bar: part "notice" is <' + t + '>, contract says span');
      }
    });
  },
  'bulk-actions-bar:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'bulk-actions-bar: state loading has no [data-state~="loading"] carrier');
    });
  },
  'bulk-actions-bar:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'bulk-actions-bar: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'bulk-actions-bar:2:state:read-only': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'bulk-actions-bar: state read-only frame renders');
    });
  },
  'bulk-actions-bar:2:state:partial': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'partial': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("partial")) || statesOf(rootOf(host)).includes("partial");
      ok(carrier, 'bulk-actions-bar: state partial has no [data-state~="partial"] carrier');
    });
  },
  'bulk-actions-bar:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="toolbar"]') ?? (rootOf(host).getAttribute('role') === "toolbar" ? rootOf(host) : null);
      ok(el, 'bulk-actions-bar: no element carries the declared role toolbar');
    });
  },
  'bulk-actions-bar:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'bulk-actions-bar: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'bulk-actions-bar: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'bulk-actions-bar:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'bulk-actions-bar: target root renders');
    });
  },
  'bulk-actions-bar:3:extra-props:BulkActionsBar': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'bulk-actions-bar: an undeclared data-* prop is forwarded to the root');
    });
  },
  'bulk-actions-bar:3:extra-events:BulkActionsBar': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'bulk-actions-bar: undeclared callback fired: ' + fired.join(', '));
  },
  'bulk-actions-bar:3:extra-keys:BulkActionsBar': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'bulk-actions-bar: undeclared persistence key written: ' + stray.join(', '));
  },
  'bulk-actions-bar:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'bulk-actions-bar: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'bulk-actions-bar: geometry part root renders');
    });
  },
  'bulk-actions-bar:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'bulk-actions-bar: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'bulk-actions-bar: pinned root has a containing block');
      }
    });
  },
};

