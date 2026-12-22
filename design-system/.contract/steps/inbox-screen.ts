// Steps for inbox-screen: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'inbox-screen:2:prop:items': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'items': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: items mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("items") && !statesOf(root).includes("items")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("items"));
        ok(carrier, 'inbox-screen: items has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:selectedId': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'selectedId': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: selectedId mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("selectedId") && !statesOf(root).includes("selectedId")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("selectedId"));
        ok(carrier, 'inbox-screen: selectedId has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:onSelectItem': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSelectItem': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: onSelectItem mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onSelectItem") && !statesOf(root).includes("onSelectItem")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSelectItem"));
        ok(carrier, 'inbox-screen: onSelectItem has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:tab': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'tab': "pending" }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: tab mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("tab") && !statesOf(root).includes("tab")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("tab"));
        ok(carrier, 'inbox-screen: tab has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:onTabChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onTabChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: onTabChange mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onTabChange") && !statesOf(root).includes("onTabChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onTabChange"));
        ok(carrier, 'inbox-screen: onTabChange has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:search': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'search': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: search mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("search") && !statesOf(root).includes("search")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("search"));
        ok(carrier, 'inbox-screen: search has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:onSearchChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSearchChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: onSearchChange mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onSearchChange") && !statesOf(root).includes("onSearchChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSearchChange"));
        ok(carrier, 'inbox-screen: onSearchChange has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:filter': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'filter': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: filter mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("filter") && !statesOf(root).includes("filter")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("filter"));
        ok(carrier, 'inbox-screen: filter has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:onFilterChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onFilterChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: onFilterChange mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onFilterChange") && !statesOf(root).includes("onFilterChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onFilterChange"));
        ok(carrier, 'inbox-screen: onFilterChange has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:order': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'order': "oldest" }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: order mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("order") && !statesOf(root).includes("order")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("order"));
        ok(carrier, 'inbox-screen: order has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:onOrderChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onOrderChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: onOrderChange mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onOrderChange") && !statesOf(root).includes("onOrderChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onOrderChange"));
        ok(carrier, 'inbox-screen: onOrderChange has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:onClearFilters': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onClearFilters': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: onClearFilters mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onClearFilters") && !statesOf(root).includes("onClearFilters")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onClearFilters"));
        ok(carrier, 'inbox-screen: onClearFilters has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:role': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'role': "admin" }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: role mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("role") && !statesOf(root).includes("role")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("role"));
        ok(carrier, 'inbox-screen: role has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:properties': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'properties': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: properties mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("properties") && !statesOf(root).includes("properties")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("properties"));
        ok(carrier, 'inbox-screen: properties has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:editor': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'editor': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: editor mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("editor") && !statesOf(root).includes("editor")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("editor"));
        ok(carrier, 'inbox-screen: editor has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:notification': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'notification': {"title": "Sample", "body": "Sample"} }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: notification mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("notification") && !statesOf(root).includes("notification")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("notification"));
        ok(carrier, 'inbox-screen: notification has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:snoozePresets': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'snoozePresets': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: snoozePresets mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("snoozePresets") && !statesOf(root).includes("snoozePresets")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("snoozePresets"));
        ok(carrier, 'inbox-screen: snoozePresets has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:onRequestAccept': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onRequestAccept': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: onRequestAccept mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onRequestAccept") && !statesOf(root).includes("onRequestAccept")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onRequestAccept"));
        ok(carrier, 'inbox-screen: onRequestAccept has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:onRequestDecline': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onRequestDecline': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: onRequestDecline mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onRequestDecline") && !statesOf(root).includes("onRequestDecline")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onRequestDecline"));
        ok(carrier, 'inbox-screen: onRequestDecline has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:onRequestSnooze': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onRequestSnooze': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: onRequestSnooze mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onRequestSnooze") && !statesOf(root).includes("onRequestSnooze")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onRequestSnooze"));
        ok(carrier, 'inbox-screen: onRequestSnooze has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:onRequestCreate': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onRequestCreate': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: onRequestCreate mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onRequestCreate") && !statesOf(root).includes("onRequestCreate")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onRequestCreate"));
        ok(carrier, 'inbox-screen: onRequestCreate has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:onAccept': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onAccept': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: onAccept mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onAccept") && !statesOf(root).includes("onAccept")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onAccept"));
        ok(carrier, 'inbox-screen: onAccept has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:onDecline': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onDecline': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: onDecline mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onDecline") && !statesOf(root).includes("onDecline")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onDecline"));
        ok(carrier, 'inbox-screen: onDecline has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:onSnooze': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSnooze': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: onSnooze mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onSnooze") && !statesOf(root).includes("onSnooze")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSnooze"));
        ok(carrier, 'inbox-screen: onSnooze has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:onCreate': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onCreate': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: onCreate mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onCreate") && !statesOf(root).includes("onCreate")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onCreate"));
        ok(carrier, 'inbox-screen: onCreate has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: loading mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'inbox-screen: loading has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: error mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'inbox-screen: error has no state carrier');
      }
    });
  },
  'inbox-screen:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: disabled mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'inbox-screen: disabled has no state carrier');
      }
    });
  },
  'inbox-screen:2:event:onSelectItem': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSelectItem: () => { fired += 1; } } : { onSelectItem: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "item", "inbox-screen", contractTop)[0] ?? rootOf(host);
      ok(target, 'inbox-screen: onSelectItem target part exists');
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
      ok(fired >= 1, 'inbox-screen: onSelectItem did not fire on click');
    });
  },
  'inbox-screen:2:event:onTabChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onTabChange: () => { fired += 1; } } : { onTabChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "tab", "inbox-screen", contractTop)[0] ?? rootOf(host);
      ok(target, 'inbox-screen: onTabChange target part exists');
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
      ok(fired >= 1, 'inbox-screen: onTabChange did not fire on click');
    });
  },
  'inbox-screen:2:event:onOrderChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onOrderChange: () => { fired += 1; } } : { onOrderChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "order-option", "inbox-screen", contractTop)[0] ?? rootOf(host);
      ok(target, 'inbox-screen: onOrderChange target part exists');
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
      ok(fired >= 1, 'inbox-screen: onOrderChange did not fire on click');
    });
  },
  'inbox-screen:2:event:onClearFilters': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onClearFilters: () => { fired += 1; } } : { onClearFilters: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "clear-filters", "inbox-screen", contractTop)[0] ?? rootOf(host);
      ok(target, 'inbox-screen: onClearFilters target part exists');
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
      ok(fired >= 1, 'inbox-screen: onClearFilters did not fire on click');
    });
  },
  'inbox-screen:2:event:onRequestCreate': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRequestCreate: () => { fired += 1; } } : { onRequestCreate: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "create", "inbox-screen", contractTop)[0] ?? rootOf(host);
      ok(target, 'inbox-screen: onRequestCreate target part exists');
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
      ok(fired >= 1, 'inbox-screen: onRequestCreate did not fire on click');
    });
  },
  'inbox-screen:2:event:onRequestAccept': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRequestAccept: () => { fired += 1; } } : { onRequestAccept: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "action-accept", "inbox-screen", contractTop)[0] ?? rootOf(host);
      ok(target, 'inbox-screen: onRequestAccept target part exists');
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
      ok(fired >= 1, 'inbox-screen: onRequestAccept did not fire on click');
    });
  },
  'inbox-screen:2:event:onRequestDecline': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRequestDecline: () => { fired += 1; } } : { onRequestDecline: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "action-decline", "inbox-screen", contractTop)[0] ?? rootOf(host);
      ok(target, 'inbox-screen: onRequestDecline target part exists');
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
      ok(fired >= 1, 'inbox-screen: onRequestDecline did not fire on click');
    });
  },
  'inbox-screen:2:event:onRequestSnooze': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRequestSnooze: () => { fired += 1; } } : { onRequestSnooze: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "action-snooze", "inbox-screen", contractTop)[0] ?? rootOf(host);
      ok(target, 'inbox-screen: onRequestSnooze target part exists');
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
      ok(fired >= 1, 'inbox-screen: onRequestSnooze did not fire on click');
    });
  },
  'inbox-screen:2:part:notification-embed': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "notification-embed", "inbox-screen", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'inbox-screen: expected one [data-part="notification-embed"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'inbox-screen: optional part "notification-embed" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'inbox-screen: part "notification-embed" is <' + t + '>, contract says div');
      }
    });
  },
  'inbox-screen:2:part:sidebar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "sidebar", "inbox-screen", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'inbox-screen: expected one [data-part="sidebar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'inbox-screen: optional part "sidebar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["aside"];
        ok(allowed.includes(t), 'inbox-screen: part "sidebar" is <' + t + '>, contract says aside');
      }
    });
  },
  'inbox-screen:2:part:tabs': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "tabs", "inbox-screen", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'inbox-screen: expected one [data-part="tabs"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'inbox-screen: optional part "tabs" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'inbox-screen: part "tabs" is <' + t + '>, contract says div');
      }
    });
  },
  'inbox-screen:2:part:tab': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "tab", "inbox-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'inbox-screen: expected one [data-part="tab"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'inbox-screen: optional part "tab" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'inbox-screen: part "tab" is <' + t + '>, contract says button');
      }
    });
  },
  'inbox-screen:2:part:toolbar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toolbar", "inbox-screen", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'inbox-screen: expected one [data-part="toolbar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'inbox-screen: optional part "toolbar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'inbox-screen: part "toolbar" is <' + t + '>, contract says div');
      }
    });
  },
  'inbox-screen:2:part:order-option': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "order-option", "inbox-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'inbox-screen: expected one [data-part="order-option"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'inbox-screen: optional part "order-option" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'inbox-screen: part "order-option" is <' + t + '>, contract says button');
      }
    });
  },
  'inbox-screen:2:part:clear-filters': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "clear-filters", "inbox-screen", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'inbox-screen: expected one [data-part="clear-filters"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'inbox-screen: optional part "clear-filters" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'inbox-screen: part "clear-filters" is <' + t + '>, contract says button');
      }
    });
  },
  'inbox-screen:2:part:create': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "create", "inbox-screen", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'inbox-screen: expected one [data-part="create"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'inbox-screen: optional part "create" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'inbox-screen: part "create" is <' + t + '>, contract says button');
      }
    });
  },
  'inbox-screen:2:part:item-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "item-list", "inbox-screen", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'inbox-screen: expected one [data-part="item-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'inbox-screen: optional part "item-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'inbox-screen: part "item-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'inbox-screen:2:part:item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "item", "inbox-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'inbox-screen: expected one [data-part="item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'inbox-screen: optional part "item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'inbox-screen: part "item" is <' + t + '>, contract says button');
      }
    });
  },
  'inbox-screen:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "inbox-screen", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'inbox-screen: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'inbox-screen: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["section"];
        ok(allowed.includes(t), 'inbox-screen: part "content" is <' + t + '>, contract says section');
      }
    });
  },
  'inbox-screen:2:part:content-header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content-header", "inbox-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'inbox-screen: expected one [data-part="content-header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'inbox-screen: optional part "content-header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'inbox-screen: part "content-header" is <' + t + '>, contract says header');
      }
    });
  },
  'inbox-screen:2:part:content-title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content-title", "inbox-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'inbox-screen: expected one [data-part="content-title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'inbox-screen: optional part "content-title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'inbox-screen: part "content-title" is <' + t + '>, contract says h2');
      }
    });
  },
  'inbox-screen:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "inbox-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'inbox-screen: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'inbox-screen: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'inbox-screen: part "status" is <' + t + '>, contract says span');
      }
    });
  },
  'inbox-screen:2:part:actions': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "actions", "inbox-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'inbox-screen: expected one [data-part="actions"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'inbox-screen: optional part "actions" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'inbox-screen: part "actions" is <' + t + '>, contract says div');
      }
    });
  },
  'inbox-screen:2:part:action-accept': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "action-accept", "inbox-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'inbox-screen: expected one [data-part="action-accept"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'inbox-screen: optional part "action-accept" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'inbox-screen: part "action-accept" is <' + t + '>, contract says button');
      }
    });
  },
  'inbox-screen:2:part:action-decline': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "action-decline", "inbox-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'inbox-screen: expected one [data-part="action-decline"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'inbox-screen: optional part "action-decline" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'inbox-screen: part "action-decline" is <' + t + '>, contract says button');
      }
    });
  },
  'inbox-screen:2:part:action-snooze': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "action-snooze", "inbox-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'inbox-screen: expected one [data-part="action-snooze"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'inbox-screen: optional part "action-snooze" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'inbox-screen: part "action-snooze" is <' + t + '>, contract says button');
      }
    });
  },
  'inbox-screen:2:part:properties-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "properties-list", "inbox-screen", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'inbox-screen: expected one [data-part="properties-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'inbox-screen: optional part "properties-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'inbox-screen: part "properties-list" is <' + t + '>, contract says div');
      }
    });
  },
  'inbox-screen:2:part:property': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "property", "inbox-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'inbox-screen: expected one [data-part="property"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'inbox-screen: optional part "property" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'inbox-screen: part "property" is <' + t + '>, contract says div');
      }
    });
  },
  'inbox-screen:2:part:editor': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "editor", "inbox-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'inbox-screen: expected one [data-part="editor"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'inbox-screen: optional part "editor" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'inbox-screen: part "editor" is <' + t + '>, contract says div');
      }
    });
  },
  'inbox-screen:2:part:no-results': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "no-results", "inbox-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'inbox-screen: expected one [data-part="no-results"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'inbox-screen: optional part "no-results" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'inbox-screen: part "no-results" is <' + t + '>, contract says div');
      }
    });
  },
  'inbox-screen:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'inbox-screen: state loading has no [data-state~="loading"] carrier');
    });
  },
  'inbox-screen:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'inbox-screen: state error has no [data-state~="error"] carrier');
    });
  },
  'inbox-screen:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'inbox-screen: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'inbox-screen:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'inbox-screen: no element carries the declared role region');
    });
  },
  'inbox-screen:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'inbox-screen: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'inbox-screen:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'inbox-screen: target root renders');
    });
  },
  'inbox-screen:3:extra-props:InboxScreen': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'inbox-screen: an undeclared data-* prop is forwarded to the root');
    });
  },
  'inbox-screen:3:extra-events:InboxScreen': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'inbox-screen: undeclared callback fired: ' + fired.join(', '));
  },
  'inbox-screen:3:extra-keys:InboxScreen': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'inbox-screen: undeclared persistence key written: ' + stray.join(', '));
  },
  'inbox-screen:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'inbox-screen: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'inbox-screen: geometry part root renders');
    });
  },
  'inbox-screen:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'inbox-screen: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'inbox-screen: pinned root has a containing block');
      }
    });
  },
};

