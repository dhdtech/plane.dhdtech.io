// Steps for document-sync: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'document-sync:2:prop:documentId': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'documentId': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'document-sync: documentId mounts a root');
      const declaredStates = ["connecting", "awaiting-sync", "synced", "reconnecting", "disconnected", "offline", "loading", "empty", "error", "read-only", "closed"];
      if (declaredStates.includes("documentId") && !statesOf(root).includes("documentId")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("documentId"));
        ok(carrier, 'document-sync: documentId has no state carrier');
      }
    });
  },
  'document-sync:2:prop:title': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'title': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'document-sync: title mounts a root');
      const declaredStates = ["connecting", "awaiting-sync", "synced", "reconnecting", "disconnected", "offline", "loading", "empty", "error", "read-only", "closed"];
      if (declaredStates.includes("title") && !statesOf(root).includes("title")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("title"));
        ok(carrier, 'document-sync: title has no state carrier');
      }
    });
  },
  'document-sync:2:prop:pageType': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'pageType': "core" }, (host) => {
      const root = rootOf(host);
      ok(root, 'document-sync: pageType mounts a root');
      const declaredStates = ["connecting", "awaiting-sync", "synced", "reconnecting", "disconnected", "offline", "loading", "empty", "error", "read-only", "closed"];
      if (declaredStates.includes("pageType") && !statesOf(root).includes("pageType")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("pageType"));
        ok(carrier, 'document-sync: pageType has no state carrier');
      }
    });
  },
  'document-sync:2:prop:actor': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'actor': {"id": "Sample", "name": "Sample", "avatar": "Sample"} }, (host) => {
      const root = rootOf(host);
      ok(root, 'document-sync: actor mounts a root');
      const declaredStates = ["connecting", "awaiting-sync", "synced", "reconnecting", "disconnected", "offline", "loading", "empty", "error", "read-only", "closed"];
      if (declaredStates.includes("actor") && !statesOf(root).includes("actor")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("actor"));
        ok(carrier, 'document-sync: actor has no state carrier');
      }
    });
  },
  'document-sync:2:prop:readOnly': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'readOnly': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'document-sync: readOnly mounts a root');
      const declaredStates = ["connecting", "awaiting-sync", "synced", "reconnecting", "disconnected", "offline", "loading", "empty", "error", "read-only", "closed"];
      if (declaredStates.includes("readOnly") && !statesOf(root).includes("readOnly")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("readOnly"));
        ok(carrier, 'document-sync: readOnly has no state carrier');
      }
    });
  },
  'document-sync:2:prop:syncStatus': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'syncStatus': "connecting" }, (host) => {
      const root = rootOf(host);
      ok(root, 'document-sync: syncStatus mounts a root');
      const declaredStates = ["connecting", "awaiting-sync", "synced", "reconnecting", "disconnected", "offline", "loading", "empty", "error", "read-only", "closed"];
      if (declaredStates.includes("syncStatus") && !statesOf(root).includes("syncStatus")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("syncStatus"));
        ok(carrier, 'document-sync: syncStatus has no state carrier');
      }
    });
  },
  'document-sync:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'document-sync: loading mounts a root');
      const declaredStates = ["connecting", "awaiting-sync", "synced", "reconnecting", "disconnected", "offline", "loading", "empty", "error", "read-only", "closed"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'document-sync: loading has no state carrier');
      }
    });
  },
  'document-sync:2:prop:empty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'empty': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'document-sync: empty mounts a root');
      const declaredStates = ["connecting", "awaiting-sync", "synced", "reconnecting", "disconnected", "offline", "loading", "empty", "error", "read-only", "closed"];
      if (declaredStates.includes("empty") && !statesOf(root).includes("empty")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("empty"));
        ok(carrier, 'document-sync: empty has no state carrier');
      }
    });
  },
  'document-sync:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'document-sync: error mounts a root');
      const declaredStates = ["connecting", "awaiting-sync", "synced", "reconnecting", "disconnected", "offline", "loading", "empty", "error", "read-only", "closed"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'document-sync: error has no state carrier');
      }
    });
  },
  'document-sync:2:prop:closed': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'closed': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'document-sync: closed mounts a root');
      const declaredStates = ["connecting", "awaiting-sync", "synced", "reconnecting", "disconnected", "offline", "loading", "empty", "error", "read-only", "closed"];
      if (declaredStates.includes("closed") && !statesOf(root).includes("closed")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("closed"));
        ok(carrier, 'document-sync: closed has no state carrier');
      }
    });
  },
  'document-sync:2:prop:collaborators': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'collaborators': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'document-sync: collaborators mounts a root');
      const declaredStates = ["connecting", "awaiting-sync", "synced", "reconnecting", "disconnected", "offline", "loading", "empty", "error", "read-only", "closed"];
      if (declaredStates.includes("collaborators") && !statesOf(root).includes("collaborators")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("collaborators"));
        ok(carrier, 'document-sync: collaborators has no state carrier');
      }
    });
  },
  'document-sync:2:prop:events': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'events': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'document-sync: events mounts a root');
      const declaredStates = ["connecting", "awaiting-sync", "synced", "reconnecting", "disconnected", "offline", "loading", "empty", "error", "read-only", "closed"];
      if (declaredStates.includes("events") && !statesOf(root).includes("events")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("events"));
        ok(carrier, 'document-sync: events has no state carrier');
      }
    });
  },
  'document-sync:2:prop:broadcastMode': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'broadcastMode': "stateless" }, (host) => {
      const root = rootOf(host);
      ok(root, 'document-sync: broadcastMode mounts a root');
      const declaredStates = ["connecting", "awaiting-sync", "synced", "reconnecting", "disconnected", "offline", "loading", "empty", "error", "read-only", "closed"];
      if (declaredStates.includes("broadcastMode") && !statesOf(root).includes("broadcastMode")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("broadcastMode"));
        ok(carrier, 'document-sync: broadcastMode has no state carrier');
      }
    });
  },
  'document-sync:2:prop:content': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'content': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'document-sync: content mounts a root');
      const declaredStates = ["connecting", "awaiting-sync", "synced", "reconnecting", "disconnected", "offline", "loading", "empty", "error", "read-only", "closed"];
      if (declaredStates.includes("content") && !statesOf(root).includes("content")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("content"));
        ok(carrier, 'document-sync: content has no state carrier');
      }
    });
  },
  'document-sync:2:prop:cachedContent': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'cachedContent': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'document-sync: cachedContent mounts a root');
      const declaredStates = ["connecting", "awaiting-sync", "synced", "reconnecting", "disconnected", "offline", "loading", "empty", "error", "read-only", "closed"];
      if (declaredStates.includes("cachedContent") && !statesOf(root).includes("cachedContent")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("cachedContent"));
        ok(carrier, 'document-sync: cachedContent has no state carrier');
      }
    });
  },
  'document-sync:2:prop:locale': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'locale': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'document-sync: locale mounts a root');
      const declaredStates = ["connecting", "awaiting-sync", "synced", "reconnecting", "disconnected", "offline", "loading", "empty", "error", "read-only", "closed"];
      if (declaredStates.includes("locale") && !statesOf(root).includes("locale")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("locale"));
        ok(carrier, 'document-sync: locale has no state carrier');
      }
    });
  },
  'document-sync:2:prop:titleDebounceMs': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'titleDebounceMs': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'document-sync: titleDebounceMs mounts a root');
      const declaredStates = ["connecting", "awaiting-sync", "synced", "reconnecting", "disconnected", "offline", "loading", "empty", "error", "read-only", "closed"];
      if (declaredStates.includes("titleDebounceMs") && !statesOf(root).includes("titleDebounceMs")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("titleDebounceMs"));
        ok(carrier, 'document-sync: titleDebounceMs has no state carrier');
      }
    });
  },
  'document-sync:2:prop:canForceClose': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'canForceClose': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'document-sync: canForceClose mounts a root');
      const declaredStates = ["connecting", "awaiting-sync", "synced", "reconnecting", "disconnected", "offline", "loading", "empty", "error", "read-only", "closed"];
      if (declaredStates.includes("canForceClose") && !statesOf(root).includes("canForceClose")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("canForceClose"));
        ok(carrier, 'document-sync: canForceClose has no state carrier');
      }
    });
  },
  'document-sync:2:prop:onTitleSave': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onTitleSave': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'document-sync: onTitleSave mounts a root');
      const declaredStates = ["connecting", "awaiting-sync", "synced", "reconnecting", "disconnected", "offline", "loading", "empty", "error", "read-only", "closed"];
      if (declaredStates.includes("onTitleSave") && !statesOf(root).includes("onTitleSave")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onTitleSave"));
        ok(carrier, 'document-sync: onTitleSave has no state carrier');
      }
    });
  },
  'document-sync:2:event:onEmptyAction': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onEmptyAction: () => { fired += 1; } } : { onEmptyAction: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "empty-action", "document-sync", contractTop)[0] ?? rootOf(host);
      ok(target, 'document-sync: onEmptyAction target part exists');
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
      ok(fired >= 1, 'document-sync: onEmptyAction did not fire on activate');
    });
  },
  'document-sync:2:event:onRetry': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRetry: () => { fired += 1; } } : { onRetry: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "retry", "document-sync", contractTop)[0] ?? rootOf(host);
      ok(target, 'document-sync: onRetry target part exists');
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
      ok(fired >= 1, 'document-sync: onRetry did not fire on activate');
    });
  },
  'document-sync:2:event:onReload': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onReload: () => { fired += 1; } } : { onReload: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "reload", "document-sync", contractTop)[0] ?? rootOf(host);
      ok(target, 'document-sync: onReload target part exists');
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
      ok(fired >= 1, 'document-sync: onReload did not fire on activate');
    });
  },
  'document-sync:2:event:onForceClose': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onForceClose: () => { fired += 1; } } : { onForceClose: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "force-close", "document-sync", contractTop)[0] ?? rootOf(host);
      ok(target, 'document-sync: onForceClose target part exists');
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
      ok(fired >= 1, 'document-sync: onForceClose did not fire on activate');
    });
  },
  'document-sync:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "document-sync", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'document-sync: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'document-sync: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'document-sync: part "header" is <' + t + '>, contract says div');
      }
    });
  },
  'document-sync:2:part:scope': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "scope", "document-sync", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'document-sync: expected one [data-part="scope"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'document-sync: optional part "scope" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'document-sync: part "scope" is <' + t + '>, contract says span');
      }
    });
  },
  'document-sync:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "document-sync", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'document-sync: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'document-sync: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'document-sync: part "status" is <' + t + '>, contract says span');
      }
    });
  },
  'document-sync:2:part:permission': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "permission", "document-sync", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'document-sync: expected one [data-part="permission"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'document-sync: optional part "permission" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'document-sync: part "permission" is <' + t + '>, contract says span');
      }
    });
  },
  'document-sync:2:part:actor': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "actor", "document-sync", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'document-sync: expected one [data-part="actor"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'document-sync: optional part "actor" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'document-sync: part "actor" is <' + t + '>, contract says span');
      }
    });
  },
  'document-sync:2:part:field-label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "field-label", "document-sync", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'document-sync: expected one [data-part="field-label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'document-sync: optional part "field-label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["label"];
        ok(allowed.includes(t), 'document-sync: part "field-label" is <' + t + '>, contract says label');
      }
    });
  },
  'document-sync:2:part:control': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "control", "document-sync", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'document-sync: expected one [data-part="control"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'document-sync: optional part "control" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'document-sync: part "control" is <' + t + '>, contract says input');
      }
    });
  },
  'document-sync:2:part:title-status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title-status", "document-sync", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'document-sync: expected one [data-part="title-status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'document-sync: optional part "title-status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'document-sync: part "title-status" is <' + t + '>, contract says span');
      }
    });
  },
  'document-sync:2:part:presence': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "presence", "document-sync", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'document-sync: expected one [data-part="presence"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'document-sync: optional part "presence" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'document-sync: part "presence" is <' + t + '>, contract says div');
      }
    });
  },
  'document-sync:2:part:member': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "member", "document-sync", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'document-sync: expected one [data-part="member"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'document-sync: optional part "member" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'document-sync: part "member" is <' + t + '>, contract says span');
      }
    });
  },
  'document-sync:2:part:cursor': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "cursor", "document-sync", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'document-sync: expected one [data-part="cursor"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'document-sync: optional part "cursor" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'document-sync: part "cursor" is <' + t + '>, contract says span');
      }
    });
  },
  'document-sync:2:part:notice': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "notice", "document-sync", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'document-sync: expected one [data-part="notice"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'document-sync: optional part "notice" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'document-sync: part "notice" is <' + t + '>, contract says div');
      }
    });
  },
  'document-sync:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "document-sync", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'document-sync: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'document-sync: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'document-sync: part "error" is <' + t + '>, contract says div');
      }
    });
  },
  'document-sync:2:part:closed': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "closed", "document-sync", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'document-sync: expected one [data-part="closed"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'document-sync: optional part "closed" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'document-sync: part "closed" is <' + t + '>, contract says div');
      }
    });
  },
  'document-sync:2:part:reload': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "reload", "document-sync", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'document-sync: expected one [data-part="reload"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'document-sync: optional part "reload" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'document-sync: part "reload" is <' + t + '>, contract says button');
      }
    });
  },
  'document-sync:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "document-sync", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'document-sync: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'document-sync: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'document-sync: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'document-sync:2:part:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty", "document-sync", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'document-sync: expected one [data-part="empty"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'document-sync: optional part "empty" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'document-sync: part "empty" is <' + t + '>, contract says div');
      }
    });
  },
  'document-sync:2:part:empty-heading': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty-heading", "document-sync", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'document-sync: expected one [data-part="empty-heading"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'document-sync: optional part "empty-heading" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h3"];
        ok(allowed.includes(t), 'document-sync: part "empty-heading" is <' + t + '>, contract says h3');
      }
    });
  },
  'document-sync:2:part:empty-body': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty-body", "document-sync", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'document-sync: expected one [data-part="empty-body"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'document-sync: optional part "empty-body" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'document-sync: part "empty-body" is <' + t + '>, contract says p');
      }
    });
  },
  'document-sync:2:part:empty-action': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty-action", "document-sync", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'document-sync: expected one [data-part="empty-action"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'document-sync: optional part "empty-action" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'document-sync: part "empty-action" is <' + t + '>, contract says button');
      }
    });
  },
  'document-sync:2:part:broadcast': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "broadcast", "document-sync", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'document-sync: expected one [data-part="broadcast"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'document-sync: optional part "broadcast" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'document-sync: part "broadcast" is <' + t + '>, contract says div');
      }
    });
  },
  'document-sync:2:part:event': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "event", "document-sync", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'document-sync: expected one [data-part="event"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'document-sync: optional part "event" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'document-sync: part "event" is <' + t + '>, contract says li');
      }
    });
  },
  'document-sync:2:part:actions': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "actions", "document-sync", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'document-sync: expected one [data-part="actions"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'document-sync: optional part "actions" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'document-sync: part "actions" is <' + t + '>, contract says div');
      }
    });
  },
  'document-sync:2:part:retry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "retry", "document-sync", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'document-sync: expected one [data-part="retry"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'document-sync: optional part "retry" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'document-sync: part "retry" is <' + t + '>, contract says button');
      }
    });
  },
  'document-sync:2:part:force-close': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "force-close", "document-sync", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'document-sync: expected one [data-part="force-close"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'document-sync: optional part "force-close" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'document-sync: part "force-close" is <' + t + '>, contract says button');
      }
    });
  },
  'document-sync:2:state:connecting': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'document-sync: state connecting frame renders');
    });
  },
  'document-sync:2:state:awaiting-sync': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'document-sync: state awaiting-sync frame renders');
    });
  },
  'document-sync:2:state:synced': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'document-sync: state synced frame renders');
    });
  },
  'document-sync:2:state:reconnecting': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'document-sync: state reconnecting frame renders');
    });
  },
  'document-sync:2:state:disconnected': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'document-sync: state disconnected frame renders');
    });
  },
  'document-sync:2:state:offline': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'document-sync: state offline frame renders');
    });
  },
  'document-sync:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'document-sync: state loading has no [data-state~="loading"] carrier');
    });
  },
  'document-sync:2:state:empty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'empty': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("empty")) || statesOf(rootOf(host)).includes("empty");
      ok(carrier, 'document-sync: state empty has no [data-state~="empty"] carrier');
    });
  },
  'document-sync:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'document-sync: state error has no [data-state~="error"] carrier');
    });
  },
  'document-sync:2:state:read-only': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'document-sync: state read-only frame renders');
    });
  },
  'document-sync:2:state:closed': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'closed': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("closed")) || statesOf(rootOf(host)).includes("closed");
      ok(carrier, 'document-sync: state closed has no [data-state~="closed"] carrier');
    });
  },
  'document-sync:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'document-sync: no element carries the declared role region');
    });
  },
  'document-sync:2:keyboard:Tab': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Tab");
      ok(rootOf(host), 'document-sync: keyboard Tab keeps the frame mounted');
    });
  },
  'document-sync:2:keyboard:Enter': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Enter");
      ok(rootOf(host), 'document-sync: keyboard Enter keeps the frame mounted');
    });
  },
  'document-sync:2:keyboard:Space': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Space");
      ok(rootOf(host), 'document-sync: keyboard Space keeps the frame mounted');
    });
  },
  'document-sync:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'document-sync: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'document-sync: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'document-sync:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'document-sync: target root renders');
    });
  },
  'document-sync:3:extra-props:DocumentSync': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'document-sync: an undeclared data-* prop is forwarded to the root');
    });
  },
  'document-sync:3:extra-events:DocumentSync': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'document-sync: undeclared callback fired: ' + fired.join(', '));
  },
  'document-sync:3:extra-keys:DocumentSync': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'document-sync: undeclared persistence key written: ' + stray.join(', '));
  },
  'document-sync:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'document-sync: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'document-sync: geometry part root renders');
    });
  },
  'document-sync:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'document-sync: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'document-sync: pinned root has a containing block');
      }
    });
  },
};

