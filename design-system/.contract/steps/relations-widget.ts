// Steps for relations-widget: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'relations-widget:2:prop:relations': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'relations': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'relations-widget: relations mounts a root');
      const declaredStates = ["loading", "error", "empty", "searching", "no-results"];
      if (declaredStates.includes("relations") && !statesOf(root).includes("relations")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("relations"));
        ok(carrier, 'relations-widget: relations has no state carrier');
      }
    });
  },
  'relations-widget:2:prop:searchQuery': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'searchQuery': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'relations-widget: searchQuery mounts a root');
      const declaredStates = ["loading", "error", "empty", "searching", "no-results"];
      if (declaredStates.includes("searchQuery") && !statesOf(root).includes("searchQuery")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("searchQuery"));
        ok(carrier, 'relations-widget: searchQuery has no state carrier');
      }
    });
  },
  'relations-widget:2:prop:searchResults': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'searchResults': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'relations-widget: searchResults mounts a root');
      const declaredStates = ["loading", "error", "empty", "searching", "no-results"];
      if (declaredStates.includes("searchResults") && !statesOf(root).includes("searchResults")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("searchResults"));
        ok(carrier, 'relations-widget: searchResults has no state carrier');
      }
    });
  },
  'relations-widget:2:prop:searchLoading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'searchLoading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'relations-widget: searchLoading mounts a root');
      const declaredStates = ["loading", "error", "empty", "searching", "no-results"];
      if (declaredStates.includes("searchLoading") && !statesOf(root).includes("searchLoading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("searchLoading"));
        ok(carrier, 'relations-widget: searchLoading has no state carrier');
      }
    });
  },
  'relations-widget:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'relations-widget: loading mounts a root');
      const declaredStates = ["loading", "error", "empty", "searching", "no-results"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'relations-widget: loading has no state carrier');
      }
    });
  },
  'relations-widget:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'relations-widget: error mounts a root');
      const declaredStates = ["loading", "error", "empty", "searching", "no-results"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'relations-widget: error has no state carrier');
      }
    });
  },
  'relations-widget:2:prop:defaultType': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'defaultType': "blocked" }, (host) => {
      const root = rootOf(host);
      ok(root, 'relations-widget: defaultType mounts a root');
      const declaredStates = ["loading", "error", "empty", "searching", "no-results"];
      if (declaredStates.includes("defaultType") && !statesOf(root).includes("defaultType")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("defaultType"));
        ok(carrier, 'relations-widget: defaultType has no state carrier');
      }
    });
  },
  'relations-widget:2:event:onAdd': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onAdd: () => { fired += 1; } } : { onAdd: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "result", "relations-widget", contractTop)[0] ?? rootOf(host);
      ok(target, 'relations-widget: onAdd target part exists');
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
      ok(fired >= 1, 'relations-widget: onAdd did not fire on click');
    });
  },
  'relations-widget:2:event:onRemove': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRemove: () => { fired += 1; } } : { onRemove: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "remove", "relations-widget", contractTop)[0] ?? rootOf(host);
      ok(target, 'relations-widget: onRemove target part exists');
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
      ok(fired >= 1, 'relations-widget: onRemove did not fire on click');
    });
  },
  'relations-widget:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "relations-widget", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'relations-widget: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'relations-widget: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'relations-widget: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'relations-widget:2:part:groups': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "groups", "relations-widget", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'relations-widget: expected one [data-part="groups"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'relations-widget: optional part "groups" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'relations-widget: part "groups" is <' + t + '>, contract says div');
      }
    });
  },
  'relations-widget:2:part:selector': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "selector", "relations-widget", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'relations-widget: expected one [data-part="selector"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'relations-widget: optional part "selector" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["section"];
        ok(allowed.includes(t), 'relations-widget: part "selector" is <' + t + '>, contract says section');
      }
    });
  },
  'relations-widget:2:part:search': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "search", "relations-widget", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'relations-widget: expected one [data-part="search"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'relations-widget: optional part "search" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'relations-widget: part "search" is <' + t + '>, contract says input');
      }
    });
  },
  'relations-widget:2:part:type-select': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "type-select", "relations-widget", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'relations-widget: expected one [data-part="type-select"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'relations-widget: optional part "type-select" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["select"];
        ok(allowed.includes(t), 'relations-widget: part "type-select" is <' + t + '>, contract says select');
      }
    });
  },
  'relations-widget:2:part:chip': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "chip", "relations-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'relations-widget: expected one [data-part="chip"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'relations-widget: optional part "chip" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'relations-widget: part "chip" is <' + t + '>, contract says span');
      }
    });
  },
  'relations-widget:2:part:group': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "group", "relations-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'relations-widget: expected one [data-part="group"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'relations-widget: optional part "group" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["section"];
        ok(allowed.includes(t), 'relations-widget: part "group" is <' + t + '>, contract says section');
      }
    });
  },
  'relations-widget:2:part:group-heading': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "group-heading", "relations-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'relations-widget: expected one [data-part="group-heading"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'relations-widget: optional part "group-heading" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h3"];
        ok(allowed.includes(t), 'relations-widget: part "group-heading" is <' + t + '>, contract says h3');
      }
    });
  },
  'relations-widget:2:part:relation': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "relation", "relations-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'relations-widget: expected one [data-part="relation"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'relations-widget: optional part "relation" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'relations-widget: part "relation" is <' + t + '>, contract says li');
      }
    });
  },
  'relations-widget:2:part:relation-title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "relation-title", "relations-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'relations-widget: expected one [data-part="relation-title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'relations-widget: optional part "relation-title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'relations-widget: part "relation-title" is <' + t + '>, contract says span');
      }
    });
  },
  'relations-widget:2:part:remove': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "remove", "relations-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'relations-widget: expected one [data-part="remove"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'relations-widget: optional part "remove" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'relations-widget: part "remove" is <' + t + '>, contract says button');
      }
    });
  },
  'relations-widget:2:part:result': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "result", "relations-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'relations-widget: expected one [data-part="result"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'relations-widget: optional part "result" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'relations-widget: part "result" is <' + t + '>, contract says button');
      }
    });
  },
  'relations-widget:2:part:no-results': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "no-results", "relations-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'relations-widget: expected one [data-part="no-results"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'relations-widget: optional part "no-results" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'relations-widget: part "no-results" is <' + t + '>, contract says div');
      }
    });
  },
  'relations-widget:2:part:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty", "relations-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'relations-widget: expected one [data-part="empty"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'relations-widget: optional part "empty" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'relations-widget: part "empty" is <' + t + '>, contract says div');
      }
    });
  },
  'relations-widget:2:part:loading': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "loading", "relations-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'relations-widget: expected one [data-part="loading"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'relations-widget: optional part "loading" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'relations-widget: part "loading" is <' + t + '>, contract says div');
      }
    });
  },
  'relations-widget:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "relations-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'relations-widget: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'relations-widget: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'relations-widget: part "error" is <' + t + '>, contract says div');
      }
    });
  },
  'relations-widget:2:part:retry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "retry", "relations-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'relations-widget: expected one [data-part="retry"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'relations-widget: optional part "retry" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'relations-widget: part "retry" is <' + t + '>, contract says button');
      }
    });
  },
  'relations-widget:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'relations-widget: state loading has no [data-state~="loading"] carrier');
    });
  },
  'relations-widget:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'relations-widget: state error has no [data-state~="error"] carrier');
    });
  },
  'relations-widget:2:state:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'relations-widget: state empty frame renders');
    });
  },
  'relations-widget:2:state:searching': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'relations-widget: state searching frame renders');
    });
  },
  'relations-widget:2:state:no-results': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'relations-widget: state no-results frame renders');
    });
  },
  'relations-widget:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'relations-widget: no element carries the declared role region');
    });
  },
  'relations-widget:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'relations-widget: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'relations-widget: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'relations-widget:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'relations-widget: target root renders');
    });
  },
  'relations-widget:3:extra-props:RelationsWidget': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'relations-widget: an undeclared data-* prop is forwarded to the root');
    });
  },
  'relations-widget:3:extra-events:RelationsWidget': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'relations-widget: undeclared callback fired: ' + fired.join(', '));
  },
  'relations-widget:3:extra-keys:RelationsWidget': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'relations-widget: undeclared persistence key written: ' + stray.join(', '));
  },
  'relations-widget:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'relations-widget: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'relations-widget: geometry part root renders');
    });
  },
  'relations-widget:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'relations-widget: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'relations-widget: pinned root has a containing block');
      }
    });
  },
};

