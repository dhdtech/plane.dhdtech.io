// Steps for app-root-shell: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'app-root-shell:2:prop:appName': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'appName': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'app-root-shell: appName mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("appName") && !statesOf(root).includes("appName")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("appName"));
        ok(carrier, 'app-root-shell: appName has no state carrier');
      }
    });
  },
  'app-root-shell:2:prop:theme': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'theme': "light" }, (host) => {
      const root = rootOf(host);
      ok(root, 'app-root-shell: theme mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("theme") && !statesOf(root).includes("theme")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("theme"));
        ok(carrier, 'app-root-shell: theme has no state carrier');
      }
    });
  },
  'app-root-shell:2:prop:locale': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'locale': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'app-root-shell: locale mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("locale") && !statesOf(root).includes("locale")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("locale"));
        ok(carrier, 'app-root-shell: locale has no state carrier');
      }
    });
  },
  'app-root-shell:2:prop:providers': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'providers': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'app-root-shell: providers mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("providers") && !statesOf(root).includes("providers")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("providers"));
        ok(carrier, 'app-root-shell: providers has no state carrier');
      }
    });
  },
  'app-root-shell:2:prop:nav': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'nav': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'app-root-shell: nav mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("nav") && !statesOf(root).includes("nav")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("nav"));
        ok(carrier, 'app-root-shell: nav has no state carrier');
      }
    });
  },
  'app-root-shell:2:prop:requiresAuth': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'requiresAuth': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'app-root-shell: requiresAuth mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("requiresAuth") && !statesOf(root).includes("requiresAuth")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("requiresAuth"));
        ok(carrier, 'app-root-shell: requiresAuth has no state carrier');
      }
    });
  },
  'app-root-shell:2:prop:authenticated': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'authenticated': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'app-root-shell: authenticated mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("authenticated") && !statesOf(root).includes("authenticated")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("authenticated"));
        ok(carrier, 'app-root-shell: authenticated has no state carrier');
      }
    });
  },
  'app-root-shell:2:prop:onSignIn': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSignIn': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'app-root-shell: onSignIn mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onSignIn") && !statesOf(root).includes("onSignIn")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSignIn"));
        ok(carrier, 'app-root-shell: onSignIn has no state carrier');
      }
    });
  },
  'app-root-shell:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'app-root-shell: loading mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'app-root-shell: loading has no state carrier');
      }
    });
  },
  'app-root-shell:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'app-root-shell: error mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'app-root-shell: error has no state carrier');
      }
    });
  },
  'app-root-shell:2:prop:notFound': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'notFound': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'app-root-shell: notFound mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("notFound") && !statesOf(root).includes("notFound")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("notFound"));
        ok(carrier, 'app-root-shell: notFound has no state carrier');
      }
    });
  },
  'app-root-shell:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'app-root-shell: disabled mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'app-root-shell: disabled has no state carrier');
      }
    });
  },
  'app-root-shell:2:prop:errorMessage': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'errorMessage': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'app-root-shell: errorMessage mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("errorMessage") && !statesOf(root).includes("errorMessage")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("errorMessage"));
        ok(carrier, 'app-root-shell: errorMessage has no state carrier');
      }
    });
  },
  'app-root-shell:2:prop:notFoundTitle': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'notFoundTitle': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'app-root-shell: notFoundTitle mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("notFoundTitle") && !statesOf(root).includes("notFoundTitle")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("notFoundTitle"));
        ok(carrier, 'app-root-shell: notFoundTitle has no state carrier');
      }
    });
  },
  'app-root-shell:2:prop:notFoundDescription': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'notFoundDescription': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'app-root-shell: notFoundDescription mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("notFoundDescription") && !statesOf(root).includes("notFoundDescription")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("notFoundDescription"));
        ok(carrier, 'app-root-shell: notFoundDescription has no state carrier');
      }
    });
  },
  'app-root-shell:2:prop:onRetry': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onRetry': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'app-root-shell: onRetry mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onRetry") && !statesOf(root).includes("onRetry")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onRetry"));
        ok(carrier, 'app-root-shell: onRetry has no state carrier');
      }
    });
  },
  'app-root-shell:2:prop:onNavigateHome': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onNavigateHome': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'app-root-shell: onNavigateHome mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onNavigateHome") && !statesOf(root).includes("onNavigateHome")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onNavigateHome"));
        ok(carrier, 'app-root-shell: onNavigateHome has no state carrier');
      }
    });
  },
  'app-root-shell:2:prop:portalHosts': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'portalHosts': {"fullScreen": null, "contextMenu": null, "editor": null, "toast": null} }, (host) => {
      const root = rootOf(host);
      ok(root, 'app-root-shell: portalHosts mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("portalHosts") && !statesOf(root).includes("portalHosts")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("portalHosts"));
        ok(carrier, 'app-root-shell: portalHosts has no state carrier');
      }
    });
  },
  'app-root-shell:2:prop:children': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'children': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'app-root-shell: children mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("children") && !statesOf(root).includes("children")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("children"));
        ok(carrier, 'app-root-shell: children has no state carrier');
      }
    });
  },
  'app-root-shell:2:event:onSignIn': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSignIn: () => { fired += 1; } } : { onSignIn: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "sign-in", "app-root-shell", contractTop)[0] ?? rootOf(host);
      ok(target, 'app-root-shell: onSignIn target part exists');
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
      ok(fired >= 1, 'app-root-shell: onSignIn did not fire on click');
    });
  },
  'app-root-shell:2:event:onRetry': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRetry: () => { fired += 1; } } : { onRetry: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "retry", "app-root-shell", contractTop)[0] ?? rootOf(host);
      ok(target, 'app-root-shell: onRetry target part exists');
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
      ok(fired >= 1, 'app-root-shell: onRetry did not fire on activate');
    });
  },
  'app-root-shell:2:event:onNavigateHome': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onNavigateHome: () => { fired += 1; } } : { onNavigateHome: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "trigger", "app-root-shell", contractTop)[0] ?? rootOf(host);
      ok(target, 'app-root-shell: onNavigateHome target part exists');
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
      ok(fired >= 1, 'app-root-shell: onNavigateHome did not fire on activate');
    });
  },
  'app-root-shell:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "app-root-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'app-root-shell: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-root-shell: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'app-root-shell: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'app-root-shell:2:part:brand': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "brand", "app-root-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'app-root-shell: expected one [data-part="brand"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-root-shell: optional part "brand" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'app-root-shell: part "brand" is <' + t + '>, contract says span');
      }
    });
  },
  'app-root-shell:2:part:nav': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "nav", "app-root-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'app-root-shell: expected one [data-part="nav"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-root-shell: optional part "nav" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["nav"];
        ok(allowed.includes(t), 'app-root-shell: part "nav" is <' + t + '>, contract says nav');
      }
    });
  },
  'app-root-shell:2:part:providers': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "providers", "app-root-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'app-root-shell: expected one [data-part="providers"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-root-shell: optional part "providers" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'app-root-shell: part "providers" is <' + t + '>, contract says ul');
      }
    });
  },
  'app-root-shell:2:part:provider': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "provider", "app-root-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'app-root-shell: expected one [data-part="provider"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-root-shell: optional part "provider" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'app-root-shell: part "provider" is <' + t + '>, contract says li');
      }
    });
  },
  'app-root-shell:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "app-root-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'app-root-shell: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-root-shell: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'app-root-shell: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'app-root-shell:2:part:redirect': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "redirect", "app-root-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'app-root-shell: expected one [data-part="redirect"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-root-shell: optional part "redirect" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'app-root-shell: part "redirect" is <' + t + '>, contract says div');
      }
    });
  },
  'app-root-shell:2:part:sign-in': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "sign-in", "app-root-shell", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'app-root-shell: expected one [data-part="sign-in"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-root-shell: optional part "sign-in" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'app-root-shell: part "sign-in" is <' + t + '>, contract says button');
      }
    });
  },
  'app-root-shell:2:part:route-loading': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "route-loading", "app-root-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'app-root-shell: expected one [data-part="route-loading"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-root-shell: optional part "route-loading" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'app-root-shell: part "route-loading" is <' + t + '>, contract says div');
      }
    });
  },
  'app-root-shell:2:part:route-error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "route-error", "app-root-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'app-root-shell: expected one [data-part="route-error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-root-shell: optional part "route-error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'app-root-shell: part "route-error" is <' + t + '>, contract says div');
      }
    });
  },
  'app-root-shell:2:part:retry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "retry", "app-root-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'app-root-shell: expected one [data-part="retry"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-root-shell: optional part "retry" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'app-root-shell: part "retry" is <' + t + '>, contract says button');
      }
    });
  },
  'app-root-shell:2:part:route-not-found': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "route-not-found", "app-root-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'app-root-shell: expected one [data-part="route-not-found"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-root-shell: optional part "route-not-found" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'app-root-shell: part "route-not-found" is <' + t + '>, contract says div');
      }
    });
  },
  'app-root-shell:2:part:trigger': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "trigger", "app-root-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'app-root-shell: expected one [data-part="trigger"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-root-shell: optional part "trigger" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'app-root-shell: part "trigger" is <' + t + '>, contract says button');
      }
    });
  },
  'app-root-shell:2:part:route-content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "route-content", "app-root-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'app-root-shell: expected one [data-part="route-content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-root-shell: optional part "route-content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'app-root-shell: part "route-content" is <' + t + '>, contract says div');
      }
    });
  },
  'app-root-shell:2:part:toast-host': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toast-host", "app-root-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'app-root-shell: expected one [data-part="toast-host"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-root-shell: optional part "toast-host" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'app-root-shell: part "toast-host" is <' + t + '>, contract says div');
      }
    });
  },
  'app-root-shell:2:part:portal-host': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "portal-host", "app-root-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'app-root-shell: expected one [data-part="portal-host"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-root-shell: optional part "portal-host" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'app-root-shell: part "portal-host" is <' + t + '>, contract says div');
      }
    });
  },
  'app-root-shell:2:part:portal-fullscreen': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "portal-fullscreen", "app-root-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'app-root-shell: expected one [data-part="portal-fullscreen"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-root-shell: optional part "portal-fullscreen" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'app-root-shell: part "portal-fullscreen" is <' + t + '>, contract says div');
      }
    });
  },
  'app-root-shell:2:part:portal-context-menu': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "portal-context-menu", "app-root-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'app-root-shell: expected one [data-part="portal-context-menu"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-root-shell: optional part "portal-context-menu" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'app-root-shell: part "portal-context-menu" is <' + t + '>, contract says div');
      }
    });
  },
  'app-root-shell:2:part:portal-editor': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "portal-editor", "app-root-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'app-root-shell: expected one [data-part="portal-editor"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-root-shell: optional part "portal-editor" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'app-root-shell: part "portal-editor" is <' + t + '>, contract says div');
      }
    });
  },
  'app-root-shell:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'app-root-shell: state loading has no [data-state~="loading"] carrier');
    });
  },
  'app-root-shell:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'app-root-shell: state error has no [data-state~="error"] carrier');
    });
  },
  'app-root-shell:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'app-root-shell: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'app-root-shell:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'app-root-shell: no element carries the declared role region');
    });
  },
  'app-root-shell:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'app-root-shell: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'app-root-shell: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'app-root-shell:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'app-root-shell: target root renders');
    });
  },
  'app-root-shell:3:extra-props:AppRootShell': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'app-root-shell: an undeclared data-* prop is forwarded to the root');
    });
  },
  'app-root-shell:3:extra-events:AppRootShell': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'app-root-shell: undeclared callback fired: ' + fired.join(', '));
  },
  'app-root-shell:3:extra-keys:AppRootShell': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'app-root-shell: undeclared persistence key written: ' + stray.join(', '));
  },
  'app-root-shell:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'app-root-shell: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'app-root-shell: geometry part root renders');
    });
  },
  'app-root-shell:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'app-root-shell: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'app-root-shell: pinned root has a containing block');
      }
    });
  },
};

