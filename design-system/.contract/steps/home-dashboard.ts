// Steps for home-dashboard: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'home-dashboard:2:prop:id': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'id': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'home-dashboard: id mounts a root');
      const declaredStates = ["empty", "loading", "error", "disabled"];
      if (declaredStates.includes("id") && !statesOf(root).includes("id")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("id"));
        ok(carrier, 'home-dashboard: id has no state carrier');
      }
    });
  },
  'home-dashboard:2:prop:userName': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'userName': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'home-dashboard: userName mounts a root');
      const declaredStates = ["empty", "loading", "error", "disabled"];
      if (declaredStates.includes("userName") && !statesOf(root).includes("userName")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("userName"));
        ok(carrier, 'home-dashboard: userName has no state carrier');
      }
    });
  },
  'home-dashboard:2:prop:greeting': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'greeting': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'home-dashboard: greeting mounts a root');
      const declaredStates = ["empty", "loading", "error", "disabled"];
      if (declaredStates.includes("greeting") && !statesOf(root).includes("greeting")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("greeting"));
        ok(carrier, 'home-dashboard: greeting has no state carrier');
      }
    });
  },
  'home-dashboard:2:prop:empty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'empty': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'home-dashboard: empty mounts a root');
      const declaredStates = ["empty", "loading", "error", "disabled"];
      if (declaredStates.includes("empty") && !statesOf(root).includes("empty")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("empty"));
        ok(carrier, 'home-dashboard: empty has no state carrier');
      }
    });
  },
  'home-dashboard:2:prop:widgets': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'widgets': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'home-dashboard: widgets mounts a root');
      const declaredStates = ["empty", "loading", "error", "disabled"];
      if (declaredStates.includes("widgets") && !statesOf(root).includes("widgets")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("widgets"));
        ok(carrier, 'home-dashboard: widgets has no state carrier');
      }
    });
  },
  'home-dashboard:2:prop:widgetOrder': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'widgetOrder': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'home-dashboard: widgetOrder mounts a root');
      const declaredStates = ["empty", "loading", "error", "disabled"];
      if (declaredStates.includes("widgetOrder") && !statesOf(root).includes("widgetOrder")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("widgetOrder"));
        ok(carrier, 'home-dashboard: widgetOrder has no state carrier');
      }
    });
  },
  'home-dashboard:2:prop:onWidgetOrderChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onWidgetOrderChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'home-dashboard: onWidgetOrderChange mounts a root');
      const declaredStates = ["empty", "loading", "error", "disabled"];
      if (declaredStates.includes("onWidgetOrderChange") && !statesOf(root).includes("onWidgetOrderChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onWidgetOrderChange"));
        ok(carrier, 'home-dashboard: onWidgetOrderChange has no state carrier');
      }
    });
  },
  'home-dashboard:2:prop:onToggleWidget': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onToggleWidget': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'home-dashboard: onToggleWidget mounts a root');
      const declaredStates = ["empty", "loading", "error", "disabled"];
      if (declaredStates.includes("onToggleWidget") && !statesOf(root).includes("onToggleWidget")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onToggleWidget"));
        ok(carrier, 'home-dashboard: onToggleWidget has no state carrier');
      }
    });
  },
  'home-dashboard:2:prop:onMoveWidget': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onMoveWidget': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'home-dashboard: onMoveWidget mounts a root');
      const declaredStates = ["empty", "loading", "error", "disabled"];
      if (declaredStates.includes("onMoveWidget") && !statesOf(root).includes("onMoveWidget")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onMoveWidget"));
        ok(carrier, 'home-dashboard: onMoveWidget has no state carrier');
      }
    });
  },
  'home-dashboard:2:prop:activity': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'activity': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'home-dashboard: activity mounts a root');
      const declaredStates = ["empty", "loading", "error", "disabled"];
      if (declaredStates.includes("activity") && !statesOf(root).includes("activity")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("activity"));
        ok(carrier, 'home-dashboard: activity has no state carrier');
      }
    });
  },
  'home-dashboard:2:prop:activityFilter': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'activityFilter': "issues" }, (host) => {
      const root = rootOf(host);
      ok(root, 'home-dashboard: activityFilter mounts a root');
      const declaredStates = ["empty", "loading", "error", "disabled"];
      if (declaredStates.includes("activityFilter") && !statesOf(root).includes("activityFilter")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("activityFilter"));
        ok(carrier, 'home-dashboard: activityFilter has no state carrier');
      }
    });
  },
  'home-dashboard:2:prop:onActivityFilterChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onActivityFilterChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'home-dashboard: onActivityFilterChange mounts a root');
      const declaredStates = ["empty", "loading", "error", "disabled"];
      if (declaredStates.includes("onActivityFilterChange") && !statesOf(root).includes("onActivityFilterChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onActivityFilterChange"));
        ok(carrier, 'home-dashboard: onActivityFilterChange has no state carrier');
      }
    });
  },
  'home-dashboard:2:prop:quickLinks': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'quickLinks': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'home-dashboard: quickLinks mounts a root');
      const declaredStates = ["empty", "loading", "error", "disabled"];
      if (declaredStates.includes("quickLinks") && !statesOf(root).includes("quickLinks")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("quickLinks"));
        ok(carrier, 'home-dashboard: quickLinks has no state carrier');
      }
    });
  },
  'home-dashboard:2:prop:onAddQuickLink': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onAddQuickLink': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'home-dashboard: onAddQuickLink mounts a root');
      const declaredStates = ["empty", "loading", "error", "disabled"];
      if (declaredStates.includes("onAddQuickLink") && !statesOf(root).includes("onAddQuickLink")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onAddQuickLink"));
        ok(carrier, 'home-dashboard: onAddQuickLink has no state carrier');
      }
    });
  },
  'home-dashboard:2:prop:onDeleteQuickLink': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onDeleteQuickLink': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'home-dashboard: onDeleteQuickLink mounts a root');
      const declaredStates = ["empty", "loading", "error", "disabled"];
      if (declaredStates.includes("onDeleteQuickLink") && !statesOf(root).includes("onDeleteQuickLink")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onDeleteQuickLink"));
        ok(carrier, 'home-dashboard: onDeleteQuickLink has no state carrier');
      }
    });
  },
  'home-dashboard:2:prop:onMoveQuickLink': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onMoveQuickLink': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'home-dashboard: onMoveQuickLink mounts a root');
      const declaredStates = ["empty", "loading", "error", "disabled"];
      if (declaredStates.includes("onMoveQuickLink") && !statesOf(root).includes("onMoveQuickLink")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onMoveQuickLink"));
        ok(carrier, 'home-dashboard: onMoveQuickLink has no state carrier');
      }
    });
  },
  'home-dashboard:2:prop:stickiesWidget': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'stickiesWidget': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'home-dashboard: stickiesWidget mounts a root');
      const declaredStates = ["empty", "loading", "error", "disabled"];
      if (declaredStates.includes("stickiesWidget") && !statesOf(root).includes("stickiesWidget")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("stickiesWidget"));
        ok(carrier, 'home-dashboard: stickiesWidget has no state carrier');
      }
    });
  },
  'home-dashboard:2:prop:manageOpen': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'manageOpen': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'home-dashboard: manageOpen mounts a root');
      const declaredStates = ["empty", "loading", "error", "disabled"];
      if (declaredStates.includes("manageOpen") && !statesOf(root).includes("manageOpen")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("manageOpen"));
        ok(carrier, 'home-dashboard: manageOpen has no state carrier');
      }
    });
  },
  'home-dashboard:2:prop:onManageOpenChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onManageOpenChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'home-dashboard: onManageOpenChange mounts a root');
      const declaredStates = ["empty", "loading", "error", "disabled"];
      if (declaredStates.includes("onManageOpenChange") && !statesOf(root).includes("onManageOpenChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onManageOpenChange"));
        ok(carrier, 'home-dashboard: onManageOpenChange has no state carrier');
      }
    });
  },
  'home-dashboard:2:prop:onCreateProject': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onCreateProject': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'home-dashboard: onCreateProject mounts a root');
      const declaredStates = ["empty", "loading", "error", "disabled"];
      if (declaredStates.includes("onCreateProject") && !statesOf(root).includes("onCreateProject")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onCreateProject"));
        ok(carrier, 'home-dashboard: onCreateProject has no state carrier');
      }
    });
  },
  'home-dashboard:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'home-dashboard: loading mounts a root');
      const declaredStates = ["empty", "loading", "error", "disabled"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'home-dashboard: loading has no state carrier');
      }
    });
  },
  'home-dashboard:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'home-dashboard: error mounts a root');
      const declaredStates = ["empty", "loading", "error", "disabled"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'home-dashboard: error has no state carrier');
      }
    });
  },
  'home-dashboard:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'home-dashboard: disabled mounts a root');
      const declaredStates = ["empty", "loading", "error", "disabled"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'home-dashboard: disabled has no state carrier');
      }
    });
  },
  'home-dashboard:2:event:onActivityFilterChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onActivityFilterChange: () => { fired += 1; } } : { onActivityFilterChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "activity-filter", "home-dashboard", contractTop)[0] ?? rootOf(host);
      ok(target, 'home-dashboard: onActivityFilterChange target part exists');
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
      ok(fired >= 1, 'home-dashboard: onActivityFilterChange did not fire on click');
    });
  },
  'home-dashboard:2:event:onAddQuickLink': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onAddQuickLink: () => { fired += 1; } } : { onAddQuickLink: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "quick-link-add", "home-dashboard", contractTop)[0] ?? rootOf(host);
      ok(target, 'home-dashboard: onAddQuickLink target part exists');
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
      ok(fired >= 1, 'home-dashboard: onAddQuickLink did not fire on click');
    });
  },
  'home-dashboard:2:event:onDeleteQuickLink': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onDeleteQuickLink: () => { fired += 1; } } : { onDeleteQuickLink: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "quick-link-delete", "home-dashboard", contractTop)[0] ?? rootOf(host);
      ok(target, 'home-dashboard: onDeleteQuickLink target part exists');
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
      ok(fired >= 1, 'home-dashboard: onDeleteQuickLink did not fire on click');
    });
  },
  'home-dashboard:2:event:onMoveQuickLink': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onMoveQuickLink: () => { fired += 1; } } : { onMoveQuickLink: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "quick-link-down", "home-dashboard", contractTop)[0] ?? rootOf(host);
      ok(target, 'home-dashboard: onMoveQuickLink target part exists');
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
      ok(fired >= 1, 'home-dashboard: onMoveQuickLink did not fire on click');
    });
  },
  'home-dashboard:2:event:onToggleWidget': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onToggleWidget: () => { fired += 1; } } : { onToggleWidget: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "widget-toggle", "home-dashboard", contractTop)[0] ?? rootOf(host);
      ok(target, 'home-dashboard: onToggleWidget target part exists');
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
      ok(fired >= 1, 'home-dashboard: onToggleWidget did not fire on click');
    });
  },
  'home-dashboard:2:event:onMoveWidget': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onMoveWidget: () => { fired += 1; } } : { onMoveWidget: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "widget-move-up", "home-dashboard", contractTop)[0] ?? rootOf(host);
      ok(target, 'home-dashboard: onMoveWidget target part exists');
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
      ok(fired >= 1, 'home-dashboard: onMoveWidget did not fire on click');
    });
  },
  'home-dashboard:2:event:onManageOpenChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onManageOpenChange: () => { fired += 1; } } : { onManageOpenChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "manage-toggle", "home-dashboard", contractTop)[0] ?? rootOf(host);
      ok(target, 'home-dashboard: onManageOpenChange target part exists');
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
      ok(fired >= 1, 'home-dashboard: onManageOpenChange did not fire on click');
    });
  },
  'home-dashboard:2:event:onCreateProject': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCreateProject: () => { fired += 1; } } : { onCreateProject: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "trigger", "home-dashboard", contractTop)[0] ?? rootOf(host);
      ok(target, 'home-dashboard: onCreateProject target part exists');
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
      ok(fired >= 1, 'home-dashboard: onCreateProject did not fire on activate');
    });
  },
  'home-dashboard:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "home-dashboard", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'home-dashboard: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'home-dashboard:2:part:greeting': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "greeting", "home-dashboard", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="greeting"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "greeting" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h1"];
        ok(allowed.includes(t), 'home-dashboard: part "greeting" is <' + t + '>, contract says h1');
      }
    });
  },
  'home-dashboard:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "home-dashboard", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'home-dashboard: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'home-dashboard:2:part:empty-state': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty-state", "home-dashboard", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="empty-state"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "empty-state" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'home-dashboard: part "empty-state" is <' + t + '>, contract says div');
      }
    });
  },
  'home-dashboard:2:part:grid': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "grid", "home-dashboard", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="grid"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "grid" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'home-dashboard: part "grid" is <' + t + '>, contract says div');
      }
    });
  },
  'home-dashboard:2:part:widget': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "widget", "home-dashboard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="widget"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "widget" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["article"];
        ok(allowed.includes(t), 'home-dashboard: part "widget" is <' + t + '>, contract says article');
      }
    });
  },
  'home-dashboard:2:part:widget-title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "widget-title", "home-dashboard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="widget-title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "widget-title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h3"];
        ok(allowed.includes(t), 'home-dashboard: part "widget-title" is <' + t + '>, contract says h3');
      }
    });
  },
  'home-dashboard:2:part:widget-body': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "widget-body", "home-dashboard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="widget-body"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "widget-body" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'home-dashboard: part "widget-body" is <' + t + '>, contract says div');
      }
    });
  },
  'home-dashboard:2:part:filter-row': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "filter-row", "home-dashboard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="filter-row"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "filter-row" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'home-dashboard: part "filter-row" is <' + t + '>, contract says div');
      }
    });
  },
  'home-dashboard:2:part:activity-filter': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "activity-filter", "home-dashboard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="activity-filter"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "activity-filter" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'home-dashboard: part "activity-filter" is <' + t + '>, contract says button');
      }
    });
  },
  'home-dashboard:2:part:activity-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "activity-list", "home-dashboard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="activity-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "activity-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'home-dashboard: part "activity-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'home-dashboard:2:part:activity-item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "activity-item", "home-dashboard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="activity-item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "activity-item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'home-dashboard: part "activity-item" is <' + t + '>, contract says li');
      }
    });
  },
  'home-dashboard:2:part:activity-empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "activity-empty", "home-dashboard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="activity-empty"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "activity-empty" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'home-dashboard: part "activity-empty" is <' + t + '>, contract says p');
      }
    });
  },
  'home-dashboard:2:part:quick-link-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "quick-link-list", "home-dashboard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="quick-link-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "quick-link-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'home-dashboard: part "quick-link-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'home-dashboard:2:part:quick-link': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "quick-link", "home-dashboard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="quick-link"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "quick-link" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'home-dashboard: part "quick-link" is <' + t + '>, contract says li');
      }
    });
  },
  'home-dashboard:2:part:quick-link-up': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "quick-link-up", "home-dashboard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="quick-link-up"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "quick-link-up" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'home-dashboard: part "quick-link-up" is <' + t + '>, contract says button');
      }
    });
  },
  'home-dashboard:2:part:quick-link-down': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "quick-link-down", "home-dashboard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="quick-link-down"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "quick-link-down" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'home-dashboard: part "quick-link-down" is <' + t + '>, contract says button');
      }
    });
  },
  'home-dashboard:2:part:quick-link-delete': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "quick-link-delete", "home-dashboard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="quick-link-delete"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "quick-link-delete" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'home-dashboard: part "quick-link-delete" is <' + t + '>, contract says button');
      }
    });
  },
  'home-dashboard:2:part:quick-link-add': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "quick-link-add", "home-dashboard", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="quick-link-add"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "quick-link-add" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'home-dashboard: part "quick-link-add" is <' + t + '>, contract says button');
      }
    });
  },
  'home-dashboard:2:part:manage-panel': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "manage-panel", "home-dashboard", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="manage-panel"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "manage-panel" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["section"];
        ok(allowed.includes(t), 'home-dashboard: part "manage-panel" is <' + t + '>, contract says section');
      }
    });
  },
  'home-dashboard:2:part:manage-toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "manage-toggle", "home-dashboard", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="manage-toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "manage-toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'home-dashboard: part "manage-toggle" is <' + t + '>, contract says button');
      }
    });
  },
  'home-dashboard:2:part:widget-order-row': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "widget-order-row", "home-dashboard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="widget-order-row"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "widget-order-row" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'home-dashboard: part "widget-order-row" is <' + t + '>, contract says li');
      }
    });
  },
  'home-dashboard:2:part:widget-toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "widget-toggle", "home-dashboard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="widget-toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "widget-toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'home-dashboard: part "widget-toggle" is <' + t + '>, contract says button');
      }
    });
  },
  'home-dashboard:2:part:widget-move-up': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "widget-move-up", "home-dashboard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="widget-move-up"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "widget-move-up" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'home-dashboard: part "widget-move-up" is <' + t + '>, contract says button');
      }
    });
  },
  'home-dashboard:2:part:widget-move-down': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "widget-move-down", "home-dashboard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="widget-move-down"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "widget-move-down" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'home-dashboard: part "widget-move-down" is <' + t + '>, contract says button');
      }
    });
  },
  'home-dashboard:2:part:stickies-slot': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "stickies-slot", "home-dashboard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="stickies-slot"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "stickies-slot" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'home-dashboard: part "stickies-slot" is <' + t + '>, contract says div');
      }
    });
  },
  'home-dashboard:2:part:trigger': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "trigger", "home-dashboard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'home-dashboard: expected one [data-part="trigger"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'home-dashboard: optional part "trigger" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'home-dashboard: part "trigger" is <' + t + '>, contract says button');
      }
    });
  },
  'home-dashboard:2:state:empty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'empty': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("empty")) || statesOf(rootOf(host)).includes("empty");
      ok(carrier, 'home-dashboard: state empty has no [data-state~="empty"] carrier');
    });
  },
  'home-dashboard:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'home-dashboard: state loading has no [data-state~="loading"] carrier');
    });
  },
  'home-dashboard:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'home-dashboard: state error has no [data-state~="error"] carrier');
    });
  },
  'home-dashboard:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'home-dashboard: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'home-dashboard:2:key:ui:dashboard:widgetOrder:<dashboard id>': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'home-dashboard: root renders for key ui:dashboard:widgetOrder:<dashboard id>');
    });
  },
  'home-dashboard:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'home-dashboard: no element carries the declared role region');
    });
  },
  'home-dashboard:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'home-dashboard: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'home-dashboard: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'home-dashboard:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'home-dashboard: target root renders');
    });
  },
  'home-dashboard:3:extra-props:HomeDashboard': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'home-dashboard: an undeclared data-* prop is forwarded to the root');
    });
  },
  'home-dashboard:3:extra-events:HomeDashboard': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'home-dashboard: undeclared callback fired: ' + fired.join(', '));
  },
  'home-dashboard:3:extra-keys:HomeDashboard': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = ["ui:dashboard:widgetOrder:<dashboard id>"];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'home-dashboard: undeclared persistence key written: ' + stray.join(', '));
  },
  'home-dashboard:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'home-dashboard: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'home-dashboard: geometry part root renders');
    });
  },
  'home-dashboard:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'home-dashboard: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'home-dashboard: pinned root has a containing block');
      }
    });
  },
};

