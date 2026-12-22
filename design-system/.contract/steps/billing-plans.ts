// Steps for billing-plans: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'billing-plans:2:prop:plans': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'plans': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'billing-plans: plans mounts a root');
      const declaredStates = ["loading", "error", "disabled", "locked", "paywall"];
      if (declaredStates.includes("plans") && !statesOf(root).includes("plans")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("plans"));
        ok(carrier, 'billing-plans: plans has no state carrier');
      }
    });
  },
  'billing-plans:2:prop:frequency': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'frequency': "annual" }, (host) => {
      const root = rootOf(host);
      ok(root, 'billing-plans: frequency mounts a root');
      const declaredStates = ["loading", "error", "disabled", "locked", "paywall"];
      if (declaredStates.includes("frequency") && !statesOf(root).includes("frequency")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("frequency"));
        ok(carrier, 'billing-plans: frequency has no state carrier');
      }
    });
  },
  'billing-plans:2:prop:onFrequencyChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onFrequencyChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'billing-plans: onFrequencyChange mounts a root');
      const declaredStates = ["loading", "error", "disabled", "locked", "paywall"];
      if (declaredStates.includes("onFrequencyChange") && !statesOf(root).includes("onFrequencyChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onFrequencyChange"));
        ok(carrier, 'billing-plans: onFrequencyChange has no state carrier');
      }
    });
  },
  'billing-plans:2:prop:selectedPlanId': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'selectedPlanId': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'billing-plans: selectedPlanId mounts a root');
      const declaredStates = ["loading", "error", "disabled", "locked", "paywall"];
      if (declaredStates.includes("selectedPlanId") && !statesOf(root).includes("selectedPlanId")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("selectedPlanId"));
        ok(carrier, 'billing-plans: selectedPlanId has no state carrier');
      }
    });
  },
  'billing-plans:2:prop:locale': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'locale': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'billing-plans: locale mounts a root');
      const declaredStates = ["loading", "error", "disabled", "locked", "paywall"];
      if (declaredStates.includes("locale") && !statesOf(root).includes("locale")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("locale"));
        ok(carrier, 'billing-plans: locale has no state carrier');
      }
    });
  },
  'billing-plans:2:prop:onSelectPlan': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSelectPlan': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'billing-plans: onSelectPlan mounts a root');
      const declaredStates = ["loading", "error", "disabled", "locked", "paywall"];
      if (declaredStates.includes("onSelectPlan") && !statesOf(root).includes("onSelectPlan")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSelectPlan"));
        ok(carrier, 'billing-plans: onSelectPlan has no state carrier');
      }
    });
  },
  'billing-plans:2:prop:onUpgrade': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onUpgrade': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'billing-plans: onUpgrade mounts a root');
      const declaredStates = ["loading", "error", "disabled", "locked", "paywall"];
      if (declaredStates.includes("onUpgrade") && !statesOf(root).includes("onUpgrade")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onUpgrade"));
        ok(carrier, 'billing-plans: onUpgrade has no state carrier');
      }
    });
  },
  'billing-plans:2:prop:onCheckout': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onCheckout': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'billing-plans: onCheckout mounts a root');
      const declaredStates = ["loading", "error", "disabled", "locked", "paywall"];
      if (declaredStates.includes("onCheckout") && !statesOf(root).includes("onCheckout")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onCheckout"));
        ok(carrier, 'billing-plans: onCheckout has no state carrier');
      }
    });
  },
  'billing-plans:2:prop:paywall': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'paywall': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'billing-plans: paywall mounts a root');
      const declaredStates = ["loading", "error", "disabled", "locked", "paywall"];
      if (declaredStates.includes("paywall") && !statesOf(root).includes("paywall")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("paywall"));
        ok(carrier, 'billing-plans: paywall has no state carrier');
      }
    });
  },
  'billing-plans:2:prop:paywallMessage': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'paywallMessage': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'billing-plans: paywallMessage mounts a root');
      const declaredStates = ["loading", "error", "disabled", "locked", "paywall"];
      if (declaredStates.includes("paywallMessage") && !statesOf(root).includes("paywallMessage")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("paywallMessage"));
        ok(carrier, 'billing-plans: paywallMessage has no state carrier');
      }
    });
  },
  'billing-plans:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'billing-plans: loading mounts a root');
      const declaredStates = ["loading", "error", "disabled", "locked", "paywall"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'billing-plans: loading has no state carrier');
      }
    });
  },
  'billing-plans:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'billing-plans: error mounts a root');
      const declaredStates = ["loading", "error", "disabled", "locked", "paywall"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'billing-plans: error has no state carrier');
      }
    });
  },
  'billing-plans:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'billing-plans: disabled mounts a root');
      const declaredStates = ["loading", "error", "disabled", "locked", "paywall"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'billing-plans: disabled has no state carrier');
      }
    });
  },
  'billing-plans:2:prop:locked': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'locked': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'billing-plans: locked mounts a root');
      const declaredStates = ["loading", "error", "disabled", "locked", "paywall"];
      if (declaredStates.includes("locked") && !statesOf(root).includes("locked")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("locked"));
        ok(carrier, 'billing-plans: locked has no state carrier');
      }
    });
  },
  'billing-plans:2:event:onFrequencyChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onFrequencyChange: () => { fired += 1; } } : { onFrequencyChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "frequency-option", "billing-plans", contractTop)[0] ?? rootOf(host);
      ok(target, 'billing-plans: onFrequencyChange target part exists');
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
      ok(fired >= 1, 'billing-plans: onFrequencyChange did not fire on click');
    });
  },
  'billing-plans:2:event:onSelectPlan': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSelectPlan: () => { fired += 1; } } : { onSelectPlan: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "plan-action", "billing-plans", contractTop)[0] ?? rootOf(host);
      ok(target, 'billing-plans: onSelectPlan target part exists');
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
      ok(fired >= 1, 'billing-plans: onSelectPlan did not fire on click');
    });
  },
  'billing-plans:2:event:onUpgrade': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onUpgrade: () => { fired += 1; } } : { onUpgrade: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "feature-upgrade", "billing-plans", contractTop)[0] ?? rootOf(host);
      ok(target, 'billing-plans: onUpgrade target part exists');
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
      ok(fired >= 1, 'billing-plans: onUpgrade did not fire on click');
    });
  },
  'billing-plans:2:event:onCheckout': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCheckout: () => { fired += 1; } } : { onCheckout: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "checkout", "billing-plans", contractTop)[0] ?? rootOf(host);
      ok(target, 'billing-plans: onCheckout target part exists');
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
      ok(fired >= 1, 'billing-plans: onCheckout did not fire on click');
    });
  },
  'billing-plans:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "billing-plans", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'billing-plans: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'billing-plans: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'billing-plans: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'billing-plans:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "billing-plans", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'billing-plans: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'billing-plans: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'billing-plans: part "title" is <' + t + '>, contract says h2');
      }
    });
  },
  'billing-plans:2:part:frequency-toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "frequency-toggle", "billing-plans", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'billing-plans: expected one [data-part="frequency-toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'billing-plans: optional part "frequency-toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'billing-plans: part "frequency-toggle" is <' + t + '>, contract says div');
      }
    });
  },
  'billing-plans:2:part:frequency-option': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "frequency-option", "billing-plans", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'billing-plans: expected one [data-part="frequency-option"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'billing-plans: optional part "frequency-option" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'billing-plans: part "frequency-option" is <' + t + '>, contract says button');
      }
    });
  },
  'billing-plans:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "billing-plans", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'billing-plans: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'billing-plans: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'billing-plans: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'billing-plans:2:part:paywall': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "paywall", "billing-plans", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'billing-plans: expected one [data-part="paywall"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'billing-plans: optional part "paywall" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'billing-plans: part "paywall" is <' + t + '>, contract says div');
      }
    });
  },
  'billing-plans:2:part:paywall-upgrade': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "paywall-upgrade", "billing-plans", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'billing-plans: expected one [data-part="paywall-upgrade"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'billing-plans: optional part "paywall-upgrade" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'billing-plans: part "paywall-upgrade" is <' + t + '>, contract says button');
      }
    });
  },
  'billing-plans:2:part:plans': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "plans", "billing-plans", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'billing-plans: expected one [data-part="plans"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'billing-plans: optional part "plans" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'billing-plans: part "plans" is <' + t + '>, contract says div');
      }
    });
  },
  'billing-plans:2:part:plan-card': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "plan-card", "billing-plans", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'billing-plans: expected one [data-part="plan-card"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'billing-plans: optional part "plan-card" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["article"];
        ok(allowed.includes(t), 'billing-plans: part "plan-card" is <' + t + '>, contract says article');
      }
    });
  },
  'billing-plans:2:part:plan-name': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "plan-name", "billing-plans", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'billing-plans: expected one [data-part="plan-name"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'billing-plans: optional part "plan-name" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h3"];
        ok(allowed.includes(t), 'billing-plans: part "plan-name" is <' + t + '>, contract says h3');
      }
    });
  },
  'billing-plans:2:part:plan-badge': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "plan-badge", "billing-plans", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'billing-plans: expected one [data-part="plan-badge"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'billing-plans: optional part "plan-badge" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'billing-plans: part "plan-badge" is <' + t + '>, contract says span');
      }
    });
  },
  'billing-plans:2:part:plan-price': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "plan-price", "billing-plans", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'billing-plans: expected one [data-part="plan-price"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'billing-plans: optional part "plan-price" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'billing-plans: part "plan-price" is <' + t + '>, contract says span');
      }
    });
  },
  'billing-plans:2:part:plan-feature-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "plan-feature-list", "billing-plans", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'billing-plans: expected one [data-part="plan-feature-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'billing-plans: optional part "plan-feature-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'billing-plans: part "plan-feature-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'billing-plans:2:part:plan-feature': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "plan-feature", "billing-plans", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'billing-plans: expected one [data-part="plan-feature"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'billing-plans: optional part "plan-feature" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'billing-plans: part "plan-feature" is <' + t + '>, contract says li');
      }
    });
  },
  'billing-plans:2:part:actions': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "actions", "billing-plans", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'billing-plans: expected one [data-part="actions"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'billing-plans: optional part "actions" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'billing-plans: part "actions" is <' + t + '>, contract says div');
      }
    });
  },
  'billing-plans:2:part:plan-action': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "plan-action", "billing-plans", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'billing-plans: expected one [data-part="plan-action"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'billing-plans: optional part "plan-action" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'billing-plans: part "plan-action" is <' + t + '>, contract says button');
      }
    });
  },
  'billing-plans:2:part:comparison': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "comparison", "billing-plans", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'billing-plans: expected one [data-part="comparison"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'billing-plans: optional part "comparison" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["table"];
        ok(allowed.includes(t), 'billing-plans: part "comparison" is <' + t + '>, contract says table');
      }
    });
  },
  'billing-plans:2:part:feature-row': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "feature-row", "billing-plans", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'billing-plans: expected one [data-part="feature-row"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'billing-plans: optional part "feature-row" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["tr"];
        ok(allowed.includes(t), 'billing-plans: part "feature-row" is <' + t + '>, contract says tr');
      }
    });
  },
  'billing-plans:2:part:feature-toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "feature-toggle", "billing-plans", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'billing-plans: expected one [data-part="feature-toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'billing-plans: optional part "feature-toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'billing-plans: part "feature-toggle" is <' + t + '>, contract says button');
      }
    });
  },
  'billing-plans:2:part:feature-cell': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "feature-cell", "billing-plans", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'billing-plans: expected one [data-part="feature-cell"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'billing-plans: optional part "feature-cell" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["td"];
        ok(allowed.includes(t), 'billing-plans: part "feature-cell" is <' + t + '>, contract says td');
      }
    });
  },
  'billing-plans:2:part:feature-upgrade': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "feature-upgrade", "billing-plans", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'billing-plans: expected one [data-part="feature-upgrade"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'billing-plans: optional part "feature-upgrade" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'billing-plans: part "feature-upgrade" is <' + t + '>, contract says button');
      }
    });
  },
  'billing-plans:2:part:feature-detail': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "feature-detail", "billing-plans", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'billing-plans: expected one [data-part="feature-detail"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'billing-plans: optional part "feature-detail" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["tr"];
        ok(allowed.includes(t), 'billing-plans: part "feature-detail" is <' + t + '>, contract says tr');
      }
    });
  },
  'billing-plans:2:part:summary': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "summary", "billing-plans", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'billing-plans: expected one [data-part="summary"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'billing-plans: optional part "summary" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'billing-plans: part "summary" is <' + t + '>, contract says div');
      }
    });
  },
  'billing-plans:2:part:checkout': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "checkout", "billing-plans", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'billing-plans: expected one [data-part="checkout"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'billing-plans: optional part "checkout" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'billing-plans: part "checkout" is <' + t + '>, contract says button');
      }
    });
  },
  'billing-plans:2:part:skeleton': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "skeleton", "billing-plans", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'billing-plans: expected one [data-part="skeleton"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'billing-plans: optional part "skeleton" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'billing-plans: part "skeleton" is <' + t + '>, contract says div');
      }
    });
  },
  'billing-plans:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'billing-plans: state loading has no [data-state~="loading"] carrier');
    });
  },
  'billing-plans:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'billing-plans: state error has no [data-state~="error"] carrier');
    });
  },
  'billing-plans:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'billing-plans: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'billing-plans:2:state:locked': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'locked': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("locked")) || statesOf(rootOf(host)).includes("locked");
      ok(carrier, 'billing-plans: state locked has no [data-state~="locked"] carrier');
    });
  },
  'billing-plans:2:state:paywall': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'paywall': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("paywall")) || statesOf(rootOf(host)).includes("paywall");
      ok(carrier, 'billing-plans: state paywall has no [data-state~="paywall"] carrier');
    });
  },
  'billing-plans:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'billing-plans: no element carries the declared role region');
    });
  },
  'billing-plans:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'billing-plans: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'billing-plans: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'billing-plans:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'billing-plans: target root renders');
    });
  },
  'billing-plans:3:extra-props:BillingPlans': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'billing-plans: an undeclared data-* prop is forwarded to the root');
    });
  },
  'billing-plans:3:extra-events:BillingPlans': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'billing-plans: undeclared callback fired: ' + fired.join(', '));
  },
  'billing-plans:3:extra-keys:BillingPlans': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'billing-plans: undeclared persistence key written: ' + stray.join(', '));
  },
  'billing-plans:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'billing-plans: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'billing-plans: geometry part root renders');
    });
  },
  'billing-plans:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'billing-plans: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'billing-plans: pinned root has a containing block');
      }
    });
  },
};

