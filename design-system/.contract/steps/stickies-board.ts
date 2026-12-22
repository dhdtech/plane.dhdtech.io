// Steps for stickies-board: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'stickies-board:2:prop:layout': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'layout': "infinite" }, (host) => {
      const root = rootOf(host);
      ok(root, 'stickies-board: layout mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("layout") && !statesOf(root).includes("layout")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("layout"));
        ok(carrier, 'stickies-board: layout has no state carrier');
      }
    });
  },
  'stickies-board:2:prop:stickies': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'stickies': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'stickies-board: stickies mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("stickies") && !statesOf(root).includes("stickies")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("stickies"));
        ok(carrier, 'stickies-board: stickies has no state carrier');
      }
    });
  },
  'stickies-board:2:prop:readOnly': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'readOnly': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'stickies-board: readOnly mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("readOnly") && !statesOf(root).includes("readOnly")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("readOnly"));
        ok(carrier, 'stickies-board: readOnly has no state carrier');
      }
    });
  },
  'stickies-board:2:prop:maxItems': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'maxItems': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'stickies-board: maxItems mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("maxItems") && !statesOf(root).includes("maxItems")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("maxItems"));
        ok(carrier, 'stickies-board: maxItems has no state carrier');
      }
    });
  },
  'stickies-board:2:prop:hasMore': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'hasMore': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'stickies-board: hasMore mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("hasMore") && !statesOf(root).includes("hasMore")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("hasMore"));
        ok(carrier, 'stickies-board: hasMore has no state carrier');
      }
    });
  },
  'stickies-board:2:prop:onLoadMore': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onLoadMore': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'stickies-board: onLoadMore mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onLoadMore") && !statesOf(root).includes("onLoadMore")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onLoadMore"));
        ok(carrier, 'stickies-board: onLoadMore has no state carrier');
      }
    });
  },
  'stickies-board:2:prop:saveDelayMs': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'saveDelayMs': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'stickies-board: saveDelayMs mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("saveDelayMs") && !statesOf(root).includes("saveDelayMs")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("saveDelayMs"));
        ok(carrier, 'stickies-board: saveDelayMs has no state carrier');
      }
    });
  },
  'stickies-board:2:prop:onSave': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSave': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'stickies-board: onSave mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onSave") && !statesOf(root).includes("onSave")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSave"));
        ok(carrier, 'stickies-board: onSave has no state carrier');
      }
    });
  },
  'stickies-board:2:prop:onColorChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onColorChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'stickies-board: onColorChange mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onColorChange") && !statesOf(root).includes("onColorChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onColorChange"));
        ok(carrier, 'stickies-board: onColorChange has no state carrier');
      }
    });
  },
  'stickies-board:2:prop:onReorder': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onReorder': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'stickies-board: onReorder mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onReorder") && !statesOf(root).includes("onReorder")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onReorder"));
        ok(carrier, 'stickies-board: onReorder has no state carrier');
      }
    });
  },
  'stickies-board:2:prop:onMove': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onMove': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'stickies-board: onMove mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onMove") && !statesOf(root).includes("onMove")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onMove"));
        ok(carrier, 'stickies-board: onMove has no state carrier');
      }
    });
  },
  'stickies-board:2:prop:onCreate': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onCreate': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'stickies-board: onCreate mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onCreate") && !statesOf(root).includes("onCreate")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onCreate"));
        ok(carrier, 'stickies-board: onCreate has no state carrier');
      }
    });
  },
  'stickies-board:2:prop:onRequestDelete': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onRequestDelete': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'stickies-board: onRequestDelete mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onRequestDelete") && !statesOf(root).includes("onRequestDelete")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onRequestDelete"));
        ok(carrier, 'stickies-board: onRequestDelete has no state carrier');
      }
    });
  },
  'stickies-board:2:prop:onDelete': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onDelete': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'stickies-board: onDelete mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onDelete") && !statesOf(root).includes("onDelete")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onDelete"));
        ok(carrier, 'stickies-board: onDelete has no state carrier');
      }
    });
  },
  'stickies-board:2:prop:onOpenAll': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onOpenAll': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'stickies-board: onOpenAll mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onOpenAll") && !statesOf(root).includes("onOpenAll")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onOpenAll"));
        ok(carrier, 'stickies-board: onOpenAll has no state carrier');
      }
    });
  },
  'stickies-board:2:prop:editor': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'editor': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'stickies-board: editor mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("editor") && !statesOf(root).includes("editor")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("editor"));
        ok(carrier, 'stickies-board: editor has no state carrier');
      }
    });
  },
  'stickies-board:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'stickies-board: loading mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'stickies-board: loading has no state carrier');
      }
    });
  },
  'stickies-board:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'stickies-board: error mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'stickies-board: error has no state carrier');
      }
    });
  },
  'stickies-board:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'stickies-board: disabled mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'stickies-board: disabled has no state carrier');
      }
    });
  },
  'stickies-board:2:event:onColorChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onColorChange: () => { fired += 1; } } : { onColorChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "color-option", "stickies-board", contractTop)[0] ?? rootOf(host);
      ok(target, 'stickies-board: onColorChange target part exists');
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
      ok(fired >= 1, 'stickies-board: onColorChange did not fire on click');
    });
  },
  'stickies-board:2:event:onMove': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onMove: () => { fired += 1; } } : { onMove: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "move-down", "stickies-board", contractTop)[0] ?? rootOf(host);
      ok(target, 'stickies-board: onMove target part exists');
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
      ok(fired >= 1, 'stickies-board: onMove did not fire on click');
    });
  },
  'stickies-board:2:event:onRequestDelete': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRequestDelete: () => { fired += 1; } } : { onRequestDelete: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "delete", "stickies-board", contractTop)[0] ?? rootOf(host);
      ok(target, 'stickies-board: onRequestDelete target part exists');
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
      ok(fired >= 1, 'stickies-board: onRequestDelete did not fire on click');
    });
  },
  'stickies-board:2:event:onLoadMore': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onLoadMore: () => { fired += 1; } } : { onLoadMore: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "load-more", "stickies-board", contractTop)[0] ?? rootOf(host);
      ok(target, 'stickies-board: onLoadMore target part exists');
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
      ok(fired >= 1, 'stickies-board: onLoadMore did not fire on click');
    });
  },
  'stickies-board:2:event:onCreate': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCreate: () => { fired += 1; } } : { onCreate: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "new-sticky", "stickies-board", contractTop)[0] ?? rootOf(host);
      ok(target, 'stickies-board: onCreate target part exists');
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
      ok(fired >= 1, 'stickies-board: onCreate did not fire on click');
    });
  },
  'stickies-board:2:event:onOpenAll': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onOpenAll: () => { fired += 1; } } : { onOpenAll: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "all-stickies", "stickies-board", contractTop)[0] ?? rootOf(host);
      ok(target, 'stickies-board: onOpenAll target part exists');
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
      ok(fired >= 1, 'stickies-board: onOpenAll did not fire on click');
    });
  },
  'stickies-board:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "stickies-board", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'stickies-board: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'stickies-board: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'stickies-board: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'stickies-board:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "stickies-board", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'stickies-board: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'stickies-board: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'stickies-board: part "title" is <' + t + '>, contract says h2');
      }
    });
  },
  'stickies-board:2:part:action-bar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "action-bar", "stickies-board", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'stickies-board: expected one [data-part="action-bar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'stickies-board: optional part "action-bar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'stickies-board: part "action-bar" is <' + t + '>, contract says div');
      }
    });
  },
  'stickies-board:2:part:recent': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "recent", "stickies-board", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'stickies-board: expected one [data-part="recent"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'stickies-board: optional part "recent" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'stickies-board: part "recent" is <' + t + '>, contract says span');
      }
    });
  },
  'stickies-board:2:part:action-bar-toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "action-bar-toggle", "stickies-board", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'stickies-board: expected one [data-part="action-bar-toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'stickies-board: optional part "action-bar-toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'stickies-board: part "action-bar-toggle" is <' + t + '>, contract says button');
      }
    });
  },
  'stickies-board:2:part:new-sticky': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "new-sticky", "stickies-board", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'stickies-board: expected one [data-part="new-sticky"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'stickies-board: optional part "new-sticky" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'stickies-board: part "new-sticky" is <' + t + '>, contract says button');
      }
    });
  },
  'stickies-board:2:part:all-stickies': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "all-stickies", "stickies-board", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'stickies-board: expected one [data-part="all-stickies"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'stickies-board: optional part "all-stickies" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'stickies-board: part "all-stickies" is <' + t + '>, contract says button');
      }
    });
  },
  'stickies-board:2:part:empty-state': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty-state", "stickies-board", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'stickies-board: expected one [data-part="empty-state"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'stickies-board: optional part "empty-state" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'stickies-board: part "empty-state" is <' + t + '>, contract says div');
      }
    });
  },
  'stickies-board:2:part:board': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "board", "stickies-board", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'stickies-board: expected one [data-part="board"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'stickies-board: optional part "board" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'stickies-board: part "board" is <' + t + '>, contract says div');
      }
    });
  },
  'stickies-board:2:part:sticky': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "sticky", "stickies-board", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'stickies-board: expected one [data-part="sticky"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'stickies-board: optional part "sticky" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["article"];
        ok(allowed.includes(t), 'stickies-board: part "sticky" is <' + t + '>, contract says article');
      }
    });
  },
  'stickies-board:2:part:drag-handle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "drag-handle", "stickies-board", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'stickies-board: expected one [data-part="drag-handle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'stickies-board: optional part "drag-handle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'stickies-board: part "drag-handle" is <' + t + '>, contract says span');
      }
    });
  },
  'stickies-board:2:part:sticky-content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "sticky-content", "stickies-board", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'stickies-board: expected one [data-part="sticky-content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'stickies-board: optional part "sticky-content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'stickies-board: part "sticky-content" is <' + t + '>, contract says div');
      }
    });
  },
  'stickies-board:2:part:saving': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "saving", "stickies-board", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'stickies-board: expected one [data-part="saving"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'stickies-board: optional part "saving" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'stickies-board: part "saving" is <' + t + '>, contract says span');
      }
    });
  },
  'stickies-board:2:part:editor': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "editor", "stickies-board", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'stickies-board: expected one [data-part="editor"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'stickies-board: optional part "editor" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'stickies-board: part "editor" is <' + t + '>, contract says div');
      }
    });
  },
  'stickies-board:2:part:sticky-toolbar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "sticky-toolbar", "stickies-board", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'stickies-board: expected one [data-part="sticky-toolbar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'stickies-board: optional part "sticky-toolbar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'stickies-board: part "sticky-toolbar" is <' + t + '>, contract says div');
      }
    });
  },
  'stickies-board:2:part:color-option': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "color-option", "stickies-board", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'stickies-board: expected one [data-part="color-option"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'stickies-board: optional part "color-option" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'stickies-board: part "color-option" is <' + t + '>, contract says button');
      }
    });
  },
  'stickies-board:2:part:actions': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "actions", "stickies-board", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'stickies-board: expected one [data-part="actions"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'stickies-board: optional part "actions" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'stickies-board: part "actions" is <' + t + '>, contract says div');
      }
    });
  },
  'stickies-board:2:part:expand': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "expand", "stickies-board", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'stickies-board: expected one [data-part="expand"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'stickies-board: optional part "expand" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'stickies-board: part "expand" is <' + t + '>, contract says button');
      }
    });
  },
  'stickies-board:2:part:move-up': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "move-up", "stickies-board", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'stickies-board: expected one [data-part="move-up"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'stickies-board: optional part "move-up" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'stickies-board: part "move-up" is <' + t + '>, contract says button');
      }
    });
  },
  'stickies-board:2:part:move-down': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "move-down", "stickies-board", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'stickies-board: expected one [data-part="move-down"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'stickies-board: optional part "move-down" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'stickies-board: part "move-down" is <' + t + '>, contract says button');
      }
    });
  },
  'stickies-board:2:part:delete': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "delete", "stickies-board", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'stickies-board: expected one [data-part="delete"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'stickies-board: optional part "delete" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'stickies-board: part "delete" is <' + t + '>, contract says button');
      }
    });
  },
  'stickies-board:2:part:load-more': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "load-more", "stickies-board", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'stickies-board: expected one [data-part="load-more"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'stickies-board: optional part "load-more" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'stickies-board: part "load-more" is <' + t + '>, contract says button');
      }
    });
  },
  'stickies-board:2:part:no-results': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "no-results", "stickies-board", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'stickies-board: expected one [data-part="no-results"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'stickies-board: optional part "no-results" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'stickies-board: part "no-results" is <' + t + '>, contract says p');
      }
    });
  },
  'stickies-board:2:part:all-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "all-list", "stickies-board", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'stickies-board: expected one [data-part="all-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'stickies-board: optional part "all-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'stickies-board: part "all-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'stickies-board:2:part:all-sticky': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "all-sticky", "stickies-board", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'stickies-board: expected one [data-part="all-sticky"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'stickies-board: optional part "all-sticky" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'stickies-board: part "all-sticky" is <' + t + '>, contract says li');
      }
    });
  },
  'stickies-board:2:state:read-only': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'stickies-board: state read-only frame renders');
    });
  },
  'stickies-board:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'stickies-board: state loading has no [data-state~="loading"] carrier');
    });
  },
  'stickies-board:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'stickies-board: state error has no [data-state~="error"] carrier');
    });
  },
  'stickies-board:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'stickies-board: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'stickies-board:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'stickies-board: no element carries the declared role region');
    });
  },
  'stickies-board:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'stickies-board: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'stickies-board: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'stickies-board:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'stickies-board: target root renders');
    });
  },
  'stickies-board:3:extra-props:StickiesBoard': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'stickies-board: an undeclared data-* prop is forwarded to the root');
    });
  },
  'stickies-board:3:extra-events:StickiesBoard': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'stickies-board: undeclared callback fired: ' + fired.join(', '));
  },
  'stickies-board:3:extra-keys:StickiesBoard': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'stickies-board: undeclared persistence key written: ' + stray.join(', '));
  },
  'stickies-board:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'stickies-board: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'stickies-board: geometry part root renders');
    });
  },
  'stickies-board:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'stickies-board: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'stickies-board: pinned root has a containing block');
      }
    });
  },
};

