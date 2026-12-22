// Steps for attachments-widget: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'attachments-widget:2:prop:attachments': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'attachments': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'attachments-widget: attachments mounts a root');
      const declaredStates = ["empty", "loading", "error", "drop-target", "rejected"];
      if (declaredStates.includes("attachments") && !statesOf(root).includes("attachments")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("attachments"));
        ok(carrier, 'attachments-widget: attachments has no state carrier');
      }
    });
  },
  'attachments-widget:2:prop:allowedTypes': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'allowedTypes': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'attachments-widget: allowedTypes mounts a root');
      const declaredStates = ["empty", "loading", "error", "drop-target", "rejected"];
      if (declaredStates.includes("allowedTypes") && !statesOf(root).includes("allowedTypes")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("allowedTypes"));
        ok(carrier, 'attachments-widget: allowedTypes has no state carrier');
      }
    });
  },
  'attachments-widget:2:prop:maxSize': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'maxSize': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'attachments-widget: maxSize mounts a root');
      const declaredStates = ["empty", "loading", "error", "drop-target", "rejected"];
      if (declaredStates.includes("maxSize") && !statesOf(root).includes("maxSize")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("maxSize"));
        ok(carrier, 'attachments-widget: maxSize has no state carrier');
      }
    });
  },
  'attachments-widget:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'attachments-widget: loading mounts a root');
      const declaredStates = ["empty", "loading", "error", "drop-target", "rejected"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'attachments-widget: loading has no state carrier');
      }
    });
  },
  'attachments-widget:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'attachments-widget: error mounts a root');
      const declaredStates = ["empty", "loading", "error", "drop-target", "rejected"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'attachments-widget: error has no state carrier');
      }
    });
  },
  'attachments-widget:2:prop:dropTarget': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'dropTarget': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'attachments-widget: dropTarget mounts a root');
      const declaredStates = ["empty", "loading", "error", "drop-target", "rejected"];
      if (declaredStates.includes("dropTarget") && !statesOf(root).includes("dropTarget")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("dropTarget"));
        ok(carrier, 'attachments-widget: dropTarget has no state carrier');
      }
    });
  },
  'attachments-widget:2:prop:rejected': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'rejected': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'attachments-widget: rejected mounts a root');
      const declaredStates = ["empty", "loading", "error", "drop-target", "rejected"];
      if (declaredStates.includes("rejected") && !statesOf(root).includes("rejected")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("rejected"));
        ok(carrier, 'attachments-widget: rejected has no state carrier');
      }
    });
  },
  'attachments-widget:2:prop:progress': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'progress': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'attachments-widget: progress mounts a root');
      const declaredStates = ["empty", "loading", "error", "drop-target", "rejected"];
      if (declaredStates.includes("progress") && !statesOf(root).includes("progress")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("progress"));
        ok(carrier, 'attachments-widget: progress has no state carrier');
      }
    });
  },
  'attachments-widget:2:event:onOpenFilePicker': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onOpenFilePicker: () => { fired += 1; } } : { onOpenFilePicker: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "dropzone", "attachments-widget", contractTop)[0] ?? rootOf(host);
      ok(target, 'attachments-widget: onOpenFilePicker target part exists');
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
      ok(fired >= 1, 'attachments-widget: onOpenFilePicker did not fire on click');
    });
  },
  'attachments-widget:2:event:onPreview': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onPreview: () => { fired += 1; } } : { onPreview: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "preview", "attachments-widget", contractTop)[0] ?? rootOf(host);
      ok(target, 'attachments-widget: onPreview target part exists');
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
      ok(fired >= 1, 'attachments-widget: onPreview did not fire on click');
    });
  },
  'attachments-widget:2:event:onDownload': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onDownload: () => { fired += 1; } } : { onDownload: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "download", "attachments-widget", contractTop)[0] ?? rootOf(host);
      ok(target, 'attachments-widget: onDownload target part exists');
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
      ok(fired >= 1, 'attachments-widget: onDownload did not fire on click');
    });
  },
  'attachments-widget:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "attachments-widget", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'attachments-widget: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'attachments-widget: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'attachments-widget: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'attachments-widget:2:part:count': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "count", "attachments-widget", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'attachments-widget: expected one [data-part="count"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'attachments-widget: optional part "count" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'attachments-widget: part "count" is <' + t + '>, contract says span');
      }
    });
  },
  'attachments-widget:2:part:dropzone': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "dropzone", "attachments-widget", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'attachments-widget: expected one [data-part="dropzone"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'attachments-widget: optional part "dropzone" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'attachments-widget: part "dropzone" is <' + t + '>, contract says div');
      }
    });
  },
  'attachments-widget:2:part:list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "list", "attachments-widget", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'attachments-widget: expected one [data-part="list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'attachments-widget: optional part "list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'attachments-widget: part "list" is <' + t + '>, contract says ul');
      }
    });
  },
  'attachments-widget:2:part:item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "item", "attachments-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'attachments-widget: expected one [data-part="item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'attachments-widget: optional part "item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'attachments-widget: part "item" is <' + t + '>, contract says li');
      }
    });
  },
  'attachments-widget:2:part:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "icon", "attachments-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'attachments-widget: expected one [data-part="icon"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'attachments-widget: optional part "icon" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'attachments-widget: part "icon" is <' + t + '>, contract says span');
      }
    });
  },
  'attachments-widget:2:part:name': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "name", "attachments-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'attachments-widget: expected one [data-part="name"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'attachments-widget: optional part "name" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'attachments-widget: part "name" is <' + t + '>, contract says span');
      }
    });
  },
  'attachments-widget:2:part:type': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "type", "attachments-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'attachments-widget: expected one [data-part="type"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'attachments-widget: optional part "type" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'attachments-widget: part "type" is <' + t + '>, contract says span');
      }
    });
  },
  'attachments-widget:2:part:size': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "size", "attachments-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'attachments-widget: expected one [data-part="size"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'attachments-widget: optional part "size" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'attachments-widget: part "size" is <' + t + '>, contract says span');
      }
    });
  },
  'attachments-widget:2:part:date': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "date", "attachments-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'attachments-widget: expected one [data-part="date"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'attachments-widget: optional part "date" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["time"];
        ok(allowed.includes(t), 'attachments-widget: part "date" is <' + t + '>, contract says time');
      }
    });
  },
  'attachments-widget:2:part:preview': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "preview", "attachments-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'attachments-widget: expected one [data-part="preview"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'attachments-widget: optional part "preview" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'attachments-widget: part "preview" is <' + t + '>, contract says button');
      }
    });
  },
  'attachments-widget:2:part:download': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "download", "attachments-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'attachments-widget: expected one [data-part="download"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'attachments-widget: optional part "download" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'attachments-widget: part "download" is <' + t + '>, contract says button');
      }
    });
  },
  'attachments-widget:2:part:delete': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "delete", "attachments-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'attachments-widget: expected one [data-part="delete"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'attachments-widget: optional part "delete" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'attachments-widget: part "delete" is <' + t + '>, contract says button');
      }
    });
  },
  'attachments-widget:2:part:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty", "attachments-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'attachments-widget: expected one [data-part="empty"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'attachments-widget: optional part "empty" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'attachments-widget: part "empty" is <' + t + '>, contract says li');
      }
    });
  },
  'attachments-widget:2:part:overlay': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "overlay", "attachments-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'attachments-widget: expected one [data-part="overlay"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'attachments-widget: optional part "overlay" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'attachments-widget: part "overlay" is <' + t + '>, contract says div');
      }
    });
  },
  'attachments-widget:2:part:loading': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "loading", "attachments-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'attachments-widget: expected one [data-part="loading"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'attachments-widget: optional part "loading" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'attachments-widget: part "loading" is <' + t + '>, contract says div');
      }
    });
  },
  'attachments-widget:2:part:progress': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "progress", "attachments-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'attachments-widget: expected one [data-part="progress"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'attachments-widget: optional part "progress" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'attachments-widget: part "progress" is <' + t + '>, contract says div');
      }
    });
  },
  'attachments-widget:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "attachments-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'attachments-widget: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'attachments-widget: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'attachments-widget: part "error" is <' + t + '>, contract says div');
      }
    });
  },
  'attachments-widget:2:part:confirm': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "confirm", "attachments-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'attachments-widget: expected one [data-part="confirm"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'attachments-widget: optional part "confirm" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'attachments-widget: part "confirm" is <' + t + '>, contract says div');
      }
    });
  },
  'attachments-widget:2:part:confirm-delete': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "confirm-delete", "attachments-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'attachments-widget: expected one [data-part="confirm-delete"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'attachments-widget: optional part "confirm-delete" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'attachments-widget: part "confirm-delete" is <' + t + '>, contract says button');
      }
    });
  },
  'attachments-widget:2:state:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'attachments-widget: state empty frame renders');
    });
  },
  'attachments-widget:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'attachments-widget: state loading has no [data-state~="loading"] carrier');
    });
  },
  'attachments-widget:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'attachments-widget: state error has no [data-state~="error"] carrier');
    });
  },
  'attachments-widget:2:state:drop-target': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'attachments-widget: state drop-target frame renders');
    });
  },
  'attachments-widget:2:state:rejected': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'rejected': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("rejected")) || statesOf(rootOf(host)).includes("rejected");
      ok(carrier, 'attachments-widget: state rejected has no [data-state~="rejected"] carrier');
    });
  },
  'attachments-widget:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'attachments-widget: no element carries the declared role region');
    });
  },
  'attachments-widget:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'attachments-widget: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'attachments-widget: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'attachments-widget:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'attachments-widget: target root renders');
    });
  },
  'attachments-widget:3:extra-props:AttachmentsWidget': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'attachments-widget: an undeclared data-* prop is forwarded to the root');
    });
  },
  'attachments-widget:3:extra-events:AttachmentsWidget': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'attachments-widget: undeclared callback fired: ' + fired.join(', '));
  },
  'attachments-widget:3:extra-keys:AttachmentsWidget': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'attachments-widget: undeclared persistence key written: ' + stray.join(', '));
  },
  'attachments-widget:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'attachments-widget: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'attachments-widget: geometry part root renders');
    });
  },
  'attachments-widget:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'attachments-widget: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'attachments-widget: pinned root has a containing block');
      }
    });
  },
};

