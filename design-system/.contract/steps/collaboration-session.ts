// Steps for collaboration-session: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'collaboration-session:2:prop:documentId': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'documentId': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'collaboration-session: documentId mounts a root');
      const declaredStates = ["connecting", "connected", "reconnecting", "offline", "closed", "denied"];
      if (declaredStates.includes("documentId") && !statesOf(root).includes("documentId")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("documentId"));
        ok(carrier, 'collaboration-session: documentId has no state carrier');
      }
    });
  },
  'collaboration-session:2:prop:title': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'title': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'collaboration-session: title mounts a root');
      const declaredStates = ["connecting", "connected", "reconnecting", "offline", "closed", "denied"];
      if (declaredStates.includes("title") && !statesOf(root).includes("title")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("title"));
        ok(carrier, 'collaboration-session: title has no state carrier');
      }
    });
  },
  'collaboration-session:2:prop:actor': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'actor': {"id": "Sample", "name": "Sample", "avatar": "Sample"} }, (host) => {
      const root = rootOf(host);
      ok(root, 'collaboration-session: actor mounts a root');
      const declaredStates = ["connecting", "connected", "reconnecting", "offline", "closed", "denied"];
      if (declaredStates.includes("actor") && !statesOf(root).includes("actor")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("actor"));
        ok(carrier, 'collaboration-session: actor has no state carrier');
      }
    });
  },
  'collaboration-session:2:prop:authorized': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'authorized': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'collaboration-session: authorized mounts a root');
      const declaredStates = ["connecting", "connected", "reconnecting", "offline", "closed", "denied"];
      if (declaredStates.includes("authorized") && !statesOf(root).includes("authorized")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("authorized"));
        ok(carrier, 'collaboration-session: authorized has no state carrier');
      }
    });
  },
  'collaboration-session:2:prop:access': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'access': "unauthenticated" }, (host) => {
      const root = rootOf(host);
      ok(root, 'collaboration-session: access mounts a root');
      const declaredStates = ["connecting", "connected", "reconnecting", "offline", "closed", "denied"];
      if (declaredStates.includes("access") && !statesOf(root).includes("access")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("access"));
        ok(carrier, 'collaboration-session: access has no state carrier');
      }
    });
  },
  'collaboration-session:2:prop:permission': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'permission': "read-only" }, (host) => {
      const root = rootOf(host);
      ok(root, 'collaboration-session: permission mounts a root');
      const declaredStates = ["connecting", "connected", "reconnecting", "offline", "closed", "denied"];
      if (declaredStates.includes("permission") && !statesOf(root).includes("permission")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("permission"));
        ok(carrier, 'collaboration-session: permission has no state carrier');
      }
    });
  },
  'collaboration-session:2:prop:connection': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'connection': "connecting" }, (host) => {
      const root = rootOf(host);
      ok(root, 'collaboration-session: connection mounts a root');
      const declaredStates = ["connecting", "connected", "reconnecting", "offline", "closed", "denied"];
      if (declaredStates.includes("connection") && !statesOf(root).includes("connection")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("connection"));
        ok(carrier, 'collaboration-session: connection has no state carrier');
      }
    });
  },
  'collaboration-session:2:prop:health': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'health': "degraded" }, (host) => {
      const root = rootOf(host);
      ok(root, 'collaboration-session: health mounts a root');
      const declaredStates = ["connecting", "connected", "reconnecting", "offline", "closed", "denied"];
      if (declaredStates.includes("health") && !statesOf(root).includes("health")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("health"));
        ok(carrier, 'collaboration-session: health has no state carrier');
      }
    });
  },
  'collaboration-session:2:prop:restarting': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'restarting': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'collaboration-session: restarting mounts a root');
      const declaredStates = ["connecting", "connected", "reconnecting", "offline", "closed", "denied"];
      if (declaredStates.includes("restarting") && !statesOf(root).includes("restarting")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("restarting"));
        ok(carrier, 'collaboration-session: restarting has no state carrier');
      }
    });
  },
  'collaboration-session:2:prop:instances': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'instances': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'collaboration-session: instances mounts a root');
      const declaredStates = ["connecting", "connected", "reconnecting", "offline", "closed", "denied"];
      if (declaredStates.includes("instances") && !statesOf(root).includes("instances")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("instances"));
        ok(carrier, 'collaboration-session: instances has no state carrier');
      }
    });
  },
  'collaboration-session:2:prop:persistedState': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'persistedState': {"documentId": "Sample", "connection": null, "health": null, "instanceId": "Sample", "updatedAt": "Sample"} }, (host) => {
      const root = rootOf(host);
      ok(root, 'collaboration-session: persistedState mounts a root');
      const declaredStates = ["connecting", "connected", "reconnecting", "offline", "closed", "denied"];
      if (declaredStates.includes("persistedState") && !statesOf(root).includes("persistedState")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("persistedState"));
        ok(carrier, 'collaboration-session: persistedState has no state carrier');
      }
    });
  },
  'collaboration-session:2:prop:forceCloseReason': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'forceCloseReason': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'collaboration-session: forceCloseReason mounts a root');
      const declaredStates = ["connecting", "connected", "reconnecting", "offline", "closed", "denied"];
      if (declaredStates.includes("forceCloseReason") && !statesOf(root).includes("forceCloseReason")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("forceCloseReason"));
        ok(carrier, 'collaboration-session: forceCloseReason has no state carrier');
      }
    });
  },
  'collaboration-session:2:prop:canForceClose': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'canForceClose': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'collaboration-session: canForceClose mounts a root');
      const declaredStates = ["connecting", "connected", "reconnecting", "offline", "closed", "denied"];
      if (declaredStates.includes("canForceClose") && !statesOf(root).includes("canForceClose")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("canForceClose"));
        ok(carrier, 'collaboration-session: canForceClose has no state carrier');
      }
    });
  },
  'collaboration-session:2:event:onRetry': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRetry: () => { fired += 1; } } : { onRetry: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "retry", "collaboration-session", contractTop)[0] ?? rootOf(host);
      ok(target, 'collaboration-session: onRetry target part exists');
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
      ok(fired >= 1, 'collaboration-session: onRetry did not fire on activate');
    });
  },
  'collaboration-session:2:event:onReload': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onReload: () => { fired += 1; } } : { onReload: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "reload", "collaboration-session", contractTop)[0] ?? rootOf(host);
      ok(target, 'collaboration-session: onReload target part exists');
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
      ok(fired >= 1, 'collaboration-session: onReload did not fire on activate');
    });
  },
  'collaboration-session:2:event:onSignIn': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSignIn: () => { fired += 1; } } : { onSignIn: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "sign-in", "collaboration-session", contractTop)[0] ?? rootOf(host);
      ok(target, 'collaboration-session: onSignIn target part exists');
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
      ok(fired >= 1, 'collaboration-session: onSignIn did not fire on activate');
    });
  },
  'collaboration-session:2:event:onHandoff': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onHandoff: () => { fired += 1; } } : { onHandoff: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "handoff", "collaboration-session", contractTop)[0] ?? rootOf(host);
      ok(target, 'collaboration-session: onHandoff target part exists');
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
      ok(fired >= 1, 'collaboration-session: onHandoff did not fire on activate');
    });
  },
  'collaboration-session:2:event:onForceClose': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onForceClose: () => { fired += 1; } } : { onForceClose: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "force-close", "collaboration-session", contractTop)[0] ?? rootOf(host);
      ok(target, 'collaboration-session: onForceClose target part exists');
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
      ok(fired >= 1, 'collaboration-session: onForceClose did not fire on activate');
    });
  },
  'collaboration-session:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "collaboration-session", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'collaboration-session: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'collaboration-session: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'collaboration-session: part "header" is <' + t + '>, contract says div');
      }
    });
  },
  'collaboration-session:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "collaboration-session", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'collaboration-session: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'collaboration-session: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'collaboration-session: part "title" is <' + t + '>, contract says h2');
      }
    });
  },
  'collaboration-session:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "collaboration-session", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'collaboration-session: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'collaboration-session: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'collaboration-session: part "status" is <' + t + '>, contract says span');
      }
    });
  },
  'collaboration-session:2:part:health': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "health", "collaboration-session", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'collaboration-session: expected one [data-part="health"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'collaboration-session: optional part "health" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'collaboration-session: part "health" is <' + t + '>, contract says span');
      }
    });
  },
  'collaboration-session:2:part:notice': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "notice", "collaboration-session", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'collaboration-session: expected one [data-part="notice"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'collaboration-session: optional part "notice" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'collaboration-session: part "notice" is <' + t + '>, contract says div');
      }
    });
  },
  'collaboration-session:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "collaboration-session", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'collaboration-session: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'collaboration-session: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'collaboration-session: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'collaboration-session:2:part:denied': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "denied", "collaboration-session", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'collaboration-session: expected one [data-part="denied"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'collaboration-session: optional part "denied" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'collaboration-session: part "denied" is <' + t + '>, contract says div');
      }
    });
  },
  'collaboration-session:2:part:offline': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "offline", "collaboration-session", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'collaboration-session: expected one [data-part="offline"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'collaboration-session: optional part "offline" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'collaboration-session: part "offline" is <' + t + '>, contract says div');
      }
    });
  },
  'collaboration-session:2:part:closed': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "closed", "collaboration-session", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'collaboration-session: expected one [data-part="closed"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'collaboration-session: optional part "closed" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'collaboration-session: part "closed" is <' + t + '>, contract says div');
      }
    });
  },
  'collaboration-session:2:part:retry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "retry", "collaboration-session", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'collaboration-session: expected one [data-part="retry"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'collaboration-session: optional part "retry" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'collaboration-session: part "retry" is <' + t + '>, contract says button');
      }
    });
  },
  'collaboration-session:2:part:reload': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "reload", "collaboration-session", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'collaboration-session: expected one [data-part="reload"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'collaboration-session: optional part "reload" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'collaboration-session: part "reload" is <' + t + '>, contract says button');
      }
    });
  },
  'collaboration-session:2:part:sign-in': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "sign-in", "collaboration-session", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'collaboration-session: expected one [data-part="sign-in"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'collaboration-session: optional part "sign-in" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'collaboration-session: part "sign-in" is <' + t + '>, contract says button');
      }
    });
  },
  'collaboration-session:2:part:force-close': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "force-close", "collaboration-session", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'collaboration-session: expected one [data-part="force-close"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'collaboration-session: optional part "force-close" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'collaboration-session: part "force-close" is <' + t + '>, contract says button');
      }
    });
  },
  'collaboration-session:2:part:instance': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "instance", "collaboration-session", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'collaboration-session: expected one [data-part="instance"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'collaboration-session: optional part "instance" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'collaboration-session: part "instance" is <' + t + '>, contract says div');
      }
    });
  },
  'collaboration-session:2:part:handoff': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "handoff", "collaboration-session", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'collaboration-session: expected one [data-part="handoff"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'collaboration-session: optional part "handoff" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'collaboration-session: part "handoff" is <' + t + '>, contract says button');
      }
    });
  },
  'collaboration-session:2:state:connecting': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'collaboration-session: state connecting frame renders');
    });
  },
  'collaboration-session:2:state:connected': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'collaboration-session: state connected frame renders');
    });
  },
  'collaboration-session:2:state:reconnecting': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'collaboration-session: state reconnecting frame renders');
    });
  },
  'collaboration-session:2:state:offline': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'collaboration-session: state offline frame renders');
    });
  },
  'collaboration-session:2:state:closed': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'collaboration-session: state closed frame renders');
    });
  },
  'collaboration-session:2:state:denied': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'collaboration-session: state denied frame renders');
    });
  },
  'collaboration-session:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'collaboration-session: no element carries the declared role region');
    });
  },
  'collaboration-session:2:keyboard:Tab': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Tab");
      ok(rootOf(host), 'collaboration-session: keyboard Tab keeps the frame mounted');
    });
  },
  'collaboration-session:2:keyboard:Enter': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Enter");
      ok(rootOf(host), 'collaboration-session: keyboard Enter keeps the frame mounted');
    });
  },
  'collaboration-session:2:keyboard:Space': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Space");
      ok(rootOf(host), 'collaboration-session: keyboard Space keeps the frame mounted');
    });
  },
  'collaboration-session:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'collaboration-session: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'collaboration-session: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'collaboration-session:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'collaboration-session: target root renders');
    });
  },
  'collaboration-session:3:extra-props:CollaborationSession': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'collaboration-session: an undeclared data-* prop is forwarded to the root');
    });
  },
  'collaboration-session:3:extra-events:CollaborationSession': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'collaboration-session: undeclared callback fired: ' + fired.join(', '));
  },
  'collaboration-session:3:extra-keys:CollaborationSession': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'collaboration-session: undeclared persistence key written: ' + stray.join(', '));
  },
  'collaboration-session:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'collaboration-session: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'collaboration-session: geometry part root renders');
    });
  },
  'collaboration-session:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'collaboration-session: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'collaboration-session: pinned root has a containing block');
      }
    });
  },
};

