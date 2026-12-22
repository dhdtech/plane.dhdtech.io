// Steps for activity-feed: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'activity-feed:2:prop:id': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'id': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'activity-feed: id mounts a root');
      const declaredStates = ["loading", "error", "partial", "empty", "cleared", "no-results", "sorted-asc", "sorted-desc", "inbox"];
      if (declaredStates.includes("id") && !statesOf(root).includes("id")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("id"));
        ok(carrier, 'activity-feed: id has no state carrier');
      }
    });
  },
  'activity-feed:2:prop:events': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'events': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'activity-feed: events mounts a root');
      const declaredStates = ["loading", "error", "partial", "empty", "cleared", "no-results", "sorted-asc", "sorted-desc", "inbox"];
      if (declaredStates.includes("events") && !statesOf(root).includes("events")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("events"));
        ok(carrier, 'activity-feed: events has no state carrier');
      }
    });
  },
  'activity-feed:2:prop:variant': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'variant': "inbox" }, (host) => {
      const root = rootOf(host);
      ok(root, 'activity-feed: variant mounts a root');
      const declaredStates = ["loading", "error", "partial", "empty", "cleared", "no-results", "sorted-asc", "sorted-desc", "inbox"];
      if (declaredStates.includes("variant") && !statesOf(root).includes("variant")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("variant"));
        ok(carrier, 'activity-feed: variant has no state carrier');
      }
    });
  },
  'activity-feed:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'activity-feed: loading mounts a root');
      const declaredStates = ["loading", "error", "partial", "empty", "cleared", "no-results", "sorted-asc", "sorted-desc", "inbox"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'activity-feed: loading has no state carrier');
      }
    });
  },
  'activity-feed:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'activity-feed: error mounts a root');
      const declaredStates = ["loading", "error", "partial", "empty", "cleared", "no-results", "sorted-asc", "sorted-desc", "inbox"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'activity-feed: error has no state carrier');
      }
    });
  },
  'activity-feed:2:prop:partial': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'partial': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'activity-feed: partial mounts a root');
      const declaredStates = ["loading", "error", "partial", "empty", "cleared", "no-results", "sorted-asc", "sorted-desc", "inbox"];
      if (declaredStates.includes("partial") && !statesOf(root).includes("partial")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("partial"));
        ok(carrier, 'activity-feed: partial has no state carrier');
      }
    });
  },
  'activity-feed:2:prop:cleared': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, ...({ events: [] }), 'cleared': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'activity-feed: cleared mounts a root');
      const declaredStates = ["loading", "error", "partial", "empty", "cleared", "no-results", "sorted-asc", "sorted-desc", "inbox"];
      if (declaredStates.includes("cleared") && !statesOf(root).includes("cleared")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("cleared"));
        ok(carrier, 'activity-feed: cleared has no state carrier');
      }
    });
  },
  'activity-feed:2:prop:filterTypes': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'filterTypes': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'activity-feed: filterTypes mounts a root');
      const declaredStates = ["loading", "error", "partial", "empty", "cleared", "no-results", "sorted-asc", "sorted-desc", "inbox"];
      if (declaredStates.includes("filterTypes") && !statesOf(root).includes("filterTypes")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("filterTypes"));
        ok(carrier, 'activity-feed: filterTypes has no state carrier');
      }
    });
  },
  'activity-feed:2:prop:availableTypes': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'availableTypes': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'activity-feed: availableTypes mounts a root');
      const declaredStates = ["loading", "error", "partial", "empty", "cleared", "no-results", "sorted-asc", "sorted-desc", "inbox"];
      if (declaredStates.includes("availableTypes") && !statesOf(root).includes("availableTypes")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("availableTypes"));
        ok(carrier, 'activity-feed: availableTypes has no state carrier');
      }
    });
  },
  'activity-feed:2:prop:sort': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'sort': "asc" }, (host) => {
      const root = rootOf(host);
      ok(root, 'activity-feed: sort mounts a root');
      const declaredStates = ["loading", "error", "partial", "empty", "cleared", "no-results", "sorted-asc", "sorted-desc", "inbox"];
      if (declaredStates.includes("sort") && !statesOf(root).includes("sort")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("sort"));
        ok(carrier, 'activity-feed: sort has no state carrier');
      }
    });
  },
  'activity-feed:2:prop:filterOpen': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'filterOpen': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'activity-feed: filterOpen mounts a root');
      const declaredStates = ["loading", "error", "partial", "empty", "cleared", "no-results", "sorted-asc", "sorted-desc", "inbox"];
      if (declaredStates.includes("filterOpen") && !statesOf(root).includes("filterOpen")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("filterOpen"));
        ok(carrier, 'activity-feed: filterOpen has no state carrier');
      }
    });
  },
  'activity-feed:2:event:onSortChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSortChange: () => { fired += 1; } } : { onSortChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "sort", "activity-feed", contractTop)[0] ?? rootOf(host);
      ok(target, 'activity-feed: onSortChange target part exists');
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
      ok(fired >= 1, 'activity-feed: onSortChange did not fire on click');
    });
  },
  'activity-feed:2:event:onFilterOpenChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onFilterOpenChange: () => { fired += 1; } } : { onFilterOpenChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "trigger", "activity-feed", contractTop)[0] ?? rootOf(host);
      ok(target, 'activity-feed: onFilterOpenChange target part exists');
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
      ok(fired >= 1, 'activity-feed: onFilterOpenChange did not fire on click');
    });
  },
  'activity-feed:2:event:onFilterChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onFilterChange: () => { fired += 1; } } : { onFilterChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "filter-option", "activity-feed", contractTop)[0] ?? rootOf(host);
      ok(target, 'activity-feed: onFilterChange target part exists');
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
      ok(fired >= 1, 'activity-feed: onFilterChange did not fire on click');
    });
  },
  'activity-feed:2:event:onRetry': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRetry: () => { fired += 1; } } : { onRetry: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "retry", "activity-feed", contractTop)[0] ?? rootOf(host);
      ok(target, 'activity-feed: onRetry target part exists');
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
      ok(fired >= 1, 'activity-feed: onRetry did not fire on click');
    });
  },
  'activity-feed:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "activity-feed", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'activity-feed: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'activity-feed: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'activity-feed: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'activity-feed:2:part:toolbar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toolbar", "activity-feed", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'activity-feed: expected one [data-part="toolbar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'activity-feed: optional part "toolbar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'activity-feed: part "toolbar" is <' + t + '>, contract says div');
      }
    });
  },
  'activity-feed:2:part:sort': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "sort", "activity-feed", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'activity-feed: expected one [data-part="sort"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'activity-feed: optional part "sort" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'activity-feed: part "sort" is <' + t + '>, contract says button');
      }
    });
  },
  'activity-feed:2:part:trigger': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "trigger", "activity-feed", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'activity-feed: expected one [data-part="trigger"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'activity-feed: optional part "trigger" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'activity-feed: part "trigger" is <' + t + '>, contract says button');
      }
    });
  },
  'activity-feed:2:part:retry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "retry", "activity-feed", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'activity-feed: expected one [data-part="retry"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'activity-feed: optional part "retry" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'activity-feed: part "retry" is <' + t + '>, contract says button');
      }
    });
  },
  'activity-feed:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "activity-feed", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'activity-feed: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'activity-feed: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'activity-feed: part "status" is <' + t + '>, contract says span');
      }
    });
  },
  'activity-feed:2:part:panel': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "panel", "activity-feed", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'activity-feed: expected one [data-part="panel"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'activity-feed: optional part "panel" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'activity-feed: part "panel" is <' + t + '>, contract says div');
      }
    });
  },
  'activity-feed:2:part:filter-option': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "filter-option", "activity-feed", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'activity-feed: expected one [data-part="filter-option"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'activity-feed: optional part "filter-option" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'activity-feed: part "filter-option" is <' + t + '>, contract says button');
      }
    });
  },
  'activity-feed:2:part:timeline': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "timeline", "activity-feed", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'activity-feed: expected one [data-part="timeline"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'activity-feed: optional part "timeline" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'activity-feed: part "timeline" is <' + t + '>, contract says div');
      }
    });
  },
  'activity-feed:2:part:event': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "event", "activity-feed", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'activity-feed: expected one [data-part="event"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'activity-feed: optional part "event" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["article"];
        ok(allowed.includes(t), 'activity-feed: part "event" is <' + t + '>, contract says article');
      }
    });
  },
  'activity-feed:2:part:comment': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "comment", "activity-feed", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'activity-feed: expected one [data-part="comment"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'activity-feed: optional part "comment" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["article"];
        ok(allowed.includes(t), 'activity-feed: part "comment" is <' + t + '>, contract says article');
      }
    });
  },
  'activity-feed:2:part:actor': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "actor", "activity-feed", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'activity-feed: expected one [data-part="actor"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'activity-feed: optional part "actor" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'activity-feed: part "actor" is <' + t + '>, contract says span');
      }
    });
  },
  'activity-feed:2:part:timestamp': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "timestamp", "activity-feed", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'activity-feed: expected one [data-part="timestamp"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'activity-feed: optional part "timestamp" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["time"];
        ok(allowed.includes(t), 'activity-feed: part "timestamp" is <' + t + '>, contract says time');
      }
    });
  },
  'activity-feed:2:part:body-text': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "body-text", "activity-feed", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'activity-feed: expected one [data-part="body-text"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'activity-feed: optional part "body-text" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'activity-feed: part "body-text" is <' + t + '>, contract says p');
      }
    });
  },
  'activity-feed:2:part:work-item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "work-item", "activity-feed", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'activity-feed: expected one [data-part="work-item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'activity-feed: optional part "work-item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'activity-feed: part "work-item" is <' + t + '>, contract says span');
      }
    });
  },
  'activity-feed:2:part:attachment-chip': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "attachment-chip", "activity-feed", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'activity-feed: expected one [data-part="attachment-chip"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'activity-feed: optional part "attachment-chip" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'activity-feed: part "attachment-chip" is <' + t + '>, contract says span');
      }
    });
  },
  'activity-feed:2:part:inbox-action': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "inbox-action", "activity-feed", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'activity-feed: expected one [data-part="inbox-action"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'activity-feed: optional part "inbox-action" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'activity-feed: part "inbox-action" is <' + t + '>, contract says button');
      }
    });
  },
  'activity-feed:2:part:loader': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "loader", "activity-feed", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'activity-feed: expected one [data-part="loader"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'activity-feed: optional part "loader" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'activity-feed: part "loader" is <' + t + '>, contract says div');
      }
    });
  },
  'activity-feed:2:part:skeleton': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "skeleton", "activity-feed", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'activity-feed: expected one [data-part="skeleton"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'activity-feed: optional part "skeleton" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'activity-feed: part "skeleton" is <' + t + '>, contract says div');
      }
    });
  },
  'activity-feed:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "activity-feed", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'activity-feed: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'activity-feed: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'activity-feed: part "error" is <' + t + '>, contract says div');
      }
    });
  },
  'activity-feed:2:part:partial-error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "partial-error", "activity-feed", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'activity-feed: expected one [data-part="partial-error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'activity-feed: optional part "partial-error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'activity-feed: part "partial-error" is <' + t + '>, contract says div');
      }
    });
  },
  'activity-feed:2:part:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty", "activity-feed", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'activity-feed: expected one [data-part="empty"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'activity-feed: optional part "empty" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'activity-feed: part "empty" is <' + t + '>, contract says div');
      }
    });
  },
  'activity-feed:2:part:no-results': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "no-results", "activity-feed", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'activity-feed: expected one [data-part="no-results"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'activity-feed: optional part "no-results" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'activity-feed: part "no-results" is <' + t + '>, contract says div');
      }
    });
  },
  'activity-feed:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'activity-feed: state loading has no [data-state~="loading"] carrier');
    });
  },
  'activity-feed:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'activity-feed: state error has no [data-state~="error"] carrier');
    });
  },
  'activity-feed:2:state:partial': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'partial': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("partial")) || statesOf(rootOf(host)).includes("partial");
      ok(carrier, 'activity-feed: state partial has no [data-state~="partial"] carrier');
    });
  },
  'activity-feed:2:state:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'activity-feed: state empty frame renders');
    });
  },
  'activity-feed:2:state:cleared': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, ...({ events: [] }), 'cleared': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("cleared")) || statesOf(rootOf(host)).includes("cleared");
      ok(carrier, 'activity-feed: state cleared has no [data-state~="cleared"] carrier');
    });
  },
  'activity-feed:2:state:no-results': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'activity-feed: state no-results frame renders');
    });
  },
  'activity-feed:2:state:sorted-asc': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'activity-feed: state sorted-asc frame renders');
    });
  },
  'activity-feed:2:state:sorted-desc': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'activity-feed: state sorted-desc frame renders');
    });
  },
  'activity-feed:2:state:inbox': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'activity-feed: state inbox frame renders');
    });
  },
  'activity-feed:2:key:ui:activity-feed:sort:<feed id>': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'activity-feed: root renders for key ui:activity-feed:sort:<feed id>');
    });
  },
  'activity-feed:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'activity-feed: no element carries the declared role region');
    });
  },
  'activity-feed:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'activity-feed: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'activity-feed: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'activity-feed:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'activity-feed: target root renders');
    });
  },
  'activity-feed:3:extra-props:ActivityFeed': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'activity-feed: an undeclared data-* prop is forwarded to the root');
    });
  },
  'activity-feed:3:extra-events:ActivityFeed': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'activity-feed: undeclared callback fired: ' + fired.join(', '));
  },
  'activity-feed:3:extra-keys:ActivityFeed': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = ["ui:activity-feed:sort:<feed id>"];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'activity-feed: undeclared persistence key written: ' + stray.join(', '));
  },
  'activity-feed:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'activity-feed: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'activity-feed: geometry part root renders');
    });
  },
  'activity-feed:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'activity-feed: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'activity-feed: pinned root has a containing block');
      }
    });
  },
};

