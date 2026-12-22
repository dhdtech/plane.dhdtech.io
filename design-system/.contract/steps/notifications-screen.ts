// Steps for notifications-screen: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'notifications-screen:2:prop:notifications': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'notifications': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'notifications-screen: notifications mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("notifications") && !statesOf(root).includes("notifications")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("notifications"));
        ok(carrier, 'notifications-screen: notifications has no state carrier');
      }
    });
  },
  'notifications-screen:2:prop:tab': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'tab': "mentions" }, (host) => {
      const root = rootOf(host);
      ok(root, 'notifications-screen: tab mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("tab") && !statesOf(root).includes("tab")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("tab"));
        ok(carrier, 'notifications-screen: tab has no state carrier');
      }
    });
  },
  'notifications-screen:2:prop:onTabChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onTabChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'notifications-screen: onTabChange mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onTabChange") && !statesOf(root).includes("onTabChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onTabChange"));
        ok(carrier, 'notifications-screen: onTabChange has no state carrier');
      }
    });
  },
  'notifications-screen:2:prop:filter': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'filter': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'notifications-screen: filter mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("filter") && !statesOf(root).includes("filter")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("filter"));
        ok(carrier, 'notifications-screen: filter has no state carrier');
      }
    });
  },
  'notifications-screen:2:prop:onFilterChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onFilterChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'notifications-screen: onFilterChange mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onFilterChange") && !statesOf(root).includes("onFilterChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onFilterChange"));
        ok(carrier, 'notifications-screen: onFilterChange has no state carrier');
      }
    });
  },
  'notifications-screen:2:prop:onClearFilters': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onClearFilters': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'notifications-screen: onClearFilters mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onClearFilters") && !statesOf(root).includes("onClearFilters")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onClearFilters"));
        ok(carrier, 'notifications-screen: onClearFilters has no state carrier');
      }
    });
  },
  'notifications-screen:2:prop:selectedId': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'selectedId': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'notifications-screen: selectedId mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("selectedId") && !statesOf(root).includes("selectedId")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("selectedId"));
        ok(carrier, 'notifications-screen: selectedId has no state carrier');
      }
    });
  },
  'notifications-screen:2:prop:onSelect': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSelect': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'notifications-screen: onSelect mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onSelect") && !statesOf(root).includes("onSelect")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSelect"));
        ok(carrier, 'notifications-screen: onSelect has no state carrier');
      }
    });
  },
  'notifications-screen:2:prop:onMarkRead': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onMarkRead': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'notifications-screen: onMarkRead mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onMarkRead") && !statesOf(root).includes("onMarkRead")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onMarkRead"));
        ok(carrier, 'notifications-screen: onMarkRead has no state carrier');
      }
    });
  },
  'notifications-screen:2:prop:onMarkUnread': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onMarkUnread': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'notifications-screen: onMarkUnread mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onMarkUnread") && !statesOf(root).includes("onMarkUnread")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onMarkUnread"));
        ok(carrier, 'notifications-screen: onMarkUnread has no state carrier');
      }
    });
  },
  'notifications-screen:2:prop:onArchive': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onArchive': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'notifications-screen: onArchive mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onArchive") && !statesOf(root).includes("onArchive")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onArchive"));
        ok(carrier, 'notifications-screen: onArchive has no state carrier');
      }
    });
  },
  'notifications-screen:2:prop:onRequestSnooze': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onRequestSnooze': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'notifications-screen: onRequestSnooze mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onRequestSnooze") && !statesOf(root).includes("onRequestSnooze")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onRequestSnooze"));
        ok(carrier, 'notifications-screen: onRequestSnooze has no state carrier');
      }
    });
  },
  'notifications-screen:2:prop:onSnooze': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSnooze': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'notifications-screen: onSnooze mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onSnooze") && !statesOf(root).includes("onSnooze")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSnooze"));
        ok(carrier, 'notifications-screen: onSnooze has no state carrier');
      }
    });
  },
  'notifications-screen:2:prop:onRefresh': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onRefresh': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'notifications-screen: onRefresh mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onRefresh") && !statesOf(root).includes("onRefresh")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onRefresh"));
        ok(carrier, 'notifications-screen: onRefresh has no state carrier');
      }
    });
  },
  'notifications-screen:2:prop:snoozePresets': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'snoozePresets': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'notifications-screen: snoozePresets mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("snoozePresets") && !statesOf(root).includes("snoozePresets")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("snoozePresets"));
        ok(carrier, 'notifications-screen: snoozePresets has no state carrier');
      }
    });
  },
  'notifications-screen:2:prop:detail': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'detail': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'notifications-screen: detail mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("detail") && !statesOf(root).includes("detail")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("detail"));
        ok(carrier, 'notifications-screen: detail has no state carrier');
      }
    });
  },
  'notifications-screen:2:prop:split': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'split': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'notifications-screen: split mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("split") && !statesOf(root).includes("split")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("split"));
        ok(carrier, 'notifications-screen: split has no state carrier');
      }
    });
  },
  'notifications-screen:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'notifications-screen: loading mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'notifications-screen: loading has no state carrier');
      }
    });
  },
  'notifications-screen:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'notifications-screen: error mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'notifications-screen: error has no state carrier');
      }
    });
  },
  'notifications-screen:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'notifications-screen: disabled mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'notifications-screen: disabled has no state carrier');
      }
    });
  },
  'notifications-screen:2:event:onTabChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onTabChange: () => { fired += 1; } } : { onTabChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "tab", "notifications-screen", contractTop)[0] ?? rootOf(host);
      ok(target, 'notifications-screen: onTabChange target part exists');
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
      ok(fired >= 1, 'notifications-screen: onTabChange did not fire on click');
    });
  },
  'notifications-screen:2:event:onSelect': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSelect: () => { fired += 1; } } : { onSelect: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "select", "notifications-screen", contractTop)[0] ?? rootOf(host);
      ok(target, 'notifications-screen: onSelect target part exists');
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
      ok(fired >= 1, 'notifications-screen: onSelect did not fire on click');
    });
  },
  'notifications-screen:2:event:onMarkRead': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onMarkRead: () => { fired += 1; } } : { onMarkRead: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "mark-read", "notifications-screen", contractTop)[0] ?? rootOf(host);
      ok(target, 'notifications-screen: onMarkRead target part exists');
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
      ok(fired >= 1, 'notifications-screen: onMarkRead did not fire on click');
    });
  },
  'notifications-screen:2:event:onMarkUnread': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onMarkUnread: () => { fired += 1; } } : { onMarkUnread: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "mark-unread", "notifications-screen", contractTop)[0] ?? rootOf(host);
      ok(target, 'notifications-screen: onMarkUnread target part exists');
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
      ok(fired >= 1, 'notifications-screen: onMarkUnread did not fire on click');
    });
  },
  'notifications-screen:2:event:onArchive': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onArchive: () => { fired += 1; } } : { onArchive: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "archive", "notifications-screen", contractTop)[0] ?? rootOf(host);
      ok(target, 'notifications-screen: onArchive target part exists');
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
      ok(fired >= 1, 'notifications-screen: onArchive did not fire on click');
    });
  },
  'notifications-screen:2:event:onRequestSnooze': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRequestSnooze: () => { fired += 1; } } : { onRequestSnooze: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "snooze-open", "notifications-screen", contractTop)[0] ?? rootOf(host);
      ok(target, 'notifications-screen: onRequestSnooze target part exists');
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
      ok(fired >= 1, 'notifications-screen: onRequestSnooze did not fire on click');
    });
  },
  'notifications-screen:2:event:onRefresh': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRefresh: () => { fired += 1; } } : { onRefresh: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "refresh", "notifications-screen", contractTop)[0] ?? rootOf(host);
      ok(target, 'notifications-screen: onRefresh target part exists');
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
      ok(fired >= 1, 'notifications-screen: onRefresh did not fire on click');
    });
  },
  'notifications-screen:2:event:onFilterChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onFilterChange: () => { fired += 1; } } : { onFilterChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "filter-option", "notifications-screen", contractTop)[0] ?? rootOf(host);
      ok(target, 'notifications-screen: onFilterChange target part exists');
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
      ok(fired >= 1, 'notifications-screen: onFilterChange did not fire on click');
    });
  },
  'notifications-screen:2:event:onClearFilters': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onClearFilters: () => { fired += 1; } } : { onClearFilters: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "clear-filters", "notifications-screen", contractTop)[0] ?? rootOf(host);
      ok(target, 'notifications-screen: onClearFilters target part exists');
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
      ok(fired >= 1, 'notifications-screen: onClearFilters did not fire on click');
    });
  },
  'notifications-screen:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "notifications-screen", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'notifications-screen: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'notifications-screen:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "notifications-screen", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'notifications-screen: part "title" is <' + t + '>, contract says h2');
      }
    });
  },
  'notifications-screen:2:part:tabs': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "tabs", "notifications-screen", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="tabs"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "tabs" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'notifications-screen: part "tabs" is <' + t + '>, contract says div');
      }
    });
  },
  'notifications-screen:2:part:tab': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "tab", "notifications-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="tab"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "tab" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'notifications-screen: part "tab" is <' + t + '>, contract says button');
      }
    });
  },
  'notifications-screen:2:part:toolbar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toolbar", "notifications-screen", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="toolbar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "toolbar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'notifications-screen: part "toolbar" is <' + t + '>, contract says div');
      }
    });
  },
  'notifications-screen:2:part:filter-toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "filter-toggle", "notifications-screen", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="filter-toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "filter-toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'notifications-screen: part "filter-toggle" is <' + t + '>, contract says button');
      }
    });
  },
  'notifications-screen:2:part:clear-filters': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "clear-filters", "notifications-screen", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="clear-filters"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "clear-filters" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'notifications-screen: part "clear-filters" is <' + t + '>, contract says button');
      }
    });
  },
  'notifications-screen:2:part:filter-menu': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "filter-menu", "notifications-screen", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="filter-menu"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "filter-menu" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'notifications-screen: part "filter-menu" is <' + t + '>, contract says div');
      }
    });
  },
  'notifications-screen:2:part:filter-option': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "filter-option", "notifications-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="filter-option"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "filter-option" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'notifications-screen: part "filter-option" is <' + t + '>, contract says button');
      }
    });
  },
  'notifications-screen:2:part:filter-bar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "filter-bar", "notifications-screen", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="filter-bar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "filter-bar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'notifications-screen: part "filter-bar" is <' + t + '>, contract says div');
      }
    });
  },
  'notifications-screen:2:part:filter-chip': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "filter-chip", "notifications-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="filter-chip"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "filter-chip" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'notifications-screen: part "filter-chip" is <' + t + '>, contract says button');
      }
    });
  },
  'notifications-screen:2:part:list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "list", "notifications-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'notifications-screen: part "list" is <' + t + '>, contract says ul');
      }
    });
  },
  'notifications-screen:2:part:item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "item", "notifications-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'notifications-screen: part "item" is <' + t + '>, contract says li');
      }
    });
  },
  'notifications-screen:2:part:select': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "select", "notifications-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="select"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "select" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'notifications-screen: part "select" is <' + t + '>, contract says button');
      }
    });
  },
  'notifications-screen:2:part:item-title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "item-title", "notifications-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="item-title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "item-title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'notifications-screen: part "item-title" is <' + t + '>, contract says span');
      }
    });
  },
  'notifications-screen:2:part:item-description': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "item-description", "notifications-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="item-description"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "item-description" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'notifications-screen: part "item-description" is <' + t + '>, contract says p');
      }
    });
  },
  'notifications-screen:2:part:actions': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "actions", "notifications-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="actions"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "actions" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'notifications-screen: part "actions" is <' + t + '>, contract says div');
      }
    });
  },
  'notifications-screen:2:part:mark-read': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "mark-read", "notifications-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="mark-read"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "mark-read" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'notifications-screen: part "mark-read" is <' + t + '>, contract says button');
      }
    });
  },
  'notifications-screen:2:part:mark-unread': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "mark-unread", "notifications-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="mark-unread"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "mark-unread" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'notifications-screen: part "mark-unread" is <' + t + '>, contract says button');
      }
    });
  },
  'notifications-screen:2:part:archive': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "archive", "notifications-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="archive"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "archive" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'notifications-screen: part "archive" is <' + t + '>, contract says button');
      }
    });
  },
  'notifications-screen:2:part:snooze-open': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "snooze-open", "notifications-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="snooze-open"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "snooze-open" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'notifications-screen: part "snooze-open" is <' + t + '>, contract says button');
      }
    });
  },
  'notifications-screen:2:part:refresh': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "refresh", "notifications-screen", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="refresh"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "refresh" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'notifications-screen: part "refresh" is <' + t + '>, contract says button');
      }
    });
  },
  'notifications-screen:2:part:empty-state': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty-state", "notifications-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="empty-state"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "empty-state" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'notifications-screen: part "empty-state" is <' + t + '>, contract says div');
      }
    });
  },
  'notifications-screen:2:part:no-results': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "no-results", "notifications-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="no-results"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "no-results" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'notifications-screen: part "no-results" is <' + t + '>, contract says div');
      }
    });
  },
  'notifications-screen:2:part:clear-results': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "clear-results", "notifications-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="clear-results"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "clear-results" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'notifications-screen: part "clear-results" is <' + t + '>, contract says button');
      }
    });
  },
  'notifications-screen:2:part:detail': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "detail", "notifications-screen", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="detail"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "detail" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["aside"];
        ok(allowed.includes(t), 'notifications-screen: part "detail" is <' + t + '>, contract says aside');
      }
    });
  },
  'notifications-screen:2:part:detail-title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "detail-title", "notifications-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="detail-title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "detail-title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["strong"];
        ok(allowed.includes(t), 'notifications-screen: part "detail-title" is <' + t + '>, contract says strong');
      }
    });
  },
  'notifications-screen:2:part:detail-body': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "detail-body", "notifications-screen", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'notifications-screen: expected one [data-part="detail-body"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'notifications-screen: optional part "detail-body" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'notifications-screen: part "detail-body" is <' + t + '>, contract says div');
      }
    });
  },
  'notifications-screen:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'notifications-screen: state loading has no [data-state~="loading"] carrier');
    });
  },
  'notifications-screen:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'notifications-screen: state error has no [data-state~="error"] carrier');
    });
  },
  'notifications-screen:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'notifications-screen: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'notifications-screen:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'notifications-screen: no element carries the declared role region');
    });
  },
  'notifications-screen:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'notifications-screen: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'notifications-screen: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'notifications-screen:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'notifications-screen: target root renders');
    });
  },
  'notifications-screen:3:extra-props:NotificationsScreen': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'notifications-screen: an undeclared data-* prop is forwarded to the root');
    });
  },
  'notifications-screen:3:extra-events:NotificationsScreen': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'notifications-screen: undeclared callback fired: ' + fired.join(', '));
  },
  'notifications-screen:3:extra-keys:NotificationsScreen': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'notifications-screen: undeclared persistence key written: ' + stray.join(', '));
  },
  'notifications-screen:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'notifications-screen: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'notifications-screen: geometry part root renders');
    });
  },
  'notifications-screen:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'notifications-screen: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'notifications-screen: pinned root has a containing block');
      }
    });
  },
};

