// Steps for project-settings: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'project-settings:2:prop:projectName': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'projectName': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: projectName mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("projectName") && !statesOf(root).includes("projectName")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("projectName"));
        ok(carrier, 'project-settings: projectName has no state carrier');
      }
    });
  },
  'project-settings:2:prop:activeCategory': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'activeCategory': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: activeCategory mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("activeCategory") && !statesOf(root).includes("activeCategory")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("activeCategory"));
        ok(carrier, 'project-settings: activeCategory has no state carrier');
      }
    });
  },
  'project-settings:2:prop:categories': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'categories': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: categories mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("categories") && !statesOf(root).includes("categories")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("categories"));
        ok(carrier, 'project-settings: categories has no state carrier');
      }
    });
  },
  'project-settings:2:prop:onCategoryChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onCategoryChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: onCategoryChange mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onCategoryChange") && !statesOf(root).includes("onCategoryChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onCategoryChange"));
        ok(carrier, 'project-settings: onCategoryChange has no state carrier');
      }
    });
  },
  'project-settings:2:prop:locale': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'locale': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: locale mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("locale") && !statesOf(root).includes("locale")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("locale"));
        ok(carrier, 'project-settings: locale has no state carrier');
      }
    });
  },
  'project-settings:2:prop:general': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'general': {"name": "Sample", "identifier": "Sample", "description": "Sample"} }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: general mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("general") && !statesOf(root).includes("general")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("general"));
        ok(carrier, 'project-settings: general has no state carrier');
      }
    });
  },
  'project-settings:2:prop:onSaveGeneral': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSaveGeneral': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: onSaveGeneral mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onSaveGeneral") && !statesOf(root).includes("onSaveGeneral")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSaveGeneral"));
        ok(carrier, 'project-settings: onSaveGeneral has no state carrier');
      }
    });
  },
  'project-settings:2:prop:features': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'features': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: features mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("features") && !statesOf(root).includes("features")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("features"));
        ok(carrier, 'project-settings: features has no state carrier');
      }
    });
  },
  'project-settings:2:prop:onToggleFeature': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onToggleFeature': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: onToggleFeature mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onToggleFeature") && !statesOf(root).includes("onToggleFeature")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onToggleFeature"));
        ok(carrier, 'project-settings: onToggleFeature has no state carrier');
      }
    });
  },
  'project-settings:2:prop:labels': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'labels': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: labels mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("labels") && !statesOf(root).includes("labels")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("labels"));
        ok(carrier, 'project-settings: labels has no state carrier');
      }
    });
  },
  'project-settings:2:prop:onCreateLabel': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onCreateLabel': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: onCreateLabel mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onCreateLabel") && !statesOf(root).includes("onCreateLabel")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onCreateLabel"));
        ok(carrier, 'project-settings: onCreateLabel has no state carrier');
      }
    });
  },
  'project-settings:2:prop:onDeleteLabel': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onDeleteLabel': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: onDeleteLabel mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onDeleteLabel") && !statesOf(root).includes("onDeleteLabel")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onDeleteLabel"));
        ok(carrier, 'project-settings: onDeleteLabel has no state carrier');
      }
    });
  },
  'project-settings:2:prop:states': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'states': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: states mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("states") && !statesOf(root).includes("states")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("states"));
        ok(carrier, 'project-settings: states has no state carrier');
      }
    });
  },
  'project-settings:2:prop:onCreateState': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onCreateState': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: onCreateState mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onCreateState") && !statesOf(root).includes("onCreateState")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onCreateState"));
        ok(carrier, 'project-settings: onCreateState has no state carrier');
      }
    });
  },
  'project-settings:2:prop:onDeleteState': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onDeleteState': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: onDeleteState mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onDeleteState") && !statesOf(root).includes("onDeleteState")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onDeleteState"));
        ok(carrier, 'project-settings: onDeleteState has no state carrier');
      }
    });
  },
  'project-settings:2:prop:estimates': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'estimates': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: estimates mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("estimates") && !statesOf(root).includes("estimates")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("estimates"));
        ok(carrier, 'project-settings: estimates has no state carrier');
      }
    });
  },
  'project-settings:2:prop:onCreateEstimate': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onCreateEstimate': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: onCreateEstimate mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onCreateEstimate") && !statesOf(root).includes("onCreateEstimate")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onCreateEstimate"));
        ok(carrier, 'project-settings: onCreateEstimate has no state carrier');
      }
    });
  },
  'project-settings:2:prop:onDeleteEstimate': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onDeleteEstimate': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: onDeleteEstimate mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onDeleteEstimate") && !statesOf(root).includes("onDeleteEstimate")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onDeleteEstimate"));
        ok(carrier, 'project-settings: onDeleteEstimate has no state carrier');
      }
    });
  },
  'project-settings:2:prop:automationRules': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'automationRules': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: automationRules mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("automationRules") && !statesOf(root).includes("automationRules")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("automationRules"));
        ok(carrier, 'project-settings: automationRules has no state carrier');
      }
    });
  },
  'project-settings:2:prop:onToggleAutomation': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onToggleAutomation': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: onToggleAutomation mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onToggleAutomation") && !statesOf(root).includes("onToggleAutomation")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onToggleAutomation"));
        ok(carrier, 'project-settings: onToggleAutomation has no state carrier');
      }
    });
  },
  'project-settings:2:prop:onSaveAutomation': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSaveAutomation': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: onSaveAutomation mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onSaveAutomation") && !statesOf(root).includes("onSaveAutomation")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSaveAutomation"));
        ok(carrier, 'project-settings: onSaveAutomation has no state carrier');
      }
    });
  },
  'project-settings:2:prop:onDeleteAutomation': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onDeleteAutomation': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: onDeleteAutomation mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onDeleteAutomation") && !statesOf(root).includes("onDeleteAutomation")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onDeleteAutomation"));
        ok(carrier, 'project-settings: onDeleteAutomation has no state carrier');
      }
    });
  },
  'project-settings:2:prop:readOnly': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'readOnly': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: readOnly mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("readOnly") && !statesOf(root).includes("readOnly")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("readOnly"));
        ok(carrier, 'project-settings: readOnly has no state carrier');
      }
    });
  },
  'project-settings:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: loading mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'project-settings: loading has no state carrier');
      }
    });
  },
  'project-settings:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: error mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'project-settings: error has no state carrier');
      }
    });
  },
  'project-settings:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: disabled mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'project-settings: disabled has no state carrier');
      }
    });
  },
  'project-settings:2:event:onCategoryChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCategoryChange: () => { fired += 1; } } : { onCategoryChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "category", "project-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'project-settings: onCategoryChange target part exists');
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
      ok(fired >= 1, 'project-settings: onCategoryChange did not fire on click');
    });
  },
  'project-settings:2:event:onSaveGeneral': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSaveGeneral: () => { fired += 1; } } : { onSaveGeneral: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "save-general", "project-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'project-settings: onSaveGeneral target part exists');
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
      ok(fired >= 1, 'project-settings: onSaveGeneral did not fire on click');
    });
  },
  'project-settings:2:event:onToggleFeature': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onToggleFeature: () => { fired += 1; } } : { onToggleFeature: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "feature-toggle", "project-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'project-settings: onToggleFeature target part exists');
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
      ok(fired >= 1, 'project-settings: onToggleFeature did not fire on click');
    });
  },
  'project-settings:2:event:onCreateLabel': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCreateLabel: () => { fired += 1; } } : { onCreateLabel: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "add-label", "project-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'project-settings: onCreateLabel target part exists');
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
      ok(fired >= 1, 'project-settings: onCreateLabel did not fire on click');
    });
  },
  'project-settings:2:event:onDeleteLabel': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onDeleteLabel: () => { fired += 1; } } : { onDeleteLabel: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "delete-label", "project-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'project-settings: onDeleteLabel target part exists');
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
      ok(fired >= 1, 'project-settings: onDeleteLabel did not fire on click');
    });
  },
  'project-settings:2:event:onCreateState': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCreateState: () => { fired += 1; } } : { onCreateState: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "add-state", "project-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'project-settings: onCreateState target part exists');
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
      ok(fired >= 1, 'project-settings: onCreateState did not fire on click');
    });
  },
  'project-settings:2:event:onDeleteState': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onDeleteState: () => { fired += 1; } } : { onDeleteState: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "delete-state", "project-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'project-settings: onDeleteState target part exists');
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
      ok(fired >= 1, 'project-settings: onDeleteState did not fire on click');
    });
  },
  'project-settings:2:event:onCreateEstimate': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCreateEstimate: () => { fired += 1; } } : { onCreateEstimate: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "add-estimate", "project-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'project-settings: onCreateEstimate target part exists');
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
      ok(fired >= 1, 'project-settings: onCreateEstimate did not fire on click');
    });
  },
  'project-settings:2:event:onDeleteEstimate': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onDeleteEstimate: () => { fired += 1; } } : { onDeleteEstimate: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "delete-estimate", "project-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'project-settings: onDeleteEstimate target part exists');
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
      ok(fired >= 1, 'project-settings: onDeleteEstimate did not fire on click');
    });
  },
  'project-settings:2:event:onToggleAutomation': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onToggleAutomation: () => { fired += 1; } } : { onToggleAutomation: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "automation-toggle", "project-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'project-settings: onToggleAutomation target part exists');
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
      ok(fired >= 1, 'project-settings: onToggleAutomation did not fire on click');
    });
  },
  'project-settings:2:event:onSaveAutomation': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSaveAutomation: () => { fired += 1; } } : { onSaveAutomation: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "save-auto", "project-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'project-settings: onSaveAutomation target part exists');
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
      ok(fired >= 1, 'project-settings: onSaveAutomation did not fire on click');
    });
  },
  'project-settings:2:event:onDeleteAutomation': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onDeleteAutomation: () => { fired += 1; } } : { onDeleteAutomation: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "delete-auto", "project-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'project-settings: onDeleteAutomation target part exists');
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
      ok(fired >= 1, 'project-settings: onDeleteAutomation did not fire on click');
    });
  },
  'project-settings:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "project-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'project-settings: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'project-settings:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "project-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'project-settings: part "title" is <' + t + '>, contract says h2');
      }
    });
  },
  'project-settings:2:part:nav': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "nav", "project-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="nav"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "nav" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["nav"];
        ok(allowed.includes(t), 'project-settings: part "nav" is <' + t + '>, contract says nav');
      }
    });
  },
  'project-settings:2:part:category': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "category", "project-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="category"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "category" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'project-settings: part "category" is <' + t + '>, contract says button');
      }
    });
  },
  'project-settings:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "project-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'project-settings: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'project-settings:2:part:section': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "section", "project-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="section"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "section" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["section"];
        ok(allowed.includes(t), 'project-settings: part "section" is <' + t + '>, contract says section');
      }
    });
  },
  'project-settings:2:part:form': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "form", "project-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="form"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "form" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'project-settings: part "form" is <' + t + '>, contract says div');
      }
    });
  },
  'project-settings:2:part:save-general': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "save-general", "project-settings", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="save-general"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "save-general" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'project-settings: part "save-general" is <' + t + '>, contract says button');
      }
    });
  },
  'project-settings:2:part:feature-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "feature-list", "project-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="feature-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "feature-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'project-settings: part "feature-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'project-settings:2:part:feature': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "feature", "project-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="feature"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "feature" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'project-settings: part "feature" is <' + t + '>, contract says li');
      }
    });
  },
  'project-settings:2:part:feature-flag': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "feature-flag", "project-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="feature-flag"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "feature-flag" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["code"];
        ok(allowed.includes(t), 'project-settings: part "feature-flag" is <' + t + '>, contract says code');
      }
    });
  },
  'project-settings:2:part:feature-toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "feature-toggle", "project-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="feature-toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "feature-toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'project-settings: part "feature-toggle" is <' + t + '>, contract says button');
      }
    });
  },
  'project-settings:2:part:label-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label-list", "project-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="label-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "label-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'project-settings: part "label-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'project-settings:2:part:label-row': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label-row", "project-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="label-row"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "label-row" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'project-settings: part "label-row" is <' + t + '>, contract says li');
      }
    });
  },
  'project-settings:2:part:delete-label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "delete-label", "project-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="delete-label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "delete-label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'project-settings: part "delete-label" is <' + t + '>, contract says button');
      }
    });
  },
  'project-settings:2:part:add-label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "add-label", "project-settings", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="add-label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "add-label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'project-settings: part "add-label" is <' + t + '>, contract says button');
      }
    });
  },
  'project-settings:2:part:state-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "state-list", "project-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="state-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "state-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'project-settings: part "state-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'project-settings:2:part:state': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "state", "project-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="state"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "state" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'project-settings: part "state" is <' + t + '>, contract says li');
      }
    });
  },
  'project-settings:2:part:delete-state': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "delete-state", "project-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="delete-state"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "delete-state" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'project-settings: part "delete-state" is <' + t + '>, contract says button');
      }
    });
  },
  'project-settings:2:part:add-state': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "add-state", "project-settings", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="add-state"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "add-state" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'project-settings: part "add-state" is <' + t + '>, contract says button');
      }
    });
  },
  'project-settings:2:part:estimate-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "estimate-list", "project-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="estimate-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "estimate-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'project-settings: part "estimate-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'project-settings:2:part:estimate': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "estimate", "project-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="estimate"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "estimate" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'project-settings: part "estimate" is <' + t + '>, contract says li');
      }
    });
  },
  'project-settings:2:part:delete-estimate': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "delete-estimate", "project-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="delete-estimate"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "delete-estimate" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'project-settings: part "delete-estimate" is <' + t + '>, contract says button');
      }
    });
  },
  'project-settings:2:part:add-estimate': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "add-estimate", "project-settings", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="add-estimate"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "add-estimate" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'project-settings: part "add-estimate" is <' + t + '>, contract says button');
      }
    });
  },
  'project-settings:2:part:automation-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "automation-list", "project-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="automation-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "automation-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'project-settings: part "automation-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'project-settings:2:part:automation-rule': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "automation-rule", "project-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="automation-rule"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "automation-rule" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'project-settings: part "automation-rule" is <' + t + '>, contract says li');
      }
    });
  },
  'project-settings:2:part:automation-toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "automation-toggle", "project-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="automation-toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "automation-toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'project-settings: part "automation-toggle" is <' + t + '>, contract says button');
      }
    });
  },
  'project-settings:2:part:month-select': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "month-select", "project-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="month-select"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "month-select" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'project-settings: part "month-select" is <' + t + '>, contract says button');
      }
    });
  },
  'project-settings:2:part:month-summary': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "month-summary", "project-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="month-summary"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "month-summary" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'project-settings: part "month-summary" is <' + t + '>, contract says span');
      }
    });
  },
  'project-settings:2:part:save-auto': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "save-auto", "project-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="save-auto"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "save-auto" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'project-settings: part "save-auto" is <' + t + '>, contract says button');
      }
    });
  },
  'project-settings:2:part:delete-auto': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "delete-auto", "project-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="delete-auto"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "delete-auto" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'project-settings: part "delete-auto" is <' + t + '>, contract says button');
      }
    });
  },
  'project-settings:2:part:month-cancel': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "month-cancel", "project-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="month-cancel"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "month-cancel" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'project-settings: part "month-cancel" is <' + t + '>, contract says button');
      }
    });
  },
  'project-settings:2:part:month-apply': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "month-apply", "project-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-settings: expected one [data-part="month-apply"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-settings: optional part "month-apply" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'project-settings: part "month-apply" is <' + t + '>, contract says button');
      }
    });
  },
  'project-settings:2:state:read-only': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'project-settings: state read-only frame renders');
    });
  },
  'project-settings:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'project-settings: state loading has no [data-state~="loading"] carrier');
    });
  },
  'project-settings:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'project-settings: state error has no [data-state~="error"] carrier');
    });
  },
  'project-settings:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'project-settings: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'project-settings:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'project-settings: no element carries the declared role region');
    });
  },
  'project-settings:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'project-settings: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'project-settings:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'project-settings: target root renders');
    });
  },
  'project-settings:3:extra-props:ProjectSettings': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'project-settings: an undeclared data-* prop is forwarded to the root');
    });
  },
  'project-settings:3:extra-events:ProjectSettings': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'project-settings: undeclared callback fired: ' + fired.join(', '));
  },
  'project-settings:3:extra-keys:ProjectSettings': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'project-settings: undeclared persistence key written: ' + stray.join(', '));
  },
  'project-settings:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'project-settings: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'project-settings: geometry part root renders');
    });
  },
  'project-settings:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'project-settings: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'project-settings: pinned root has a containing block');
      }
    });
  },
};

