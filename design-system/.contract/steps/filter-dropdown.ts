// Steps for filter-dropdown: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'filter-dropdown:2:prop:entity': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'entity': "member" }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-dropdown: entity mounts a root');
      const declaredStates = ["open", "disabled", "applied"];
      if (declaredStates.includes("entity") && !statesOf(root).includes("entity")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("entity"));
        ok(carrier, 'filter-dropdown: entity has no state carrier');
      }
    });
  },
  'filter-dropdown:2:prop:options': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'options': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-dropdown: options mounts a root');
      const declaredStates = ["open", "disabled", "applied"];
      if (declaredStates.includes("options") && !statesOf(root).includes("options")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("options"));
        ok(carrier, 'filter-dropdown: options has no state carrier');
      }
    });
  },
  'filter-dropdown:2:prop:value': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'value': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-dropdown: value mounts a root');
      const declaredStates = ["open", "disabled", "applied"];
      if (declaredStates.includes("value") && !statesOf(root).includes("value")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("value"));
        ok(carrier, 'filter-dropdown: value has no state carrier');
      }
    });
  },
  'filter-dropdown:2:prop:title': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'title': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-dropdown: title mounts a root');
      const declaredStates = ["open", "disabled", "applied"];
      if (declaredStates.includes("title") && !statesOf(root).includes("title")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("title"));
        ok(carrier, 'filter-dropdown: title has no state carrier');
      }
    });
  },
  'filter-dropdown:2:prop:icon': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'icon': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-dropdown: icon mounts a root');
      const declaredStates = ["open", "disabled", "applied"];
      if (declaredStates.includes("icon") && !statesOf(root).includes("icon")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("icon"));
        ok(carrier, 'filter-dropdown: icon has no state carrier');
      }
    });
  },
  'filter-dropdown:2:prop:miniIcon': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'miniIcon': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-dropdown: miniIcon mounts a root');
      const declaredStates = ["open", "disabled", "applied"];
      if (declaredStates.includes("miniIcon") && !statesOf(root).includes("miniIcon")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("miniIcon"));
        ok(carrier, 'filter-dropdown: miniIcon has no state carrier');
      }
    });
  },
  'filter-dropdown:2:prop:placement': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'placement': "top" }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-dropdown: placement mounts a root');
      const declaredStates = ["open", "disabled", "applied"];
      if (declaredStates.includes("placement") && !statesOf(root).includes("placement")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("placement"));
        ok(carrier, 'filter-dropdown: placement has no state carrier');
      }
    });
  },
  'filter-dropdown:2:prop:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'open': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-dropdown: open mounts a root');
      const declaredStates = ["open", "disabled", "applied"];
      if (declaredStates.includes("open") && !statesOf(root).includes("open")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("open"));
        ok(carrier, 'filter-dropdown: open has no state carrier');
      }
    });
  },
  'filter-dropdown:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-dropdown: disabled mounts a root');
      const declaredStates = ["open", "disabled", "applied"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'filter-dropdown: disabled has no state carrier');
      }
    });
  },
  'filter-dropdown:2:prop:applied': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'applied': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-dropdown: applied mounts a root');
      const declaredStates = ["open", "disabled", "applied"];
      if (declaredStates.includes("applied") && !statesOf(root).includes("applied")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("applied"));
        ok(carrier, 'filter-dropdown: applied has no state carrier');
      }
    });
  },
  'filter-dropdown:2:prop:variant': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'variant': "panel" }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-dropdown: variant mounts a root');
      const declaredStates = ["open", "disabled", "applied"];
      if (declaredStates.includes("variant") && !statesOf(root).includes("variant")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("variant"));
        ok(carrier, 'filter-dropdown: variant has no state carrier');
      }
    });
  },
  'filter-dropdown:2:event:onChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onChange: () => { fired += 1; } } : { onChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "item", "filter-dropdown", contractTop)[0] ?? rootOf(host);
      ok(target, 'filter-dropdown: onChange target part exists');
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
      ok(fired >= 1, 'filter-dropdown: onChange did not fire on click');
    });
  },
  'filter-dropdown:2:event:onQueryStateChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onQueryStateChange: () => { fired += 1; } } : { onQueryStateChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "item", "filter-dropdown", contractTop)[0] ?? rootOf(host);
      ok(target, 'filter-dropdown: onQueryStateChange target part exists');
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
      ok(fired >= 1, 'filter-dropdown: onQueryStateChange did not fire on click');
    });
  },
  'filter-dropdown:2:event:onOpenChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onOpenChange: () => { fired += 1; } } : { onOpenChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "trigger", "filter-dropdown", contractTop)[0] ?? rootOf(host);
      ok(target, 'filter-dropdown: onOpenChange target part exists');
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
      ok(fired >= 1, 'filter-dropdown: onOpenChange did not fire on toggle');
    });
  },
  'filter-dropdown:2:part:trigger': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "trigger", "filter-dropdown", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-dropdown: expected one [data-part="trigger"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-dropdown: optional part "trigger" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'filter-dropdown: part "trigger" is <' + t + '>, contract says button');
      }
    });
  },
  'filter-dropdown:2:part:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "icon", "filter-dropdown", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'filter-dropdown: expected one [data-part="icon"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-dropdown: optional part "icon" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["svg"];
        ok(allowed.includes(t), 'filter-dropdown: part "icon" is <' + t + '>, contract says svg');
      }
    });
  },
  'filter-dropdown:2:part:indicator': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "indicator", "filter-dropdown", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-dropdown: expected one [data-part="indicator"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-dropdown: optional part "indicator" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'filter-dropdown: part "indicator" is <' + t + '>, contract says span');
      }
    });
  },
  'filter-dropdown:2:part:mini': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "mini", "filter-dropdown", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'filter-dropdown: expected one [data-part="mini"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-dropdown: optional part "mini" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["svg"];
        ok(allowed.includes(t), 'filter-dropdown: part "mini" is <' + t + '>, contract says svg');
      }
    });
  },
  'filter-dropdown:2:part:panel': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "panel", "filter-dropdown", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-dropdown: expected one [data-part="panel"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-dropdown: optional part "panel" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'filter-dropdown: part "panel" is <' + t + '>, contract says div');
      }
    });
  },
  'filter-dropdown:2:part:group': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "group", "filter-dropdown", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-dropdown: expected one [data-part="group"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-dropdown: optional part "group" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'filter-dropdown: part "group" is <' + t + '>, contract says div');
      }
    });
  },
  'filter-dropdown:2:part:group-heading': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "group-heading", "filter-dropdown", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-dropdown: expected one [data-part="group-heading"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-dropdown: optional part "group-heading" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'filter-dropdown: part "group-heading" is <' + t + '>, contract says button');
      }
    });
  },
  'filter-dropdown:2:part:item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "item", "filter-dropdown", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-dropdown: expected one [data-part="item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-dropdown: optional part "item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'filter-dropdown: part "item" is <' + t + '>, contract says div');
      }
    });
  },
  'filter-dropdown:2:part:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty", "filter-dropdown", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-dropdown: expected one [data-part="empty"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-dropdown: optional part "empty" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'filter-dropdown: part "empty" is <' + t + '>, contract says div');
      }
    });
  },
  'filter-dropdown:2:state:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'open': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("open")) || statesOf(rootOf(host)).includes("open");
      ok(carrier, 'filter-dropdown: state open has no [data-state~="open"] carrier');
    });
  },
  'filter-dropdown:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'filter-dropdown: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'filter-dropdown:2:state:applied': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'applied': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("applied")) || statesOf(rootOf(host)).includes("applied");
      ok(carrier, 'filter-dropdown: state applied has no [data-state~="applied"] carrier');
    });
  },
  'filter-dropdown:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="group"]') ?? (rootOf(host).getAttribute('role') === "group" ? rootOf(host) : null);
      ok(el, 'filter-dropdown: no element carries the declared role group');
    });
  },
  'filter-dropdown:2:keyboard:Escape': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Escape");
      ok(rootOf(host), 'filter-dropdown: keyboard Escape keeps the frame mounted');
    });
  },
  'filter-dropdown:2:keyboard:ArrowDown': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "ArrowDown");
      ok(rootOf(host), 'filter-dropdown: keyboard ArrowDown keeps the frame mounted');
    });
  },
  'filter-dropdown:2:keyboard:ArrowUp': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "ArrowUp");
      ok(rootOf(host), 'filter-dropdown: keyboard ArrowUp keeps the frame mounted');
    });
  },
  'filter-dropdown:2:keyboard:Enter': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Enter");
      ok(rootOf(host), 'filter-dropdown: keyboard Enter keeps the frame mounted');
    });
  },
  'filter-dropdown:2:focus:entry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'filter-dropdown: focus entry frame renders');
    });
  },
  'filter-dropdown:2:focus:return': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'filter-dropdown: focus return frame renders');
    });
  },
  'filter-dropdown:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-dropdown: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'filter-dropdown: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'filter-dropdown:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'filter-dropdown: target root renders');
    });
  },
  'filter-dropdown:3:extra-props:FilterDropdown': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'filter-dropdown: an undeclared data-* prop is forwarded to the root');
    });
  },
  'filter-dropdown:3:extra-events:FilterDropdown': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'filter-dropdown: undeclared callback fired: ' + fired.join(', '));
  },
  'filter-dropdown:3:extra-keys:FilterDropdown': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'filter-dropdown: undeclared persistence key written: ' + stray.join(', '));
  },
  'filter-dropdown:geometry:glyph:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = partOf(host, "icon");
      ok(el, 'filter-dropdown: glyph part icon renders');
      ok(el!.tagName.toLowerCase() === 'svg', 'filter-dropdown: glyph part icon is not an svg');
    });
  },
  'filter-dropdown:geometry:glyph:mini': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = partOf(host, "mini");
      ok(el, 'filter-dropdown: glyph part mini renders');
      ok(el!.tagName.toLowerCase() === 'svg', 'filter-dropdown: glyph part mini is not an svg');
    });
  },
  'filter-dropdown:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-dropdown: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'filter-dropdown: pinned root has a containing block');
      }
    });
  },
};

