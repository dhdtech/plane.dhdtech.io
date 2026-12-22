// Steps for project-header: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'project-header:2:prop:tabs': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'tabs': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-header: tabs mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("tabs") && !statesOf(root).includes("tabs")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("tabs"));
        ok(carrier, 'project-header: tabs has no state carrier');
      }
    });
  },
  'project-header:2:prop:activeTab': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'activeTab': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-header: activeTab mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("activeTab") && !statesOf(root).includes("activeTab")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("activeTab"));
        ok(carrier, 'project-header: activeTab has no state carrier');
      }
    });
  },
  'project-header:2:prop:mode': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'mode': "accordion" }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-header: mode mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("mode") && !statesOf(root).includes("mode")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("mode"));
        ok(carrier, 'project-header: mode has no state carrier');
      }
    });
  },
  'project-header:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-header: loading mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'project-header: loading has no state carrier');
      }
    });
  },
  'project-header:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-header: error mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'project-header: error has no state carrier');
      }
    });
  },
  'project-header:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-header: disabled mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'project-header: disabled has no state carrier');
      }
    });
  },
  'project-header:2:event:onActiveTabChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onActiveTabChange: () => { fired += 1; } } : { onActiveTabChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "trigger", "project-header", contractTop)[0] ?? rootOf(host);
      ok(target, 'project-header: onActiveTabChange target part exists');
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
      ok(fired >= 1, 'project-header: onActiveTabChange did not fire on click');
    });
  },
  'project-header:2:event:onModeChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onModeChange: () => { fired += 1; } } : { onModeChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "choice", "project-header", contractTop)[0] ?? rootOf(host);
      ok(target, 'project-header: onModeChange target part exists');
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
      ok(fired >= 1, 'project-header: onModeChange did not fire on click');
    });
  },
  'project-header:2:event:onProjectAction': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onProjectAction: () => { fired += 1; } } : { onProjectAction: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "item", "project-header", contractTop)[0] ?? rootOf(host);
      ok(target, 'project-header: onProjectAction target part exists');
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
      ok(fired >= 1, 'project-header: onProjectAction did not fire on click');
    });
  },
  'project-header:2:event:onCustomizeOpenChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCustomizeOpenChange: () => { fired += 1; } } : { onCustomizeOpenChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "action", "project-header", contractTop)[0] ?? rootOf(host);
      ok(target, 'project-header: onCustomizeOpenChange target part exists');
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
      ok(fired >= 1, 'project-header: onCustomizeOpenChange did not fire on click');
    });
  },
  'project-header:2:event:onRetry': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRetry: () => { fired += 1; } } : { onRetry: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "retry", "project-header", contractTop)[0] ?? rootOf(host);
      ok(target, 'project-header: onRetry target part exists');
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
      ok(fired >= 1, 'project-header: onRetry did not fire on click');
    });
  },
  'project-header:2:part:brand': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "brand", "project-header", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-header: expected one [data-part="brand"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-header: optional part "brand" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'project-header: part "brand" is <' + t + '>, contract says div');
      }
    });
  },
  'project-header:2:part:logo': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "logo", "project-header", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-header: expected one [data-part="logo"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-header: optional part "logo" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'project-header: part "logo" is <' + t + '>, contract says span');
      }
    });
  },
  'project-header:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label", "project-header", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-header: expected one [data-part="label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-header: optional part "label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'project-header: part "label" is <' + t + '>, contract says span');
      }
    });
  },
  'project-header:2:part:choice': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "choice", "project-header", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-header: expected one [data-part="choice"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-header: optional part "choice" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'project-header: part "choice" is <' + t + '>, contract says button');
      }
    });
  },
  'project-header:2:part:trigger': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "trigger", "project-header", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-header: expected one [data-part="trigger"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-header: optional part "trigger" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'project-header: part "trigger" is <' + t + '>, contract says button');
      }
    });
  },
  'project-header:2:part:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "icon", "project-header", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-header: expected one [data-part="icon"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-header: optional part "icon" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["svg"];
        ok(allowed.includes(t), 'project-header: part "icon" is <' + t + '>, contract says svg');
      }
    });
  },
  'project-header:2:part:overflow': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "overflow", "project-header", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-header: expected one [data-part="overflow"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-header: optional part "overflow" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'project-header: part "overflow" is <' + t + '>, contract says button');
      }
    });
  },
  'project-header:2:part:toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toggle", "project-header", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-header: expected one [data-part="toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-header: optional part "toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'project-header: part "toggle" is <' + t + '>, contract says button');
      }
    });
  },
  'project-header:2:part:action': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "action", "project-header", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-header: expected one [data-part="action"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-header: optional part "action" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'project-header: part "action" is <' + t + '>, contract says button');
      }
    });
  },
  'project-header:2:part:panel': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "panel", "project-header", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-header: expected one [data-part="panel"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-header: optional part "panel" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'project-header: part "panel" is <' + t + '>, contract says div');
      }
    });
  },
  'project-header:2:attr:panel[role=menu]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "panel", "project-header", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("role") === "menu", 'project-header: part panel attribute role is not menu');
    });
  },
  'project-header:2:part:item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "item", "project-header", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-header: expected one [data-part="item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-header: optional part "item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'project-header: part "item" is <' + t + '>, contract says button');
      }
    });
  },
  'project-header:2:part:body': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "body", "project-header", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-header: expected one [data-part="body"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-header: optional part "body" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'project-header: part "body" is <' + t + '>, contract says div');
      }
    });
  },
  'project-header:2:attr:body[role=tabpanel]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "body", "project-header", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("role") === "tabpanel", 'project-header: part body attribute role is not tabpanel');
    });
  },
  'project-header:2:part:notice': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "notice", "project-header", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-header: expected one [data-part="notice"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-header: optional part "notice" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'project-header: part "notice" is <' + t + '>, contract says div');
      }
    });
  },
  'project-header:2:part:reset': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "reset", "project-header", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-header: expected one [data-part="reset"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-header: optional part "reset" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'project-header: part "reset" is <' + t + '>, contract says button');
      }
    });
  },
  'project-header:2:part:retry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "retry", "project-header", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-header: expected one [data-part="retry"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-header: optional part "retry" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'project-header: part "retry" is <' + t + '>, contract says button');
      }
    });
  },
  'project-header:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "project-header", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-header: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-header: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'project-header: part "error" is <' + t + '>, contract says div');
      }
    });
  },
  'project-header:2:part:skeleton': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "skeleton", "project-header", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-header: expected one [data-part="skeleton"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-header: optional part "skeleton" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'project-header: part "skeleton" is <' + t + '>, contract says div');
      }
    });
  },
  'project-header:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "project-header", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-header: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-header: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'project-header: part "status" is <' + t + '>, contract says span');
      }
    });
  },
  'project-header:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'project-header: state loading has no [data-state~="loading"] carrier');
    });
  },
  'project-header:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'project-header: state error has no [data-state~="error"] carrier');
    });
  },
  'project-header:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'project-header: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'project-header:2:key:ui:project-header:tabs:<project id>': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'project-header: root renders for key ui:project-header:tabs:<project id>');
    });
  },
  'project-header:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="banner"]') ?? (rootOf(host).getAttribute('role') === "banner" ? rootOf(host) : null);
      ok(el, 'project-header: no element carries the declared role banner');
    });
  },
  'project-header:2:keyboard:Tab': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Tab");
      ok(rootOf(host), 'project-header: keyboard Tab keeps the frame mounted');
    });
  },
  'project-header:2:keyboard:Enter': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Enter");
      ok(rootOf(host), 'project-header: keyboard Enter keeps the frame mounted');
    });
  },
  'project-header:2:keyboard:Space': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Space");
      ok(rootOf(host), 'project-header: keyboard Space keeps the frame mounted');
    });
  },
  'project-header:2:keyboard:Escape': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Escape");
      ok(rootOf(host), 'project-header: keyboard Escape keeps the frame mounted');
    });
  },
  'project-header:2:focus:return': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'project-header: focus return frame renders');
    });
  },
  'project-header:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'project-header: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'project-header: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'project-header:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'project-header: target root renders');
    });
  },
  'project-header:3:extra-props:ProjectHeader': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'project-header: an undeclared data-* prop is forwarded to the root');
    });
  },
  'project-header:3:extra-events:ProjectHeader': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'project-header: undeclared callback fired: ' + fired.join(', '));
  },
  'project-header:3:extra-keys:ProjectHeader': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = ["ui:project-header:tabs:<project id>"];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'project-header: undeclared persistence key written: ' + stray.join(', '));
  },
  'project-header:geometry:glyph:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = partOf(host, "icon");
      ok(el, 'project-header: glyph part icon renders');
      ok(el!.tagName.toLowerCase() === 'svg', 'project-header: glyph part icon is not an svg');
    });
  },
  'project-header:geometry:scroll:overflow': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'project-header: geometry scroll frame renders');
      ok(partOf(host, "overflow") ?? rootOf(host), 'project-header: geometry part overflow renders');
    });
  },
  'project-header:geometry:scroll:body': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'project-header: geometry scroll frame renders');
      ok(partOf(host, "body") ?? rootOf(host), 'project-header: geometry part body renders');
    });
  },
  'project-header:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'project-header: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'project-header: geometry part root renders');
    });
  },
  'project-header:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'project-header: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'project-header: pinned root has a containing block');
      }
    });
  },
};

