// Steps for global-modals: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'global-modals:2:prop:modal': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'modal': "change-email" }, (host) => {
      const root = rootOf(host);
      ok(root, 'global-modals: modal mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("modal") && !statesOf(root).includes("modal")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("modal"));
        ok(carrier, 'global-modals: modal has no state carrier');
      }
    });
  },
  'global-modals:2:prop:onModalChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onModalChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'global-modals: onModalChange mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onModalChange") && !statesOf(root).includes("onModalChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onModalChange"));
        ok(carrier, 'global-modals: onModalChange has no state carrier');
      }
    });
  },
  'global-modals:2:prop:version': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'version': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'global-modals: version mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("version") && !statesOf(root).includes("version")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("version"));
        ok(carrier, 'global-modals: version has no state carrier');
      }
    });
  },
  'global-modals:2:prop:timezone': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'timezone': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'global-modals: timezone mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("timezone") && !statesOf(root).includes("timezone")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("timezone"));
        ok(carrier, 'global-modals: timezone has no state carrier');
      }
    });
  },
  'global-modals:2:prop:now': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'now': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'global-modals: now mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("now") && !statesOf(root).includes("now")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("now"));
        ok(carrier, 'global-modals: now has no state carrier');
      }
    });
  },
  'global-modals:2:prop:currentEmail': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'currentEmail': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'global-modals: currentEmail mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("currentEmail") && !statesOf(root).includes("currentEmail")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("currentEmail"));
        ok(carrier, 'global-modals: currentEmail has no state carrier');
      }
    });
  },
  'global-modals:2:prop:emailError': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'emailError': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'global-modals: emailError mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("emailError") && !statesOf(root).includes("emailError")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("emailError"));
        ok(carrier, 'global-modals: emailError has no state carrier');
      }
    });
  },
  'global-modals:2:prop:onEmailSubmit': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onEmailSubmit': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'global-modals: onEmailSubmit mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onEmailSubmit") && !statesOf(root).includes("onEmailSubmit")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onEmailSubmit"));
        ok(carrier, 'global-modals: onEmailSubmit has no state carrier');
      }
    });
  },
  'global-modals:2:prop:imageSrc': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'imageSrc': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'global-modals: imageSrc mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("imageSrc") && !statesOf(root).includes("imageSrc")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("imageSrc"));
        ok(carrier, 'global-modals: imageSrc has no state carrier');
      }
    });
  },
  'global-modals:2:prop:uploadError': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'uploadError': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'global-modals: uploadError mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("uploadError") && !statesOf(root).includes("uploadError")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("uploadError"));
        ok(carrier, 'global-modals: uploadError has no state carrier');
      }
    });
  },
  'global-modals:2:prop:allowedTypes': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'allowedTypes': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'global-modals: allowedTypes mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("allowedTypes") && !statesOf(root).includes("allowedTypes")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("allowedTypes"));
        ok(carrier, 'global-modals: allowedTypes has no state carrier');
      }
    });
  },
  'global-modals:2:prop:maxSizeBytes': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'maxSizeBytes': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'global-modals: maxSizeBytes mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("maxSizeBytes") && !statesOf(root).includes("maxSizeBytes")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("maxSizeBytes"));
        ok(carrier, 'global-modals: maxSizeBytes has no state carrier');
      }
    });
  },
  'global-modals:2:prop:onUpload': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onUpload': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'global-modals: onUpload mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onUpload") && !statesOf(root).includes("onUpload")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onUpload"));
        ok(carrier, 'global-modals: onUpload has no state carrier');
      }
    });
  },
  'global-modals:2:prop:assistantMessages': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'assistantMessages': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'global-modals: assistantMessages mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("assistantMessages") && !statesOf(root).includes("assistantMessages")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("assistantMessages"));
        ok(carrier, 'global-modals: assistantMessages has no state carrier');
      }
    });
  },
  'global-modals:2:prop:onAssistantSend': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onAssistantSend': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'global-modals: onAssistantSend mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onAssistantSend") && !statesOf(root).includes("onAssistantSend")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onAssistantSend"));
        ok(carrier, 'global-modals: onAssistantSend has no state carrier');
      }
    });
  },
  'global-modals:2:prop:onAssistantClose': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onAssistantClose': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'global-modals: onAssistantClose mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onAssistantClose") && !statesOf(root).includes("onAssistantClose")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onAssistantClose"));
        ok(carrier, 'global-modals: onAssistantClose has no state carrier');
      }
    });
  },
  'global-modals:2:prop:changelog': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'changelog': {"version": "Sample", "title": "Sample", "body": "Sample", "publishedAt": "Sample", "entries": [], "footer": "Sample"} }, (host) => {
      const root = rootOf(host);
      ok(root, 'global-modals: changelog mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("changelog") && !statesOf(root).includes("changelog")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("changelog"));
        ok(carrier, 'global-modals: changelog has no state carrier');
      }
    });
  },
  'global-modals:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'global-modals: loading mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'global-modals: loading has no state carrier');
      }
    });
  },
  'global-modals:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'global-modals: error mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'global-modals: error has no state carrier');
      }
    });
  },
  'global-modals:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'global-modals: disabled mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'global-modals: disabled has no state carrier');
      }
    });
  },
  'global-modals:2:event:onModalChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onModalChange: () => { fired += 1; } } : { onModalChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "assistant-trigger", "global-modals", contractTop)[0] ?? rootOf(host);
      ok(target, 'global-modals: onModalChange target part exists');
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
      ok(fired >= 1, 'global-modals: onModalChange did not fire on click');
    });
  },
  'global-modals:2:event:onAssistantSend': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onAssistantSend: () => { fired += 1; } } : { onAssistantSend: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "assistant-send", "global-modals", contractTop)[0] ?? rootOf(host);
      ok(target, 'global-modals: onAssistantSend target part exists');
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
      ok(fired >= 1, 'global-modals: onAssistantSend did not fire on click');
    });
  },
  'global-modals:2:event:onAssistantClose': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onAssistantClose: () => { fired += 1; } } : { onAssistantClose: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "assistant-close", "global-modals", contractTop)[0] ?? rootOf(host);
      ok(target, 'global-modals: onAssistantClose target part exists');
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
      ok(fired >= 1, 'global-modals: onAssistantClose did not fire on click');
    });
  },
  'global-modals:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "global-modals", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'global-modals: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'global-modals: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'global-modals: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'global-modals:2:part:version-badge': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "version-badge", "global-modals", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'global-modals: expected one [data-part="version-badge"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'global-modals: optional part "version-badge" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'global-modals: part "version-badge" is <' + t + '>, contract says span');
      }
    });
  },
  'global-modals:2:part:timezone': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "timezone", "global-modals", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'global-modals: expected one [data-part="timezone"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'global-modals: optional part "timezone" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["time"];
        ok(allowed.includes(t), 'global-modals: part "timezone" is <' + t + '>, contract says time');
      }
    });
  },
  'global-modals:2:part:assistant-trigger': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "assistant-trigger", "global-modals", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'global-modals: expected one [data-part="assistant-trigger"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'global-modals: optional part "assistant-trigger" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'global-modals: part "assistant-trigger" is <' + t + '>, contract says button');
      }
    });
  },
  'global-modals:2:part:assistant': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "assistant", "global-modals", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'global-modals: expected one [data-part="assistant"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'global-modals: optional part "assistant" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["aside"];
        ok(allowed.includes(t), 'global-modals: part "assistant" is <' + t + '>, contract says aside');
      }
    });
  },
  'global-modals:2:part:assistant-header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "assistant-header", "global-modals", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'global-modals: expected one [data-part="assistant-header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'global-modals: optional part "assistant-header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'global-modals: part "assistant-header" is <' + t + '>, contract says div');
      }
    });
  },
  'global-modals:2:part:assistant-close': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "assistant-close", "global-modals", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'global-modals: expected one [data-part="assistant-close"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'global-modals: optional part "assistant-close" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'global-modals: part "assistant-close" is <' + t + '>, contract says button');
      }
    });
  },
  'global-modals:2:part:assistant-messages': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "assistant-messages", "global-modals", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'global-modals: expected one [data-part="assistant-messages"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'global-modals: optional part "assistant-messages" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'global-modals: part "assistant-messages" is <' + t + '>, contract says ul');
      }
    });
  },
  'global-modals:2:part:assistant-message': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "assistant-message", "global-modals", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'global-modals: expected one [data-part="assistant-message"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'global-modals: optional part "assistant-message" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'global-modals: part "assistant-message" is <' + t + '>, contract says li');
      }
    });
  },
  'global-modals:2:part:assistant-send': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "assistant-send", "global-modals", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'global-modals: expected one [data-part="assistant-send"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'global-modals: optional part "assistant-send" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'global-modals: part "assistant-send" is <' + t + '>, contract says button');
      }
    });
  },
  'global-modals:2:part:changelog-header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "changelog-header", "global-modals", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'global-modals: expected one [data-part="changelog-header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'global-modals: optional part "changelog-header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'global-modals: part "changelog-header" is <' + t + '>, contract says div');
      }
    });
  },
  'global-modals:2:part:changelog-body': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "changelog-body", "global-modals", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'global-modals: expected one [data-part="changelog-body"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'global-modals: optional part "changelog-body" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'global-modals: part "changelog-body" is <' + t + '>, contract says div');
      }
    });
  },
  'global-modals:2:part:changelog-footer': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "changelog-footer", "global-modals", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'global-modals: expected one [data-part="changelog-footer"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'global-modals: optional part "changelog-footer" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'global-modals: part "changelog-footer" is <' + t + '>, contract says div');
      }
    });
  },
  'global-modals:2:part:fallback': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "fallback", "global-modals", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'global-modals: expected one [data-part="fallback"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'global-modals: optional part "fallback" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'global-modals: part "fallback" is <' + t + '>, contract says div');
      }
    });
  },
  'global-modals:2:part:upload-preview': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "upload-preview", "global-modals", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'global-modals: expected one [data-part="upload-preview"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'global-modals: optional part "upload-preview" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'global-modals: part "upload-preview" is <' + t + '>, contract says div');
      }
    });
  },
  'global-modals:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'global-modals: state loading has no [data-state~="loading"] carrier');
    });
  },
  'global-modals:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'global-modals: state error has no [data-state~="error"] carrier');
    });
  },
  'global-modals:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'global-modals: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'global-modals:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'global-modals: no element carries the declared role region');
    });
  },
  'global-modals:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'global-modals: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'global-modals: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'global-modals:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'global-modals: target root renders');
    });
  },
  'global-modals:3:extra-props:GlobalModals': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'global-modals: an undeclared data-* prop is forwarded to the root');
    });
  },
  'global-modals:3:extra-events:GlobalModals': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'global-modals: undeclared callback fired: ' + fired.join(', '));
  },
  'global-modals:3:extra-keys:GlobalModals': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'global-modals: undeclared persistence key written: ' + stray.join(', '));
  },
  'global-modals:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'global-modals: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'global-modals: geometry part root renders');
    });
  },
  'global-modals:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'global-modals: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'global-modals: pinned root has a containing block');
      }
    });
  },
};

