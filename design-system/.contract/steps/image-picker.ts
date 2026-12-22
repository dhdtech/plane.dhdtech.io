// Steps for image-picker: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'image-picker:2:prop:context': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'context': "user" }, (host) => {
      const root = rootOf(host);
      ok(root, 'image-picker: context mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("context") && !statesOf(root).includes("context")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("context"));
        ok(carrier, 'image-picker: context has no state carrier');
      }
    });
  },
  'image-picker:2:prop:tab': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'tab': "built-in" }, (host) => {
      const root = rootOf(host);
      ok(root, 'image-picker: tab mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("tab") && !statesOf(root).includes("tab")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("tab"));
        ok(carrier, 'image-picker: tab has no state carrier');
      }
    });
  },
  'image-picker:2:prop:value': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'value': {"id": "Sample", "label": "Sample", "url": "Sample"} }, (host) => {
      const root = rootOf(host);
      ok(root, 'image-picker: value mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("value") && !statesOf(root).includes("value")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("value"));
        ok(carrier, 'image-picker: value has no state carrier');
      }
    });
  },
  'image-picker:2:prop:assets': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'assets': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'image-picker: assets mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("assets") && !statesOf(root).includes("assets")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("assets"));
        ok(carrier, 'image-picker: assets has no state carrier');
      }
    });
  },
  'image-picker:2:prop:builtIn': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'builtIn': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'image-picker: builtIn mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("builtIn") && !statesOf(root).includes("builtIn")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("builtIn"));
        ok(carrier, 'image-picker: builtIn has no state carrier');
      }
    });
  },
  'image-picker:2:prop:file': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'file': {"name": "Sample", "size": 0, "type": "Sample"} }, (host) => {
      const root = rootOf(host);
      ok(root, 'image-picker: file mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("file") && !statesOf(root).includes("file")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("file"));
        ok(carrier, 'image-picker: file has no state carrier');
      }
    });
  },
  'image-picker:2:prop:accept': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'accept': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'image-picker: accept mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("accept") && !statesOf(root).includes("accept")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("accept"));
        ok(carrier, 'image-picker: accept has no state carrier');
      }
    });
  },
  'image-picker:2:prop:maxBytes': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'maxBytes': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'image-picker: maxBytes mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("maxBytes") && !statesOf(root).includes("maxBytes")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("maxBytes"));
        ok(carrier, 'image-picker: maxBytes has no state carrier');
      }
    });
  },
  'image-picker:2:prop:progress': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'progress': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'image-picker: progress mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("progress") && !statesOf(root).includes("progress")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("progress"));
        ok(carrier, 'image-picker: progress has no state carrier');
      }
    });
  },
  'image-picker:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'image-picker: disabled mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'image-picker: disabled has no state carrier');
      }
    });
  },
  'image-picker:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'image-picker: loading mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'image-picker: loading has no state carrier');
      }
    });
  },
  'image-picker:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'image-picker: error mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'image-picker: error has no state carrier');
      }
    });
  },
  'image-picker:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'label': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'image-picker: label mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("label") && !statesOf(root).includes("label")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("label"));
        ok(carrier, 'image-picker: label has no state carrier');
      }
    });
  },
  'image-picker:2:prop:onSelect': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSelect': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'image-picker: onSelect mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("onSelect") && !statesOf(root).includes("onSelect")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSelect"));
        ok(carrier, 'image-picker: onSelect has no state carrier');
      }
    });
  },
  'image-picker:2:prop:onTabChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onTabChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'image-picker: onTabChange mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("onTabChange") && !statesOf(root).includes("onTabChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onTabChange"));
        ok(carrier, 'image-picker: onTabChange has no state carrier');
      }
    });
  },
  'image-picker:2:prop:onUpload': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onUpload': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'image-picker: onUpload mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("onUpload") && !statesOf(root).includes("onUpload")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onUpload"));
        ok(carrier, 'image-picker: onUpload has no state carrier');
      }
    });
  },
  'image-picker:2:prop:onRetry': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onRetry': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'image-picker: onRetry mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("onRetry") && !statesOf(root).includes("onRetry")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onRetry"));
        ok(carrier, 'image-picker: onRetry has no state carrier');
      }
    });
  },
  'image-picker:2:prop:onCropConfirm': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onCropConfirm': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'image-picker: onCropConfirm mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("onCropConfirm") && !statesOf(root).includes("onCropConfirm")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onCropConfirm"));
        ok(carrier, 'image-picker: onCropConfirm has no state carrier');
      }
    });
  },
  'image-picker:2:prop:onCropCancel': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onCropCancel': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'image-picker: onCropCancel mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("onCropCancel") && !statesOf(root).includes("onCropCancel")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onCropCancel"));
        ok(carrier, 'image-picker: onCropCancel has no state carrier');
      }
    });
  },
  'image-picker:2:event:onSelect': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSelect: () => { fired += 1; } } : { onSelect: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "thumb", "image-picker", contractTop)[0] ?? rootOf(host);
      ok(target, 'image-picker: onSelect target part exists');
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
      ok(fired >= 1, 'image-picker: onSelect did not fire on click');
    });
  },
  'image-picker:2:event:onTabChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onTabChange: () => { fired += 1; } } : { onTabChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "tab", "image-picker", contractTop)[0] ?? rootOf(host);
      ok(target, 'image-picker: onTabChange target part exists');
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
      ok(fired >= 1, 'image-picker: onTabChange did not fire on click');
    });
  },
  'image-picker:2:event:onUpload': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onUpload: () => { fired += 1; } } : { onUpload: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "upload-action", "image-picker", contractTop)[0] ?? rootOf(host);
      ok(target, 'image-picker: onUpload target part exists');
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
      ok(fired >= 1, 'image-picker: onUpload did not fire on click');
    });
  },
  'image-picker:2:event:onRetry': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRetry: () => { fired += 1; } } : { onRetry: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "retry", "image-picker", contractTop)[0] ?? rootOf(host);
      ok(target, 'image-picker: onRetry target part exists');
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
      ok(fired >= 1, 'image-picker: onRetry did not fire on click');
    });
  },
  'image-picker:2:event:onCropConfirm': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCropConfirm: () => { fired += 1; } } : { onCropConfirm: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "crop-confirm", "image-picker", contractTop)[0] ?? rootOf(host);
      ok(target, 'image-picker: onCropConfirm target part exists');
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
      ok(fired >= 1, 'image-picker: onCropConfirm did not fire on click');
    });
  },
  'image-picker:2:event:onCropCancel': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCropCancel: () => { fired += 1; } } : { onCropCancel: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "crop-cancel", "image-picker", contractTop)[0] ?? rootOf(host);
      ok(target, 'image-picker: onCropCancel target part exists');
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
      ok(fired >= 1, 'image-picker: onCropCancel did not fire on click');
    });
  },
  'image-picker:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label", "image-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'image-picker: expected one [data-part="label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'image-picker: optional part "label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'image-picker: part "label" is <' + t + '>, contract says h2');
      }
    });
  },
  'image-picker:2:part:tab': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "tab", "image-picker", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'image-picker: expected one [data-part="tab"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'image-picker: optional part "tab" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'image-picker: part "tab" is <' + t + '>, contract says button');
      }
    });
  },
  'image-picker:2:part:thumb': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "thumb", "image-picker", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'image-picker: expected one [data-part="thumb"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'image-picker: optional part "thumb" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'image-picker: part "thumb" is <' + t + '>, contract says button');
      }
    });
  },
  'image-picker:2:part:dropzone': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "dropzone", "image-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'image-picker: expected one [data-part="dropzone"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'image-picker: optional part "dropzone" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'image-picker: part "dropzone" is <' + t + '>, contract says div');
      }
    });
  },
  'image-picker:2:part:file-input': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "file-input", "image-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'image-picker: expected one [data-part="file-input"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'image-picker: optional part "file-input" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'image-picker: part "file-input" is <' + t + '>, contract says input');
      }
    });
  },
  'image-picker:2:attr:file-input[type=file]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "file-input", "image-picker", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("type") === "file", 'image-picker: part file-input attribute type is not file');
    });
  },
  'image-picker:2:part:browse': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "browse", "image-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'image-picker: expected one [data-part="browse"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'image-picker: optional part "browse" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'image-picker: part "browse" is <' + t + '>, contract says button');
      }
    });
  },
  'image-picker:2:part:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty", "image-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'image-picker: expected one [data-part="empty"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'image-picker: optional part "empty" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'image-picker: part "empty" is <' + t + '>, contract says p');
      }
    });
  },
  'image-picker:2:part:upload-action': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "upload-action", "image-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'image-picker: expected one [data-part="upload-action"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'image-picker: optional part "upload-action" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'image-picker: part "upload-action" is <' + t + '>, contract says button');
      }
    });
  },
  'image-picker:2:part:retry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "retry", "image-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'image-picker: expected one [data-part="retry"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'image-picker: optional part "retry" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'image-picker: part "retry" is <' + t + '>, contract says button');
      }
    });
  },
  'image-picker:2:part:crop-open': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "crop-open", "image-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'image-picker: expected one [data-part="crop-open"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'image-picker: optional part "crop-open" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'image-picker: part "crop-open" is <' + t + '>, contract says button');
      }
    });
  },
  'image-picker:2:part:progress': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "progress", "image-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'image-picker: expected one [data-part="progress"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'image-picker: optional part "progress" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'image-picker: part "progress" is <' + t + '>, contract says div');
      }
    });
  },
  'image-picker:2:attr:progress[role=progressbar]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "progress", "image-picker", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("role") === "progressbar", 'image-picker: part progress attribute role is not progressbar');
    });
  },
  'image-picker:2:part:upload-error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "upload-error", "image-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'image-picker: expected one [data-part="upload-error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'image-picker: optional part "upload-error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'image-picker: part "upload-error" is <' + t + '>, contract says p');
      }
    });
  },
  'image-picker:2:part:crop-modal': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "crop-modal", "image-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'image-picker: expected one [data-part="crop-modal"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'image-picker: optional part "crop-modal" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'image-picker: part "crop-modal" is <' + t + '>, contract says div');
      }
    });
  },
  'image-picker:2:part:crop-area': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "crop-area", "image-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'image-picker: expected one [data-part="crop-area"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'image-picker: optional part "crop-area" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'image-picker: part "crop-area" is <' + t + '>, contract says div');
      }
    });
  },
  'image-picker:2:part:crop-cancel': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "crop-cancel", "image-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'image-picker: expected one [data-part="crop-cancel"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'image-picker: optional part "crop-cancel" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'image-picker: part "crop-cancel" is <' + t + '>, contract says button');
      }
    });
  },
  'image-picker:2:part:crop-confirm': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "crop-confirm", "image-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'image-picker: expected one [data-part="crop-confirm"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'image-picker: optional part "crop-confirm" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'image-picker: part "crop-confirm" is <' + t + '>, contract says button');
      }
    });
  },
  'image-picker:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'image-picker: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'image-picker:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'image-picker: state loading has no [data-state~="loading"] carrier');
    });
  },
  'image-picker:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'image-picker: state error has no [data-state~="error"] carrier');
    });
  },
  'image-picker:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="group"]') ?? (rootOf(host).getAttribute('role') === "group" ? rootOf(host) : null);
      ok(el, 'image-picker: no element carries the declared role group');
    });
  },
  'image-picker:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'image-picker: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'image-picker: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'image-picker:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'image-picker: target root renders');
    });
  },
  'image-picker:3:extra-props:ImagePicker': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'image-picker: an undeclared data-* prop is forwarded to the root');
    });
  },
  'image-picker:3:extra-events:ImagePicker': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'image-picker: undeclared callback fired: ' + fired.join(', '));
  },
  'image-picker:3:extra-keys:ImagePicker': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'image-picker: undeclared persistence key written: ' + stray.join(', '));
  },
  'image-picker:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'image-picker: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'image-picker: geometry part root renders');
    });
  },
  'image-picker:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'image-picker: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'image-picker: pinned root has a containing block');
      }
    });
  },
};

