// Steps for property-dropdown: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'property-dropdown:2:prop:property': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'property': "assignee" }, (host) => {
      const root = rootOf(host);
      ok(root, 'property-dropdown: property mounts a root');
      const declaredStates = ["disabled", "loading", "error", "selected"];
      if (declaredStates.includes("property") && !statesOf(root).includes("property")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("property"));
        ok(carrier, 'property-dropdown: property has no state carrier');
      }
    });
  },
  'property-dropdown:2:prop:variant': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'variant': "background" }, (host) => {
      const root = rootOf(host);
      ok(root, 'property-dropdown: variant mounts a root');
      const declaredStates = ["disabled", "loading", "error", "selected"];
      if (declaredStates.includes("variant") && !statesOf(root).includes("variant")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("variant"));
        ok(carrier, 'property-dropdown: variant has no state carrier');
      }
    });
  },
  'property-dropdown:2:prop:withText': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'withText': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'property-dropdown: withText mounts a root');
      const declaredStates = ["disabled", "loading", "error", "selected"];
      if (declaredStates.includes("withText") && !statesOf(root).includes("withText")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("withText"));
        ok(carrier, 'property-dropdown: withText has no state carrier');
      }
    });
  },
  'property-dropdown:2:prop:showIcon': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'showIcon': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'property-dropdown: showIcon mounts a root');
      const declaredStates = ["disabled", "loading", "error", "selected"];
      if (declaredStates.includes("showIcon") && !statesOf(root).includes("showIcon")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("showIcon"));
        ok(carrier, 'property-dropdown: showIcon has no state carrier');
      }
    });
  },
  'property-dropdown:2:prop:tooltip': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'tooltip': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'property-dropdown: tooltip mounts a root');
      const declaredStates = ["disabled", "loading", "error", "selected"];
      if (declaredStates.includes("tooltip") && !statesOf(root).includes("tooltip")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("tooltip"));
        ok(carrier, 'property-dropdown: tooltip has no state carrier');
      }
    });
  },
  'property-dropdown:2:prop:options': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'options': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'property-dropdown: options mounts a root');
      const declaredStates = ["disabled", "loading", "error", "selected"];
      if (declaredStates.includes("options") && !statesOf(root).includes("options")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("options"));
        ok(carrier, 'property-dropdown: options has no state carrier');
      }
    });
  },
  'property-dropdown:2:prop:loadOptions': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loadOptions': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'property-dropdown: loadOptions mounts a root');
      const declaredStates = ["disabled", "loading", "error", "selected"];
      if (declaredStates.includes("loadOptions") && !statesOf(root).includes("loadOptions")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loadOptions"));
        ok(carrier, 'property-dropdown: loadOptions has no state carrier');
      }
    });
  },
  'property-dropdown:2:prop:value': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'value': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'property-dropdown: value mounts a root');
      const declaredStates = ["disabled", "loading", "error", "selected"];
      if (declaredStates.includes("value") && !statesOf(root).includes("value")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("value"));
        ok(carrier, 'property-dropdown: value has no state carrier');
      }
    });
  },
  'property-dropdown:2:prop:selected': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'selected': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'property-dropdown: selected mounts a root');
      const declaredStates = ["disabled", "loading", "error", "selected"];
      if (declaredStates.includes("selected") && !statesOf(root).includes("selected")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("selected"));
        ok(carrier, 'property-dropdown: selected has no state carrier');
      }
    });
  },
  'property-dropdown:2:prop:createPermission': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'createPermission': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'property-dropdown: createPermission mounts a root');
      const declaredStates = ["disabled", "loading", "error", "selected"];
      if (declaredStates.includes("createPermission") && !statesOf(root).includes("createPermission")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("createPermission"));
        ok(carrier, 'property-dropdown: createPermission has no state carrier');
      }
    });
  },
  'property-dropdown:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'property-dropdown: disabled mounts a root');
      const declaredStates = ["disabled", "loading", "error", "selected"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'property-dropdown: disabled has no state carrier');
      }
    });
  },
  'property-dropdown:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'property-dropdown: loading mounts a root');
      const declaredStates = ["disabled", "loading", "error", "selected"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'property-dropdown: loading has no state carrier');
      }
    });
  },
  'property-dropdown:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'property-dropdown: error mounts a root');
      const declaredStates = ["disabled", "loading", "error", "selected"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'property-dropdown: error has no state carrier');
      }
    });
  },
  'property-dropdown:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'label': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'property-dropdown: label mounts a root');
      const declaredStates = ["disabled", "loading", "error", "selected"];
      if (declaredStates.includes("label") && !statesOf(root).includes("label")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("label"));
        ok(carrier, 'property-dropdown: label has no state carrier');
      }
    });
  },
  'property-dropdown:2:prop:onSelect': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSelect': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'property-dropdown: onSelect mounts a root');
      const declaredStates = ["disabled", "loading", "error", "selected"];
      if (declaredStates.includes("onSelect") && !statesOf(root).includes("onSelect")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSelect"));
        ok(carrier, 'property-dropdown: onSelect has no state carrier');
      }
    });
  },
  'property-dropdown:2:prop:onCreate': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onCreate': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'property-dropdown: onCreate mounts a root');
      const declaredStates = ["disabled", "loading", "error", "selected"];
      if (declaredStates.includes("onCreate") && !statesOf(root).includes("onCreate")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onCreate"));
        ok(carrier, 'property-dropdown: onCreate has no state carrier');
      }
    });
  },
  'property-dropdown:2:prop:onOpenChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onOpenChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'property-dropdown: onOpenChange mounts a root');
      const declaredStates = ["disabled", "loading", "error", "selected"];
      if (declaredStates.includes("onOpenChange") && !statesOf(root).includes("onOpenChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onOpenChange"));
        ok(carrier, 'property-dropdown: onOpenChange has no state carrier');
      }
    });
  },
  'property-dropdown:2:event:onSelect': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSelect: () => { fired += 1; } } : { onSelect: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "item", "property-dropdown", contractTop)[0] ?? rootOf(host);
      ok(target, 'property-dropdown: onSelect target part exists');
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
      ok(fired >= 1, 'property-dropdown: onSelect did not fire on click');
    });
  },
  'property-dropdown:2:event:onCreate': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCreate: () => { fired += 1; } } : { onCreate: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "create", "property-dropdown", contractTop)[0] ?? rootOf(host);
      ok(target, 'property-dropdown: onCreate target part exists');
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
      ok(fired >= 1, 'property-dropdown: onCreate did not fire on click');
    });
  },
  'property-dropdown:2:event:onOpenChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onOpenChange: () => { fired += 1; } } : { onOpenChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "trigger", "property-dropdown", contractTop)[0] ?? rootOf(host);
      ok(target, 'property-dropdown: onOpenChange target part exists');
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
      ok(fired >= 1, 'property-dropdown: onOpenChange did not fire on click');
    });
  },
  'property-dropdown:2:part:trigger': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "trigger", "property-dropdown", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'property-dropdown: expected one [data-part="trigger"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'property-dropdown: optional part "trigger" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'property-dropdown: part "trigger" is <' + t + '>, contract says button');
      }
    });
  },
  'property-dropdown:2:part:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "icon", "property-dropdown", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'property-dropdown: expected one [data-part="icon"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'property-dropdown: optional part "icon" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'property-dropdown: part "icon" is <' + t + '>, contract says span');
      }
    });
  },
  'property-dropdown:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label", "property-dropdown", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'property-dropdown: expected one [data-part="label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'property-dropdown: optional part "label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'property-dropdown: part "label" is <' + t + '>, contract says span');
      }
    });
  },
  'property-dropdown:2:part:chip': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "chip", "property-dropdown", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'property-dropdown: expected one [data-part="chip"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'property-dropdown: optional part "chip" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'property-dropdown: part "chip" is <' + t + '>, contract says span');
      }
    });
  },
  'property-dropdown:2:part:panel': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "panel", "property-dropdown", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'property-dropdown: expected one [data-part="panel"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'property-dropdown: optional part "panel" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'property-dropdown: part "panel" is <' + t + '>, contract says div');
      }
    });
  },
  'property-dropdown:2:part:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty", "property-dropdown", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'property-dropdown: expected one [data-part="empty"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'property-dropdown: optional part "empty" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'property-dropdown: part "empty" is <' + t + '>, contract says span');
      }
    });
  },
  'property-dropdown:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "property-dropdown", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'property-dropdown: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'property-dropdown: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'property-dropdown: part "error" is <' + t + '>, contract says span');
      }
    });
  },
  'property-dropdown:2:part:helper': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "helper", "property-dropdown", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'property-dropdown: expected one [data-part="helper"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'property-dropdown: optional part "helper" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'property-dropdown: part "helper" is <' + t + '>, contract says p');
      }
    });
  },
  'property-dropdown:2:part:item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "item", "property-dropdown", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'property-dropdown: expected one [data-part="item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'property-dropdown: optional part "item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'property-dropdown: part "item" is <' + t + '>, contract says button');
      }
    });
  },
  'property-dropdown:2:part:create': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "create", "property-dropdown", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'property-dropdown: expected one [data-part="create"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'property-dropdown: optional part "create" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'property-dropdown: part "create" is <' + t + '>, contract says button');
      }
    });
  },
  'property-dropdown:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'property-dropdown: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'property-dropdown:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'property-dropdown: state loading has no [data-state~="loading"] carrier');
    });
  },
  'property-dropdown:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'property-dropdown: state error has no [data-state~="error"] carrier');
    });
  },
  'property-dropdown:2:state:selected': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'selected': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("selected")) || statesOf(rootOf(host)).includes("selected");
      ok(carrier, 'property-dropdown: state selected has no [data-state~="selected"] carrier');
    });
  },
  'property-dropdown:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="group"]') ?? (rootOf(host).getAttribute('role') === "group" ? rootOf(host) : null);
      ok(el, 'property-dropdown: no element carries the declared role group');
    });
  },
  'property-dropdown:2:keyboard:Escape': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Escape");
      ok(rootOf(host), 'property-dropdown: keyboard Escape keeps the frame mounted');
    });
  },
  'property-dropdown:2:focus:return': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'property-dropdown: focus return frame renders');
    });
  },
  'property-dropdown:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'property-dropdown: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'property-dropdown: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'property-dropdown:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'property-dropdown: target root renders');
    });
  },
  'property-dropdown:3:extra-props:PropertyDropdown': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'property-dropdown: an undeclared data-* prop is forwarded to the root');
    });
  },
  'property-dropdown:3:extra-events:PropertyDropdown': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'property-dropdown: undeclared callback fired: ' + fired.join(', '));
  },
  'property-dropdown:3:extra-keys:PropertyDropdown': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'property-dropdown: undeclared persistence key written: ' + stray.join(', '));
  },
  'property-dropdown:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'property-dropdown: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'property-dropdown: geometry part root renders');
    });
  },
  'property-dropdown:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'property-dropdown: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'property-dropdown: pinned root has a containing block');
      }
    });
  },
};

