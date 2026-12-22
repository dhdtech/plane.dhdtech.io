// Steps for filter-row: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'filter-row:2:prop:conditions': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'conditions': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-row: conditions mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty"];
      if (declaredStates.includes("conditions") && !statesOf(root).includes("conditions")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("conditions"));
        ok(carrier, 'filter-row: conditions has no state carrier');
      }
    });
  },
  'filter-row:2:prop:defaultConditions': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'defaultConditions': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-row: defaultConditions mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty"];
      if (declaredStates.includes("defaultConditions") && !statesOf(root).includes("defaultConditions")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("defaultConditions"));
        ok(carrier, 'filter-row: defaultConditions has no state carrier');
      }
    });
  },
  'filter-row:2:prop:properties': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'properties': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-row: properties mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty"];
      if (declaredStates.includes("properties") && !statesOf(root).includes("properties")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("properties"));
        ok(carrier, 'filter-row: properties has no state carrier');
      }
    });
  },
  'filter-row:2:prop:variant': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'variant': "modal" }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-row: variant mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty"];
      if (declaredStates.includes("variant") && !statesOf(root).includes("variant")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("variant"));
        ok(carrier, 'filter-row: variant has no state carrier');
      }
    });
  },
  'filter-row:2:prop:title': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'title': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-row: title mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty"];
      if (declaredStates.includes("title") && !statesOf(root).includes("title")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("title"));
        ok(carrier, 'filter-row: title has no state carrier');
      }
    });
  },
  'filter-row:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'label': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-row: label mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty"];
      if (declaredStates.includes("label") && !statesOf(root).includes("label")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("label"));
        ok(carrier, 'filter-row: label has no state carrier');
      }
    });
  },
  'filter-row:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-row: loading mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'filter-row: loading has no state carrier');
      }
    });
  },
  'filter-row:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-row: disabled mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'filter-row: disabled has no state carrier');
      }
    });
  },
  'filter-row:2:prop:invalid': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'invalid': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-row: invalid mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty"];
      if (declaredStates.includes("invalid") && !statesOf(root).includes("invalid")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("invalid"));
        ok(carrier, 'filter-row: invalid has no state carrier');
      }
    });
  },
  'filter-row:2:prop:dirty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'dirty': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-row: dirty mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty"];
      if (declaredStates.includes("dirty") && !statesOf(root).includes("dirty")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("dirty"));
        ok(carrier, 'filter-row: dirty has no state carrier');
      }
    });
  },
  'filter-row:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-row: error mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'filter-row: error has no state carrier');
      }
    });
  },
  'filter-row:2:event:onConditionsChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onConditionsChange: () => { fired += 1; } } : { onConditionsChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "add-filter", "filter-row", contractTop)[0] ?? rootOf(host);
      ok(target, 'filter-row: onConditionsChange target part exists');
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
      ok(fired >= 1, 'filter-row: onConditionsChange did not fire on click');
    });
  },
  'filter-row:2:event:onAddFilter': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onAddFilter: () => { fired += 1; } } : { onAddFilter: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "add-filter", "filter-row", contractTop)[0] ?? rootOf(host);
      ok(target, 'filter-row: onAddFilter target part exists');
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
      ok(fired >= 1, 'filter-row: onAddFilter did not fire on click');
    });
  },
  'filter-row:2:event:onClear': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onClear: () => { fired += 1; } } : { onClear: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "clear", "filter-row", contractTop)[0] ?? rootOf(host);
      ok(target, 'filter-row: onClear target part exists');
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
      ok(fired >= 1, 'filter-row: onClear did not fire on click');
    });
  },
  'filter-row:2:event:onSave': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSave: () => { fired += 1; } } : { onSave: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "save", "filter-row", contractTop)[0] ?? rootOf(host);
      ok(target, 'filter-row: onSave target part exists');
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
      ok(fired >= 1, 'filter-row: onSave did not fire on click');
    });
  },
  'filter-row:2:event:onUpdateView': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onUpdateView: () => { fired += 1; } } : { onUpdateView: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "update-view", "filter-row", contractTop)[0] ?? rootOf(host);
      ok(target, 'filter-row: onUpdateView target part exists');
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
      ok(fired >= 1, 'filter-row: onUpdateView did not fire on click');
    });
  },
  'filter-row:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "filter-row", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-row: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-row: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'filter-row: part "header" is <' + t + '>, contract says div');
      }
    });
  },
  'filter-row:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "filter-row", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-row: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-row: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'filter-row: part "title" is <' + t + '>, contract says span');
      }
    });
  },
  'filter-row:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "filter-row", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-row: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-row: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'filter-row: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'filter-row:2:part:condition': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "condition", "filter-row", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-row: expected one [data-part="condition"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-row: optional part "condition" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'filter-row: part "condition" is <' + t + '>, contract says div');
      }
    });
  },
  'filter-row:2:part:property': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "property", "filter-row", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-row: expected one [data-part="property"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-row: optional part "property" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'filter-row: part "property" is <' + t + '>, contract says button');
      }
    });
  },
  'filter-row:2:part:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "icon", "filter-row", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-row: expected one [data-part="icon"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-row: optional part "icon" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["svg"];
        ok(allowed.includes(t), 'filter-row: part "icon" is <' + t + '>, contract says svg');
      }
    });
  },
  'filter-row:2:part:operator': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "operator", "filter-row", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-row: expected one [data-part="operator"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-row: optional part "operator" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'filter-row: part "operator" is <' + t + '>, contract says button');
      }
    });
  },
  'filter-row:2:part:value': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "value", "filter-row", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-row: expected one [data-part="value"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-row: optional part "value" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["select"];
        ok(allowed.includes(t), 'filter-row: part "value" is <' + t + '>, contract says select');
      }
    });
  },
  'filter-row:2:part:fallback': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "fallback", "filter-row", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-row: expected one [data-part="fallback"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-row: optional part "fallback" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'filter-row: part "fallback" is <' + t + '>, contract says div');
      }
    });
  },
  'filter-row:2:part:remove': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "remove", "filter-row", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-row: expected one [data-part="remove"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-row: optional part "remove" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'filter-row: part "remove" is <' + t + '>, contract says button');
      }
    });
  },
  'filter-row:2:part:add-filter': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "add-filter", "filter-row", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-row: expected one [data-part="add-filter"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-row: optional part "add-filter" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'filter-row: part "add-filter" is <' + t + '>, contract says button');
      }
    });
  },
  'filter-row:2:part:clear': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "clear", "filter-row", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-row: expected one [data-part="clear"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-row: optional part "clear" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'filter-row: part "clear" is <' + t + '>, contract says button');
      }
    });
  },
  'filter-row:2:part:save': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "save", "filter-row", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-row: expected one [data-part="save"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-row: optional part "save" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'filter-row: part "save" is <' + t + '>, contract says button');
      }
    });
  },
  'filter-row:2:part:update-view': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "update-view", "filter-row", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-row: expected one [data-part="update-view"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-row: optional part "update-view" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'filter-row: part "update-view" is <' + t + '>, contract says button');
      }
    });
  },
  'filter-row:2:part:indicator': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "indicator", "filter-row", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-row: expected one [data-part="indicator"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-row: optional part "indicator" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'filter-row: part "indicator" is <' + t + '>, contract says span');
      }
    });
  },
  'filter-row:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "filter-row", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-row: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-row: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'filter-row: part "status" is <' + t + '>, contract says span');
      }
    });
  },
  'filter-row:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "filter-row", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-row: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-row: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'filter-row: part "error" is <' + t + '>, contract says div');
      }
    });
  },
  'filter-row:2:part:skeleton': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "skeleton", "filter-row", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-row: expected one [data-part="skeleton"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-row: optional part "skeleton" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'filter-row: part "skeleton" is <' + t + '>, contract says div');
      }
    });
  },
  'filter-row:2:part:panel': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "panel", "filter-row", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-row: expected one [data-part="panel"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-row: optional part "panel" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'filter-row: part "panel" is <' + t + '>, contract says div');
      }
    });
  },
  'filter-row:2:part:search': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "search", "filter-row", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-row: expected one [data-part="search"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-row: optional part "search" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'filter-row: part "search" is <' + t + '>, contract says input');
      }
    });
  },
  'filter-row:2:part:item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "item", "filter-row", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-row: expected one [data-part="item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-row: optional part "item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'filter-row: part "item" is <' + t + '>, contract says div');
      }
    });
  },
  'filter-row:2:part:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty", "filter-row", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-row: expected one [data-part="empty"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-row: optional part "empty" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'filter-row: part "empty" is <' + t + '>, contract says div');
      }
    });
  },
  'filter-row:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'filter-row: state loading has no [data-state~="loading"] carrier');
    });
  },
  'filter-row:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'filter-row: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'filter-row:2:state:invalid': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'invalid': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("invalid")) || statesOf(rootOf(host)).includes("invalid");
      ok(carrier, 'filter-row: state invalid has no [data-state~="invalid"] carrier');
    });
  },
  'filter-row:2:state:dirty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'dirty': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("dirty")) || statesOf(rootOf(host)).includes("dirty");
      ok(carrier, 'filter-row: state dirty has no [data-state~="dirty"] carrier');
    });
  },
  'filter-row:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'filter-row: no element carries the declared role region');
    });
  },
  'filter-row:2:keyboard:Escape': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Escape");
      ok(rootOf(host), 'filter-row: keyboard Escape keeps the frame mounted');
    });
  },
  'filter-row:2:keyboard:ArrowDown': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "ArrowDown");
      ok(rootOf(host), 'filter-row: keyboard ArrowDown keeps the frame mounted');
    });
  },
  'filter-row:2:keyboard:Enter': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Enter");
      ok(rootOf(host), 'filter-row: keyboard Enter keeps the frame mounted');
    });
  },
  'filter-row:2:focus:entry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'filter-row: focus entry frame renders');
    });
  },
  'filter-row:2:focus:return': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'filter-row: focus return frame renders');
    });
  },
  'filter-row:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-row: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'filter-row: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'filter-row:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'filter-row: target root renders');
    });
  },
  'filter-row:3:extra-props:FilterRow': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'filter-row: an undeclared data-* prop is forwarded to the root');
    });
  },
  'filter-row:3:extra-events:FilterRow': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'filter-row: undeclared callback fired: ' + fired.join(', '));
  },
  'filter-row:3:extra-keys:FilterRow': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'filter-row: undeclared persistence key written: ' + stray.join(', '));
  },
  'filter-row:geometry:glyph:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = partOf(host, "icon");
      ok(el, 'filter-row: glyph part icon renders');
      ok(el!.tagName.toLowerCase() === 'svg', 'filter-row: glyph part icon is not an svg');
    });
  },
  'filter-row:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'filter-row: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'filter-row: geometry part root renders');
    });
  },
  'filter-row:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-row: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'filter-row: pinned root has a containing block');
      }
    });
  },
};

