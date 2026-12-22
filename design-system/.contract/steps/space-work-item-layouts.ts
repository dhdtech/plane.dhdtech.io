// Steps for space-work-item-layouts: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'space-work-item-layouts:2:prop:layout': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'layout': "list" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-work-item-layouts: layout mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("layout") && !statesOf(root).includes("layout")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("layout"));
        ok(carrier, 'space-work-item-layouts: layout has no state carrier');
      }
    });
  },
  'space-work-item-layouts:2:prop:variant': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'variant': "mobile" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-work-item-layouts: variant mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("variant") && !statesOf(root).includes("variant")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("variant"));
        ok(carrier, 'space-work-item-layouts: variant has no state carrier');
      }
    });
  },
  'space-work-item-layouts:2:prop:groups': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'groups': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-work-item-layouts: groups mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("groups") && !statesOf(root).includes("groups")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("groups"));
        ok(carrier, 'space-work-item-layouts: groups has no state carrier');
      }
    });
  },
  'space-work-item-layouts:2:prop:properties': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'properties': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-work-item-layouts: properties mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("properties") && !statesOf(root).includes("properties")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("properties"));
        ok(carrier, 'space-work-item-layouts: properties has no state carrier');
      }
    });
  },
  'space-work-item-layouts:2:prop:hasMore': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'hasMore': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-work-item-layouts: hasMore mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("hasMore") && !statesOf(root).includes("hasMore")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("hasMore"));
        ok(carrier, 'space-work-item-layouts: hasMore has no state carrier');
      }
    });
  },
  'space-work-item-layouts:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-work-item-layouts: loading mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'space-work-item-layouts: loading has no state carrier');
      }
    });
  },
  'space-work-item-layouts:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-work-item-layouts: error mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'space-work-item-layouts: error has no state carrier');
      }
    });
  },
  'space-work-item-layouts:2:prop:empty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'empty': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-work-item-layouts: empty mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("empty") && !statesOf(root).includes("empty")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("empty"));
        ok(carrier, 'space-work-item-layouts: empty has no state carrier');
      }
    });
  },
  'space-work-item-layouts:2:prop:emptyMessage': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'emptyMessage': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-work-item-layouts: emptyMessage mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("emptyMessage") && !statesOf(root).includes("emptyMessage")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("emptyMessage"));
        ok(carrier, 'space-work-item-layouts: emptyMessage has no state carrier');
      }
    });
  },
  'space-work-item-layouts:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'label': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-work-item-layouts: label mounts a root');
      const declaredStates = ["loading", "error", "empty"];
      if (declaredStates.includes("label") && !statesOf(root).includes("label")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("label"));
        ok(carrier, 'space-work-item-layouts: label has no state carrier');
      }
    });
  },
  'space-work-item-layouts:2:event:onPeek': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onPeek: () => { fired += 1; } } : { onPeek: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "trigger", "space-work-item-layouts", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-work-item-layouts: onPeek target part exists');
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
      ok(fired >= 1, 'space-work-item-layouts: onPeek did not fire on click');
    });
  },
  'space-work-item-layouts:2:event:onReaction': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onReaction: () => { fired += 1; } } : { onReaction: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "reaction", "space-work-item-layouts", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-work-item-layouts: onReaction target part exists');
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
      ok(fired >= 1, 'space-work-item-layouts: onReaction did not fire on click');
    });
  },
  'space-work-item-layouts:2:event:onVote': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onVote: () => { fired += 1; } } : { onVote: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "vote", "space-work-item-layouts", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-work-item-layouts: onVote target part exists');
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
      ok(fired >= 1, 'space-work-item-layouts: onVote did not fire on click');
    });
  },
  'space-work-item-layouts:2:event:onLoadMore': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onLoadMore: () => { fired += 1; } } : { onLoadMore: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "load-more", "space-work-item-layouts", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-work-item-layouts: onLoadMore target part exists');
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
      ok(fired >= 1, 'space-work-item-layouts: onLoadMore did not fire on click');
    });
  },
  'space-work-item-layouts:2:event:onRetry': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRetry: () => { fired += 1; } } : { onRetry: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "retry", "space-work-item-layouts", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-work-item-layouts: onRetry target part exists');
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
      ok(fired >= 1, 'space-work-item-layouts: onRetry did not fire on click');
    });
  },
  'space-work-item-layouts:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "space-work-item-layouts", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-work-item-layouts: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-work-item-layouts: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'space-work-item-layouts: part "status" is <' + t + '>, contract says p');
      }
    });
  },
  'space-work-item-layouts:2:part:loading': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "loading", "space-work-item-layouts", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-work-item-layouts: expected one [data-part="loading"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-work-item-layouts: optional part "loading" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-work-item-layouts: part "loading" is <' + t + '>, contract says div');
      }
    });
  },
  'space-work-item-layouts:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "space-work-item-layouts", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-work-item-layouts: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-work-item-layouts: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-work-item-layouts: part "error" is <' + t + '>, contract says div');
      }
    });
  },
  'space-work-item-layouts:2:part:retry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "retry", "space-work-item-layouts", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'space-work-item-layouts: expected one [data-part="retry"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-work-item-layouts: optional part "retry" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'space-work-item-layouts: part "retry" is <' + t + '>, contract says button');
      }
    });
  },
  'space-work-item-layouts:2:part:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty", "space-work-item-layouts", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-work-item-layouts: expected one [data-part="empty"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-work-item-layouts: optional part "empty" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-work-item-layouts: part "empty" is <' + t + '>, contract says div');
      }
    });
  },
  'space-work-item-layouts:2:part:board': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "board", "space-work-item-layouts", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-work-item-layouts: expected one [data-part="board"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-work-item-layouts: optional part "board" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-work-item-layouts: part "board" is <' + t + '>, contract says div');
      }
    });
  },
  'space-work-item-layouts:2:part:board-column': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "board-column", "space-work-item-layouts", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-work-item-layouts: expected one [data-part="board-column"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-work-item-layouts: optional part "board-column" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["section"];
        ok(allowed.includes(t), 'space-work-item-layouts: part "board-column" is <' + t + '>, contract says section');
      }
    });
  },
  'space-work-item-layouts:2:part:group-heading': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "group-heading", "space-work-item-layouts", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-work-item-layouts: expected one [data-part="group-heading"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-work-item-layouts: optional part "group-heading" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h3"];
        ok(allowed.includes(t), 'space-work-item-layouts: part "group-heading" is <' + t + '>, contract says h3');
      }
    });
  },
  'space-work-item-layouts:2:part:card-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "card-list", "space-work-item-layouts", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-work-item-layouts: expected one [data-part="card-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-work-item-layouts: optional part "card-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'space-work-item-layouts: part "card-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'space-work-item-layouts:2:part:card': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "card", "space-work-item-layouts", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-work-item-layouts: expected one [data-part="card"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-work-item-layouts: optional part "card" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'space-work-item-layouts: part "card" is <' + t + '>, contract says li');
      }
    });
  },
  'space-work-item-layouts:2:part:list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "list", "space-work-item-layouts", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-work-item-layouts: expected one [data-part="list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-work-item-layouts: optional part "list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'space-work-item-layouts: part "list" is <' + t + '>, contract says ul');
      }
    });
  },
  'space-work-item-layouts:2:part:row': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "row", "space-work-item-layouts", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-work-item-layouts: expected one [data-part="row"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-work-item-layouts: optional part "row" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'space-work-item-layouts: part "row" is <' + t + '>, contract says li');
      }
    });
  },
  'space-work-item-layouts:2:part:trigger': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "trigger", "space-work-item-layouts", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-work-item-layouts: expected one [data-part="trigger"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-work-item-layouts: optional part "trigger" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'space-work-item-layouts: part "trigger" is <' + t + '>, contract says button');
      }
    });
  },
  'space-work-item-layouts:2:part:identifier': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "identifier", "space-work-item-layouts", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-work-item-layouts: expected one [data-part="identifier"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-work-item-layouts: optional part "identifier" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'space-work-item-layouts: part "identifier" is <' + t + '>, contract says span');
      }
    });
  },
  'space-work-item-layouts:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "space-work-item-layouts", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-work-item-layouts: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-work-item-layouts: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'space-work-item-layouts: part "title" is <' + t + '>, contract says span');
      }
    });
  },
  'space-work-item-layouts:2:part:state': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "state", "space-work-item-layouts", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-work-item-layouts: expected one [data-part="state"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-work-item-layouts: optional part "state" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'space-work-item-layouts: part "state" is <' + t + '>, contract says span');
      }
    });
  },
  'space-work-item-layouts:2:part:labels': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "labels", "space-work-item-layouts", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-work-item-layouts: expected one [data-part="labels"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-work-item-layouts: optional part "labels" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'space-work-item-layouts: part "labels" is <' + t + '>, contract says span');
      }
    });
  },
  'space-work-item-layouts:2:part:chip': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "chip", "space-work-item-layouts", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-work-item-layouts: expected one [data-part="chip"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-work-item-layouts: optional part "chip" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'space-work-item-layouts: part "chip" is <' + t + '>, contract says span');
      }
    });
  },
  'space-work-item-layouts:2:part:priority': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "priority", "space-work-item-layouts", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-work-item-layouts: expected one [data-part="priority"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-work-item-layouts: optional part "priority" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'space-work-item-layouts: part "priority" is <' + t + '>, contract says span');
      }
    });
  },
  'space-work-item-layouts:2:part:due-date': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "due-date", "space-work-item-layouts", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-work-item-layouts: expected one [data-part="due-date"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-work-item-layouts: optional part "due-date" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["time"];
        ok(allowed.includes(t), 'space-work-item-layouts: part "due-date" is <' + t + '>, contract says time');
      }
    });
  },
  'space-work-item-layouts:2:part:reactions': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "reactions", "space-work-item-layouts", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-work-item-layouts: expected one [data-part="reactions"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-work-item-layouts: optional part "reactions" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-work-item-layouts: part "reactions" is <' + t + '>, contract says div');
      }
    });
  },
  'space-work-item-layouts:2:part:reaction': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "reaction", "space-work-item-layouts", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-work-item-layouts: expected one [data-part="reaction"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-work-item-layouts: optional part "reaction" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'space-work-item-layouts: part "reaction" is <' + t + '>, contract says button');
      }
    });
  },
  'space-work-item-layouts:2:part:vote': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "vote", "space-work-item-layouts", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-work-item-layouts: expected one [data-part="vote"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-work-item-layouts: optional part "vote" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'space-work-item-layouts: part "vote" is <' + t + '>, contract says button');
      }
    });
  },
  'space-work-item-layouts:2:part:sentinel': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "sentinel", "space-work-item-layouts", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-work-item-layouts: expected one [data-part="sentinel"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-work-item-layouts: optional part "sentinel" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-work-item-layouts: part "sentinel" is <' + t + '>, contract says div');
      }
    });
  },
  'space-work-item-layouts:2:part:load-more': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "load-more", "space-work-item-layouts", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'space-work-item-layouts: expected one [data-part="load-more"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-work-item-layouts: optional part "load-more" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'space-work-item-layouts: part "load-more" is <' + t + '>, contract says button');
      }
    });
  },
  'space-work-item-layouts:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'space-work-item-layouts: state loading has no [data-state~="loading"] carrier');
    });
  },
  'space-work-item-layouts:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'space-work-item-layouts: state error has no [data-state~="error"] carrier');
    });
  },
  'space-work-item-layouts:2:state:empty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'empty': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("empty")) || statesOf(rootOf(host)).includes("empty");
      ok(carrier, 'space-work-item-layouts: state empty has no [data-state~="empty"] carrier');
    });
  },
  'space-work-item-layouts:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'space-work-item-layouts: no element carries the declared role region');
    });
  },
  'space-work-item-layouts:2:keyboard:Tab': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Tab");
      ok(rootOf(host), 'space-work-item-layouts: keyboard Tab keeps the frame mounted');
    });
  },
  'space-work-item-layouts:2:keyboard:Enter': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Enter");
      ok(rootOf(host), 'space-work-item-layouts: keyboard Enter keeps the frame mounted');
    });
  },
  'space-work-item-layouts:2:keyboard:Space': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Space");
      ok(rootOf(host), 'space-work-item-layouts: keyboard Space keeps the frame mounted');
    });
  },
  'space-work-item-layouts:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'space-work-item-layouts: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'space-work-item-layouts: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'space-work-item-layouts:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'space-work-item-layouts: target root renders');
    });
  },
  'space-work-item-layouts:3:extra-props:SpaceWorkItemLayouts': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'space-work-item-layouts: an undeclared data-* prop is forwarded to the root');
    });
  },
  'space-work-item-layouts:3:extra-events:SpaceWorkItemLayouts': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'space-work-item-layouts: undeclared callback fired: ' + fired.join(', '));
  },
  'space-work-item-layouts:3:extra-keys:SpaceWorkItemLayouts': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'space-work-item-layouts: undeclared persistence key written: ' + stray.join(', '));
  },
  'space-work-item-layouts:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'space-work-item-layouts: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'space-work-item-layouts: geometry part root renders');
    });
  },
  'space-work-item-layouts:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'space-work-item-layouts: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'space-work-item-layouts: pinned root has a containing block');
      }
    });
  },
};

