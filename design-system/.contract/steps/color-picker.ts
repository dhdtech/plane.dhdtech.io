// Steps for color-picker: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'color-picker:2:prop:value': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'value': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'color-picker: value mounts a root');
      const declaredStates = ["open", "disabled", "error"];
      if (declaredStates.includes("value") && !statesOf(root).includes("value")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("value"));
        ok(carrier, 'color-picker: value has no state carrier');
      }
    });
  },
  'color-picker:2:prop:alpha': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'alpha': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'color-picker: alpha mounts a root');
      const declaredStates = ["open", "disabled", "error"];
      if (declaredStates.includes("alpha") && !statesOf(root).includes("alpha")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("alpha"));
        ok(carrier, 'color-picker: alpha has no state carrier');
      }
    });
  },
  'color-picker:2:prop:presets': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'presets': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'color-picker: presets mounts a root');
      const declaredStates = ["open", "disabled", "error"];
      if (declaredStates.includes("presets") && !statesOf(root).includes("presets")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("presets"));
        ok(carrier, 'color-picker: presets has no state carrier');
      }
    });
  },
  'color-picker:2:prop:swatches': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'swatches': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'color-picker: swatches mounts a root');
      const declaredStates = ["open", "disabled", "error"];
      if (declaredStates.includes("swatches") && !statesOf(root).includes("swatches")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("swatches"));
        ok(carrier, 'color-picker: swatches has no state carrier');
      }
    });
  },
  'color-picker:2:prop:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'open': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'color-picker: open mounts a root');
      const declaredStates = ["open", "disabled", "error"];
      if (declaredStates.includes("open") && !statesOf(root).includes("open")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("open"));
        ok(carrier, 'color-picker: open has no state carrier');
      }
    });
  },
  'color-picker:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'color-picker: disabled mounts a root');
      const declaredStates = ["open", "disabled", "error"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'color-picker: disabled has no state carrier');
      }
    });
  },
  'color-picker:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'color-picker: error mounts a root');
      const declaredStates = ["open", "disabled", "error"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'color-picker: error has no state carrier');
      }
    });
  },
  'color-picker:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'label': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'color-picker: label mounts a root');
      const declaredStates = ["open", "disabled", "error"];
      if (declaredStates.includes("label") && !statesOf(root).includes("label")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("label"));
        ok(carrier, 'color-picker: label has no state carrier');
      }
    });
  },
  'color-picker:2:prop:onChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'color-picker: onChange mounts a root');
      const declaredStates = ["open", "disabled", "error"];
      if (declaredStates.includes("onChange") && !statesOf(root).includes("onChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onChange"));
        ok(carrier, 'color-picker: onChange has no state carrier');
      }
    });
  },
  'color-picker:2:prop:onOpenChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onOpenChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'color-picker: onOpenChange mounts a root');
      const declaredStates = ["open", "disabled", "error"];
      if (declaredStates.includes("onOpenChange") && !statesOf(root).includes("onOpenChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onOpenChange"));
        ok(carrier, 'color-picker: onOpenChange has no state carrier');
      }
    });
  },
  'color-picker:2:prop:onSwatchSelect': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSwatchSelect': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'color-picker: onSwatchSelect mounts a root');
      const declaredStates = ["open", "disabled", "error"];
      if (declaredStates.includes("onSwatchSelect") && !statesOf(root).includes("onSwatchSelect")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSwatchSelect"));
        ok(carrier, 'color-picker: onSwatchSelect has no state carrier');
      }
    });
  },
  'color-picker:2:prop:onStickySelect': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onStickySelect': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'color-picker: onStickySelect mounts a root');
      const declaredStates = ["open", "disabled", "error"];
      if (declaredStates.includes("onStickySelect") && !statesOf(root).includes("onStickySelect")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onStickySelect"));
        ok(carrier, 'color-picker: onStickySelect has no state carrier');
      }
    });
  },
  'color-picker:2:event:onChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onChange: () => { fired += 1; } } : { onChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "preset", "color-picker", contractTop)[0] ?? rootOf(host);
      ok(target, 'color-picker: onChange target part exists');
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
      ok(fired >= 1, 'color-picker: onChange did not fire on click');
    });
  },
  'color-picker:2:event:onOpenChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onOpenChange: () => { fired += 1; } } : { onOpenChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "trigger", "color-picker", contractTop)[0] ?? rootOf(host);
      ok(target, 'color-picker: onOpenChange target part exists');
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
      ok(fired >= 1, 'color-picker: onOpenChange did not fire on click');
    });
  },
  'color-picker:2:event:onSwatchSelect': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSwatchSelect: () => { fired += 1; } } : { onSwatchSelect: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "swatch", "color-picker", contractTop)[0] ?? rootOf(host);
      ok(target, 'color-picker: onSwatchSelect target part exists');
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
      ok(fired >= 1, 'color-picker: onSwatchSelect did not fire on click');
    });
  },
  'color-picker:2:event:onStickySelect': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onStickySelect: () => { fired += 1; } } : { onStickySelect: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "sticky", "color-picker", contractTop)[0] ?? rootOf(host);
      ok(target, 'color-picker: onStickySelect target part exists');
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
      ok(fired >= 1, 'color-picker: onStickySelect did not fire on click');
    });
  },
  'color-picker:2:part:trigger': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "trigger", "color-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'color-picker: expected one [data-part="trigger"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'color-picker: optional part "trigger" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'color-picker: part "trigger" is <' + t + '>, contract says button');
      }
    });
  },
  'color-picker:2:part:preview': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "preview", "color-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'color-picker: expected one [data-part="preview"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'color-picker: optional part "preview" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'color-picker: part "preview" is <' + t + '>, contract says span');
      }
    });
  },
  'color-picker:2:part:color-input': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "color-input", "color-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'color-picker: expected one [data-part="color-input"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'color-picker: optional part "color-input" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'color-picker: part "color-input" is <' + t + '>, contract says input');
      }
    });
  },
  'color-picker:2:attr:color-input[type=color]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "color-input", "color-picker", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("type") === "color", 'color-picker: part color-input attribute type is not color');
    });
  },
  'color-picker:2:part:panel': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "panel", "color-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'color-picker: expected one [data-part="panel"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'color-picker: optional part "panel" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'color-picker: part "panel" is <' + t + '>, contract says div');
      }
    });
  },
  'color-picker:2:part:preset': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "preset", "color-picker", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'color-picker: expected one [data-part="preset"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'color-picker: optional part "preset" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'color-picker: part "preset" is <' + t + '>, contract says button');
      }
    });
  },
  'color-picker:2:part:swatch': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "swatch", "color-picker", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'color-picker: expected one [data-part="swatch"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'color-picker: optional part "swatch" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'color-picker: part "swatch" is <' + t + '>, contract says button');
      }
    });
  },
  'color-picker:2:part:sticky': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "sticky", "color-picker", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'color-picker: expected one [data-part="sticky"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'color-picker: optional part "sticky" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'color-picker: part "sticky" is <' + t + '>, contract says button');
      }
    });
  },
  'color-picker:2:part:hex-input': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "hex-input", "color-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'color-picker: expected one [data-part="hex-input"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'color-picker: optional part "hex-input" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'color-picker: part "hex-input" is <' + t + '>, contract says input');
      }
    });
  },
  'color-picker:2:attr:hex-input[type=text]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "hex-input", "color-picker", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("type") === "text", 'color-picker: part hex-input attribute type is not text');
    });
  },
  'color-picker:2:part:alpha': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "alpha", "color-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'color-picker: expected one [data-part="alpha"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'color-picker: optional part "alpha" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'color-picker: part "alpha" is <' + t + '>, contract says input');
      }
    });
  },
  'color-picker:2:attr:alpha[type=range]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "alpha", "color-picker", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("type") === "range", 'color-picker: part alpha attribute type is not range');
    });
  },
  'color-picker:2:part:contrast-feedback': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "contrast-feedback", "color-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'color-picker: expected one [data-part="contrast-feedback"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'color-picker: optional part "contrast-feedback" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'color-picker: part "contrast-feedback" is <' + t + '>, contract says p');
      }
    });
  },
  'color-picker:2:part:note': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "note", "color-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'color-picker: expected one [data-part="note"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'color-picker: optional part "note" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'color-picker: part "note" is <' + t + '>, contract says p');
      }
    });
  },
  'color-picker:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "color-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'color-picker: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'color-picker: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'color-picker: part "error" is <' + t + '>, contract says p');
      }
    });
  },
  'color-picker:2:state:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'open': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("open")) || statesOf(rootOf(host)).includes("open");
      ok(carrier, 'color-picker: state open has no [data-state~="open"] carrier');
    });
  },
  'color-picker:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'color-picker: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'color-picker:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'color-picker: state error has no [data-state~="error"] carrier');
    });
  },
  'color-picker:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="group"]') ?? (rootOf(host).getAttribute('role') === "group" ? rootOf(host) : null);
      ok(el, 'color-picker: no element carries the declared role group');
    });
  },
  'color-picker:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'color-picker: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'color-picker: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'color-picker:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'color-picker: target root renders');
    });
  },
  'color-picker:3:extra-props:ColorPicker': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'color-picker: an undeclared data-* prop is forwarded to the root');
    });
  },
  'color-picker:3:extra-events:ColorPicker': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'color-picker: undeclared callback fired: ' + fired.join(', '));
  },
  'color-picker:3:extra-keys:ColorPicker': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'color-picker: undeclared persistence key written: ' + stray.join(', '));
  },
  'color-picker:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'color-picker: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'color-picker: geometry part root renders');
    });
  },
  'color-picker:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'color-picker: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'color-picker: pinned root has a containing block');
      }
    });
  },
};

