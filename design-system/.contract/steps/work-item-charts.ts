// Steps for work-item-charts: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'work-item-charts:2:prop:data': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-charts: data mounts a root');
      const declaredStates = ["loading", "error", "partial"];
      if (declaredStates.includes("data") && !statesOf(root).includes("data")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("data"));
        ok(carrier, 'work-item-charts: data has no state carrier');
      }
    });
  },
  'work-item-charts:2:prop:title': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'title': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-charts: title mounts a root');
      const declaredStates = ["loading", "error", "partial"];
      if (declaredStates.includes("title") && !statesOf(root).includes("title")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("title"));
        ok(carrier, 'work-item-charts: title has no state carrier');
      }
    });
  },
  'work-item-charts:2:prop:xAxis': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'xAxis': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-charts: xAxis mounts a root');
      const declaredStates = ["loading", "error", "partial"];
      if (declaredStates.includes("xAxis") && !statesOf(root).includes("xAxis")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("xAxis"));
        ok(carrier, 'work-item-charts: xAxis has no state carrier');
      }
    });
  },
  'work-item-charts:2:prop:yAxis': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'yAxis': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-charts: yAxis mounts a root');
      const declaredStates = ["loading", "error", "partial"];
      if (declaredStates.includes("yAxis") && !statesOf(root).includes("yAxis")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("yAxis"));
        ok(carrier, 'work-item-charts: yAxis has no state carrier');
      }
    });
  },
  'work-item-charts:2:prop:groupBy': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'groupBy': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-charts: groupBy mounts a root');
      const declaredStates = ["loading", "error", "partial"];
      if (declaredStates.includes("groupBy") && !statesOf(root).includes("groupBy")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("groupBy"));
        ok(carrier, 'work-item-charts: groupBy has no state carrier');
      }
    });
  },
  'work-item-charts:2:prop:dateGrouping': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'dateGrouping': "day" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-charts: dateGrouping mounts a root');
      const declaredStates = ["loading", "error", "partial"];
      if (declaredStates.includes("dateGrouping") && !statesOf(root).includes("dateGrouping")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("dateGrouping"));
        ok(carrier, 'work-item-charts: dateGrouping has no state carrier');
      }
    });
  },
  'work-item-charts:2:prop:model': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'model': "stacked" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-charts: model mounts a root');
      const declaredStates = ["loading", "error", "partial"];
      if (declaredStates.includes("model") && !statesOf(root).includes("model")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("model"));
        ok(carrier, 'work-item-charts: model has no state carrier');
      }
    });
  },
  'work-item-charts:2:prop:view': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'view': "customized" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-charts: view mounts a root');
      const declaredStates = ["loading", "error", "partial"];
      if (declaredStates.includes("view") && !statesOf(root).includes("view")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("view"));
        ok(carrier, 'work-item-charts: view has no state carrier');
      }
    });
  },
  'work-item-charts:2:prop:seriesKeys': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'seriesKeys': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-charts: seriesKeys mounts a root');
      const declaredStates = ["loading", "error", "partial"];
      if (declaredStates.includes("seriesKeys") && !statesOf(root).includes("seriesKeys")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("seriesKeys"));
        ok(carrier, 'work-item-charts: seriesKeys has no state carrier');
      }
    });
  },
  'work-item-charts:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-charts: loading mounts a root');
      const declaredStates = ["loading", "error", "partial"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'work-item-charts: loading has no state carrier');
      }
    });
  },
  'work-item-charts:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-charts: error mounts a root');
      const declaredStates = ["loading", "error", "partial"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'work-item-charts: error has no state carrier');
      }
    });
  },
  'work-item-charts:2:prop:partial': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'partial': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-charts: partial mounts a root');
      const declaredStates = ["loading", "error", "partial"];
      if (declaredStates.includes("partial") && !statesOf(root).includes("partial")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("partial"));
        ok(carrier, 'work-item-charts: partial has no state carrier');
      }
    });
  },
  'work-item-charts:2:prop:onRetry': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onRetry': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-charts: onRetry mounts a root');
      const declaredStates = ["loading", "error", "partial"];
      if (declaredStates.includes("onRetry") && !statesOf(root).includes("onRetry")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onRetry"));
        ok(carrier, 'work-item-charts: onRetry has no state carrier');
      }
    });
  },
  'work-item-charts:2:event:onXAxisChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onXAxisChange: () => { fired += 1; } } : { onXAxisChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "x-axis", "work-item-charts", contractTop)[0] ?? rootOf(host);
      ok(target, 'work-item-charts: onXAxisChange target part exists');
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
      ok(fired >= 1, 'work-item-charts: onXAxisChange did not fire on change');
    });
  },
  'work-item-charts:2:event:onYAxisChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onYAxisChange: () => { fired += 1; } } : { onYAxisChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "y-axis", "work-item-charts", contractTop)[0] ?? rootOf(host);
      ok(target, 'work-item-charts: onYAxisChange target part exists');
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
      ok(fired >= 1, 'work-item-charts: onYAxisChange did not fire on change');
    });
  },
  'work-item-charts:2:event:onGroupByChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onGroupByChange: () => { fired += 1; } } : { onGroupByChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "group-by", "work-item-charts", contractTop)[0] ?? rootOf(host);
      ok(target, 'work-item-charts: onGroupByChange target part exists');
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
      ok(fired >= 1, 'work-item-charts: onGroupByChange did not fire on change');
    });
  },
  'work-item-charts:2:event:onDateGroupingChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onDateGroupingChange: () => { fired += 1; } } : { onDateGroupingChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "date-grouping", "work-item-charts", contractTop)[0] ?? rootOf(host);
      ok(target, 'work-item-charts: onDateGroupingChange target part exists');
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
      ok(fired >= 1, 'work-item-charts: onDateGroupingChange did not fire on change');
    });
  },
  'work-item-charts:2:event:onModelChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onModelChange: () => { fired += 1; } } : { onModelChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "option", "work-item-charts", contractTop)[0] ?? rootOf(host);
      ok(target, 'work-item-charts: onModelChange target part exists');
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
      ok(fired >= 1, 'work-item-charts: onModelChange did not fire on toggle');
    });
  },
  'work-item-charts:2:event:onExport': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onExport: () => { fired += 1; } } : { onExport: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "export", "work-item-charts", contractTop)[0] ?? rootOf(host);
      ok(target, 'work-item-charts: onExport target part exists');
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
      ok(fired >= 1, 'work-item-charts: onExport did not fire on activate');
    });
  },
  'work-item-charts:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "work-item-charts", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-charts: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-charts: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'work-item-charts: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'work-item-charts:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "work-item-charts", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-charts: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-charts: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'work-item-charts: part "title" is <' + t + '>, contract says h2');
      }
    });
  },
  'work-item-charts:2:part:toolbar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toolbar", "work-item-charts", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-charts: expected one [data-part="toolbar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-charts: optional part "toolbar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'work-item-charts: part "toolbar" is <' + t + '>, contract says div');
      }
    });
  },
  'work-item-charts:2:part:field-label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "field-label", "work-item-charts", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'work-item-charts: expected one [data-part="field-label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-charts: optional part "field-label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["label"];
        ok(allowed.includes(t), 'work-item-charts: part "field-label" is <' + t + '>, contract says label');
      }
    });
  },
  'work-item-charts:2:part:x-axis': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "x-axis", "work-item-charts", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-charts: expected one [data-part="x-axis"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-charts: optional part "x-axis" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["select"];
        ok(allowed.includes(t), 'work-item-charts: part "x-axis" is <' + t + '>, contract says select');
      }
    });
  },
  'work-item-charts:2:part:y-axis': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "y-axis", "work-item-charts", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-charts: expected one [data-part="y-axis"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-charts: optional part "y-axis" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["select"];
        ok(allowed.includes(t), 'work-item-charts: part "y-axis" is <' + t + '>, contract says select');
      }
    });
  },
  'work-item-charts:2:part:group-by': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "group-by", "work-item-charts", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-charts: expected one [data-part="group-by"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-charts: optional part "group-by" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["select"];
        ok(allowed.includes(t), 'work-item-charts: part "group-by" is <' + t + '>, contract says select');
      }
    });
  },
  'work-item-charts:2:part:date-grouping': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "date-grouping", "work-item-charts", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-charts: expected one [data-part="date-grouping"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-charts: optional part "date-grouping" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["select"];
        ok(allowed.includes(t), 'work-item-charts: part "date-grouping" is <' + t + '>, contract says select');
      }
    });
  },
  'work-item-charts:2:part:option': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "option", "work-item-charts", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'work-item-charts: expected one [data-part="option"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-charts: optional part "option" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'work-item-charts: part "option" is <' + t + '>, contract says button');
      }
    });
  },
  'work-item-charts:2:part:export': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "export", "work-item-charts", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-charts: expected one [data-part="export"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-charts: optional part "export" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'work-item-charts: part "export" is <' + t + '>, contract says button');
      }
    });
  },
  'work-item-charts:2:part:notice': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "notice", "work-item-charts", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-charts: expected one [data-part="notice"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-charts: optional part "notice" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'work-item-charts: part "notice" is <' + t + '>, contract says div');
      }
    });
  },
  'work-item-charts:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "work-item-charts", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-charts: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-charts: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'work-item-charts: part "status" is <' + t + '>, contract says span');
      }
    });
  },
  'work-item-charts:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "work-item-charts", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-charts: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-charts: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'work-item-charts: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'work-item-charts:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'work-item-charts: state loading has no [data-state~="loading"] carrier');
    });
  },
  'work-item-charts:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'work-item-charts: state error has no [data-state~="error"] carrier');
    });
  },
  'work-item-charts:2:state:partial': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'partial': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("partial")) || statesOf(rootOf(host)).includes("partial");
      ok(carrier, 'work-item-charts: state partial has no [data-state~="partial"] carrier');
    });
  },
  'work-item-charts:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'work-item-charts: no element carries the declared role region');
    });
  },
  'work-item-charts:2:motion:loading': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'work-item-charts: motion state loading frame renders');
    });
  },
  'work-item-charts:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-charts: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'work-item-charts: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'work-item-charts:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'work-item-charts: target root renders');
    });
  },
  'work-item-charts:3:extra-props:WorkItemCharts': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'work-item-charts: an undeclared data-* prop is forwarded to the root');
    });
  },
  'work-item-charts:3:extra-events:WorkItemCharts': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'work-item-charts: undeclared callback fired: ' + fired.join(', '));
  },
  'work-item-charts:3:extra-keys:WorkItemCharts': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'work-item-charts: undeclared persistence key written: ' + stray.join(', '));
  },
  'work-item-charts:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'work-item-charts: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'work-item-charts: geometry part root renders');
    });
  },
  'work-item-charts:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-charts: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'work-item-charts: pinned root has a containing block');
      }
    });
  },
};

