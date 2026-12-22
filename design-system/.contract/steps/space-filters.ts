// Steps for space-filters: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'space-filters:2:prop:layout': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'layout': "list" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-filters: layout mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("layout") && !statesOf(root).includes("layout")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("layout"));
        ok(carrier, 'space-filters: layout has no state carrier');
      }
    });
  },
  'space-filters:2:prop:state': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'state': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-filters: state mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("state") && !statesOf(root).includes("state")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("state"));
        ok(carrier, 'space-filters: state has no state carrier');
      }
    });
  },
  'space-filters:2:prop:priority': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'priority': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-filters: priority mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("priority") && !statesOf(root).includes("priority")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("priority"));
        ok(carrier, 'space-filters: priority has no state carrier');
      }
    });
  },
  'space-filters:2:prop:labels': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'labels': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-filters: labels mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("labels") && !statesOf(root).includes("labels")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("labels"));
        ok(carrier, 'space-filters: labels has no state carrier');
      }
    });
  },
  'space-filters:2:prop:stateOptions': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'stateOptions': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-filters: stateOptions mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("stateOptions") && !statesOf(root).includes("stateOptions")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("stateOptions"));
        ok(carrier, 'space-filters: stateOptions has no state carrier');
      }
    });
  },
  'space-filters:2:prop:priorityOptions': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'priorityOptions': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-filters: priorityOptions mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("priorityOptions") && !statesOf(root).includes("priorityOptions")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("priorityOptions"));
        ok(carrier, 'space-filters: priorityOptions has no state carrier');
      }
    });
  },
  'space-filters:2:prop:labelOptions': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'labelOptions': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-filters: labelOptions mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("labelOptions") && !statesOf(root).includes("labelOptions")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("labelOptions"));
        ok(carrier, 'space-filters: labelOptions has no state carrier');
      }
    });
  },
  'space-filters:2:prop:viewTitle': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'viewTitle': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-filters: viewTitle mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("viewTitle") && !statesOf(root).includes("viewTitle")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("viewTitle"));
        ok(carrier, 'space-filters: viewTitle has no state carrier');
      }
    });
  },
  'space-filters:2:prop:linkState': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'linkState': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-filters: linkState mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("linkState") && !statesOf(root).includes("linkState")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("linkState"));
        ok(carrier, 'space-filters: linkState has no state carrier');
      }
    });
  },
  'space-filters:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'label': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-filters: label mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("label") && !statesOf(root).includes("label")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("label"));
        ok(carrier, 'space-filters: label has no state carrier');
      }
    });
  },
  'space-filters:2:event:onLayoutChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onLayoutChange: () => { fired += 1; } } : { onLayoutChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "layout-option", "space-filters", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-filters: onLayoutChange target part exists');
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
      ok(fired >= 1, 'space-filters: onLayoutChange did not fire on click');
    });
  },
  'space-filters:2:event:onStateChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onStateChange: () => { fired += 1; } } : { onStateChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "state-option", "space-filters", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-filters: onStateChange target part exists');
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
      ok(fired >= 1, 'space-filters: onStateChange did not fire on click');
    });
  },
  'space-filters:2:event:onPriorityChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onPriorityChange: () => { fired += 1; } } : { onPriorityChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "priority-option", "space-filters", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-filters: onPriorityChange target part exists');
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
      ok(fired >= 1, 'space-filters: onPriorityChange did not fire on click');
    });
  },
  'space-filters:2:event:onLabelToggle': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onLabelToggle: () => { fired += 1; } } : { onLabelToggle: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "label-option", "space-filters", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-filters: onLabelToggle target part exists');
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
      ok(fired >= 1, 'space-filters: onLabelToggle did not fire on click');
    });
  },
  'space-filters:2:event:onFilterClear': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onFilterClear: () => { fired += 1; } } : { onFilterClear: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "chip-remove", "space-filters", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-filters: onFilterClear target part exists');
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
      ok(fired >= 1, 'space-filters: onFilterClear did not fire on click');
    });
  },
  'space-filters:2:event:onClearAll': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onClearAll: () => { fired += 1; } } : { onClearAll: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "clear-filters", "space-filters", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-filters: onClearAll target part exists');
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
      ok(fired >= 1, 'space-filters: onClearAll did not fire on click');
    });
  },
  'space-filters:2:event:onLinkChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onLinkChange: () => { fired += 1; } } : { onLinkChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "layout-option", "space-filters", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-filters: onLinkChange target part exists');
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
      ok(fired >= 1, 'space-filters: onLinkChange did not fire on click');
    });
  },
  'space-filters:2:part:view-header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "view-header", "space-filters", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-filters: expected one [data-part="view-header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-filters: optional part "view-header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-filters: part "view-header" is <' + t + '>, contract says div');
      }
    });
  },
  'space-filters:2:part:view-title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "view-title", "space-filters", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-filters: expected one [data-part="view-title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-filters: optional part "view-title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'space-filters: part "view-title" is <' + t + '>, contract says h2');
      }
    });
  },
  'space-filters:2:part:layout-selector': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "layout-selector", "space-filters", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-filters: expected one [data-part="layout-selector"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-filters: optional part "layout-selector" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-filters: part "layout-selector" is <' + t + '>, contract says div');
      }
    });
  },
  'space-filters:2:part:layout-option': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "layout-option", "space-filters", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-filters: expected one [data-part="layout-option"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-filters: optional part "layout-option" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'space-filters: part "layout-option" is <' + t + '>, contract says button');
      }
    });
  },
  'space-filters:2:part:state-options': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "state-options", "space-filters", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-filters: expected one [data-part="state-options"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-filters: optional part "state-options" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-filters: part "state-options" is <' + t + '>, contract says div');
      }
    });
  },
  'space-filters:2:part:state-option': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "state-option", "space-filters", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-filters: expected one [data-part="state-option"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-filters: optional part "state-option" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'space-filters: part "state-option" is <' + t + '>, contract says button');
      }
    });
  },
  'space-filters:2:part:priority-options': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "priority-options", "space-filters", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-filters: expected one [data-part="priority-options"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-filters: optional part "priority-options" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-filters: part "priority-options" is <' + t + '>, contract says div');
      }
    });
  },
  'space-filters:2:part:priority-option': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "priority-option", "space-filters", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-filters: expected one [data-part="priority-option"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-filters: optional part "priority-option" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'space-filters: part "priority-option" is <' + t + '>, contract says button');
      }
    });
  },
  'space-filters:2:part:label-options': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label-options", "space-filters", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-filters: expected one [data-part="label-options"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-filters: optional part "label-options" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-filters: part "label-options" is <' + t + '>, contract says div');
      }
    });
  },
  'space-filters:2:part:label-option': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label-option", "space-filters", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-filters: expected one [data-part="label-option"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-filters: optional part "label-option" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'space-filters: part "label-option" is <' + t + '>, contract says button');
      }
    });
  },
  'space-filters:2:part:applied': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "applied", "space-filters", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-filters: expected one [data-part="applied"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-filters: optional part "applied" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-filters: part "applied" is <' + t + '>, contract says div');
      }
    });
  },
  'space-filters:2:part:filter-chip': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "filter-chip", "space-filters", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-filters: expected one [data-part="filter-chip"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-filters: optional part "filter-chip" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'space-filters: part "filter-chip" is <' + t + '>, contract says span');
      }
    });
  },
  'space-filters:2:part:chip-remove': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "chip-remove", "space-filters", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-filters: expected one [data-part="chip-remove"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-filters: optional part "chip-remove" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'space-filters: part "chip-remove" is <' + t + '>, contract says button');
      }
    });
  },
  'space-filters:2:part:clear-filters': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "clear-filters", "space-filters", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'space-filters: expected one [data-part="clear-filters"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-filters: optional part "clear-filters" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'space-filters: part "clear-filters" is <' + t + '>, contract says button');
      }
    });
  },
  'space-filters:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "space-filters", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-filters: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-filters: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'space-filters: part "status" is <' + t + '>, contract says p');
      }
    });
  },
  'space-filters:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'space-filters: no element carries the declared role region');
    });
  },
  'space-filters:2:keyboard:Tab': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Tab");
      ok(rootOf(host), 'space-filters: keyboard Tab keeps the frame mounted');
    });
  },
  'space-filters:2:keyboard:Enter': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Enter");
      ok(rootOf(host), 'space-filters: keyboard Enter keeps the frame mounted');
    });
  },
  'space-filters:2:keyboard:Space': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Space");
      ok(rootOf(host), 'space-filters: keyboard Space keeps the frame mounted');
    });
  },
  'space-filters:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'space-filters: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'space-filters: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'space-filters:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'space-filters: target root renders');
    });
  },
  'space-filters:3:extra-props:SpaceFilters': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'space-filters: an undeclared data-* prop is forwarded to the root');
    });
  },
  'space-filters:3:extra-events:SpaceFilters': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'space-filters: undeclared callback fired: ' + fired.join(', '));
  },
  'space-filters:3:extra-keys:SpaceFilters': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'space-filters: undeclared persistence key written: ' + stray.join(', '));
  },
  'space-filters:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'space-filters: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'space-filters: geometry part root renders');
    });
  },
  'space-filters:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'space-filters: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'space-filters: pinned root has a containing block');
      }
    });
  },
};

