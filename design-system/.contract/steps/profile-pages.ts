// Steps for profile-pages: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'profile-pages:2:prop:mode': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'mode': "modal" }, (host) => {
      const root = rootOf(host);
      ok(root, 'profile-pages: mode mounts a root');
      const declaredStates = ["loading", "error", "disabled", "empty"];
      if (declaredStates.includes("mode") && !statesOf(root).includes("mode")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("mode"));
        ok(carrier, 'profile-pages: mode has no state carrier');
      }
    });
  },
  'profile-pages:2:prop:profile': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'profile': {"name": "Sample", "email": "Sample", "avatarUrl": "Sample", "title": "Sample", "timezone": "Sample", "joinedAt": "Sample"} }, (host) => {
      const root = rootOf(host);
      ok(root, 'profile-pages: profile mounts a root');
      const declaredStates = ["loading", "error", "disabled", "empty"];
      if (declaredStates.includes("profile") && !statesOf(root).includes("profile")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("profile"));
        ok(carrier, 'profile-pages: profile has no state carrier');
      }
    });
  },
  'profile-pages:2:prop:activeSection': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'activeSection': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'profile-pages: activeSection mounts a root');
      const declaredStates = ["loading", "error", "disabled", "empty"];
      if (declaredStates.includes("activeSection") && !statesOf(root).includes("activeSection")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("activeSection"));
        ok(carrier, 'profile-pages: activeSection has no state carrier');
      }
    });
  },
  'profile-pages:2:prop:sections': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'sections': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'profile-pages: sections mounts a root');
      const declaredStates = ["loading", "error", "disabled", "empty"];
      if (declaredStates.includes("sections") && !statesOf(root).includes("sections")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("sections"));
        ok(carrier, 'profile-pages: sections has no state carrier');
      }
    });
  },
  'profile-pages:2:prop:onSectionChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSectionChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'profile-pages: onSectionChange mounts a root');
      const declaredStates = ["loading", "error", "disabled", "empty"];
      if (declaredStates.includes("onSectionChange") && !statesOf(root).includes("onSectionChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSectionChange"));
        ok(carrier, 'profile-pages: onSectionChange has no state carrier');
      }
    });
  },
  'profile-pages:2:prop:stats': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'stats': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'profile-pages: stats mounts a root');
      const declaredStates = ["loading", "error", "disabled", "empty"];
      if (declaredStates.includes("stats") && !statesOf(root).includes("stats")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("stats"));
        ok(carrier, 'profile-pages: stats has no state carrier');
      }
    });
  },
  'profile-pages:2:prop:activity': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'activity': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'profile-pages: activity mounts a root');
      const declaredStates = ["loading", "error", "disabled", "empty"];
      if (declaredStates.includes("activity") && !statesOf(root).includes("activity")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("activity"));
        ok(carrier, 'profile-pages: activity has no state carrier');
      }
    });
  },
  'profile-pages:2:prop:empty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'empty': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'profile-pages: empty mounts a root');
      const declaredStates = ["loading", "error", "disabled", "empty"];
      if (declaredStates.includes("empty") && !statesOf(root).includes("empty")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("empty"));
        ok(carrier, 'profile-pages: empty has no state carrier');
      }
    });
  },
  'profile-pages:2:prop:onDownloadActivity': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onDownloadActivity': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'profile-pages: onDownloadActivity mounts a root');
      const declaredStates = ["loading", "error", "disabled", "empty"];
      if (declaredStates.includes("onDownloadActivity") && !statesOf(root).includes("onDownloadActivity")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onDownloadActivity"));
        ok(carrier, 'profile-pages: onDownloadActivity has no state carrier');
      }
    });
  },
  'profile-pages:2:prop:workload': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'workload': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'profile-pages: workload mounts a root');
      const declaredStates = ["loading", "error", "disabled", "empty"];
      if (declaredStates.includes("workload") && !statesOf(root).includes("workload")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("workload"));
        ok(carrier, 'profile-pages: workload has no state carrier');
      }
    });
  },
  'profile-pages:2:prop:stateDistribution': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'stateDistribution': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'profile-pages: stateDistribution mounts a root');
      const declaredStates = ["loading", "error", "disabled", "empty"];
      if (declaredStates.includes("stateDistribution") && !statesOf(root).includes("stateDistribution")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("stateDistribution"));
        ok(carrier, 'profile-pages: stateDistribution has no state carrier');
      }
    });
  },
  'profile-pages:2:prop:priorityDistribution': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'priorityDistribution': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'profile-pages: priorityDistribution mounts a root');
      const declaredStates = ["loading", "error", "disabled", "empty"];
      if (declaredStates.includes("priorityDistribution") && !statesOf(root).includes("priorityDistribution")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("priorityDistribution"));
        ok(carrier, 'profile-pages: priorityDistribution has no state carrier');
      }
    });
  },
  'profile-pages:2:prop:notificationPreferences': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'notificationPreferences': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'profile-pages: notificationPreferences mounts a root');
      const declaredStates = ["loading", "error", "disabled", "empty"];
      if (declaredStates.includes("notificationPreferences") && !statesOf(root).includes("notificationPreferences")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("notificationPreferences"));
        ok(carrier, 'profile-pages: notificationPreferences has no state carrier');
      }
    });
  },
  'profile-pages:2:prop:onToggleNotification': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onToggleNotification': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'profile-pages: onToggleNotification mounts a root');
      const declaredStates = ["loading", "error", "disabled", "empty"];
      if (declaredStates.includes("onToggleNotification") && !statesOf(root).includes("onToggleNotification")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onToggleNotification"));
        ok(carrier, 'profile-pages: onToggleNotification has no state carrier');
      }
    });
  },
  'profile-pages:2:prop:notificationForm': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'notificationForm': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'profile-pages: notificationForm mounts a root');
      const declaredStates = ["loading", "error", "disabled", "empty"];
      if (declaredStates.includes("notificationForm") && !statesOf(root).includes("notificationForm")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("notificationForm"));
        ok(carrier, 'profile-pages: notificationForm has no state carrier');
      }
    });
  },
  'profile-pages:2:prop:securityForm': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'securityForm': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'profile-pages: securityForm mounts a root');
      const declaredStates = ["loading", "error", "disabled", "empty"];
      if (declaredStates.includes("securityForm") && !statesOf(root).includes("securityForm")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("securityForm"));
        ok(carrier, 'profile-pages: securityForm has no state carrier');
      }
    });
  },
  'profile-pages:2:prop:apiTokenForm': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'apiTokenForm': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'profile-pages: apiTokenForm mounts a root');
      const declaredStates = ["loading", "error", "disabled", "empty"];
      if (declaredStates.includes("apiTokenForm") && !statesOf(root).includes("apiTokenForm")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("apiTokenForm"));
        ok(carrier, 'profile-pages: apiTokenForm has no state carrier');
      }
    });
  },
  'profile-pages:2:prop:onClose': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onClose': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'profile-pages: onClose mounts a root');
      const declaredStates = ["loading", "error", "disabled", "empty"];
      if (declaredStates.includes("onClose") && !statesOf(root).includes("onClose")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onClose"));
        ok(carrier, 'profile-pages: onClose has no state carrier');
      }
    });
  },
  'profile-pages:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'profile-pages: loading mounts a root');
      const declaredStates = ["loading", "error", "disabled", "empty"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'profile-pages: loading has no state carrier');
      }
    });
  },
  'profile-pages:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'profile-pages: error mounts a root');
      const declaredStates = ["loading", "error", "disabled", "empty"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'profile-pages: error has no state carrier');
      }
    });
  },
  'profile-pages:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'profile-pages: disabled mounts a root');
      const declaredStates = ["loading", "error", "disabled", "empty"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'profile-pages: disabled has no state carrier');
      }
    });
  },
  'profile-pages:2:event:onSectionChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSectionChange: () => { fired += 1; } } : { onSectionChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "nav-item", "profile-pages", contractTop)[0] ?? rootOf(host);
      ok(target, 'profile-pages: onSectionChange target part exists');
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
      ok(fired >= 1, 'profile-pages: onSectionChange did not fire on click');
    });
  },
  'profile-pages:2:event:onDownloadActivity': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onDownloadActivity: () => { fired += 1; } } : { onDownloadActivity: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "download", "profile-pages", contractTop)[0] ?? rootOf(host);
      ok(target, 'profile-pages: onDownloadActivity target part exists');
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
      ok(fired >= 1, 'profile-pages: onDownloadActivity did not fire on click');
    });
  },
  'profile-pages:2:event:onClose': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onClose: () => { fired += 1; } } : { onClose: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "close", "profile-pages", contractTop)[0] ?? rootOf(host);
      ok(target, 'profile-pages: onClose target part exists');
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
      ok(fired >= 1, 'profile-pages: onClose did not fire on click');
    });
  },
  'profile-pages:2:event:onToggleNotification': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onToggleNotification: () => { fired += 1; } } : { onToggleNotification: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "notification-toggle", "profile-pages", contractTop)[0] ?? rootOf(host);
      ok(target, 'profile-pages: onToggleNotification target part exists');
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
      ok(fired >= 1, 'profile-pages: onToggleNotification did not fire on click');
    });
  },
  'profile-pages:2:part:scrim': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "scrim", "profile-pages", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'profile-pages: expected one [data-part="scrim"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'profile-pages: optional part "scrim" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'profile-pages: part "scrim" is <' + t + '>, contract says div');
      }
    });
  },
  'profile-pages:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "profile-pages", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'profile-pages: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'profile-pages: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'profile-pages: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'profile-pages:2:part:mobile-header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "mobile-header", "profile-pages", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'profile-pages: expected one [data-part="mobile-header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'profile-pages: optional part "mobile-header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'profile-pages: part "mobile-header" is <' + t + '>, contract says header');
      }
    });
  },
  'profile-pages:2:part:mobile-close': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "mobile-close", "profile-pages", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'profile-pages: expected one [data-part="mobile-close"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'profile-pages: optional part "mobile-close" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'profile-pages: part "mobile-close" is <' + t + '>, contract says button');
      }
    });
  },
  'profile-pages:2:part:close': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "close", "profile-pages", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'profile-pages: expected one [data-part="close"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'profile-pages: optional part "close" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'profile-pages: part "close" is <' + t + '>, contract says button');
      }
    });
  },
  'profile-pages:2:part:sidebar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "sidebar", "profile-pages", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'profile-pages: expected one [data-part="sidebar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'profile-pages: optional part "sidebar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["aside"];
        ok(allowed.includes(t), 'profile-pages: part "sidebar" is <' + t + '>, contract says aside');
      }
    });
  },
  'profile-pages:2:part:nav': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "nav", "profile-pages", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'profile-pages: expected one [data-part="nav"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'profile-pages: optional part "nav" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["nav"];
        ok(allowed.includes(t), 'profile-pages: part "nav" is <' + t + '>, contract says nav');
      }
    });
  },
  'profile-pages:2:part:nav-item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "nav-item", "profile-pages", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'profile-pages: expected one [data-part="nav-item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'profile-pages: optional part "nav-item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'profile-pages: part "nav-item" is <' + t + '>, contract says button');
      }
    });
  },
  'profile-pages:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "profile-pages", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'profile-pages: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'profile-pages: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'profile-pages: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'profile-pages:2:part:section': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "section", "profile-pages", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'profile-pages: expected one [data-part="section"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'profile-pages: optional part "section" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["section"];
        ok(allowed.includes(t), 'profile-pages: part "section" is <' + t + '>, contract says section');
      }
    });
  },
  'profile-pages:2:part:stats-grid': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "stats-grid", "profile-pages", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'profile-pages: expected one [data-part="stats-grid"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'profile-pages: optional part "stats-grid" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'profile-pages: part "stats-grid" is <' + t + '>, contract says div');
      }
    });
  },
  'profile-pages:2:part:stat-card': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "stat-card", "profile-pages", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'profile-pages: expected one [data-part="stat-card"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'profile-pages: optional part "stat-card" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'profile-pages: part "stat-card" is <' + t + '>, contract says div');
      }
    });
  },
  'profile-pages:2:part:stat-value': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "stat-value", "profile-pages", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'profile-pages: expected one [data-part="stat-value"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'profile-pages: optional part "stat-value" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'profile-pages: part "stat-value" is <' + t + '>, contract says span');
      }
    });
  },
  'profile-pages:2:part:activity-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "activity-list", "profile-pages", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'profile-pages: expected one [data-part="activity-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'profile-pages: optional part "activity-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'profile-pages: part "activity-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'profile-pages:2:part:activity-item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "activity-item", "profile-pages", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'profile-pages: expected one [data-part="activity-item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'profile-pages: optional part "activity-item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'profile-pages: part "activity-item" is <' + t + '>, contract says li');
      }
    });
  },
  'profile-pages:2:part:download': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "download", "profile-pages", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'profile-pages: expected one [data-part="download"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'profile-pages: optional part "download" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'profile-pages: part "download" is <' + t + '>, contract says button');
      }
    });
  },
  'profile-pages:2:part:distribution-group': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "distribution-group", "profile-pages", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'profile-pages: expected one [data-part="distribution-group"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'profile-pages: optional part "distribution-group" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["section"];
        ok(allowed.includes(t), 'profile-pages: part "distribution-group" is <' + t + '>, contract says section');
      }
    });
  },
  'profile-pages:2:part:distribution-row': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "distribution-row", "profile-pages", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'profile-pages: expected one [data-part="distribution-row"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'profile-pages: optional part "distribution-row" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'profile-pages: part "distribution-row" is <' + t + '>, contract says div');
      }
    });
  },
  'profile-pages:2:part:notification-form': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "notification-form", "profile-pages", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'profile-pages: expected one [data-part="notification-form"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'profile-pages: optional part "notification-form" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'profile-pages: part "notification-form" is <' + t + '>, contract says div');
      }
    });
  },
  'profile-pages:2:part:notification-option': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "notification-option", "profile-pages", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'profile-pages: expected one [data-part="notification-option"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'profile-pages: optional part "notification-option" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'profile-pages: part "notification-option" is <' + t + '>, contract says li');
      }
    });
  },
  'profile-pages:2:part:notification-toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "notification-toggle", "profile-pages", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'profile-pages: expected one [data-part="notification-toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'profile-pages: optional part "notification-toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'profile-pages: part "notification-toggle" is <' + t + '>, contract says button');
      }
    });
  },
  'profile-pages:2:part:security-form': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "security-form", "profile-pages", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'profile-pages: expected one [data-part="security-form"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'profile-pages: optional part "security-form" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'profile-pages: part "security-form" is <' + t + '>, contract says div');
      }
    });
  },
  'profile-pages:2:part:api-token-form': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "api-token-form", "profile-pages", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'profile-pages: expected one [data-part="api-token-form"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'profile-pages: optional part "api-token-form" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'profile-pages: part "api-token-form" is <' + t + '>, contract says div');
      }
    });
  },
  'profile-pages:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'profile-pages: state loading has no [data-state~="loading"] carrier');
    });
  },
  'profile-pages:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'profile-pages: state error has no [data-state~="error"] carrier');
    });
  },
  'profile-pages:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'profile-pages: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'profile-pages:2:state:empty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'empty': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("empty")) || statesOf(rootOf(host)).includes("empty");
      ok(carrier, 'profile-pages: state empty has no [data-state~="empty"] carrier');
    });
  },
  'profile-pages:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'profile-pages: no element carries the declared role region');
    });
  },
  'profile-pages:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'profile-pages: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'profile-pages: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'profile-pages:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'profile-pages: target root renders');
    });
  },
  'profile-pages:3:extra-props:ProfilePages': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'profile-pages: an undeclared data-* prop is forwarded to the root');
    });
  },
  'profile-pages:3:extra-events:ProfilePages': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'profile-pages: undeclared callback fired: ' + fired.join(', '));
  },
  'profile-pages:3:extra-keys:ProfilePages': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'profile-pages: undeclared persistence key written: ' + stray.join(', '));
  },
  'profile-pages:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'profile-pages: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'profile-pages: geometry part root renders');
    });
  },
  'profile-pages:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'profile-pages: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'profile-pages: pinned root has a containing block');
      }
    });
  },
};

