// Steps for emoji-icon-picker: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'emoji-icon-picker:2:prop:tab': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'tab': "icon" }, (host) => {
      const root = rootOf(host);
      ok(root, 'emoji-icon-picker: tab mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("tab") && !statesOf(root).includes("tab")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("tab"));
        ok(carrier, 'emoji-icon-picker: tab has no state carrier');
      }
    });
  },
  'emoji-icon-picker:2:prop:value': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'value': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'emoji-icon-picker: value mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("value") && !statesOf(root).includes("value")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("value"));
        ok(carrier, 'emoji-icon-picker: value has no state carrier');
      }
    });
  },
  'emoji-icon-picker:2:prop:skinTone': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'skinTone': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'emoji-icon-picker: skinTone mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("skinTone") && !statesOf(root).includes("skinTone")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("skinTone"));
        ok(carrier, 'emoji-icon-picker: skinTone has no state carrier');
      }
    });
  },
  'emoji-icon-picker:2:prop:color': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'color': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'emoji-icon-picker: color mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("color") && !statesOf(root).includes("color")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("color"));
        ok(carrier, 'emoji-icon-picker: color has no state carrier');
      }
    });
  },
  'emoji-icon-picker:2:prop:presets': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'presets': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'emoji-icon-picker: presets mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("presets") && !statesOf(root).includes("presets")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("presets"));
        ok(carrier, 'emoji-icon-picker: presets has no state carrier');
      }
    });
  },
  'emoji-icon-picker:2:prop:emojis': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'emojis': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'emoji-icon-picker: emojis mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("emojis") && !statesOf(root).includes("emojis")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("emojis"));
        ok(carrier, 'emoji-icon-picker: emojis has no state carrier');
      }
    });
  },
  'emoji-icon-picker:2:prop:icons': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'icons': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'emoji-icon-picker: icons mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("icons") && !statesOf(root).includes("icons")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("icons"));
        ok(carrier, 'emoji-icon-picker: icons has no state carrier');
      }
    });
  },
  'emoji-icon-picker:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'emoji-icon-picker: disabled mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'emoji-icon-picker: disabled has no state carrier');
      }
    });
  },
  'emoji-icon-picker:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'emoji-icon-picker: error mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'emoji-icon-picker: error has no state carrier');
      }
    });
  },
  'emoji-icon-picker:2:prop:onSelect': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSelect': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'emoji-icon-picker: onSelect mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("onSelect") && !statesOf(root).includes("onSelect")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSelect"));
        ok(carrier, 'emoji-icon-picker: onSelect has no state carrier');
      }
    });
  },
  'emoji-icon-picker:2:prop:onColorChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onColorChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'emoji-icon-picker: onColorChange mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("onColorChange") && !statesOf(root).includes("onColorChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onColorChange"));
        ok(carrier, 'emoji-icon-picker: onColorChange has no state carrier');
      }
    });
  },
  'emoji-icon-picker:2:prop:onTabChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onTabChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'emoji-icon-picker: onTabChange mounts a root');
      const declaredStates = ["disabled", "error"];
      if (declaredStates.includes("onTabChange") && !statesOf(root).includes("onTabChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onTabChange"));
        ok(carrier, 'emoji-icon-picker: onTabChange has no state carrier');
      }
    });
  },
  'emoji-icon-picker:2:event:onSelect': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSelect: () => { fired += 1; } } : { onSelect: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "emoji", "emoji-icon-picker", contractTop)[0] ?? rootOf(host);
      ok(target, 'emoji-icon-picker: onSelect target part exists');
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
      ok(fired >= 1, 'emoji-icon-picker: onSelect did not fire on click');
    });
  },
  'emoji-icon-picker:2:event:onColorChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onColorChange: () => { fired += 1; } } : { onColorChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "swatch", "emoji-icon-picker", contractTop)[0] ?? rootOf(host);
      ok(target, 'emoji-icon-picker: onColorChange target part exists');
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
      ok(fired >= 1, 'emoji-icon-picker: onColorChange did not fire on click');
    });
  },
  'emoji-icon-picker:2:event:onTabChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onTabChange: () => { fired += 1; } } : { onTabChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "tab", "emoji-icon-picker", contractTop)[0] ?? rootOf(host);
      ok(target, 'emoji-icon-picker: onTabChange target part exists');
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
      ok(fired >= 1, 'emoji-icon-picker: onTabChange did not fire on click');
    });
  },
  'emoji-icon-picker:2:part:tab': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "tab", "emoji-icon-picker", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'emoji-icon-picker: expected one [data-part="tab"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'emoji-icon-picker: optional part "tab" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'emoji-icon-picker: part "tab" is <' + t + '>, contract says button');
      }
    });
  },
  'emoji-icon-picker:2:part:search': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "search", "emoji-icon-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'emoji-icon-picker: expected one [data-part="search"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'emoji-icon-picker: optional part "search" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'emoji-icon-picker: part "search" is <' + t + '>, contract says input');
      }
    });
  },
  'emoji-icon-picker:2:attr:search[type=search]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "search", "emoji-icon-picker", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("type") === "search", 'emoji-icon-picker: part search attribute type is not search');
    });
  },
  'emoji-icon-picker:2:part:preview': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "preview", "emoji-icon-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'emoji-icon-picker: expected one [data-part="preview"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'emoji-icon-picker: optional part "preview" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'emoji-icon-picker: part "preview" is <' + t + '>, contract says span');
      }
    });
  },
  'emoji-icon-picker:2:part:category': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "category", "emoji-icon-picker", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'emoji-icon-picker: expected one [data-part="category"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'emoji-icon-picker: optional part "category" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'emoji-icon-picker: part "category" is <' + t + '>, contract says button');
      }
    });
  },
  'emoji-icon-picker:2:part:emoji': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "emoji", "emoji-icon-picker", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'emoji-icon-picker: expected one [data-part="emoji"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'emoji-icon-picker: optional part "emoji" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'emoji-icon-picker: part "emoji" is <' + t + '>, contract says button');
      }
    });
  },
  'emoji-icon-picker:2:part:skin-tone': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "skin-tone", "emoji-icon-picker", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'emoji-icon-picker: expected one [data-part="skin-tone"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'emoji-icon-picker: optional part "skin-tone" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'emoji-icon-picker: part "skin-tone" is <' + t + '>, contract says button');
      }
    });
  },
  'emoji-icon-picker:2:part:icon-option': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "icon-option", "emoji-icon-picker", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'emoji-icon-picker: expected one [data-part="icon-option"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'emoji-icon-picker: optional part "icon-option" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'emoji-icon-picker: part "icon-option" is <' + t + '>, contract says button');
      }
    });
  },
  'emoji-icon-picker:2:part:color-preview': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "color-preview", "emoji-icon-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'emoji-icon-picker: expected one [data-part="color-preview"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'emoji-icon-picker: optional part "color-preview" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'emoji-icon-picker: part "color-preview" is <' + t + '>, contract says span');
      }
    });
  },
  'emoji-icon-picker:2:part:swatch': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "swatch", "emoji-icon-picker", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'emoji-icon-picker: expected one [data-part="swatch"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'emoji-icon-picker: optional part "swatch" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'emoji-icon-picker: part "swatch" is <' + t + '>, contract says button');
      }
    });
  },
  'emoji-icon-picker:2:part:color-input': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "color-input", "emoji-icon-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'emoji-icon-picker: expected one [data-part="color-input"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'emoji-icon-picker: optional part "color-input" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'emoji-icon-picker: part "color-input" is <' + t + '>, contract says input');
      }
    });
  },
  'emoji-icon-picker:2:attr:color-input[type=color]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "color-input", "emoji-icon-picker", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("type") === "color", 'emoji-icon-picker: part color-input attribute type is not color');
    });
  },
  'emoji-icon-picker:2:part:hex-input': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "hex-input", "emoji-icon-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'emoji-icon-picker: expected one [data-part="hex-input"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'emoji-icon-picker: optional part "hex-input" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'emoji-icon-picker: part "hex-input" is <' + t + '>, contract says input');
      }
    });
  },
  'emoji-icon-picker:2:attr:hex-input[type=text]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "hex-input", "emoji-icon-picker", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("type") === "text", 'emoji-icon-picker: part hex-input attribute type is not text');
    });
  },
  'emoji-icon-picker:2:part:note': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "note", "emoji-icon-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'emoji-icon-picker: expected one [data-part="note"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'emoji-icon-picker: optional part "note" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'emoji-icon-picker: part "note" is <' + t + '>, contract says p');
      }
    });
  },
  'emoji-icon-picker:2:part:color-error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "color-error", "emoji-icon-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'emoji-icon-picker: expected one [data-part="color-error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'emoji-icon-picker: optional part "color-error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'emoji-icon-picker: part "color-error" is <' + t + '>, contract says p');
      }
    });
  },
  'emoji-icon-picker:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'emoji-icon-picker: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'emoji-icon-picker:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'emoji-icon-picker: state error has no [data-state~="error"] carrier');
    });
  },
  'emoji-icon-picker:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="group"]') ?? (rootOf(host).getAttribute('role') === "group" ? rootOf(host) : null);
      ok(el, 'emoji-icon-picker: no element carries the declared role group');
    });
  },
  'emoji-icon-picker:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'emoji-icon-picker: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'emoji-icon-picker: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'emoji-icon-picker:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'emoji-icon-picker: target root renders');
    });
  },
  'emoji-icon-picker:3:extra-props:EmojiIconPicker': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'emoji-icon-picker: an undeclared data-* prop is forwarded to the root');
    });
  },
  'emoji-icon-picker:3:extra-events:EmojiIconPicker': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'emoji-icon-picker: undeclared callback fired: ' + fired.join(', '));
  },
  'emoji-icon-picker:3:extra-keys:EmojiIconPicker': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'emoji-icon-picker: undeclared persistence key written: ' + stray.join(', '));
  },
  'emoji-icon-picker:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'emoji-icon-picker: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'emoji-icon-picker: geometry part root renders');
    });
  },
  'emoji-icon-picker:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'emoji-icon-picker: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'emoji-icon-picker: pinned root has a containing block');
      }
    });
  },
};

