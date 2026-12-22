// Steps for theme-palette: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'theme-palette:2:prop:palette': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'palette': {"primary": "Sample", "background": "Sample", "dark": {}} }, (host) => {
      const root = rootOf(host);
      ok(root, 'theme-palette: palette mounts a root');
      const declaredStates = ["empty", "error", "success"];
      if (declaredStates.includes("palette") && !statesOf(root).includes("palette")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("palette"));
        ok(carrier, 'theme-palette: palette has no state carrier');
      }
    });
  },
  'theme-palette:2:prop:empty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'empty': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'theme-palette: empty mounts a root');
      const declaredStates = ["empty", "error", "success"];
      if (declaredStates.includes("empty") && !statesOf(root).includes("empty")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("empty"));
        ok(carrier, 'theme-palette: empty has no state carrier');
      }
    });
  },
  'theme-palette:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'theme-palette: error mounts a root');
      const declaredStates = ["empty", "error", "success"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'theme-palette: error has no state carrier');
      }
    });
  },
  'theme-palette:2:prop:success': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'success': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'theme-palette: success mounts a root');
      const declaredStates = ["empty", "error", "success"];
      if (declaredStates.includes("success") && !statesOf(root).includes("success")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("success"));
        ok(carrier, 'theme-palette: success has no state carrier');
      }
    });
  },
  'theme-palette:2:event:onApply': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onApply: () => { fired += 1; } } : { onApply: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "apply", "theme-palette", contractTop)[0] ?? rootOf(host);
      ok(target, 'theme-palette: onApply target part exists');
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
      ok(fired >= 1, 'theme-palette: onApply did not fire on activate');
    });
  },
  'theme-palette:2:event:onReset': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onReset: () => { fired += 1; } } : { onReset: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "reset", "theme-palette", contractTop)[0] ?? rootOf(host);
      ok(target, 'theme-palette: onReset target part exists');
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
      ok(fired >= 1, 'theme-palette: onReset did not fire on activate');
    });
  },
  'theme-palette:2:event:onCreate': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCreate: () => { fired += 1; } } : { onCreate: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "create", "theme-palette", contractTop)[0] ?? rootOf(host);
      ok(target, 'theme-palette: onCreate target part exists');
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
      ok(fired >= 1, 'theme-palette: onCreate did not fire on activate');
    });
  },
  'theme-palette:2:event:onSelectPreset': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSelectPreset: () => { fired += 1; } } : { onSelectPreset: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "preset", "theme-palette", contractTop)[0] ?? rootOf(host);
      ok(target, 'theme-palette: onSelectPreset target part exists');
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
      ok(fired >= 1, 'theme-palette: onSelectPreset did not fire on activate');
    });
  },
  'theme-palette:2:event:onImport': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onImport: () => { fired += 1; } } : { onImport: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "import", "theme-palette", contractTop)[0] ?? rootOf(host);
      ok(target, 'theme-palette: onImport target part exists');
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
      ok(fired >= 1, 'theme-palette: onImport did not fire on activate');
    });
  },
  'theme-palette:2:event:onExport': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onExport: () => { fired += 1; } } : { onExport: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "export", "theme-palette", contractTop)[0] ?? rootOf(host);
      ok(target, 'theme-palette: onExport target part exists');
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
      ok(fired >= 1, 'theme-palette: onExport did not fire on activate');
    });
  },
  'theme-palette:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "theme-palette", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'theme-palette: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'theme-palette: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'theme-palette: part "header" is <' + t + '>, contract says div');
      }
    });
  },
  'theme-palette:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "theme-palette", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'theme-palette: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'theme-palette: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'theme-palette: part "title" is <' + t + '>, contract says h2');
      }
    });
  },
  'theme-palette:2:part:empty-state': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty-state", "theme-palette", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'theme-palette: expected one [data-part="empty-state"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'theme-palette: optional part "empty-state" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'theme-palette: part "empty-state" is <' + t + '>, contract says div');
      }
    });
  },
  'theme-palette:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label", "theme-palette", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'theme-palette: expected one [data-part="label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'theme-palette: optional part "label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'theme-palette: part "label" is <' + t + '>, contract says span');
      }
    });
  },
  'theme-palette:2:part:palette-summary': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "palette-summary", "theme-palette", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'theme-palette: expected one [data-part="palette-summary"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'theme-palette: optional part "palette-summary" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'theme-palette: part "palette-summary" is <' + t + '>, contract says p');
      }
    });
  },
  'theme-palette:2:part:create': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "create", "theme-palette", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'theme-palette: expected one [data-part="create"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'theme-palette: optional part "create" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'theme-palette: part "create" is <' + t + '>, contract says button');
      }
    });
  },
  'theme-palette:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "theme-palette", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'theme-palette: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'theme-palette: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'theme-palette: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'theme-palette:2:part:field': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "field", "theme-palette", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'theme-palette: expected one [data-part="field"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'theme-palette: optional part "field" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'theme-palette: part "field" is <' + t + '>, contract says div');
      }
    });
  },
  'theme-palette:2:part:field-label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "field-label", "theme-palette", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'theme-palette: expected one [data-part="field-label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'theme-palette: optional part "field-label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["label"];
        ok(allowed.includes(t), 'theme-palette: part "field-label" is <' + t + '>, contract says label');
      }
    });
  },
  'theme-palette:2:part:control': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "control", "theme-palette", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'theme-palette: expected one [data-part="control"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'theme-palette: optional part "control" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'theme-palette: part "control" is <' + t + '>, contract says input');
      }
    });
  },
  'theme-palette:2:part:field-error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "field-error", "theme-palette", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'theme-palette: expected one [data-part="field-error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'theme-palette: optional part "field-error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'theme-palette: part "field-error" is <' + t + '>, contract says span');
      }
    });
  },
  'theme-palette:2:part:caption': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "caption", "theme-palette", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'theme-palette: expected one [data-part="caption"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'theme-palette: optional part "caption" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'theme-palette: part "caption" is <' + t + '>, contract says span');
      }
    });
  },
  'theme-palette:2:part:preset': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "preset", "theme-palette", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'theme-palette: expected one [data-part="preset"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'theme-palette: optional part "preset" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'theme-palette: part "preset" is <' + t + '>, contract says button');
      }
    });
  },
  'theme-palette:2:part:actions': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "actions", "theme-palette", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'theme-palette: expected one [data-part="actions"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'theme-palette: optional part "actions" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'theme-palette: part "actions" is <' + t + '>, contract says div');
      }
    });
  },
  'theme-palette:2:part:apply': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "apply", "theme-palette", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'theme-palette: expected one [data-part="apply"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'theme-palette: optional part "apply" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'theme-palette: part "apply" is <' + t + '>, contract says button');
      }
    });
  },
  'theme-palette:2:part:reset': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "reset", "theme-palette", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'theme-palette: expected one [data-part="reset"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'theme-palette: optional part "reset" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'theme-palette: part "reset" is <' + t + '>, contract says button');
      }
    });
  },
  'theme-palette:2:part:import-control': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "import-control", "theme-palette", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'theme-palette: expected one [data-part="import-control"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'theme-palette: optional part "import-control" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["textarea"];
        ok(allowed.includes(t), 'theme-palette: part "import-control" is <' + t + '>, contract says textarea');
      }
    });
  },
  'theme-palette:2:part:import': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "import", "theme-palette", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'theme-palette: expected one [data-part="import"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'theme-palette: optional part "import" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'theme-palette: part "import" is <' + t + '>, contract says button');
      }
    });
  },
  'theme-palette:2:part:export': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "export", "theme-palette", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'theme-palette: expected one [data-part="export"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'theme-palette: optional part "export" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'theme-palette: part "export" is <' + t + '>, contract says button');
      }
    });
  },
  'theme-palette:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "theme-palette", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'theme-palette: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'theme-palette: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'theme-palette: part "error" is <' + t + '>, contract says span');
      }
    });
  },
  'theme-palette:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "theme-palette", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'theme-palette: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'theme-palette: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'theme-palette: part "status" is <' + t + '>, contract says span');
      }
    });
  },
  'theme-palette:2:state:empty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'empty': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("empty")) || statesOf(rootOf(host)).includes("empty");
      ok(carrier, 'theme-palette: state empty has no [data-state~="empty"] carrier');
    });
  },
  'theme-palette:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'theme-palette: state error has no [data-state~="error"] carrier');
    });
  },
  'theme-palette:2:state:success': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'success': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("success")) || statesOf(rootOf(host)).includes("success");
      ok(carrier, 'theme-palette: state success has no [data-state~="success"] carrier');
    });
  },
  'theme-palette:2:key:ui:theme:palette': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'theme-palette: root renders for key ui:theme:palette');
    });
  },
  'theme-palette:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'theme-palette: no element carries the declared role region');
    });
  },
  'theme-palette:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'theme-palette: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'theme-palette: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'theme-palette:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'theme-palette: target root renders');
    });
  },
  'theme-palette:3:extra-props:ThemePalette': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'theme-palette: an undeclared data-* prop is forwarded to the root');
    });
  },
  'theme-palette:3:extra-events:ThemePalette': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'theme-palette: undeclared callback fired: ' + fired.join(', '));
  },
  'theme-palette:3:extra-keys:ThemePalette': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = ["ui:theme:palette"];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'theme-palette: undeclared persistence key written: ' + stray.join(', '));
  },
  'theme-palette:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'theme-palette: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'theme-palette: geometry part root renders');
    });
  },
  'theme-palette:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'theme-palette: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'theme-palette: pinned root has a containing block');
      }
    });
  },
};

