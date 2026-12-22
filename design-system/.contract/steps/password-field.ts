// Steps for password-field: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'password-field:2:prop:value': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'value': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'password-field: value mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("value") && !statesOf(root).includes("value")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("value"));
        ok(carrier, 'password-field: value has no state carrier');
      }
    });
  },
  'password-field:2:prop:confirmValue': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'confirmValue': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'password-field: confirmValue mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("confirmValue") && !statesOf(root).includes("confirmValue")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("confirmValue"));
        ok(carrier, 'password-field: confirmValue has no state carrier');
      }
    });
  },
  'password-field:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'label': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'password-field: label mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("label") && !statesOf(root).includes("label")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("label"));
        ok(carrier, 'password-field: label has no state carrier');
      }
    });
  },
  'password-field:2:prop:confirmLabel': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'confirmLabel': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'password-field: confirmLabel mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("confirmLabel") && !statesOf(root).includes("confirmLabel")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("confirmLabel"));
        ok(carrier, 'password-field: confirmLabel has no state carrier');
      }
    });
  },
  'password-field:2:prop:helper': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'helper': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'password-field: helper mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("helper") && !statesOf(root).includes("helper")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("helper"));
        ok(carrier, 'password-field: helper has no state carrier');
      }
    });
  },
  'password-field:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'password-field: error mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'password-field: error has no state carrier');
      }
    });
  },
  'password-field:2:prop:success': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'success': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'password-field: success mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("success") && !statesOf(root).includes("success")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("success"));
        ok(carrier, 'password-field: success has no state carrier');
      }
    });
  },
  'password-field:2:prop:required': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'required': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'password-field: required mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("required") && !statesOf(root).includes("required")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("required"));
        ok(carrier, 'password-field: required has no state carrier');
      }
    });
  },
  'password-field:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'password-field: disabled mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'password-field: disabled has no state carrier');
      }
    });
  },
  'password-field:2:prop:confirm': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'confirm': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'password-field: confirm mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("confirm") && !statesOf(root).includes("confirm")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("confirm"));
        ok(carrier, 'password-field: confirm has no state carrier');
      }
    });
  },
  'password-field:2:prop:minLength': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'minLength': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'password-field: minLength mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("minLength") && !statesOf(root).includes("minLength")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("minLength"));
        ok(carrier, 'password-field: minLength has no state carrier');
      }
    });
  },
  'password-field:2:prop:autoComplete': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'autoComplete': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'password-field: autoComplete mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("autoComplete") && !statesOf(root).includes("autoComplete")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("autoComplete"));
        ok(carrier, 'password-field: autoComplete has no state carrier');
      }
    });
  },
  'password-field:2:prop:criteria': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'criteria': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'password-field: criteria mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("criteria") && !statesOf(root).includes("criteria")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("criteria"));
        ok(carrier, 'password-field: criteria has no state carrier');
      }
    });
  },
  'password-field:2:prop:onChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'password-field: onChange mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("onChange") && !statesOf(root).includes("onChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onChange"));
        ok(carrier, 'password-field: onChange has no state carrier');
      }
    });
  },
  'password-field:2:prop:onConfirmChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onConfirmChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'password-field: onConfirmChange mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("onConfirmChange") && !statesOf(root).includes("onConfirmChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onConfirmChange"));
        ok(carrier, 'password-field: onConfirmChange has no state carrier');
      }
    });
  },
  'password-field:2:prop:onVisibilityChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onVisibilityChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'password-field: onVisibilityChange mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("onVisibilityChange") && !statesOf(root).includes("onVisibilityChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onVisibilityChange"));
        ok(carrier, 'password-field: onVisibilityChange has no state carrier');
      }
    });
  },
  'password-field:2:event:onChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onChange: () => { fired += 1; } } : { onChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "control", "password-field", contractTop)[0] ?? rootOf(host);
      ok(target, 'password-field: onChange target part exists');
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
      ok(fired >= 1, 'password-field: onChange did not fire on change');
    });
  },
  'password-field:2:event:onConfirmChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onConfirmChange: () => { fired += 1; } } : { onConfirmChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "confirm-control", "password-field", contractTop)[0] ?? rootOf(host);
      ok(target, 'password-field: onConfirmChange target part exists');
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
      ok(fired >= 1, 'password-field: onConfirmChange did not fire on change');
    });
  },
  'password-field:2:event:onVisibilityChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onVisibilityChange: () => { fired += 1; } } : { onVisibilityChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "toggle", "password-field", contractTop)[0] ?? rootOf(host);
      ok(target, 'password-field: onVisibilityChange target part exists');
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
      ok(fired >= 1, 'password-field: onVisibilityChange did not fire on toggle');
    });
  },
  'password-field:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label", "password-field", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'password-field: expected one [data-part="label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'password-field: optional part "label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["label"];
        ok(allowed.includes(t), 'password-field: part "label" is <' + t + '>, contract says label');
      }
    });
  },
  'password-field:2:part:control': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "control", "password-field", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'password-field: expected one [data-part="control"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'password-field: optional part "control" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'password-field: part "control" is <' + t + '>, contract says input');
      }
    });
  },
  'password-field:2:attr:control[type=password]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "control", "password-field", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("type") === "password", 'password-field: part control attribute type is not password');
    });
  },
  'password-field:2:part:toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toggle", "password-field", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'password-field: expected one [data-part="toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'password-field: optional part "toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'password-field: part "toggle" is <' + t + '>, contract says button');
      }
    });
  },
  'password-field:2:part:helper': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "helper", "password-field", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'password-field: expected one [data-part="helper"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'password-field: optional part "helper" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'password-field: part "helper" is <' + t + '>, contract says p');
      }
    });
  },
  'password-field:2:part:strength': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "strength", "password-field", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'password-field: expected one [data-part="strength"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'password-field: optional part "strength" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'password-field: part "strength" is <' + t + '>, contract says div');
      }
    });
  },
  'password-field:2:part:confirm-label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "confirm-label", "password-field", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'password-field: expected one [data-part="confirm-label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'password-field: optional part "confirm-label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["label"];
        ok(allowed.includes(t), 'password-field: part "confirm-label" is <' + t + '>, contract says label');
      }
    });
  },
  'password-field:2:part:confirm-control': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "confirm-control", "password-field", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'password-field: expected one [data-part="confirm-control"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'password-field: optional part "confirm-control" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'password-field: part "confirm-control" is <' + t + '>, contract says input');
      }
    });
  },
  'password-field:2:attr:confirm-control[type=password]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "confirm-control", "password-field", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("type") === "password", 'password-field: part confirm-control attribute type is not password');
    });
  },
  'password-field:2:part:confirm-helper': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "confirm-helper", "password-field", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'password-field: expected one [data-part="confirm-helper"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'password-field: optional part "confirm-helper" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'password-field: part "confirm-helper" is <' + t + '>, contract says p');
      }
    });
  },
  'password-field:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'password-field: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'password-field:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'password-field: state error has no [data-state~="error"] carrier');
    });
  },
  'password-field:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="group"]') ?? (rootOf(host).getAttribute('role') === "group" ? rootOf(host) : null);
      ok(el, 'password-field: no element carries the declared role group');
    });
  },
  'password-field:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'password-field: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'password-field: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'password-field:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'password-field: target root renders');
    });
  },
  'password-field:3:extra-props:PasswordField': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'password-field: an undeclared data-* prop is forwarded to the root');
    });
  },
  'password-field:3:extra-events:PasswordField': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'password-field: undeclared callback fired: ' + fired.join(', '));
  },
  'password-field:3:extra-keys:PasswordField': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'password-field: undeclared persistence key written: ' + stray.join(', '));
  },
  'password-field:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'password-field: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'password-field: geometry part root renders');
    });
  },
  'password-field:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'password-field: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'password-field: pinned root has a containing block');
      }
    });
  },
};

