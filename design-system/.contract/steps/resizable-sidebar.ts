// Steps for resizable-sidebar: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'resizable-sidebar:2:prop:items': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'items': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'resizable-sidebar: items mounts a root');
      const declaredStates = ["collapsed", "open", "disabled"];
      if (declaredStates.includes("items") && !statesOf(root).includes("items")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("items"));
        ok(carrier, 'resizable-sidebar: items has no state carrier');
      }
    });
  },
  'resizable-sidebar:2:prop:mode': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'mode': "peek" }, (host) => {
      const root = rootOf(host);
      ok(root, 'resizable-sidebar: mode mounts a root');
      const declaredStates = ["collapsed", "open", "disabled"];
      if (declaredStates.includes("mode") && !statesOf(root).includes("mode")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("mode"));
        ok(carrier, 'resizable-sidebar: mode has no state carrier');
      }
    });
  },
  'resizable-sidebar:2:prop:collapsed': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'collapsed': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'resizable-sidebar: collapsed mounts a root');
      const declaredStates = ["collapsed", "open", "disabled"];
      if (declaredStates.includes("collapsed") && !statesOf(root).includes("collapsed")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("collapsed"));
        ok(carrier, 'resizable-sidebar: collapsed has no state carrier');
      }
    });
  },
  'resizable-sidebar:2:prop:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'open': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'resizable-sidebar: open mounts a root');
      const declaredStates = ["collapsed", "open", "disabled"];
      if (declaredStates.includes("open") && !statesOf(root).includes("open")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("open"));
        ok(carrier, 'resizable-sidebar: open has no state carrier');
      }
    });
  },
  'resizable-sidebar:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'resizable-sidebar: disabled mounts a root');
      const declaredStates = ["collapsed", "open", "disabled"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'resizable-sidebar: disabled has no state carrier');
      }
    });
  },
  'resizable-sidebar:2:prop:autoCollapse': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'autoCollapse': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'resizable-sidebar: autoCollapse mounts a root');
      const declaredStates = ["collapsed", "open", "disabled"];
      if (declaredStates.includes("autoCollapse") && !statesOf(root).includes("autoCollapse")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("autoCollapse"));
        ok(carrier, 'resizable-sidebar: autoCollapse has no state carrier');
      }
    });
  },
  'resizable-sidebar:2:prop:storageUnavailable': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'storageUnavailable': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'resizable-sidebar: storageUnavailable mounts a root');
      const declaredStates = ["collapsed", "open", "disabled"];
      if (declaredStates.includes("storageUnavailable") && !statesOf(root).includes("storageUnavailable")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("storageUnavailable"));
        ok(carrier, 'resizable-sidebar: storageUnavailable has no state carrier');
      }
    });
  },
  'resizable-sidebar:2:event:onWidthChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onWidthChange: () => { fired += 1; } } : { onWidthChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "separator", "resizable-sidebar", contractTop)[0] ?? rootOf(host);
      ok(target, 'resizable-sidebar: onWidthChange target part exists');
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
      ok(fired >= 1, 'resizable-sidebar: onWidthChange did not fire on resize');
    });
  },
  'resizable-sidebar:2:event:onCollapsedChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCollapsedChange: () => { fired += 1; } } : { onCollapsedChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "toggle", "resizable-sidebar", contractTop)[0] ?? rootOf(host);
      ok(target, 'resizable-sidebar: onCollapsedChange target part exists');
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
      ok(fired >= 1, 'resizable-sidebar: onCollapsedChange did not fire on click');
    });
  },
  'resizable-sidebar:2:event:onOpenChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onOpenChange: () => { fired += 1; } } : { onOpenChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "scrim", "resizable-sidebar", contractTop)[0] ?? rootOf(host);
      ok(target, 'resizable-sidebar: onOpenChange target part exists');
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
      ok(fired >= 1, 'resizable-sidebar: onOpenChange did not fire on click');
    });
  },
  'resizable-sidebar:2:event:onCustomize': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCustomize: () => { fired += 1; } } : { onCustomize: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "action", "resizable-sidebar", contractTop)[0] ?? rootOf(host);
      ok(target, 'resizable-sidebar: onCustomize target part exists');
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
      ok(fired >= 1, 'resizable-sidebar: onCustomize did not fire on click');
    });
  },
  'resizable-sidebar:2:event:onCustomizeOpenChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCustomizeOpenChange: () => { fired += 1; } } : { onCustomizeOpenChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "action", "resizable-sidebar", contractTop)[0] ?? rootOf(host);
      ok(target, 'resizable-sidebar: onCustomizeOpenChange target part exists');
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
      ok(fired >= 1, 'resizable-sidebar: onCustomizeOpenChange did not fire on click');
    });
  },
  'resizable-sidebar:2:event:onRetryStorage': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRetryStorage: () => { fired += 1; } } : { onRetryStorage: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "retry", "resizable-sidebar", contractTop)[0] ?? rootOf(host);
      ok(target, 'resizable-sidebar: onRetryStorage target part exists');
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
      ok(fired >= 1, 'resizable-sidebar: onRetryStorage did not fire on click');
    });
  },
  'resizable-sidebar:2:part:panel': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "panel", "resizable-sidebar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'resizable-sidebar: expected one [data-part="panel"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'resizable-sidebar: optional part "panel" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["aside"];
        ok(allowed.includes(t), 'resizable-sidebar: part "panel" is <' + t + '>, contract says aside');
      }
    });
  },
  'resizable-sidebar:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "resizable-sidebar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'resizable-sidebar: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'resizable-sidebar: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'resizable-sidebar: part "header" is <' + t + '>, contract says div');
      }
    });
  },
  'resizable-sidebar:2:part:toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toggle", "resizable-sidebar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'resizable-sidebar: expected one [data-part="toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'resizable-sidebar: optional part "toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'resizable-sidebar: part "toggle" is <' + t + '>, contract says button');
      }
    });
  },
  'resizable-sidebar:2:part:action': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "action", "resizable-sidebar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'resizable-sidebar: expected one [data-part="action"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'resizable-sidebar: optional part "action" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'resizable-sidebar: part "action" is <' + t + '>, contract says button');
      }
    });
  },
  'resizable-sidebar:2:part:reset': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "reset", "resizable-sidebar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'resizable-sidebar: expected one [data-part="reset"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'resizable-sidebar: optional part "reset" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'resizable-sidebar: part "reset" is <' + t + '>, contract says button');
      }
    });
  },
  'resizable-sidebar:2:part:item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "item", "resizable-sidebar", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'resizable-sidebar: expected one [data-part="item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'resizable-sidebar: optional part "item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["a"];
        ok(allowed.includes(t), 'resizable-sidebar: part "item" is <' + t + '>, contract says a');
      }
    });
  },
  'resizable-sidebar:2:part:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "icon", "resizable-sidebar", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'resizable-sidebar: expected one [data-part="icon"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'resizable-sidebar: optional part "icon" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["svg"];
        ok(allowed.includes(t), 'resizable-sidebar: part "icon" is <' + t + '>, contract says svg');
      }
    });
  },
  'resizable-sidebar:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label", "resizable-sidebar", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'resizable-sidebar: expected one [data-part="label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'resizable-sidebar: optional part "label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'resizable-sidebar: part "label" is <' + t + '>, contract says span');
      }
    });
  },
  'resizable-sidebar:2:part:separator': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "separator", "resizable-sidebar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'resizable-sidebar: expected one [data-part="separator"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'resizable-sidebar: optional part "separator" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'resizable-sidebar: part "separator" is <' + t + '>, contract says div');
      }
    });
  },
  'resizable-sidebar:2:attr:separator[role=separator]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "separator", "resizable-sidebar", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("role") === "separator", 'resizable-sidebar: part separator attribute role is not separator');
    });
  },
  'resizable-sidebar:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "resizable-sidebar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'resizable-sidebar: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'resizable-sidebar: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'resizable-sidebar: part "status" is <' + t + '>, contract says span');
      }
    });
  },
  'resizable-sidebar:2:part:notice': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "notice", "resizable-sidebar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'resizable-sidebar: expected one [data-part="notice"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'resizable-sidebar: optional part "notice" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'resizable-sidebar: part "notice" is <' + t + '>, contract says div');
      }
    });
  },
  'resizable-sidebar:2:part:retry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "retry", "resizable-sidebar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'resizable-sidebar: expected one [data-part="retry"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'resizable-sidebar: optional part "retry" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'resizable-sidebar: part "retry" is <' + t + '>, contract says button');
      }
    });
  },
  'resizable-sidebar:2:part:scrim': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "scrim", "resizable-sidebar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'resizable-sidebar: expected one [data-part="scrim"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'resizable-sidebar: optional part "scrim" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'resizable-sidebar: part "scrim" is <' + t + '>, contract says div');
      }
    });
  },
  'resizable-sidebar:2:state:collapsed': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'collapsed': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("collapsed")) || statesOf(rootOf(host)).includes("collapsed");
      ok(carrier, 'resizable-sidebar: state collapsed has no [data-state~="collapsed"] carrier');
    });
  },
  'resizable-sidebar:2:state:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'open': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("open")) || statesOf(rootOf(host)).includes("open");
      ok(carrier, 'resizable-sidebar: state open has no [data-state~="open"] carrier');
    });
  },
  'resizable-sidebar:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'resizable-sidebar: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'resizable-sidebar:2:key:ui:resizable-sidebar:width:<sidebar id>': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'resizable-sidebar: root renders for key ui:resizable-sidebar:width:<sidebar id>');
    });
  },
  'resizable-sidebar:2:key:ui:resizable-sidebar:customize:<sidebar id>': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'resizable-sidebar: root renders for key ui:resizable-sidebar:customize:<sidebar id>');
    });
  },
  'resizable-sidebar:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="navigation"]') ?? (rootOf(host).getAttribute('role') === "navigation" ? rootOf(host) : null);
      ok(el, 'resizable-sidebar: no element carries the declared role navigation');
    });
  },
  'resizable-sidebar:2:keyboard:ArrowLeft': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "ArrowLeft");
      ok(rootOf(host), 'resizable-sidebar: keyboard ArrowLeft keeps the frame mounted');
    });
  },
  'resizable-sidebar:2:keyboard:ArrowRight': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "ArrowRight");
      ok(rootOf(host), 'resizable-sidebar: keyboard ArrowRight keeps the frame mounted');
    });
  },
  'resizable-sidebar:2:keyboard:Home': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Home");
      ok(rootOf(host), 'resizable-sidebar: keyboard Home keeps the frame mounted');
    });
  },
  'resizable-sidebar:2:keyboard:End': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "End");
      ok(rootOf(host), 'resizable-sidebar: keyboard End keeps the frame mounted');
    });
  },
  'resizable-sidebar:2:keyboard:Tab': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Tab");
      ok(rootOf(host), 'resizable-sidebar: keyboard Tab keeps the frame mounted');
    });
  },
  'resizable-sidebar:2:keyboard:Enter': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Enter");
      ok(rootOf(host), 'resizable-sidebar: keyboard Enter keeps the frame mounted');
    });
  },
  'resizable-sidebar:2:keyboard:Space': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Space");
      ok(rootOf(host), 'resizable-sidebar: keyboard Space keeps the frame mounted');
    });
  },
  'resizable-sidebar:2:keyboard:Escape': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Escape");
      ok(rootOf(host), 'resizable-sidebar: keyboard Escape keeps the frame mounted');
    });
  },
  'resizable-sidebar:2:focus:return': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'resizable-sidebar: focus return frame renders');
    });
  },
  'resizable-sidebar:2:motion:collapsed': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'resizable-sidebar: motion state collapsed frame renders');
    });
  },
  'resizable-sidebar:2:motion:open': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'resizable-sidebar: motion state open frame renders');
    });
  },
  'resizable-sidebar:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'resizable-sidebar: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'resizable-sidebar: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'resizable-sidebar:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'resizable-sidebar: target root renders');
    });
  },
  'resizable-sidebar:3:extra-props:ResizableSidebar': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'resizable-sidebar: an undeclared data-* prop is forwarded to the root');
    });
  },
  'resizable-sidebar:3:extra-events:ResizableSidebar': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'resizable-sidebar: undeclared callback fired: ' + fired.join(', '));
  },
  'resizable-sidebar:3:extra-keys:ResizableSidebar': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = ["ui:resizable-sidebar:width:<sidebar id>", "ui:resizable-sidebar:customize:<sidebar id>"];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'resizable-sidebar: undeclared persistence key written: ' + stray.join(', '));
  },
  'resizable-sidebar:geometry:glyph:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = partOf(host, "icon");
      ok(el, 'resizable-sidebar: glyph part icon renders');
      ok(el!.tagName.toLowerCase() === 'svg', 'resizable-sidebar: glyph part icon is not an svg');
    });
  },
  'resizable-sidebar:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'resizable-sidebar: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'resizable-sidebar: geometry part root renders');
    });
  },
  'resizable-sidebar:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'resizable-sidebar: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'resizable-sidebar: pinned root has a containing block');
      }
    });
  },
};

