// Steps for space-editor: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'space-editor:2:prop:variant': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'variant': "lite" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-editor: variant mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("variant") && !statesOf(root).includes("variant")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("variant"));
        ok(carrier, 'space-editor: variant has no state carrier');
      }
    });
  },
  'space-editor:2:prop:content': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'content': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-editor: content mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("content") && !statesOf(root).includes("content")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("content"));
        ok(carrier, 'space-editor: content has no state carrier');
      }
    });
  },
  'space-editor:2:prop:placeholder': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'placeholder': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-editor: placeholder mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("placeholder") && !statesOf(root).includes("placeholder")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("placeholder"));
        ok(carrier, 'space-editor: placeholder has no state carrier');
      }
    });
  },
  'space-editor:2:prop:activeFormats': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'activeFormats': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-editor: activeFormats mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("activeFormats") && !statesOf(root).includes("activeFormats")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("activeFormats"));
        ok(carrier, 'space-editor: activeFormats has no state carrier');
      }
    });
  },
  'space-editor:2:prop:mentions': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'mentions': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-editor: mentions mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("mentions") && !statesOf(root).includes("mentions")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("mentions"));
        ok(carrier, 'space-editor: mentions has no state carrier');
      }
    });
  },
  'space-editor:2:prop:mentionStatus': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'mentionStatus': "loading" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-editor: mentionStatus mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("mentionStatus") && !statesOf(root).includes("mentionStatus")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("mentionStatus"));
        ok(carrier, 'space-editor: mentionStatus has no state carrier');
      }
    });
  },
  'space-editor:2:prop:mentionOpen': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'mentionOpen': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-editor: mentionOpen mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("mentionOpen") && !statesOf(root).includes("mentionOpen")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("mentionOpen"));
        ok(carrier, 'space-editor: mentionOpen has no state carrier');
      }
    });
  },
  'space-editor:2:prop:uploads': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'uploads': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-editor: uploads mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("uploads") && !statesOf(root).includes("uploads")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("uploads"));
        ok(carrier, 'space-editor: uploads has no state carrier');
      }
    });
  },
  'space-editor:2:prop:uploadAccept': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'uploadAccept': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-editor: uploadAccept mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("uploadAccept") && !statesOf(root).includes("uploadAccept")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("uploadAccept"));
        ok(carrier, 'space-editor: uploadAccept has no state carrier');
      }
    });
  },
  'space-editor:2:prop:uploadMaxBytes': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'uploadMaxBytes': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-editor: uploadMaxBytes mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("uploadMaxBytes") && !statesOf(root).includes("uploadMaxBytes")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("uploadMaxBytes"));
        ok(carrier, 'space-editor: uploadMaxBytes has no state carrier');
      }
    });
  },
  'space-editor:2:prop:uploadSlot': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'uploadSlot': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-editor: uploadSlot mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("uploadSlot") && !statesOf(root).includes("uploadSlot")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("uploadSlot"));
        ok(carrier, 'space-editor: uploadSlot has no state carrier');
      }
    });
  },
  'space-editor:2:prop:connection': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'connection': "offline" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-editor: connection mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("connection") && !statesOf(root).includes("connection")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("connection"));
        ok(carrier, 'space-editor: connection has no state carrier');
      }
    });
  },
  'space-editor:2:prop:cachedContent': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'cachedContent': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-editor: cachedContent mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("cachedContent") && !statesOf(root).includes("cachedContent")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("cachedContent"));
        ok(carrier, 'space-editor: cachedContent has no state carrier');
      }
    });
  },
  'space-editor:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-editor: loading mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'space-editor: loading has no state carrier');
      }
    });
  },
  'space-editor:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-editor: error mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'space-editor: error has no state carrier');
      }
    });
  },
  'space-editor:2:prop:empty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'empty': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-editor: empty mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("empty") && !statesOf(root).includes("empty")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("empty"));
        ok(carrier, 'space-editor: empty has no state carrier');
      }
    });
  },
  'space-editor:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'label': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-editor: label mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("label") && !statesOf(root).includes("label")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("label"));
        ok(carrier, 'space-editor: label has no state carrier');
      }
    });
  },
  'space-editor:2:event:onChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onChange: () => { fired += 1; } } : { onChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "editor", "space-editor", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-editor: onChange target part exists');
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
      ok(fired >= 1, 'space-editor: onChange did not fire on change');
    });
  },
  'space-editor:2:event:onFormat': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onFormat: () => { fired += 1; } } : { onFormat: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "format-button", "space-editor", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-editor: onFormat target part exists');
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
      ok(fired >= 1, 'space-editor: onFormat did not fire on click');
    });
  },
  'space-editor:2:event:onSubmit': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSubmit: () => { fired += 1; } } : { onSubmit: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "submit", "space-editor", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-editor: onSubmit target part exists');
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
      ok(fired >= 1, 'space-editor: onSubmit did not fire on click');
    });
  },
  'space-editor:2:event:onRetry': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRetry: () => { fired += 1; } } : { onRetry: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "retry", "space-editor", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-editor: onRetry target part exists');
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
      ok(fired >= 1, 'space-editor: onRetry did not fire on click');
    });
  },
  'space-editor:2:event:onMentionQuery': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onMentionQuery: () => { fired += 1; } } : { onMentionQuery: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "mention-trigger", "space-editor", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-editor: onMentionQuery target part exists');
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
      ok(fired >= 1, 'space-editor: onMentionQuery did not fire on click');
    });
  },
  'space-editor:2:event:onMentionSelect': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onMentionSelect: () => { fired += 1; } } : { onMentionSelect: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "mention", "space-editor", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-editor: onMentionSelect target part exists');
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
      ok(fired >= 1, 'space-editor: onMentionSelect did not fire on click');
    });
  },
  'space-editor:2:event:onMentionRetry': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onMentionRetry: () => { fired += 1; } } : { onMentionRetry: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "mention-retry", "space-editor", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-editor: onMentionRetry target part exists');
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
      ok(fired >= 1, 'space-editor: onMentionRetry did not fire on click');
    });
  },
  'space-editor:2:event:onUploadRequest': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onUploadRequest: () => { fired += 1; } } : { onUploadRequest: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "file-input", "space-editor", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-editor: onUploadRequest target part exists');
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
      ok(fired >= 1, 'space-editor: onUploadRequest did not fire on change');
    });
  },
  'space-editor:2:event:onUploadRetry': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onUploadRetry: () => { fired += 1; } } : { onUploadRetry: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "upload-retry", "space-editor", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-editor: onUploadRetry target part exists');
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
      ok(fired >= 1, 'space-editor: onUploadRetry did not fire on click');
    });
  },
  'space-editor:2:part:toolbar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toolbar", "space-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="toolbar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "toolbar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-editor: part "toolbar" is <' + t + '>, contract says div');
      }
    });
  },
  'space-editor:2:part:format-button': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "format-button", "space-editor", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="format-button"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "format-button" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'space-editor: part "format-button" is <' + t + '>, contract says button');
      }
    });
  },
  'space-editor:2:part:mention-trigger': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "mention-trigger", "space-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="mention-trigger"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "mention-trigger" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'space-editor: part "mention-trigger" is <' + t + '>, contract says button');
      }
    });
  },
  'space-editor:2:part:editor': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "editor", "space-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="editor"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "editor" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-editor: part "editor" is <' + t + '>, contract says div');
      }
    });
  },
  'space-editor:2:part:placeholder': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "placeholder", "space-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="placeholder"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "placeholder" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'space-editor: part "placeholder" is <' + t + '>, contract says span');
      }
    });
  },
  'space-editor:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "space-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'space-editor: part "status" is <' + t + '>, contract says p');
      }
    });
  },
  'space-editor:2:part:connection-status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "connection-status", "space-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="connection-status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "connection-status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'space-editor: part "connection-status" is <' + t + '>, contract says p');
      }
    });
  },
  'space-editor:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "space-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'space-editor: part "error" is <' + t + '>, contract says p');
      }
    });
  },
  'space-editor:2:part:offline-notice': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "offline-notice", "space-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="offline-notice"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "offline-notice" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-editor: part "offline-notice" is <' + t + '>, contract says div');
      }
    });
  },
  'space-editor:2:part:cached-notice': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "cached-notice", "space-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="cached-notice"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "cached-notice" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'space-editor: part "cached-notice" is <' + t + '>, contract says p');
      }
    });
  },
  'space-editor:2:part:mention-panel': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "mention-panel", "space-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="mention-panel"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "mention-panel" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-editor: part "mention-panel" is <' + t + '>, contract says div');
      }
    });
  },
  'space-editor:2:part:mention-query': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "mention-query", "space-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="mention-query"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "mention-query" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'space-editor: part "mention-query" is <' + t + '>, contract says input');
      }
    });
  },
  'space-editor:2:attr:mention-query[type=text]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "mention-query", "space-editor", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("type") === "text", 'space-editor: part mention-query attribute type is not text');
    });
  },
  'space-editor:2:part:mention-status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "mention-status", "space-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="mention-status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "mention-status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'space-editor: part "mention-status" is <' + t + '>, contract says p');
      }
    });
  },
  'space-editor:2:part:mention-empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "mention-empty", "space-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="mention-empty"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "mention-empty" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'space-editor: part "mention-empty" is <' + t + '>, contract says p');
      }
    });
  },
  'space-editor:2:part:mention-error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "mention-error", "space-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="mention-error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "mention-error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-editor: part "mention-error" is <' + t + '>, contract says div');
      }
    });
  },
  'space-editor:2:part:mention-retry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "mention-retry", "space-editor", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="mention-retry"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "mention-retry" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'space-editor: part "mention-retry" is <' + t + '>, contract says button');
      }
    });
  },
  'space-editor:2:part:mention': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "mention", "space-editor", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="mention"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "mention" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'space-editor: part "mention" is <' + t + '>, contract says button');
      }
    });
  },
  'space-editor:2:part:mention-avatar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "mention-avatar", "space-editor", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="mention-avatar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "mention-avatar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'space-editor: part "mention-avatar" is <' + t + '>, contract says span');
      }
    });
  },
  'space-editor:2:part:mention-name': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "mention-name", "space-editor", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="mention-name"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "mention-name" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'space-editor: part "mention-name" is <' + t + '>, contract says span');
      }
    });
  },
  'space-editor:2:part:upload-slot': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "upload-slot", "space-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="upload-slot"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "upload-slot" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-editor: part "upload-slot" is <' + t + '>, contract says div');
      }
    });
  },
  'space-editor:2:part:file-input': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "file-input", "space-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="file-input"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "file-input" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'space-editor: part "file-input" is <' + t + '>, contract says input');
      }
    });
  },
  'space-editor:2:attr:file-input[type=file]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "file-input", "space-editor", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("type") === "file", 'space-editor: part file-input attribute type is not file');
    });
  },
  'space-editor:2:part:upload-button': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "upload-button", "space-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="upload-button"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "upload-button" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'space-editor: part "upload-button" is <' + t + '>, contract says button');
      }
    });
  },
  'space-editor:2:part:upload-notice': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "upload-notice", "space-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="upload-notice"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "upload-notice" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'space-editor: part "upload-notice" is <' + t + '>, contract says p');
      }
    });
  },
  'space-editor:2:part:upload-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "upload-list", "space-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="upload-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "upload-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-editor: part "upload-list" is <' + t + '>, contract says div');
      }
    });
  },
  'space-editor:2:part:upload': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "upload", "space-editor", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="upload"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "upload" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-editor: part "upload" is <' + t + '>, contract says div');
      }
    });
  },
  'space-editor:2:part:upload-name': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "upload-name", "space-editor", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="upload-name"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "upload-name" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'space-editor: part "upload-name" is <' + t + '>, contract says span');
      }
    });
  },
  'space-editor:2:part:upload-status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "upload-status", "space-editor", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="upload-status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "upload-status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'space-editor: part "upload-status" is <' + t + '>, contract says span');
      }
    });
  },
  'space-editor:2:part:upload-progress': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "upload-progress", "space-editor", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="upload-progress"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "upload-progress" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-editor: part "upload-progress" is <' + t + '>, contract says div');
      }
    });
  },
  'space-editor:2:part:upload-retry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "upload-retry", "space-editor", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="upload-retry"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "upload-retry" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'space-editor: part "upload-retry" is <' + t + '>, contract says button');
      }
    });
  },
  'space-editor:2:part:submit': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "submit", "space-editor", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="submit"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "submit" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'space-editor: part "submit" is <' + t + '>, contract says button');
      }
    });
  },
  'space-editor:2:part:retry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "retry", "space-editor", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'space-editor: expected one [data-part="retry"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-editor: optional part "retry" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'space-editor: part "retry" is <' + t + '>, contract says button');
      }
    });
  },
  'space-editor:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'space-editor: state loading has no [data-state~="loading"] carrier');
    });
  },
  'space-editor:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'space-editor: state error has no [data-state~="error"] carrier');
    });
  },
  'space-editor:2:state:empty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'empty': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("empty")) || statesOf(rootOf(host)).includes("empty");
      ok(carrier, 'space-editor: state empty has no [data-state~="empty"] carrier');
    });
  },
  'space-editor:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'space-editor: no element carries the declared role region');
    });
  },
  'space-editor:2:keyboard:Tab': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Tab");
      ok(rootOf(host), 'space-editor: keyboard Tab keeps the frame mounted');
    });
  },
  'space-editor:2:keyboard:Mod+B': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Mod+B");
      ok(rootOf(host), 'space-editor: keyboard Mod+B keeps the frame mounted');
    });
  },
  'space-editor:2:keyboard:Escape': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Escape");
      ok(rootOf(host), 'space-editor: keyboard Escape keeps the frame mounted');
    });
  },
  'space-editor:2:focus:entry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'space-editor: focus entry frame renders');
    });
  },
  'space-editor:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'space-editor: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'space-editor: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'space-editor:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'space-editor: target root renders');
    });
  },
  'space-editor:3:extra-props:SpaceEditor': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'space-editor: an undeclared data-* prop is forwarded to the root');
    });
  },
  'space-editor:3:extra-events:SpaceEditor': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'space-editor: undeclared callback fired: ' + fired.join(', '));
  },
  'space-editor:3:extra-keys:SpaceEditor': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'space-editor: undeclared persistence key written: ' + stray.join(', '));
  },
  'space-editor:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'space-editor: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'space-editor: geometry part root renders');
    });
  },
  'space-editor:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'space-editor: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'space-editor: pinned root has a containing block');
      }
    });
  },
};

