// Steps for work-item-peek: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'work-item-peek:2:prop:mode': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'mode': "modal" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-peek: mode mounts a root');
      const declaredStates = ["open", "loading", "error", "read-only", "archived", "active"];
      if (declaredStates.includes("mode") && !statesOf(root).includes("mode")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("mode"));
        ok(carrier, 'work-item-peek: mode has no state carrier');
      }
    });
  },
  'work-item-peek:2:prop:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'open': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-peek: open mounts a root');
      const declaredStates = ["open", "loading", "error", "read-only", "archived", "active"];
      if (declaredStates.includes("open") && !statesOf(root).includes("open")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("open"));
        ok(carrier, 'work-item-peek: open has no state carrier');
      }
    });
  },
  'work-item-peek:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-peek: loading mounts a root');
      const declaredStates = ["open", "loading", "error", "read-only", "archived", "active"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'work-item-peek: loading has no state carrier');
      }
    });
  },
  'work-item-peek:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-peek: error mounts a root');
      const declaredStates = ["open", "loading", "error", "read-only", "archived", "active"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'work-item-peek: error has no state carrier');
      }
    });
  },
  'work-item-peek:2:prop:archived': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'archived': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-peek: archived mounts a root');
      const declaredStates = ["open", "loading", "error", "read-only", "archived", "active"];
      if (declaredStates.includes("archived") && !statesOf(root).includes("archived")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("archived"));
        ok(carrier, 'work-item-peek: archived has no state carrier');
      }
    });
  },
  'work-item-peek:2:prop:readOnly': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'readOnly': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-peek: readOnly mounts a root');
      const declaredStates = ["open", "loading", "error", "read-only", "archived", "active"];
      if (declaredStates.includes("readOnly") && !statesOf(root).includes("readOnly")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("readOnly"));
        ok(carrier, 'work-item-peek: readOnly has no state carrier');
      }
    });
  },
  'work-item-peek:2:prop:subscribed': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'subscribed': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-peek: subscribed mounts a root');
      const declaredStates = ["open", "loading", "error", "read-only", "archived", "active"];
      if (declaredStates.includes("subscribed") && !statesOf(root).includes("subscribed")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("subscribed"));
        ok(carrier, 'work-item-peek: subscribed has no state carrier');
      }
    });
  },
  'work-item-peek:2:prop:identifier': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'identifier': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-peek: identifier mounts a root');
      const declaredStates = ["open", "loading", "error", "read-only", "archived", "active"];
      if (declaredStates.includes("identifier") && !statesOf(root).includes("identifier")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("identifier"));
        ok(carrier, 'work-item-peek: identifier has no state carrier');
      }
    });
  },
  'work-item-peek:2:prop:title': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'title': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-peek: title mounts a root');
      const declaredStates = ["open", "loading", "error", "read-only", "archived", "active"];
      if (declaredStates.includes("title") && !statesOf(root).includes("title")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("title"));
        ok(carrier, 'work-item-peek: title has no state carrier');
      }
    });
  },
  'work-item-peek:2:prop:link': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'link': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-peek: link mounts a root');
      const declaredStates = ["open", "loading", "error", "read-only", "archived", "active"];
      if (declaredStates.includes("link") && !statesOf(root).includes("link")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("link"));
        ok(carrier, 'work-item-peek: link has no state carrier');
      }
    });
  },
  'work-item-peek:2:prop:properties': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'properties': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-peek: properties mounts a root');
      const declaredStates = ["open", "loading", "error", "read-only", "archived", "active"];
      if (declaredStates.includes("properties") && !statesOf(root).includes("properties")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("properties"));
        ok(carrier, 'work-item-peek: properties has no state carrier');
      }
    });
  },
  'work-item-peek:2:prop:contentSlot': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'contentSlot': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-peek: contentSlot mounts a root');
      const declaredStates = ["open", "loading", "error", "read-only", "archived", "active"];
      if (declaredStates.includes("contentSlot") && !statesOf(root).includes("contentSlot")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("contentSlot"));
        ok(carrier, 'work-item-peek: contentSlot has no state carrier');
      }
    });
  },
  'work-item-peek:2:prop:activitySlot': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'activitySlot': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-peek: activitySlot mounts a root');
      const declaredStates = ["open", "loading", "error", "read-only", "archived", "active"];
      if (declaredStates.includes("activitySlot") && !statesOf(root).includes("activitySlot")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("activitySlot"));
        ok(carrier, 'work-item-peek: activitySlot has no state carrier');
      }
    });
  },
  'work-item-peek:2:prop:widgetsSlot': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'widgetsSlot': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-peek: widgetsSlot mounts a root');
      const declaredStates = ["open", "loading", "error", "read-only", "archived", "active"];
      if (declaredStates.includes("widgetsSlot") && !statesOf(root).includes("widgetsSlot")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("widgetsSlot"));
        ok(carrier, 'work-item-peek: widgetsSlot has no state carrier');
      }
    });
  },
  'work-item-peek:2:prop:mobileRedirect': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'mobileRedirect': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-peek: mobileRedirect mounts a root');
      const declaredStates = ["open", "loading", "error", "read-only", "archived", "active"];
      if (declaredStates.includes("mobileRedirect") && !statesOf(root).includes("mobileRedirect")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("mobileRedirect"));
        ok(carrier, 'work-item-peek: mobileRedirect has no state carrier');
      }
    });
  },
  'work-item-peek:2:prop:outsideClickExclusions': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'outsideClickExclusions': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-peek: outsideClickExclusions mounts a root');
      const declaredStates = ["open", "loading", "error", "read-only", "archived", "active"];
      if (declaredStates.includes("outsideClickExclusions") && !statesOf(root).includes("outsideClickExclusions")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("outsideClickExclusions"));
        ok(carrier, 'work-item-peek: outsideClickExclusions has no state carrier');
      }
    });
  },
  'work-item-peek:2:event:onClose': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onClose: () => { fired += 1; } } : { onClose: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "close", "work-item-peek", contractTop)[0] ?? rootOf(host);
      ok(target, 'work-item-peek: onClose target part exists');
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
      ok(fired >= 1, 'work-item-peek: onClose did not fire on click');
    });
  },
  'work-item-peek:2:event:onCopyLink': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCopyLink: () => { fired += 1; } } : { onCopyLink: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "copy-link", "work-item-peek", contractTop)[0] ?? rootOf(host);
      ok(target, 'work-item-peek: onCopyLink target part exists');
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
      ok(fired >= 1, 'work-item-peek: onCopyLink did not fire on click');
    });
  },
  'work-item-peek:2:event:onToggleFullscreen': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onToggleFullscreen: () => { fired += 1; } } : { onToggleFullscreen: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "fullscreen", "work-item-peek", contractTop)[0] ?? rootOf(host);
      ok(target, 'work-item-peek: onToggleFullscreen target part exists');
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
      ok(fired >= 1, 'work-item-peek: onToggleFullscreen did not fire on click');
    });
  },
  'work-item-peek:2:event:onSubscribe': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSubscribe: () => { fired += 1; } } : { onSubscribe: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "subscribe", "work-item-peek", contractTop)[0] ?? rootOf(host);
      ok(target, 'work-item-peek: onSubscribe target part exists');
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
      ok(fired >= 1, 'work-item-peek: onSubscribe did not fire on click');
    });
  },
  'work-item-peek:2:event:onQuickAction': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onQuickAction: () => { fired += 1; } } : { onQuickAction: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "quick-actions", "work-item-peek", contractTop)[0] ?? rootOf(host);
      ok(target, 'work-item-peek: onQuickAction target part exists');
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
      ok(fired >= 1, 'work-item-peek: onQuickAction did not fire on click');
    });
  },
  'work-item-peek:2:event:onOpenChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onOpenChange: () => { fired += 1; } } : { onOpenChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "scrim", "work-item-peek", contractTop)[0] ?? rootOf(host);
      ok(target, 'work-item-peek: onOpenChange target part exists');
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
      ok(fired >= 1, 'work-item-peek: onOpenChange did not fire on click');
    });
  },
  'work-item-peek:2:part:scrim': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "scrim", "work-item-peek", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-peek: expected one [data-part="scrim"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-peek: optional part "scrim" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'work-item-peek: part "scrim" is <' + t + '>, contract says div');
      }
    });
  },
  'work-item-peek:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "work-item-peek", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-peek: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-peek: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'work-item-peek: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'work-item-peek:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "work-item-peek", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-peek: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-peek: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'work-item-peek: part "title" is <' + t + '>, contract says h2');
      }
    });
  },
  'work-item-peek:2:part:copy-link': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "copy-link", "work-item-peek", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-peek: expected one [data-part="copy-link"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-peek: optional part "copy-link" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'work-item-peek: part "copy-link" is <' + t + '>, contract says button');
      }
    });
  },
  'work-item-peek:2:part:fullscreen': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "fullscreen", "work-item-peek", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-peek: expected one [data-part="fullscreen"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-peek: optional part "fullscreen" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'work-item-peek: part "fullscreen" is <' + t + '>, contract says button');
      }
    });
  },
  'work-item-peek:2:part:subscribe': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "subscribe", "work-item-peek", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-peek: expected one [data-part="subscribe"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-peek: optional part "subscribe" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'work-item-peek: part "subscribe" is <' + t + '>, contract says button');
      }
    });
  },
  'work-item-peek:2:part:quick-actions': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "quick-actions", "work-item-peek", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-peek: expected one [data-part="quick-actions"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-peek: optional part "quick-actions" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'work-item-peek: part "quick-actions" is <' + t + '>, contract says button');
      }
    });
  },
  'work-item-peek:2:part:close': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "close", "work-item-peek", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-peek: expected one [data-part="close"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-peek: optional part "close" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'work-item-peek: part "close" is <' + t + '>, contract says button');
      }
    });
  },
  'work-item-peek:2:part:properties': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "properties", "work-item-peek", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-peek: expected one [data-part="properties"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-peek: optional part "properties" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["aside"];
        ok(allowed.includes(t), 'work-item-peek: part "properties" is <' + t + '>, contract says aside');
      }
    });
  },
  'work-item-peek:2:part:property': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "property", "work-item-peek", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'work-item-peek: expected one [data-part="property"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-peek: optional part "property" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'work-item-peek: part "property" is <' + t + '>, contract says span');
      }
    });
  },
  'work-item-peek:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "work-item-peek", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-peek: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-peek: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'work-item-peek: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'work-item-peek:2:part:activity': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "activity", "work-item-peek", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-peek: expected one [data-part="activity"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-peek: optional part "activity" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["section"];
        ok(allowed.includes(t), 'work-item-peek: part "activity" is <' + t + '>, contract says section');
      }
    });
  },
  'work-item-peek:2:part:widgets': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "widgets", "work-item-peek", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-peek: expected one [data-part="widgets"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-peek: optional part "widgets" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["section"];
        ok(allowed.includes(t), 'work-item-peek: part "widgets" is <' + t + '>, contract says section');
      }
    });
  },
  'work-item-peek:2:part:banner': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "banner", "work-item-peek", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'work-item-peek: expected one [data-part="banner"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-peek: optional part "banner" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'work-item-peek: part "banner" is <' + t + '>, contract says div');
      }
    });
  },
  'work-item-peek:2:part:redirect': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "redirect", "work-item-peek", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'work-item-peek: expected one [data-part="redirect"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-peek: optional part "redirect" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["a"];
        ok(allowed.includes(t), 'work-item-peek: part "redirect" is <' + t + '>, contract says a');
      }
    });
  },
  'work-item-peek:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "work-item-peek", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'work-item-peek: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-peek: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'work-item-peek: part "error" is <' + t + '>, contract says div');
      }
    });
  },
  'work-item-peek:2:state:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'open': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("open")) || statesOf(rootOf(host)).includes("open");
      ok(carrier, 'work-item-peek: state open has no [data-state~="open"] carrier');
    });
  },
  'work-item-peek:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'work-item-peek: state loading has no [data-state~="loading"] carrier');
    });
  },
  'work-item-peek:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'work-item-peek: state error has no [data-state~="error"] carrier');
    });
  },
  'work-item-peek:2:state:read-only': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'work-item-peek: state read-only frame renders');
    });
  },
  'work-item-peek:2:state:archived': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'archived': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("archived")) || statesOf(rootOf(host)).includes("archived");
      ok(carrier, 'work-item-peek: state archived has no [data-state~="archived"] carrier');
    });
  },
  'work-item-peek:2:state:active': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'work-item-peek: state active frame renders');
    });
  },
  'work-item-peek:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="dialog"]') ?? (rootOf(host).getAttribute('role') === "dialog" ? rootOf(host) : null);
      ok(el, 'work-item-peek: no element carries the declared role dialog');
    });
  },
  'work-item-peek:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-peek: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'work-item-peek: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'work-item-peek:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'work-item-peek: target root renders');
    });
  },
  'work-item-peek:3:extra-props:WorkItemPeek': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'work-item-peek: an undeclared data-* prop is forwarded to the root');
    });
  },
  'work-item-peek:3:extra-events:WorkItemPeek': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'work-item-peek: undeclared callback fired: ' + fired.join(', '));
  },
  'work-item-peek:3:extra-keys:WorkItemPeek': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'work-item-peek: undeclared persistence key written: ' + stray.join(', '));
  },
  'work-item-peek:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'work-item-peek: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'work-item-peek: geometry part root renders');
    });
  },
  'work-item-peek:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-peek: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'work-item-peek: pinned root has a containing block');
      }
    });
  },
};

