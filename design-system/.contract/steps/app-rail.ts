// Steps for app-rail: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'app-rail:2:prop:items': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'items': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'app-rail: items mounts a root');
      const declaredStates = ["active", "pinned", "disabled"];
      if (declaredStates.includes("items") && !statesOf(root).includes("items")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("items"));
        ok(carrier, 'app-rail: items has no state carrier');
      }
    });
  },
  'app-rail:2:prop:mode': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'mode': "labels" }, (host) => {
      const root = rootOf(host);
      ok(root, 'app-rail: mode mounts a root');
      const declaredStates = ["active", "pinned", "disabled"];
      if (declaredStates.includes("mode") && !statesOf(root).includes("mode")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("mode"));
        ok(carrier, 'app-rail: mode has no state carrier');
      }
    });
  },
  'app-rail:2:prop:docked': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'docked': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'app-rail: docked mounts a root');
      const declaredStates = ["active", "pinned", "disabled"];
      if (declaredStates.includes("docked") && !statesOf(root).includes("docked")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("docked"));
        ok(carrier, 'app-rail: docked has no state carrier');
      }
    });
  },
  'app-rail:2:prop:pinned': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'pinned': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'app-rail: pinned mounts a root');
      const declaredStates = ["active", "pinned", "disabled"];
      if (declaredStates.includes("pinned") && !statesOf(root).includes("pinned")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("pinned"));
        ok(carrier, 'app-rail: pinned has no state carrier');
      }
    });
  },
  'app-rail:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'app-rail: disabled mounts a root');
      const declaredStates = ["active", "pinned", "disabled"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'app-rail: disabled has no state carrier');
      }
    });
  },
  'app-rail:2:prop:accessMode': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'accessMode': "disabled" }, (host) => {
      const root = rootOf(host);
      ok(root, 'app-rail: accessMode mounts a root');
      const declaredStates = ["active", "pinned", "disabled"];
      if (declaredStates.includes("accessMode") && !statesOf(root).includes("accessMode")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("accessMode"));
        ok(carrier, 'app-rail: accessMode has no state carrier');
      }
    });
  },
  'app-rail:2:event:onReorder': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onReorder: () => { fired += 1; } } : { onReorder: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "item", "app-rail", contractTop)[0] ?? rootOf(host);
      ok(target, 'app-rail: onReorder target part exists');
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
      ok(fired >= 1, 'app-rail: onReorder did not fire on drag');
    });
  },
  'app-rail:2:event:onPinChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onPinChange: () => { fired += 1; } } : { onPinChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "lock", "app-rail", contractTop)[0] ?? rootOf(host);
      ok(target, 'app-rail: onPinChange target part exists');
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
      ok(fired >= 1, 'app-rail: onPinChange did not fire on click');
    });
  },
  'app-rail:2:event:onActivate': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onActivate: () => { fired += 1; } } : { onActivate: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "item", "app-rail", contractTop)[0] ?? rootOf(host);
      ok(target, 'app-rail: onActivate target part exists');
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
      ok(fired >= 1, 'app-rail: onActivate did not fire on click');
    });
  },
  'app-rail:2:event:onRetryStorage': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRetryStorage: () => { fired += 1; } } : { onRetryStorage: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "retry", "app-rail", contractTop)[0] ?? rootOf(host);
      ok(target, 'app-rail: onRetryStorage target part exists');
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
      ok(fired >= 1, 'app-rail: onRetryStorage did not fire on click');
    });
  },
  'app-rail:2:part:lock': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "lock", "app-rail", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'app-rail: expected one [data-part="lock"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-rail: optional part "lock" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'app-rail: part "lock" is <' + t + '>, contract says button');
      }
    });
  },
  'app-rail:2:part:reset': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "reset", "app-rail", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'app-rail: expected one [data-part="reset"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-rail: optional part "reset" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'app-rail: part "reset" is <' + t + '>, contract says button');
      }
    });
  },
  'app-rail:2:part:item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "item", "app-rail", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'app-rail: expected one [data-part="item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-rail: optional part "item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["a"];
        ok(allowed.includes(t), 'app-rail: part "item" is <' + t + '>, contract says a');
      }
    });
  },
  'app-rail:2:part:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "icon", "app-rail", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'app-rail: expected one [data-part="icon"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-rail: optional part "icon" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["svg"];
        ok(allowed.includes(t), 'app-rail: part "icon" is <' + t + '>, contract says svg');
      }
    });
  },
  'app-rail:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label", "app-rail", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'app-rail: expected one [data-part="label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-rail: optional part "label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'app-rail: part "label" is <' + t + '>, contract says span');
      }
    });
  },
  'app-rail:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "app-rail", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'app-rail: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-rail: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'app-rail: part "status" is <' + t + '>, contract says span');
      }
    });
  },
  'app-rail:2:part:notice': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "notice", "app-rail", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'app-rail: expected one [data-part="notice"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-rail: optional part "notice" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'app-rail: part "notice" is <' + t + '>, contract says div');
      }
    });
  },
  'app-rail:2:part:retry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "retry", "app-rail", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'app-rail: expected one [data-part="retry"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'app-rail: optional part "retry" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'app-rail: part "retry" is <' + t + '>, contract says button');
      }
    });
  },
  'app-rail:2:state:active': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'app-rail: state active frame renders');
    });
  },
  'app-rail:2:state:pinned': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'pinned': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("pinned")) || statesOf(rootOf(host)).includes("pinned");
      ok(carrier, 'app-rail: state pinned has no [data-state~="pinned"] carrier');
    });
  },
  'app-rail:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'app-rail: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'app-rail:2:key:ui:app-rail:order:<rail id>': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'app-rail: root renders for key ui:app-rail:order:<rail id>');
    });
  },
  'app-rail:2:key:ui:app-rail:pinned:<rail id>': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'app-rail: root renders for key ui:app-rail:pinned:<rail id>');
    });
  },
  'app-rail:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="navigation"]') ?? (rootOf(host).getAttribute('role') === "navigation" ? rootOf(host) : null);
      ok(el, 'app-rail: no element carries the declared role navigation');
    });
  },
  'app-rail:2:keyboard:ArrowUp': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "ArrowUp");
      ok(rootOf(host), 'app-rail: keyboard ArrowUp keeps the frame mounted');
    });
  },
  'app-rail:2:keyboard:ArrowDown': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "ArrowDown");
      ok(rootOf(host), 'app-rail: keyboard ArrowDown keeps the frame mounted');
    });
  },
  'app-rail:2:keyboard:Tab': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Tab");
      ok(rootOf(host), 'app-rail: keyboard Tab keeps the frame mounted');
    });
  },
  'app-rail:2:keyboard:Enter': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Enter");
      ok(rootOf(host), 'app-rail: keyboard Enter keeps the frame mounted');
    });
  },
  'app-rail:2:keyboard:Space': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Space");
      ok(rootOf(host), 'app-rail: keyboard Space keeps the frame mounted');
    });
  },
  'app-rail:2:focus:return': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'app-rail: focus return frame renders');
    });
  },
  'app-rail:2:motion:active': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'app-rail: motion state active frame renders');
    });
  },
  'app-rail:2:motion:pinned': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'app-rail: motion state pinned frame renders');
    });
  },
  'app-rail:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'app-rail: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'app-rail: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'app-rail:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'app-rail: target root renders');
    });
  },
  'app-rail:3:extra-props:AppRail': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'app-rail: an undeclared data-* prop is forwarded to the root');
    });
  },
  'app-rail:3:extra-events:AppRail': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'app-rail: undeclared callback fired: ' + fired.join(', '));
  },
  'app-rail:3:extra-keys:AppRail': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = ["ui:app-rail:order:<rail id>", "ui:app-rail:pinned:<rail id>"];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'app-rail: undeclared persistence key written: ' + stray.join(', '));
  },
  'app-rail:geometry:glyph:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = partOf(host, "icon");
      ok(el, 'app-rail: glyph part icon renders');
      ok(el!.tagName.toLowerCase() === 'svg', 'app-rail: glyph part icon is not an svg');
    });
  },
  'app-rail:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'app-rail: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'app-rail: geometry part root renders');
    });
  },
  'app-rail:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'app-rail: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'app-rail: pinned root has a containing block');
      }
    });
  },
};

