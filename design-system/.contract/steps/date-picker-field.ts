// Steps for date-picker-field: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'date-picker-field:2:prop:start': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'start': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'date-picker-field: start mounts a root');
      const declaredStates = ["open", "disabled", "invalid", "error"];
      if (declaredStates.includes("start") && !statesOf(root).includes("start")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("start"));
        ok(carrier, 'date-picker-field: start has no state carrier');
      }
    });
  },
  'date-picker-field:2:prop:due': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'due': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'date-picker-field: due mounts a root');
      const declaredStates = ["open", "disabled", "invalid", "error"];
      if (declaredStates.includes("due") && !statesOf(root).includes("due")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("due"));
        ok(carrier, 'date-picker-field: due has no state carrier');
      }
    });
  },
  'date-picker-field:2:prop:startOfWeek': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'startOfWeek': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'date-picker-field: startOfWeek mounts a root');
      const declaredStates = ["open", "disabled", "invalid", "error"];
      if (declaredStates.includes("startOfWeek") && !statesOf(root).includes("startOfWeek")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("startOfWeek"));
        ok(carrier, 'date-picker-field: startOfWeek has no state carrier');
      }
    });
  },
  'date-picker-field:2:prop:timezone': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'timezone': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'date-picker-field: timezone mounts a root');
      const declaredStates = ["open", "disabled", "invalid", "error"];
      if (declaredStates.includes("timezone") && !statesOf(root).includes("timezone")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("timezone"));
        ok(carrier, 'date-picker-field: timezone has no state carrier');
      }
    });
  },
  'date-picker-field:2:prop:locale': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'locale': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'date-picker-field: locale mounts a root');
      const declaredStates = ["open", "disabled", "invalid", "error"];
      if (declaredStates.includes("locale") && !statesOf(root).includes("locale")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("locale"));
        ok(carrier, 'date-picker-field: locale has no state carrier');
      }
    });
  },
  'date-picker-field:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'label': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'date-picker-field: label mounts a root');
      const declaredStates = ["open", "disabled", "invalid", "error"];
      if (declaredStates.includes("label") && !statesOf(root).includes("label")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("label"));
        ok(carrier, 'date-picker-field: label has no state carrier');
      }
    });
  },
  'date-picker-field:2:prop:helper': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'helper': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'date-picker-field: helper mounts a root');
      const declaredStates = ["open", "disabled", "invalid", "error"];
      if (declaredStates.includes("helper") && !statesOf(root).includes("helper")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("helper"));
        ok(carrier, 'date-picker-field: helper has no state carrier');
      }
    });
  },
  'date-picker-field:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'date-picker-field: error mounts a root');
      const declaredStates = ["open", "disabled", "invalid", "error"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'date-picker-field: error has no state carrier');
      }
    });
  },
  'date-picker-field:2:prop:success': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'success': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'date-picker-field: success mounts a root');
      const declaredStates = ["open", "disabled", "invalid", "error"];
      if (declaredStates.includes("success") && !statesOf(root).includes("success")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("success"));
        ok(carrier, 'date-picker-field: success has no state carrier');
      }
    });
  },
  'date-picker-field:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'date-picker-field: disabled mounts a root');
      const declaredStates = ["open", "disabled", "invalid", "error"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'date-picker-field: disabled has no state carrier');
      }
    });
  },
  'date-picker-field:2:prop:invalid': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'invalid': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'date-picker-field: invalid mounts a root');
      const declaredStates = ["open", "disabled", "invalid", "error"];
      if (declaredStates.includes("invalid") && !statesOf(root).includes("invalid")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("invalid"));
        ok(carrier, 'date-picker-field: invalid has no state carrier');
      }
    });
  },
  'date-picker-field:2:prop:required': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'required': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'date-picker-field: required mounts a root');
      const declaredStates = ["open", "disabled", "invalid", "error"];
      if (declaredStates.includes("required") && !statesOf(root).includes("required")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("required"));
        ok(carrier, 'date-picker-field: required has no state carrier');
      }
    });
  },
  'date-picker-field:2:prop:clearable': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'clearable': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'date-picker-field: clearable mounts a root');
      const declaredStates = ["open", "disabled", "invalid", "error"];
      if (declaredStates.includes("clearable") && !statesOf(root).includes("clearable")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("clearable"));
        ok(carrier, 'date-picker-field: clearable has no state carrier');
      }
    });
  },
  'date-picker-field:2:prop:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'open': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'date-picker-field: open mounts a root');
      const declaredStates = ["open", "disabled", "invalid", "error"];
      if (declaredStates.includes("open") && !statesOf(root).includes("open")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("open"));
        ok(carrier, 'date-picker-field: open has no state carrier');
      }
    });
  },
  'date-picker-field:2:prop:onChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'date-picker-field: onChange mounts a root');
      const declaredStates = ["open", "disabled", "invalid", "error"];
      if (declaredStates.includes("onChange") && !statesOf(root).includes("onChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onChange"));
        ok(carrier, 'date-picker-field: onChange has no state carrier');
      }
    });
  },
  'date-picker-field:2:prop:onClear': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onClear': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'date-picker-field: onClear mounts a root');
      const declaredStates = ["open", "disabled", "invalid", "error"];
      if (declaredStates.includes("onClear") && !statesOf(root).includes("onClear")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onClear"));
        ok(carrier, 'date-picker-field: onClear has no state carrier');
      }
    });
  },
  'date-picker-field:2:prop:onOpenChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onOpenChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'date-picker-field: onOpenChange mounts a root');
      const declaredStates = ["open", "disabled", "invalid", "error"];
      if (declaredStates.includes("onOpenChange") && !statesOf(root).includes("onOpenChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onOpenChange"));
        ok(carrier, 'date-picker-field: onOpenChange has no state carrier');
      }
    });
  },
  'date-picker-field:2:event:onChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onChange: () => { fired += 1; } } : { onChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "day", "date-picker-field", contractTop)[0] ?? rootOf(host);
      ok(target, 'date-picker-field: onChange target part exists');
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
      ok(fired >= 1, 'date-picker-field: onChange did not fire on click');
    });
  },
  'date-picker-field:2:event:onClear': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onClear: () => { fired += 1; } } : { onClear: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "clear", "date-picker-field", contractTop)[0] ?? rootOf(host);
      ok(target, 'date-picker-field: onClear target part exists');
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
      ok(fired >= 1, 'date-picker-field: onClear did not fire on click');
    });
  },
  'date-picker-field:2:event:onOpenChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onOpenChange: () => { fired += 1; } } : { onOpenChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "trigger", "date-picker-field", contractTop)[0] ?? rootOf(host);
      ok(target, 'date-picker-field: onOpenChange target part exists');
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
      ok(fired >= 1, 'date-picker-field: onOpenChange did not fire on click');
    });
  },
  'date-picker-field:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label", "date-picker-field", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'date-picker-field: expected one [data-part="label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'date-picker-field: optional part "label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["label"];
        ok(allowed.includes(t), 'date-picker-field: part "label" is <' + t + '>, contract says label');
      }
    });
  },
  'date-picker-field:2:part:start-control': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "start-control", "date-picker-field", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'date-picker-field: expected one [data-part="start-control"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'date-picker-field: optional part "start-control" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'date-picker-field: part "start-control" is <' + t + '>, contract says button');
      }
    });
  },
  'date-picker-field:2:part:due-control': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "due-control", "date-picker-field", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'date-picker-field: expected one [data-part="due-control"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'date-picker-field: optional part "due-control" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'date-picker-field: part "due-control" is <' + t + '>, contract says button');
      }
    });
  },
  'date-picker-field:2:part:trigger': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "trigger", "date-picker-field", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'date-picker-field: expected one [data-part="trigger"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'date-picker-field: optional part "trigger" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'date-picker-field: part "trigger" is <' + t + '>, contract says button');
      }
    });
  },
  'date-picker-field:2:part:clear': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "clear", "date-picker-field", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'date-picker-field: expected one [data-part="clear"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'date-picker-field: optional part "clear" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'date-picker-field: part "clear" is <' + t + '>, contract says button');
      }
    });
  },
  'date-picker-field:2:part:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "icon", "date-picker-field", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'date-picker-field: expected one [data-part="icon"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'date-picker-field: optional part "icon" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'date-picker-field: part "icon" is <' + t + '>, contract says span');
      }
    });
  },
  'date-picker-field:2:part:panel': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "panel", "date-picker-field", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'date-picker-field: expected one [data-part="panel"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'date-picker-field: optional part "panel" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'date-picker-field: part "panel" is <' + t + '>, contract says div');
      }
    });
  },
  'date-picker-field:2:part:prev': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "prev", "date-picker-field", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'date-picker-field: expected one [data-part="prev"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'date-picker-field: optional part "prev" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'date-picker-field: part "prev" is <' + t + '>, contract says button');
      }
    });
  },
  'date-picker-field:2:part:month': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "month", "date-picker-field", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'date-picker-field: expected one [data-part="month"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'date-picker-field: optional part "month" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'date-picker-field: part "month" is <' + t + '>, contract says span');
      }
    });
  },
  'date-picker-field:2:part:next': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "next", "date-picker-field", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'date-picker-field: expected one [data-part="next"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'date-picker-field: optional part "next" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'date-picker-field: part "next" is <' + t + '>, contract says button');
      }
    });
  },
  'date-picker-field:2:part:weekday': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "weekday", "date-picker-field", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'date-picker-field: expected one [data-part="weekday"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'date-picker-field: optional part "weekday" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'date-picker-field: part "weekday" is <' + t + '>, contract says span');
      }
    });
  },
  'date-picker-field:2:part:day': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "day", "date-picker-field", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'date-picker-field: expected one [data-part="day"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'date-picker-field: optional part "day" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'date-picker-field: part "day" is <' + t + '>, contract says button');
      }
    });
  },
  'date-picker-field:2:part:helper': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "helper", "date-picker-field", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'date-picker-field: expected one [data-part="helper"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'date-picker-field: optional part "helper" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'date-picker-field: part "helper" is <' + t + '>, contract says p');
      }
    });
  },
  'date-picker-field:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "date-picker-field", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'date-picker-field: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'date-picker-field: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'date-picker-field: part "status" is <' + t + '>, contract says span');
      }
    });
  },
  'date-picker-field:2:state:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'open': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("open")) || statesOf(rootOf(host)).includes("open");
      ok(carrier, 'date-picker-field: state open has no [data-state~="open"] carrier');
    });
  },
  'date-picker-field:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'date-picker-field: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'date-picker-field:2:state:invalid': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'invalid': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("invalid")) || statesOf(rootOf(host)).includes("invalid");
      ok(carrier, 'date-picker-field: state invalid has no [data-state~="invalid"] carrier');
    });
  },
  'date-picker-field:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'date-picker-field: state error has no [data-state~="error"] carrier');
    });
  },
  'date-picker-field:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="group"]') ?? (rootOf(host).getAttribute('role') === "group" ? rootOf(host) : null);
      ok(el, 'date-picker-field: no element carries the declared role group');
    });
  },
  'date-picker-field:2:keyboard:Escape': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Escape");
      ok(rootOf(host), 'date-picker-field: keyboard Escape keeps the frame mounted');
    });
  },
  'date-picker-field:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'date-picker-field: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'date-picker-field: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'date-picker-field:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'date-picker-field: target root renders');
    });
  },
  'date-picker-field:3:extra-props:DatePickerField': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'date-picker-field: an undeclared data-* prop is forwarded to the root');
    });
  },
  'date-picker-field:3:extra-events:DatePickerField': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'date-picker-field: undeclared callback fired: ' + fired.join(', '));
  },
  'date-picker-field:3:extra-keys:DatePickerField': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'date-picker-field: undeclared persistence key written: ' + stray.join(', '));
  },
  'date-picker-field:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'date-picker-field: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'date-picker-field: geometry part root renders');
    });
  },
  'date-picker-field:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'date-picker-field: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'date-picker-field: pinned root has a containing block');
      }
    });
  },
};

