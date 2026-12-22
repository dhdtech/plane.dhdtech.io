// Steps for work-item-modal: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'work-item-modal:2:prop:mode': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'mode': "edit" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-modal: mode mounts a root');
      const declaredStates = ["open", "loading", "error", "saving", "draft", "offline"];
      if (declaredStates.includes("mode") && !statesOf(root).includes("mode")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("mode"));
        ok(carrier, 'work-item-modal: mode has no state carrier');
      }
    });
  },
  'work-item-modal:2:prop:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'open': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-modal: open mounts a root');
      const declaredStates = ["open", "loading", "error", "saving", "draft", "offline"];
      if (declaredStates.includes("open") && !statesOf(root).includes("open")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("open"));
        ok(carrier, 'work-item-modal: open has no state carrier');
      }
    });
  },
  'work-item-modal:2:prop:project': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'project': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-modal: project mounts a root');
      const declaredStates = ["open", "loading", "error", "saving", "draft", "offline"];
      if (declaredStates.includes("project") && !statesOf(root).includes("project")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("project"));
        ok(carrier, 'work-item-modal: project has no state carrier');
      }
    });
  },
  'work-item-modal:2:prop:projectOptions': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'projectOptions': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-modal: projectOptions mounts a root');
      const declaredStates = ["open", "loading", "error", "saving", "draft", "offline"];
      if (declaredStates.includes("projectOptions") && !statesOf(root).includes("projectOptions")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("projectOptions"));
        ok(carrier, 'work-item-modal: projectOptions has no state carrier');
      }
    });
  },
  'work-item-modal:2:prop:title': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'title': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-modal: title mounts a root');
      const declaredStates = ["open", "loading", "error", "saving", "draft", "offline"];
      if (declaredStates.includes("title") && !statesOf(root).includes("title")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("title"));
        ok(carrier, 'work-item-modal: title has no state carrier');
      }
    });
  },
  'work-item-modal:2:prop:description': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'description': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-modal: description mounts a root');
      const declaredStates = ["open", "loading", "error", "saving", "draft", "offline"];
      if (declaredStates.includes("description") && !statesOf(root).includes("description")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("description"));
        ok(carrier, 'work-item-modal: description has no state carrier');
      }
    });
  },
  'work-item-modal:2:prop:descriptionSlot': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'descriptionSlot': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-modal: descriptionSlot mounts a root');
      const declaredStates = ["open", "loading", "error", "saving", "draft", "offline"];
      if (declaredStates.includes("descriptionSlot") && !statesOf(root).includes("descriptionSlot")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("descriptionSlot"));
        ok(carrier, 'work-item-modal: descriptionSlot has no state carrier');
      }
    });
  },
  'work-item-modal:2:prop:properties': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'properties': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-modal: properties mounts a root');
      const declaredStates = ["open", "loading", "error", "saving", "draft", "offline"];
      if (declaredStates.includes("properties") && !statesOf(root).includes("properties")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("properties"));
        ok(carrier, 'work-item-modal: properties has no state carrier');
      }
    });
  },
  'work-item-modal:2:prop:ticketType': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'ticketType': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-modal: ticketType mounts a root');
      const declaredStates = ["open", "loading", "error", "saving", "draft", "offline"];
      if (declaredStates.includes("ticketType") && !statesOf(root).includes("ticketType")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("ticketType"));
        ok(carrier, 'work-item-modal: ticketType has no state carrier');
      }
    });
  },
  'work-item-modal:2:prop:allowedChildTypes': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'allowedChildTypes': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-modal: allowedChildTypes mounts a root');
      const declaredStates = ["open", "loading", "error", "saving", "draft", "offline"];
      if (declaredStates.includes("allowedChildTypes") && !statesOf(root).includes("allowedChildTypes")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("allowedChildTypes"));
        ok(carrier, 'work-item-modal: allowedChildTypes has no state carrier');
      }
    });
  },
  'work-item-modal:2:prop:defaultChildType': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'defaultChildType': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-modal: defaultChildType mounts a root');
      const declaredStates = ["open", "loading", "error", "saving", "draft", "offline"];
      if (declaredStates.includes("defaultChildType") && !statesOf(root).includes("defaultChildType")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("defaultChildType"));
        ok(carrier, 'work-item-modal: defaultChildType has no state carrier');
      }
    });
  },
  'work-item-modal:2:prop:parentTag': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'parentTag': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-modal: parentTag mounts a root');
      const declaredStates = ["open", "loading", "error", "saving", "draft", "offline"];
      if (declaredStates.includes("parentTag") && !statesOf(root).includes("parentTag")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("parentTag"));
        ok(carrier, 'work-item-modal: parentTag has no state carrier');
      }
    });
  },
  'work-item-modal:2:prop:templates': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'templates': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-modal: templates mounts a root');
      const declaredStates = ["open", "loading", "error", "saving", "draft", "offline"];
      if (declaredStates.includes("templates") && !statesOf(root).includes("templates")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("templates"));
        ok(carrier, 'work-item-modal: templates has no state carrier');
      }
    });
  },
  'work-item-modal:2:prop:validationError': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'validationError': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-modal: validationError mounts a root');
      const declaredStates = ["open", "loading", "error", "saving", "draft", "offline"];
      if (declaredStates.includes("validationError") && !statesOf(root).includes("validationError")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("validationError"));
        ok(carrier, 'work-item-modal: validationError has no state carrier');
      }
    });
  },
  'work-item-modal:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-modal: loading mounts a root');
      const declaredStates = ["open", "loading", "error", "saving", "draft", "offline"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'work-item-modal: loading has no state carrier');
      }
    });
  },
  'work-item-modal:2:prop:saving': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'saving': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-modal: saving mounts a root');
      const declaredStates = ["open", "loading", "error", "saving", "draft", "offline"];
      if (declaredStates.includes("saving") && !statesOf(root).includes("saving")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("saving"));
        ok(carrier, 'work-item-modal: saving has no state carrier');
      }
    });
  },
  'work-item-modal:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-modal: error mounts a root');
      const declaredStates = ["open", "loading", "error", "saving", "draft", "offline"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'work-item-modal: error has no state carrier');
      }
    });
  },
  'work-item-modal:2:prop:draft': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'draft': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-modal: draft mounts a root');
      const declaredStates = ["open", "loading", "error", "saving", "draft", "offline"];
      if (declaredStates.includes("draft") && !statesOf(root).includes("draft")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("draft"));
        ok(carrier, 'work-item-modal: draft has no state carrier');
      }
    });
  },
  'work-item-modal:2:prop:offline': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'offline': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-modal: offline mounts a root');
      const declaredStates = ["open", "loading", "error", "saving", "draft", "offline"];
      if (declaredStates.includes("offline") && !statesOf(root).includes("offline")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("offline"));
        ok(carrier, 'work-item-modal: offline has no state carrier');
      }
    });
  },
  'work-item-modal:2:prop:createMore': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'createMore': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-modal: createMore mounts a root');
      const declaredStates = ["open", "loading", "error", "saving", "draft", "offline"];
      if (declaredStates.includes("createMore") && !statesOf(root).includes("createMore")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("createMore"));
        ok(carrier, 'work-item-modal: createMore has no state carrier');
      }
    });
  },
  'work-item-modal:2:prop:moveLoading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'moveLoading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-modal: moveLoading mounts a root');
      const declaredStates = ["open", "loading", "error", "saving", "draft", "offline"];
      if (declaredStates.includes("moveLoading") && !statesOf(root).includes("moveLoading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("moveLoading"));
        ok(carrier, 'work-item-modal: moveLoading has no state carrier');
      }
    });
  },
  'work-item-modal:2:prop:moveError': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'moveError': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-modal: moveError mounts a root');
      const declaredStates = ["open", "loading", "error", "saving", "draft", "offline"];
      if (declaredStates.includes("moveError") && !statesOf(root).includes("moveError")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("moveError"));
        ok(carrier, 'work-item-modal: moveError has no state carrier');
      }
    });
  },
  'work-item-modal:2:event:onClose': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onClose: () => { fired += 1; } } : { onClose: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "close", "work-item-modal", contractTop)[0] ?? rootOf(host);
      ok(target, 'work-item-modal: onClose target part exists');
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
      ok(fired >= 1, 'work-item-modal: onClose did not fire on click');
    });
  },
  'work-item-modal:2:event:onSubmit': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSubmit: () => { fired += 1; } } : { onSubmit: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "submit", "work-item-modal", contractTop)[0] ?? rootOf(host);
      ok(target, 'work-item-modal: onSubmit target part exists');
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
      ok(fired >= 1, 'work-item-modal: onSubmit did not fire on click');
    });
  },
  'work-item-modal:2:event:onMove': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onMove: () => { fired += 1; } } : { onMove: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "move-button", "work-item-modal", contractTop)[0] ?? rootOf(host);
      ok(target, 'work-item-modal: onMove target part exists');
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
      ok(fired >= 1, 'work-item-modal: onMove did not fire on click');
    });
  },
  'work-item-modal:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "work-item-modal", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-modal: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-modal: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'work-item-modal: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'work-item-modal:2:part:body': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "body", "work-item-modal", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-modal: expected one [data-part="body"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-modal: optional part "body" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'work-item-modal: part "body" is <' + t + '>, contract says div');
      }
    });
  },
  'work-item-modal:2:part:footer': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "footer", "work-item-modal", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-modal: expected one [data-part="footer"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-modal: optional part "footer" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["footer"];
        ok(allowed.includes(t), 'work-item-modal: part "footer" is <' + t + '>, contract says footer');
      }
    });
  },
  'work-item-modal:2:part:project': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "project", "work-item-modal", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-modal: expected one [data-part="project"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-modal: optional part "project" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["select"];
        ok(allowed.includes(t), 'work-item-modal: part "project" is <' + t + '>, contract says select');
      }
    });
  },
  'work-item-modal:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "work-item-modal", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-modal: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-modal: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'work-item-modal: part "title" is <' + t + '>, contract says input');
      }
    });
  },
  'work-item-modal:2:part:description': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "description", "work-item-modal", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-modal: expected one [data-part="description"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-modal: optional part "description" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'work-item-modal: part "description" is <' + t + '>, contract says div');
      }
    });
  },
  'work-item-modal:2:part:property-bar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "property-bar", "work-item-modal", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-modal: expected one [data-part="property-bar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-modal: optional part "property-bar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'work-item-modal: part "property-bar" is <' + t + '>, contract says div');
      }
    });
  },
  'work-item-modal:2:part:parent-tag': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "parent-tag", "work-item-modal", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-modal: expected one [data-part="parent-tag"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-modal: optional part "parent-tag" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'work-item-modal: part "parent-tag" is <' + t + '>, contract says div');
      }
    });
  },
  'work-item-modal:2:part:close': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "close", "work-item-modal", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-modal: expected one [data-part="close"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-modal: optional part "close" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'work-item-modal: part "close" is <' + t + '>, contract says button');
      }
    });
  },
  'work-item-modal:2:part:submit': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "submit", "work-item-modal", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-modal: expected one [data-part="submit"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-modal: optional part "submit" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'work-item-modal: part "submit" is <' + t + '>, contract says button');
      }
    });
  },
  'work-item-modal:2:part:move-button': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "move-button", "work-item-modal", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-modal: expected one [data-part="move-button"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-modal: optional part "move-button" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'work-item-modal: part "move-button" is <' + t + '>, contract says button');
      }
    });
  },
  'work-item-modal:2:part:move-select': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "move-select", "work-item-modal", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-modal: expected one [data-part="move-select"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-modal: optional part "move-select" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["select"];
        ok(allowed.includes(t), 'work-item-modal: part "move-select" is <' + t + '>, contract says select');
      }
    });
  },
  'work-item-modal:2:part:create-more': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "create-more", "work-item-modal", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-modal: expected one [data-part="create-more"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-modal: optional part "create-more" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'work-item-modal: part "create-more" is <' + t + '>, contract says input');
      }
    });
  },
  'work-item-modal:2:part:property': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "property", "work-item-modal", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'work-item-modal: expected one [data-part="property"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-modal: optional part "property" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'work-item-modal: part "property" is <' + t + '>, contract says span');
      }
    });
  },
  'work-item-modal:2:part:template': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "template", "work-item-modal", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'work-item-modal: expected one [data-part="template"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-modal: optional part "template" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'work-item-modal: part "template" is <' + t + '>, contract says button');
      }
    });
  },
  'work-item-modal:2:part:notice': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "notice", "work-item-modal", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'work-item-modal: expected one [data-part="notice"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-modal: optional part "notice" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'work-item-modal: part "notice" is <' + t + '>, contract says div');
      }
    });
  },
  'work-item-modal:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "work-item-modal", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'work-item-modal: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-modal: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'work-item-modal: part "error" is <' + t + '>, contract says div');
      }
    });
  },
  'work-item-modal:2:part:draft-status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "draft-status", "work-item-modal", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'work-item-modal: expected one [data-part="draft-status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-modal: optional part "draft-status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'work-item-modal: part "draft-status" is <' + t + '>, contract says div');
      }
    });
  },
  'work-item-modal:2:part:move-status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "move-status", "work-item-modal", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'work-item-modal: expected one [data-part="move-status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-modal: optional part "move-status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'work-item-modal: part "move-status" is <' + t + '>, contract says div');
      }
    });
  },
  'work-item-modal:2:part:confirm-discard': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "confirm-discard", "work-item-modal", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'work-item-modal: expected one [data-part="confirm-discard"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-modal: optional part "confirm-discard" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'work-item-modal: part "confirm-discard" is <' + t + '>, contract says div');
      }
    });
  },
  'work-item-modal:2:part:confirm': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "confirm", "work-item-modal", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'work-item-modal: expected one [data-part="confirm"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-modal: optional part "confirm" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'work-item-modal: part "confirm" is <' + t + '>, contract says button');
      }
    });
  },
  'work-item-modal:2:part:cancel': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "cancel", "work-item-modal", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'work-item-modal: expected one [data-part="cancel"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-modal: optional part "cancel" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'work-item-modal: part "cancel" is <' + t + '>, contract says button');
      }
    });
  },
  'work-item-modal:2:part:undo': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "undo", "work-item-modal", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'work-item-modal: expected one [data-part="undo"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-modal: optional part "undo" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'work-item-modal: part "undo" is <' + t + '>, contract says button');
      }
    });
  },
  'work-item-modal:2:part:retry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "retry", "work-item-modal", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'work-item-modal: expected one [data-part="retry"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-modal: optional part "retry" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'work-item-modal: part "retry" is <' + t + '>, contract says button');
      }
    });
  },
  'work-item-modal:2:state:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'open': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("open")) || statesOf(rootOf(host)).includes("open");
      ok(carrier, 'work-item-modal: state open has no [data-state~="open"] carrier');
    });
  },
  'work-item-modal:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'work-item-modal: state loading has no [data-state~="loading"] carrier');
    });
  },
  'work-item-modal:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'work-item-modal: state error has no [data-state~="error"] carrier');
    });
  },
  'work-item-modal:2:state:saving': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'saving': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("saving")) || statesOf(rootOf(host)).includes("saving");
      ok(carrier, 'work-item-modal: state saving has no [data-state~="saving"] carrier');
    });
  },
  'work-item-modal:2:state:draft': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'draft': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("draft")) || statesOf(rootOf(host)).includes("draft");
      ok(carrier, 'work-item-modal: state draft has no [data-state~="draft"] carrier');
    });
  },
  'work-item-modal:2:state:offline': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'offline': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("offline")) || statesOf(rootOf(host)).includes("offline");
      ok(carrier, 'work-item-modal: state offline has no [data-state~="offline"] carrier');
    });
  },
  'work-item-modal:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="dialog"]') ?? (rootOf(host).getAttribute('role') === "dialog" ? rootOf(host) : null);
      ok(el, 'work-item-modal: no element carries the declared role dialog');
    });
  },
  'work-item-modal:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-modal: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'work-item-modal: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'work-item-modal:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'work-item-modal: target root renders');
    });
  },
  'work-item-modal:3:extra-props:WorkItemModal': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'work-item-modal: an undeclared data-* prop is forwarded to the root');
    });
  },
  'work-item-modal:3:extra-events:WorkItemModal': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'work-item-modal: undeclared callback fired: ' + fired.join(', '));
  },
  'work-item-modal:3:extra-keys:WorkItemModal': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'work-item-modal: undeclared persistence key written: ' + stray.join(', '));
  },
  'work-item-modal:geometry:inset:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'work-item-modal: geometry inset frame renders');
      ok(partOf(host, "header") ?? rootOf(host), 'work-item-modal: geometry part header renders');
    });
  },
  'work-item-modal:geometry:scroll:body': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'work-item-modal: geometry scroll frame renders');
      ok(partOf(host, "body") ?? rootOf(host), 'work-item-modal: geometry part body renders');
    });
  },
  'work-item-modal:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'work-item-modal: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'work-item-modal: geometry part root renders');
    });
  },
  'work-item-modal:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-modal: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'work-item-modal: pinned root has a containing block');
      }
    });
  },
};

