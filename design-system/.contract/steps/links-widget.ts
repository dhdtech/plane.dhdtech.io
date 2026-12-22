// Steps for links-widget: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'links-widget:2:prop:links': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'links': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'links-widget: links mounts a root');
      const declaredStates = ["loading", "error", "empty", "read-only", "cleared"];
      if (declaredStates.includes("links") && !statesOf(root).includes("links")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("links"));
        ok(carrier, 'links-widget: links has no state carrier');
      }
    });
  },
  'links-widget:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'links-widget: loading mounts a root');
      const declaredStates = ["loading", "error", "empty", "read-only", "cleared"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'links-widget: loading has no state carrier');
      }
    });
  },
  'links-widget:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'links-widget: error mounts a root');
      const declaredStates = ["loading", "error", "empty", "read-only", "cleared"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'links-widget: error has no state carrier');
      }
    });
  },
  'links-widget:2:prop:readOnly': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'readOnly': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'links-widget: readOnly mounts a root');
      const declaredStates = ["loading", "error", "empty", "read-only", "cleared"];
      if (declaredStates.includes("readOnly") && !statesOf(root).includes("readOnly")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("readOnly"));
        ok(carrier, 'links-widget: readOnly has no state carrier');
      }
    });
  },
  'links-widget:2:prop:cleared': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, ...({ links: [] }), 'cleared': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'links-widget: cleared mounts a root');
      const declaredStates = ["loading", "error", "empty", "read-only", "cleared"];
      if (declaredStates.includes("cleared") && !statesOf(root).includes("cleared")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("cleared"));
        ok(carrier, 'links-widget: cleared has no state carrier');
      }
    });
  },
  'links-widget:2:event:onOpenAdd': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onOpenAdd: () => { fired += 1; } } : { onOpenAdd: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "add-button", "links-widget", contractTop)[0] ?? rootOf(host);
      ok(target, 'links-widget: onOpenAdd target part exists');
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
      ok(fired >= 1, 'links-widget: onOpenAdd did not fire on click');
    });
  },
  'links-widget:2:event:onCopy': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCopy: () => { fired += 1; } } : { onCopy: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "copy", "links-widget", contractTop)[0] ?? rootOf(host);
      ok(target, 'links-widget: onCopy target part exists');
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
      ok(fired >= 1, 'links-widget: onCopy did not fire on click');
    });
  },
  'links-widget:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "links-widget", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'links-widget: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'links-widget: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'links-widget: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'links-widget:2:part:add-button': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "add-button", "links-widget", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'links-widget: expected one [data-part="add-button"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'links-widget: optional part "add-button" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'links-widget: part "add-button" is <' + t + '>, contract says button');
      }
    });
  },
  'links-widget:2:part:list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "list", "links-widget", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'links-widget: expected one [data-part="list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'links-widget: optional part "list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'links-widget: part "list" is <' + t + '>, contract says ul');
      }
    });
  },
  'links-widget:2:part:item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "item", "links-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'links-widget: expected one [data-part="item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'links-widget: optional part "item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'links-widget: part "item" is <' + t + '>, contract says li');
      }
    });
  },
  'links-widget:2:part:link-title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "link-title", "links-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'links-widget: expected one [data-part="link-title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'links-widget: optional part "link-title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'links-widget: part "link-title" is <' + t + '>, contract says span');
      }
    });
  },
  'links-widget:2:part:link-url': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "link-url", "links-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'links-widget: expected one [data-part="link-url"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'links-widget: optional part "link-url" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["a"];
        ok(allowed.includes(t), 'links-widget: part "link-url" is <' + t + '>, contract says a');
      }
    });
  },
  'links-widget:2:part:copy': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "copy", "links-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'links-widget: expected one [data-part="copy"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'links-widget: optional part "copy" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'links-widget: part "copy" is <' + t + '>, contract says button');
      }
    });
  },
  'links-widget:2:part:edit': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "edit", "links-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'links-widget: expected one [data-part="edit"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'links-widget: optional part "edit" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'links-widget: part "edit" is <' + t + '>, contract says button');
      }
    });
  },
  'links-widget:2:part:delete': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "delete", "links-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'links-widget: expected one [data-part="delete"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'links-widget: optional part "delete" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'links-widget: part "delete" is <' + t + '>, contract says button');
      }
    });
  },
  'links-widget:2:part:loading': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "loading", "links-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'links-widget: expected one [data-part="loading"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'links-widget: optional part "loading" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'links-widget: part "loading" is <' + t + '>, contract says div');
      }
    });
  },
  'links-widget:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "links-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'links-widget: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'links-widget: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'links-widget: part "error" is <' + t + '>, contract says div');
      }
    });
  },
  'links-widget:2:part:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty", "links-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'links-widget: expected one [data-part="empty"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'links-widget: optional part "empty" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'links-widget: part "empty" is <' + t + '>, contract says li');
      }
    });
  },
  'links-widget:2:part:modal': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "modal", "links-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'links-widget: expected one [data-part="modal"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'links-widget: optional part "modal" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'links-widget: part "modal" is <' + t + '>, contract says div');
      }
    });
  },
  'links-widget:2:part:form-title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "form-title", "links-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'links-widget: expected one [data-part="form-title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'links-widget: optional part "form-title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'links-widget: part "form-title" is <' + t + '>, contract says input');
      }
    });
  },
  'links-widget:2:part:form-url': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "form-url", "links-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'links-widget: expected one [data-part="form-url"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'links-widget: optional part "form-url" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'links-widget: part "form-url" is <' + t + '>, contract says input');
      }
    });
  },
  'links-widget:2:part:form-error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "form-error", "links-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'links-widget: expected one [data-part="form-error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'links-widget: optional part "form-error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'links-widget: part "form-error" is <' + t + '>, contract says span');
      }
    });
  },
  'links-widget:2:part:confirm': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "confirm", "links-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'links-widget: expected one [data-part="confirm"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'links-widget: optional part "confirm" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'links-widget: part "confirm" is <' + t + '>, contract says div');
      }
    });
  },
  'links-widget:2:part:delete-confirm': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "delete-confirm", "links-widget", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'links-widget: expected one [data-part="delete-confirm"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'links-widget: optional part "delete-confirm" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'links-widget: part "delete-confirm" is <' + t + '>, contract says button');
      }
    });
  },
  'links-widget:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'links-widget: state loading has no [data-state~="loading"] carrier');
    });
  },
  'links-widget:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'links-widget: state error has no [data-state~="error"] carrier');
    });
  },
  'links-widget:2:state:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'links-widget: state empty frame renders');
    });
  },
  'links-widget:2:state:read-only': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'links-widget: state read-only frame renders');
    });
  },
  'links-widget:2:state:cleared': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, ...({ links: [] }), 'cleared': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("cleared")) || statesOf(rootOf(host)).includes("cleared");
      ok(carrier, 'links-widget: state cleared has no [data-state~="cleared"] carrier');
    });
  },
  'links-widget:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'links-widget: no element carries the declared role region');
    });
  },
  'links-widget:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'links-widget: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'links-widget: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'links-widget:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'links-widget: target root renders');
    });
  },
  'links-widget:3:extra-props:LinksWidget': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'links-widget: an undeclared data-* prop is forwarded to the root');
    });
  },
  'links-widget:3:extra-events:LinksWidget': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'links-widget: undeclared callback fired: ' + fired.join(', '));
  },
  'links-widget:3:extra-keys:LinksWidget': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'links-widget: undeclared persistence key written: ' + stray.join(', '));
  },
  'links-widget:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'links-widget: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'links-widget: geometry part root renders');
    });
  },
  'links-widget:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'links-widget: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'links-widget: pinned root has a containing block');
      }
    });
  },
};

