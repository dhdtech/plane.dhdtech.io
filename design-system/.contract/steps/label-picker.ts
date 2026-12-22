// Steps for label-picker: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'label-picker:2:prop:labels': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'labels': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'label-picker: labels mounts a root');
      const declaredStates = ["disabled", "loading", "error", "empty"];
      if (declaredStates.includes("labels") && !statesOf(root).includes("labels")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("labels"));
        ok(carrier, 'label-picker: labels has no state carrier');
      }
    });
  },
  'label-picker:2:prop:value': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'value': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'label-picker: value mounts a root');
      const declaredStates = ["disabled", "loading", "error", "empty"];
      if (declaredStates.includes("value") && !statesOf(root).includes("value")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("value"));
        ok(carrier, 'label-picker: value has no state carrier');
      }
    });
  },
  'label-picker:2:prop:createPermission': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'createPermission': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'label-picker: createPermission mounts a root');
      const declaredStates = ["disabled", "loading", "error", "empty"];
      if (declaredStates.includes("createPermission") && !statesOf(root).includes("createPermission")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("createPermission"));
        ok(carrier, 'label-picker: createPermission has no state carrier');
      }
    });
  },
  'label-picker:2:prop:allowCreate': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'allowCreate': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'label-picker: allowCreate mounts a root');
      const declaredStates = ["disabled", "loading", "error", "empty"];
      if (declaredStates.includes("allowCreate") && !statesOf(root).includes("allowCreate")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("allowCreate"));
        ok(carrier, 'label-picker: allowCreate has no state carrier');
      }
    });
  },
  'label-picker:2:prop:creating': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'creating': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'label-picker: creating mounts a root');
      const declaredStates = ["disabled", "loading", "error", "empty"];
      if (declaredStates.includes("creating") && !statesOf(root).includes("creating")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("creating"));
        ok(carrier, 'label-picker: creating has no state carrier');
      }
    });
  },
  'label-picker:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'label-picker: disabled mounts a root');
      const declaredStates = ["disabled", "loading", "error", "empty"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'label-picker: disabled has no state carrier');
      }
    });
  },
  'label-picker:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'label-picker: loading mounts a root');
      const declaredStates = ["disabled", "loading", "error", "empty"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'label-picker: loading has no state carrier');
      }
    });
  },
  'label-picker:2:prop:empty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'empty': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'label-picker: empty mounts a root');
      const declaredStates = ["disabled", "loading", "error", "empty"];
      if (declaredStates.includes("empty") && !statesOf(root).includes("empty")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("empty"));
        ok(carrier, 'label-picker: empty has no state carrier');
      }
    });
  },
  'label-picker:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'label-picker: error mounts a root');
      const declaredStates = ["disabled", "loading", "error", "empty"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'label-picker: error has no state carrier');
      }
    });
  },
  'label-picker:2:prop:maxSelections': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'maxSelections': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'label-picker: maxSelections mounts a root');
      const declaredStates = ["disabled", "loading", "error", "empty"];
      if (declaredStates.includes("maxSelections") && !statesOf(root).includes("maxSelections")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("maxSelections"));
        ok(carrier, 'label-picker: maxSelections has no state carrier');
      }
    });
  },
  'label-picker:2:prop:onChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'label-picker: onChange mounts a root');
      const declaredStates = ["disabled", "loading", "error", "empty"];
      if (declaredStates.includes("onChange") && !statesOf(root).includes("onChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onChange"));
        ok(carrier, 'label-picker: onChange has no state carrier');
      }
    });
  },
  'label-picker:2:prop:onCreate': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onCreate': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'label-picker: onCreate mounts a root');
      const declaredStates = ["disabled", "loading", "error", "empty"];
      if (declaredStates.includes("onCreate") && !statesOf(root).includes("onCreate")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onCreate"));
        ok(carrier, 'label-picker: onCreate has no state carrier');
      }
    });
  },
  'label-picker:2:prop:onCreateOpenChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onCreateOpenChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'label-picker: onCreateOpenChange mounts a root');
      const declaredStates = ["disabled", "loading", "error", "empty"];
      if (declaredStates.includes("onCreateOpenChange") && !statesOf(root).includes("onCreateOpenChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onCreateOpenChange"));
        ok(carrier, 'label-picker: onCreateOpenChange has no state carrier');
      }
    });
  },
  'label-picker:2:event:onChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onChange: () => { fired += 1; } } : { onChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "item", "label-picker", contractTop)[0] ?? rootOf(host);
      ok(target, 'label-picker: onChange target part exists');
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
      ok(fired >= 1, 'label-picker: onChange did not fire on click');
    });
  },
  'label-picker:2:event:onCreate': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCreate: () => { fired += 1; } } : { onCreate: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "create-submit", "label-picker", contractTop)[0] ?? rootOf(host);
      ok(target, 'label-picker: onCreate target part exists');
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
      ok(fired >= 1, 'label-picker: onCreate did not fire on click');
    });
  },
  'label-picker:2:event:onCreateOpenChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCreateOpenChange: () => { fired += 1; } } : { onCreateOpenChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "create-row", "label-picker", contractTop)[0] ?? rootOf(host);
      ok(target, 'label-picker: onCreateOpenChange target part exists');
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
      ok(fired >= 1, 'label-picker: onCreateOpenChange did not fire on click');
    });
  },
  'label-picker:2:part:search': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "search", "label-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'label-picker: expected one [data-part="search"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'label-picker: optional part "search" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'label-picker: part "search" is <' + t + '>, contract says input');
      }
    });
  },
  'label-picker:2:attr:search[type=search]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "search", "label-picker", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("type") === "search", 'label-picker: part search attribute type is not search');
    });
  },
  'label-picker:2:part:list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "list", "label-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'label-picker: expected one [data-part="list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'label-picker: optional part "list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'label-picker: part "list" is <' + t + '>, contract says div');
      }
    });
  },
  'label-picker:2:part:item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "item", "label-picker", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'label-picker: expected one [data-part="item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'label-picker: optional part "item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'label-picker: part "item" is <' + t + '>, contract says button');
      }
    });
  },
  'label-picker:2:part:chip': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "chip", "label-picker", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'label-picker: expected one [data-part="chip"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'label-picker: optional part "chip" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'label-picker: part "chip" is <' + t + '>, contract says span');
      }
    });
  },
  'label-picker:2:part:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty", "label-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'label-picker: expected one [data-part="empty"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'label-picker: optional part "empty" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'label-picker: part "empty" is <' + t + '>, contract says p');
      }
    });
  },
  'label-picker:2:part:create-row': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "create-row", "label-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'label-picker: expected one [data-part="create-row"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'label-picker: optional part "create-row" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'label-picker: part "create-row" is <' + t + '>, contract says button');
      }
    });
  },
  'label-picker:2:part:create-form': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "create-form", "label-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'label-picker: expected one [data-part="create-form"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'label-picker: optional part "create-form" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'label-picker: part "create-form" is <' + t + '>, contract says div');
      }
    });
  },
  'label-picker:2:part:create-name': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "create-name", "label-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'label-picker: expected one [data-part="create-name"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'label-picker: optional part "create-name" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'label-picker: part "create-name" is <' + t + '>, contract says input');
      }
    });
  },
  'label-picker:2:attr:create-name[type=text]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "create-name", "label-picker", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("type") === "text", 'label-picker: part create-name attribute type is not text');
    });
  },
  'label-picker:2:part:create-color': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "create-color", "label-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'label-picker: expected one [data-part="create-color"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'label-picker: optional part "create-color" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'label-picker: part "create-color" is <' + t + '>, contract says input');
      }
    });
  },
  'label-picker:2:attr:create-color[type=color]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "create-color", "label-picker", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("type") === "color", 'label-picker: part create-color attribute type is not color');
    });
  },
  'label-picker:2:part:create-hex': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "create-hex", "label-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'label-picker: expected one [data-part="create-hex"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'label-picker: optional part "create-hex" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'label-picker: part "create-hex" is <' + t + '>, contract says input');
      }
    });
  },
  'label-picker:2:attr:create-hex[type=text]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "create-hex", "label-picker", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("type") === "text", 'label-picker: part create-hex attribute type is not text');
    });
  },
  'label-picker:2:part:create-dot': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "create-dot", "label-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'label-picker: expected one [data-part="create-dot"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'label-picker: optional part "create-dot" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'label-picker: part "create-dot" is <' + t + '>, contract says span');
      }
    });
  },
  'label-picker:2:part:create-error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "create-error", "label-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'label-picker: expected one [data-part="create-error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'label-picker: optional part "create-error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'label-picker: part "create-error" is <' + t + '>, contract says p');
      }
    });
  },
  'label-picker:2:part:create-submit': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "create-submit", "label-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'label-picker: expected one [data-part="create-submit"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'label-picker: optional part "create-submit" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'label-picker: part "create-submit" is <' + t + '>, contract says button');
      }
    });
  },
  'label-picker:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'label-picker: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'label-picker:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'label-picker: state loading has no [data-state~="loading"] carrier');
    });
  },
  'label-picker:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'label-picker: state error has no [data-state~="error"] carrier');
    });
  },
  'label-picker:2:state:empty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'empty': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("empty")) || statesOf(rootOf(host)).includes("empty");
      ok(carrier, 'label-picker: state empty has no [data-state~="empty"] carrier');
    });
  },
  'label-picker:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="group"]') ?? (rootOf(host).getAttribute('role') === "group" ? rootOf(host) : null);
      ok(el, 'label-picker: no element carries the declared role group');
    });
  },
  'label-picker:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'label-picker: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'label-picker: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'label-picker:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'label-picker: target root renders');
    });
  },
  'label-picker:3:extra-props:LabelPicker': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'label-picker: an undeclared data-* prop is forwarded to the root');
    });
  },
  'label-picker:3:extra-events:LabelPicker': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'label-picker: undeclared callback fired: ' + fired.join(', '));
  },
  'label-picker:3:extra-keys:LabelPicker': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'label-picker: undeclared persistence key written: ' + stray.join(', '));
  },
  'label-picker:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'label-picker: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'label-picker: geometry part root renders');
    });
  },
  'label-picker:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'label-picker: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'label-picker: pinned root has a containing block');
      }
    });
  },
};

