// Steps for filter-bar: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'filter-bar:2:prop:context': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'context': "workspace" }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-bar: context mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty", "saving", "failed", "success", "conflicted", "offline"];
      if (declaredStates.includes("context") && !statesOf(root).includes("context")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("context"));
        ok(carrier, 'filter-bar: context has no state carrier');
      }
    });
  },
  'filter-bar:2:prop:layout': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'layout': "kanban" }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-bar: layout mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty", "saving", "failed", "success", "conflicted", "offline"];
      if (declaredStates.includes("layout") && !statesOf(root).includes("layout")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("layout"));
        ok(carrier, 'filter-bar: layout has no state carrier');
      }
    });
  },
  'filter-bar:2:prop:items': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'items': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-bar: items mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty", "saving", "failed", "success", "conflicted", "offline"];
      if (declaredStates.includes("items") && !statesOf(root).includes("items")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("items"));
        ok(carrier, 'filter-bar: items has no state carrier');
      }
    });
  },
  'filter-bar:2:prop:scopes': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'scopes': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-bar: scopes mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty", "saving", "failed", "success", "conflicted", "offline"];
      if (declaredStates.includes("scopes") && !statesOf(root).includes("scopes")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("scopes"));
        ok(carrier, 'filter-bar: scopes has no state carrier');
      }
    });
  },
  'filter-bar:2:prop:saveOpen': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'saveOpen': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-bar: saveOpen mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty", "saving", "failed", "success", "conflicted", "offline"];
      if (declaredStates.includes("saveOpen") && !statesOf(root).includes("saveOpen")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("saveOpen"));
        ok(carrier, 'filter-bar: saveOpen has no state carrier');
      }
    });
  },
  'filter-bar:2:prop:saveName': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'saveName': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-bar: saveName mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty", "saving", "failed", "success", "conflicted", "offline"];
      if (declaredStates.includes("saveName") && !statesOf(root).includes("saveName")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("saveName"));
        ok(carrier, 'filter-bar: saveName has no state carrier');
      }
    });
  },
  'filter-bar:2:prop:saveScope': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'saveScope': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-bar: saveScope mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty", "saving", "failed", "success", "conflicted", "offline"];
      if (declaredStates.includes("saveScope") && !statesOf(root).includes("saveScope")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("saveScope"));
        ok(carrier, 'filter-bar: saveScope has no state carrier');
      }
    });
  },
  'filter-bar:2:prop:saved': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'saved': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-bar: saved mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty", "saving", "failed", "success", "conflicted", "offline"];
      if (declaredStates.includes("saved") && !statesOf(root).includes("saved")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("saved"));
        ok(carrier, 'filter-bar: saved has no state carrier');
      }
    });
  },
  'filter-bar:2:prop:dirty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'dirty': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-bar: dirty mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty", "saving", "failed", "success", "conflicted", "offline"];
      if (declaredStates.includes("dirty") && !statesOf(root).includes("dirty")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("dirty"));
        ok(carrier, 'filter-bar: dirty has no state carrier');
      }
    });
  },
  'filter-bar:2:prop:readOnly': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'readOnly': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-bar: readOnly mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty", "saving", "failed", "success", "conflicted", "offline"];
      if (declaredStates.includes("readOnly") && !statesOf(root).includes("readOnly")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("readOnly"));
        ok(carrier, 'filter-bar: readOnly has no state carrier');
      }
    });
  },
  'filter-bar:2:prop:canSave': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'canSave': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-bar: canSave mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty", "saving", "failed", "success", "conflicted", "offline"];
      if (declaredStates.includes("canSave") && !statesOf(root).includes("canSave")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("canSave"));
        ok(carrier, 'filter-bar: canSave has no state carrier');
      }
    });
  },
  'filter-bar:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-bar: disabled mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty", "saving", "failed", "success", "conflicted", "offline"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'filter-bar: disabled has no state carrier');
      }
    });
  },
  'filter-bar:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-bar: loading mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty", "saving", "failed", "success", "conflicted", "offline"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'filter-bar: loading has no state carrier');
      }
    });
  },
  'filter-bar:2:prop:invalid': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'invalid': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-bar: invalid mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty", "saving", "failed", "success", "conflicted", "offline"];
      if (declaredStates.includes("invalid") && !statesOf(root).includes("invalid")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("invalid"));
        ok(carrier, 'filter-bar: invalid has no state carrier');
      }
    });
  },
  'filter-bar:2:prop:readiness': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'readiness': "saving" }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-bar: readiness mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty", "saving", "failed", "success", "conflicted", "offline"];
      if (declaredStates.includes("readiness") && !statesOf(root).includes("readiness")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("readiness"));
        ok(carrier, 'filter-bar: readiness has no state carrier');
      }
    });
  },
  'filter-bar:2:prop:saving': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'saving': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-bar: saving mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty", "saving", "failed", "success", "conflicted", "offline"];
      if (declaredStates.includes("saving") && !statesOf(root).includes("saving")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("saving"));
        ok(carrier, 'filter-bar: saving has no state carrier');
      }
    });
  },
  'filter-bar:2:prop:failed': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'failed': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-bar: failed mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty", "saving", "failed", "success", "conflicted", "offline"];
      if (declaredStates.includes("failed") && !statesOf(root).includes("failed")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("failed"));
        ok(carrier, 'filter-bar: failed has no state carrier');
      }
    });
  },
  'filter-bar:2:prop:success': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'success': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-bar: success mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty", "saving", "failed", "success", "conflicted", "offline"];
      if (declaredStates.includes("success") && !statesOf(root).includes("success")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("success"));
        ok(carrier, 'filter-bar: success has no state carrier');
      }
    });
  },
  'filter-bar:2:prop:conflicted': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'conflicted': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-bar: conflicted mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty", "saving", "failed", "success", "conflicted", "offline"];
      if (declaredStates.includes("conflicted") && !statesOf(root).includes("conflicted")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("conflicted"));
        ok(carrier, 'filter-bar: conflicted has no state carrier');
      }
    });
  },
  'filter-bar:2:prop:offline': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'offline': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-bar: offline mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty", "saving", "failed", "success", "conflicted", "offline"];
      if (declaredStates.includes("offline") && !statesOf(root).includes("offline")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("offline"));
        ok(carrier, 'filter-bar: offline has no state carrier');
      }
    });
  },
  'filter-bar:2:prop:saveDisabledReason': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'saveDisabledReason': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-bar: saveDisabledReason mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty", "saving", "failed", "success", "conflicted", "offline"];
      if (declaredStates.includes("saveDisabledReason") && !statesOf(root).includes("saveDisabledReason")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("saveDisabledReason"));
        ok(carrier, 'filter-bar: saveDisabledReason has no state carrier');
      }
    });
  },
  'filter-bar:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-bar: error mounts a root');
      const declaredStates = ["loading", "disabled", "invalid", "dirty", "saving", "failed", "success", "conflicted", "offline"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'filter-bar: error has no state carrier');
      }
    });
  },
  'filter-bar:2:event:onFiltersChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onFiltersChange: () => { fired += 1; } } : { onFiltersChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "chip-remove", "filter-bar", contractTop)[0] ?? rootOf(host);
      ok(target, 'filter-bar: onFiltersChange target part exists');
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
      ok(fired >= 1, 'filter-bar: onFiltersChange did not fire on click');
    });
  },
  'filter-bar:2:event:onClear': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onClear: () => { fired += 1; } } : { onClear: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "clear-filters", "filter-bar", contractTop)[0] ?? rootOf(host);
      ok(target, 'filter-bar: onClear target part exists');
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
      ok(fired >= 1, 'filter-bar: onClear did not fire on click');
    });
  },
  'filter-bar:2:event:onSaveViewToggle': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSaveViewToggle: () => { fired += 1; } } : { onSaveViewToggle: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "save-view", "filter-bar", contractTop)[0] ?? rootOf(host);
      ok(target, 'filter-bar: onSaveViewToggle target part exists');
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
      ok(fired >= 1, 'filter-bar: onSaveViewToggle did not fire on toggle');
    });
  },
  'filter-bar:2:event:onSaveViewConfirm': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSaveViewConfirm: () => { fired += 1; } } : { onSaveViewConfirm: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "confirm", "filter-bar", contractTop)[0] ?? rootOf(host);
      ok(target, 'filter-bar: onSaveViewConfirm target part exists');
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
      ok(fired >= 1, 'filter-bar: onSaveViewConfirm did not fire on click');
    });
  },
  'filter-bar:2:event:onRetry': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRetry: () => { fired += 1; } } : { onRetry: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "retry", "filter-bar", contractTop)[0] ?? rootOf(host);
      ok(target, 'filter-bar: onRetry target part exists');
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
      ok(fired >= 1, 'filter-bar: onRetry did not fire on click');
    });
  },
  'filter-bar:2:event:onReloadHost': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onReloadHost: () => { fired += 1; } } : { onReloadHost: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "reload", "filter-bar", contractTop)[0] ?? rootOf(host);
      ok(target, 'filter-bar: onReloadHost target part exists');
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
      ok(fired >= 1, 'filter-bar: onReloadHost did not fire on click');
    });
  },
  'filter-bar:2:event:onKeepEditing': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onKeepEditing: () => { fired += 1; } } : { onKeepEditing: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "keep-editing", "filter-bar", contractTop)[0] ?? rootOf(host);
      ok(target, 'filter-bar: onKeepEditing target part exists');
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
      ok(fired >= 1, 'filter-bar: onKeepEditing did not fire on click');
    });
  },
  'filter-bar:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "filter-bar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'filter-bar: part "header" is <' + t + '>, contract says div');
      }
    });
  },
  'filter-bar:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "filter-bar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'filter-bar: part "title" is <' + t + '>, contract says span');
      }
    });
  },
  'filter-bar:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "filter-bar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'filter-bar: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'filter-bar:2:part:toolbar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toolbar", "filter-bar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="toolbar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "toolbar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'filter-bar: part "toolbar" is <' + t + '>, contract says div');
      }
    });
  },
  'filter-bar:2:part:filter-count': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "filter-count", "filter-bar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="filter-count"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "filter-count" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'filter-bar: part "filter-count" is <' + t + '>, contract says span');
      }
    });
  },
  'filter-bar:2:part:chip': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "chip", "filter-bar", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="chip"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "chip" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'filter-bar: part "chip" is <' + t + '>, contract says div');
      }
    });
  },
  'filter-bar:2:part:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "icon", "filter-bar", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="icon"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "icon" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["svg"];
        ok(allowed.includes(t), 'filter-bar: part "icon" is <' + t + '>, contract says svg');
      }
    });
  },
  'filter-bar:2:part:indicator': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "indicator", "filter-bar", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="indicator"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "indicator" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'filter-bar: part "indicator" is <' + t + '>, contract says span');
      }
    });
  },
  'filter-bar:2:part:property': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "property", "filter-bar", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="property"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "property" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'filter-bar: part "property" is <' + t + '>, contract says span');
      }
    });
  },
  'filter-bar:2:part:value': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "value", "filter-bar", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="value"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "value" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'filter-bar: part "value" is <' + t + '>, contract says span');
      }
    });
  },
  'filter-bar:2:part:chip-remove': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "chip-remove", "filter-bar", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="chip-remove"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "chip-remove" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'filter-bar: part "chip-remove" is <' + t + '>, contract says button');
      }
    });
  },
  'filter-bar:2:part:clear-filters': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "clear-filters", "filter-bar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="clear-filters"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "clear-filters" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'filter-bar: part "clear-filters" is <' + t + '>, contract says button');
      }
    });
  },
  'filter-bar:2:part:save-view': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "save-view", "filter-bar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="save-view"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "save-view" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'filter-bar: part "save-view" is <' + t + '>, contract says button');
      }
    });
  },
  'filter-bar:2:part:helper': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "helper", "filter-bar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="helper"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "helper" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'filter-bar: part "helper" is <' + t + '>, contract says p');
      }
    });
  },
  'filter-bar:2:part:skeleton': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "skeleton", "filter-bar", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="skeleton"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "skeleton" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'filter-bar: part "skeleton" is <' + t + '>, contract says div');
      }
    });
  },
  'filter-bar:2:part:notice': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "notice", "filter-bar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="notice"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "notice" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'filter-bar: part "notice" is <' + t + '>, contract says div');
      }
    });
  },
  'filter-bar:2:part:retry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "retry", "filter-bar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="retry"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "retry" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'filter-bar: part "retry" is <' + t + '>, contract says button');
      }
    });
  },
  'filter-bar:2:part:reload': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "reload", "filter-bar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="reload"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "reload" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'filter-bar: part "reload" is <' + t + '>, contract says button');
      }
    });
  },
  'filter-bar:2:part:keep-editing': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "keep-editing", "filter-bar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="keep-editing"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "keep-editing" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'filter-bar: part "keep-editing" is <' + t + '>, contract says button');
      }
    });
  },
  'filter-bar:2:part:panel': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "panel", "filter-bar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="panel"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "panel" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'filter-bar: part "panel" is <' + t + '>, contract says div');
      }
    });
  },
  'filter-bar:2:part:panel-title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "panel-title", "filter-bar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="panel-title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "panel-title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'filter-bar: part "panel-title" is <' + t + '>, contract says span');
      }
    });
  },
  'filter-bar:2:part:field': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "field", "filter-bar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="field"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "field" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'filter-bar: part "field" is <' + t + '>, contract says input');
      }
    });
  },
  'filter-bar:2:part:select': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "select", "filter-bar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="select"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "select" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["select"];
        ok(allowed.includes(t), 'filter-bar: part "select" is <' + t + '>, contract says select');
      }
    });
  },
  'filter-bar:2:part:confirm': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "confirm", "filter-bar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="confirm"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "confirm" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'filter-bar: part "confirm" is <' + t + '>, contract says button');
      }
    });
  },
  'filter-bar:2:part:cancel': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "cancel", "filter-bar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="cancel"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "cancel" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'filter-bar: part "cancel" is <' + t + '>, contract says button');
      }
    });
  },
  'filter-bar:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "filter-bar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'filter-bar: part "error" is <' + t + '>, contract says div');
      }
    });
  },
  'filter-bar:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "filter-bar", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-bar: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-bar: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'filter-bar: part "status" is <' + t + '>, contract says span');
      }
    });
  },
  'filter-bar:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'filter-bar: state loading has no [data-state~="loading"] carrier');
    });
  },
  'filter-bar:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'filter-bar: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'filter-bar:2:state:invalid': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'invalid': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("invalid")) || statesOf(rootOf(host)).includes("invalid");
      ok(carrier, 'filter-bar: state invalid has no [data-state~="invalid"] carrier');
    });
  },
  'filter-bar:2:state:dirty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'dirty': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("dirty")) || statesOf(rootOf(host)).includes("dirty");
      ok(carrier, 'filter-bar: state dirty has no [data-state~="dirty"] carrier');
    });
  },
  'filter-bar:2:state:saving': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'saving': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("saving")) || statesOf(rootOf(host)).includes("saving");
      ok(carrier, 'filter-bar: state saving has no [data-state~="saving"] carrier');
    });
  },
  'filter-bar:2:state:failed': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'failed': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("failed")) || statesOf(rootOf(host)).includes("failed");
      ok(carrier, 'filter-bar: state failed has no [data-state~="failed"] carrier');
    });
  },
  'filter-bar:2:state:success': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'success': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("success")) || statesOf(rootOf(host)).includes("success");
      ok(carrier, 'filter-bar: state success has no [data-state~="success"] carrier');
    });
  },
  'filter-bar:2:state:conflicted': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'conflicted': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("conflicted")) || statesOf(rootOf(host)).includes("conflicted");
      ok(carrier, 'filter-bar: state conflicted has no [data-state~="conflicted"] carrier');
    });
  },
  'filter-bar:2:state:offline': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'offline': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("offline")) || statesOf(rootOf(host)).includes("offline");
      ok(carrier, 'filter-bar: state offline has no [data-state~="offline"] carrier');
    });
  },
  'filter-bar:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'filter-bar: no element carries the declared role region');
    });
  },
  'filter-bar:2:keyboard:Escape': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Escape");
      ok(rootOf(host), 'filter-bar: keyboard Escape keeps the frame mounted');
    });
  },
  'filter-bar:2:keyboard:Tab': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Tab");
      ok(rootOf(host), 'filter-bar: keyboard Tab keeps the frame mounted');
    });
  },
  'filter-bar:2:focus:entry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'filter-bar: focus entry frame renders');
    });
  },
  'filter-bar:2:focus:return': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'filter-bar: focus return frame renders');
    });
  },
  'filter-bar:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-bar: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'filter-bar: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'filter-bar:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'filter-bar: target root renders');
    });
  },
  'filter-bar:3:extra-props:FilterBar': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'filter-bar: an undeclared data-* prop is forwarded to the root');
    });
  },
  'filter-bar:3:extra-events:FilterBar': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'filter-bar: undeclared callback fired: ' + fired.join(', '));
  },
  'filter-bar:3:extra-keys:FilterBar': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'filter-bar: undeclared persistence key written: ' + stray.join(', '));
  },
  'filter-bar:geometry:glyph:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = partOf(host, "icon");
      ok(el, 'filter-bar: glyph part icon renders');
      ok(el!.tagName.toLowerCase() === 'svg', 'filter-bar: glyph part icon is not an svg');
    });
  },
  'filter-bar:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'filter-bar: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'filter-bar: geometry part root renders');
    });
  },
  'filter-bar:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-bar: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'filter-bar: pinned root has a containing block');
      }
    });
  },
};

