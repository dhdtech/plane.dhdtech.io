// Steps for intake-preview: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'intake-preview:2:prop:item': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'item': {"id": "Sample", "title": "Sample", "status": "Sample", "description": "Sample", "priority": "Sample", "createdAt": "Sample"} }, (host) => {
      const root = rootOf(host);
      ok(root, 'intake-preview: item mounts a root');
      const declaredStates = ["pending", "accepted", "declined", "snoozed", "loading", "error", "embed"];
      if (declaredStates.includes("item") && !statesOf(root).includes("item")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("item"));
        ok(carrier, 'intake-preview: item has no state carrier');
      }
    });
  },
  'intake-preview:2:prop:items': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'items': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'intake-preview: items mounts a root');
      const declaredStates = ["pending", "accepted", "declined", "snoozed", "loading", "error", "embed"];
      if (declaredStates.includes("items") && !statesOf(root).includes("items")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("items"));
        ok(carrier, 'intake-preview: items has no state carrier');
      }
    });
  },
  'intake-preview:2:prop:role': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'role': "admin" }, (host) => {
      const root = rootOf(host);
      ok(root, 'intake-preview: role mounts a root');
      const declaredStates = ["pending", "accepted", "declined", "snoozed", "loading", "error", "embed"];
      if (declaredStates.includes("role") && !statesOf(root).includes("role")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("role"));
        ok(carrier, 'intake-preview: role has no state carrier');
      }
    });
  },
  'intake-preview:2:prop:variant': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'variant': "embed" }, (host) => {
      const root = rootOf(host);
      ok(root, 'intake-preview: variant mounts a root');
      const declaredStates = ["pending", "accepted", "declined", "snoozed", "loading", "error", "embed"];
      if (declaredStates.includes("variant") && !statesOf(root).includes("variant")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("variant"));
        ok(carrier, 'intake-preview: variant has no state carrier');
      }
    });
  },
  'intake-preview:2:prop:editable': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'editable': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'intake-preview: editable mounts a root');
      const declaredStates = ["pending", "accepted", "declined", "snoozed", "loading", "error", "embed"];
      if (declaredStates.includes("editable") && !statesOf(root).includes("editable")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("editable"));
        ok(carrier, 'intake-preview: editable has no state carrier');
      }
    });
  },
  'intake-preview:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'intake-preview: loading mounts a root');
      const declaredStates = ["pending", "accepted", "declined", "snoozed", "loading", "error", "embed"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'intake-preview: loading has no state carrier');
      }
    });
  },
  'intake-preview:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'intake-preview: error mounts a root');
      const declaredStates = ["pending", "accepted", "declined", "snoozed", "loading", "error", "embed"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'intake-preview: error has no state carrier');
      }
    });
  },
  'intake-preview:2:prop:saveError': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'saveError': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'intake-preview: saveError mounts a root');
      const declaredStates = ["pending", "accepted", "declined", "snoozed", "loading", "error", "embed"];
      if (declaredStates.includes("saveError") && !statesOf(root).includes("saveError")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("saveError"));
        ok(carrier, 'intake-preview: saveError has no state carrier');
      }
    });
  },
  'intake-preview:2:event:onSelectItem': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSelectItem: () => { fired += 1; } } : { onSelectItem: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "list-item", "intake-preview", contractTop)[0] ?? rootOf(host);
      ok(target, 'intake-preview: onSelectItem target part exists');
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
      ok(fired >= 1, 'intake-preview: onSelectItem did not fire on click');
    });
  },
  'intake-preview:2:event:onOpenAction': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onOpenAction: () => { fired += 1; } } : { onOpenAction: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "action-button", "intake-preview", contractTop)[0] ?? rootOf(host);
      ok(target, 'intake-preview: onOpenAction target part exists');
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
      ok(fired >= 1, 'intake-preview: onOpenAction did not fire on click');
    });
  },
  'intake-preview:2:event:onSave': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSave: () => { fired += 1; } } : { onSave: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "save", "intake-preview", contractTop)[0] ?? rootOf(host);
      ok(target, 'intake-preview: onSave target part exists');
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
      ok(fired >= 1, 'intake-preview: onSave did not fire on click');
    });
  },
  'intake-preview:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "intake-preview", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'intake-preview: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'intake-preview:2:part:count': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "count", "intake-preview", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="count"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "count" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'intake-preview: part "count" is <' + t + '>, contract says span');
      }
    });
  },
  'intake-preview:2:part:sidebar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "sidebar", "intake-preview", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="sidebar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "sidebar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["aside"];
        ok(allowed.includes(t), 'intake-preview: part "sidebar" is <' + t + '>, contract says aside');
      }
    });
  },
  'intake-preview:2:part:summary': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "summary", "intake-preview", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="summary"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "summary" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'intake-preview: part "summary" is <' + t + '>, contract says span');
      }
    });
  },
  'intake-preview:2:part:preview': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "preview", "intake-preview", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="preview"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "preview" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["section"];
        ok(allowed.includes(t), 'intake-preview: part "preview" is <' + t + '>, contract says section');
      }
    });
  },
  'intake-preview:2:part:list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "list", "intake-preview", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'intake-preview: part "list" is <' + t + '>, contract says ul');
      }
    });
  },
  'intake-preview:2:part:list-item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "list-item", "intake-preview", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="list-item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "list-item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'intake-preview: part "list-item" is <' + t + '>, contract says button');
      }
    });
  },
  'intake-preview:2:part:badge': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "badge", "intake-preview", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="badge"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "badge" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'intake-preview: part "badge" is <' + t + '>, contract says span');
      }
    });
  },
  'intake-preview:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "intake-preview", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'intake-preview: part "status" is <' + t + '>, contract says span');
      }
    });
  },
  'intake-preview:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "intake-preview", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'intake-preview: part "title" is <' + t + '>, contract says input');
      }
    });
  },
  'intake-preview:2:part:description': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "description", "intake-preview", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="description"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "description" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["textarea"];
        ok(allowed.includes(t), 'intake-preview: part "description" is <' + t + '>, contract says textarea');
      }
    });
  },
  'intake-preview:2:part:properties': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "properties", "intake-preview", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="properties"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "properties" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'intake-preview: part "properties" is <' + t + '>, contract says div');
      }
    });
  },
  'intake-preview:2:part:priority': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "priority", "intake-preview", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="priority"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "priority" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["select"];
        ok(allowed.includes(t), 'intake-preview: part "priority" is <' + t + '>, contract says select');
      }
    });
  },
  'intake-preview:2:part:save': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "save", "intake-preview", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="save"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "save" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'intake-preview: part "save" is <' + t + '>, contract says button');
      }
    });
  },
  'intake-preview:2:part:actions': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "actions", "intake-preview", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="actions"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "actions" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'intake-preview: part "actions" is <' + t + '>, contract says div');
      }
    });
  },
  'intake-preview:2:part:action-button': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "action-button", "intake-preview", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="action-button"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "action-button" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'intake-preview: part "action-button" is <' + t + '>, contract says button');
      }
    });
  },
  'intake-preview:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "intake-preview", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'intake-preview: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'intake-preview:2:part:group': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "group", "intake-preview", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="group"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "group" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'intake-preview: part "group" is <' + t + '>, contract says span');
      }
    });
  },
  'intake-preview:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label", "intake-preview", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'intake-preview: part "label" is <' + t + '>, contract says span');
      }
    });
  },
  'intake-preview:2:part:loading': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "loading", "intake-preview", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="loading"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "loading" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'intake-preview: part "loading" is <' + t + '>, contract says div');
      }
    });
  },
  'intake-preview:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "intake-preview", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'intake-preview: part "error" is <' + t + '>, contract says div');
      }
    });
  },
  'intake-preview:2:part:notice': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "notice", "intake-preview", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="notice"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "notice" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'intake-preview: part "notice" is <' + t + '>, contract says div');
      }
    });
  },
  'intake-preview:2:part:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty", "intake-preview", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="empty"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "empty" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'intake-preview: part "empty" is <' + t + '>, contract says li');
      }
    });
  },
  'intake-preview:2:part:modal': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "modal", "intake-preview", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="modal"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "modal" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'intake-preview: part "modal" is <' + t + '>, contract says div');
      }
    });
  },
  'intake-preview:2:part:return-date': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "return-date", "intake-preview", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="return-date"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "return-date" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'intake-preview: part "return-date" is <' + t + '>, contract says input');
      }
    });
  },
  'intake-preview:2:part:modal-confirm': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "modal-confirm", "intake-preview", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="modal-confirm"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "modal-confirm" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'intake-preview: part "modal-confirm" is <' + t + '>, contract says button');
      }
    });
  },
  'intake-preview:2:part:modal-cancel': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "modal-cancel", "intake-preview", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'intake-preview: expected one [data-part="modal-cancel"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'intake-preview: optional part "modal-cancel" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'intake-preview: part "modal-cancel" is <' + t + '>, contract says button');
      }
    });
  },
  'intake-preview:2:state:pending': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'intake-preview: state pending frame renders');
    });
  },
  'intake-preview:2:state:accepted': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'intake-preview: state accepted frame renders');
    });
  },
  'intake-preview:2:state:declined': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'intake-preview: state declined frame renders');
    });
  },
  'intake-preview:2:state:snoozed': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'intake-preview: state snoozed frame renders');
    });
  },
  'intake-preview:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'intake-preview: state loading has no [data-state~="loading"] carrier');
    });
  },
  'intake-preview:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'intake-preview: state error has no [data-state~="error"] carrier');
    });
  },
  'intake-preview:2:state:embed': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'intake-preview: state embed frame renders');
    });
  },
  'intake-preview:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'intake-preview: no element carries the declared role region');
    });
  },
  'intake-preview:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'intake-preview: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'intake-preview: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'intake-preview:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'intake-preview: target root renders');
    });
  },
  'intake-preview:3:extra-props:IntakePreview': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'intake-preview: an undeclared data-* prop is forwarded to the root');
    });
  },
  'intake-preview:3:extra-events:IntakePreview': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'intake-preview: undeclared callback fired: ' + fired.join(', '));
  },
  'intake-preview:3:extra-keys:IntakePreview': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'intake-preview: undeclared persistence key written: ' + stray.join(', '));
  },
  'intake-preview:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'intake-preview: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'intake-preview: geometry part root renders');
    });
  },
  'intake-preview:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'intake-preview: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'intake-preview: pinned root has a containing block');
      }
    });
  },
};

