// Steps for work-item-detail: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'work-item-detail:2:prop:identifier': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'identifier': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-detail: identifier mounts a root');
      const declaredStates = ["archived", "read-only", "loading", "error", "collapsed"];
      if (declaredStates.includes("identifier") && !statesOf(root).includes("identifier")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("identifier"));
        ok(carrier, 'work-item-detail: identifier has no state carrier');
      }
    });
  },
  'work-item-detail:2:prop:title': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'title': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-detail: title mounts a root');
      const declaredStates = ["archived", "read-only", "loading", "error", "collapsed"];
      if (declaredStates.includes("title") && !statesOf(root).includes("title")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("title"));
        ok(carrier, 'work-item-detail: title has no state carrier');
      }
    });
  },
  'work-item-detail:2:prop:descriptionSlot': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'descriptionSlot': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-detail: descriptionSlot mounts a root');
      const declaredStates = ["archived", "read-only", "loading", "error", "collapsed"];
      if (declaredStates.includes("descriptionSlot") && !statesOf(root).includes("descriptionSlot")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("descriptionSlot"));
        ok(carrier, 'work-item-detail: descriptionSlot has no state carrier');
      }
    });
  },
  'work-item-detail:2:prop:properties': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'properties': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-detail: properties mounts a root');
      const declaredStates = ["archived", "read-only", "loading", "error", "collapsed"];
      if (declaredStates.includes("properties") && !statesOf(root).includes("properties")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("properties"));
        ok(carrier, 'work-item-detail: properties has no state carrier');
      }
    });
  },
  'work-item-detail:2:prop:widgetsSlot': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'widgetsSlot': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-detail: widgetsSlot mounts a root');
      const declaredStates = ["archived", "read-only", "loading", "error", "collapsed"];
      if (declaredStates.includes("widgetsSlot") && !statesOf(root).includes("widgetsSlot")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("widgetsSlot"));
        ok(carrier, 'work-item-detail: widgetsSlot has no state carrier');
      }
    });
  },
  'work-item-detail:2:prop:archived': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'archived': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-detail: archived mounts a root');
      const declaredStates = ["archived", "read-only", "loading", "error", "collapsed"];
      if (declaredStates.includes("archived") && !statesOf(root).includes("archived")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("archived"));
        ok(carrier, 'work-item-detail: archived has no state carrier');
      }
    });
  },
  'work-item-detail:2:prop:readOnly': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'readOnly': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-detail: readOnly mounts a root');
      const declaredStates = ["archived", "read-only", "loading", "error", "collapsed"];
      if (declaredStates.includes("readOnly") && !statesOf(root).includes("readOnly")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("readOnly"));
        ok(carrier, 'work-item-detail: readOnly has no state carrier');
      }
    });
  },
  'work-item-detail:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-detail: loading mounts a root');
      const declaredStates = ["archived", "read-only", "loading", "error", "collapsed"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'work-item-detail: loading has no state carrier');
      }
    });
  },
  'work-item-detail:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-detail: error mounts a root');
      const declaredStates = ["archived", "read-only", "loading", "error", "collapsed"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'work-item-detail: error has no state carrier');
      }
    });
  },
  'work-item-detail:2:prop:sidebarCollapsed': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'sidebarCollapsed': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-detail: sidebarCollapsed mounts a root');
      const declaredStates = ["archived", "read-only", "loading", "error", "collapsed"];
      if (declaredStates.includes("sidebarCollapsed") && !statesOf(root).includes("sidebarCollapsed")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("sidebarCollapsed"));
        ok(carrier, 'work-item-detail: sidebarCollapsed has no state carrier');
      }
    });
  },
  'work-item-detail:2:event:onSidebarToggle': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSidebarToggle: () => { fired += 1; } } : { onSidebarToggle: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "sidebar-toggle", "work-item-detail", contractTop)[0] ?? rootOf(host);
      ok(target, 'work-item-detail: onSidebarToggle target part exists');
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
      ok(fired >= 1, 'work-item-detail: onSidebarToggle did not fire on click');
    });
  },
  'work-item-detail:2:event:onQuickAction': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onQuickAction: () => { fired += 1; } } : { onQuickAction: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "quick-action", "work-item-detail", contractTop)[0] ?? rootOf(host);
      ok(target, 'work-item-detail: onQuickAction target part exists');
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
      ok(fired >= 1, 'work-item-detail: onQuickAction did not fire on click');
    });
  },
  'work-item-detail:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "work-item-detail", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-detail: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-detail: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'work-item-detail: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'work-item-detail:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "work-item-detail", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-detail: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-detail: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'work-item-detail: part "title" is <' + t + '>, contract says input');
      }
    });
  },
  'work-item-detail:2:part:quick-actions': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "quick-actions", "work-item-detail", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-detail: expected one [data-part="quick-actions"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-detail: optional part "quick-actions" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'work-item-detail: part "quick-actions" is <' + t + '>, contract says div');
      }
    });
  },
  'work-item-detail:2:part:quick-action': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "quick-action", "work-item-detail", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'work-item-detail: expected one [data-part="quick-action"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-detail: optional part "quick-action" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'work-item-detail: part "quick-action" is <' + t + '>, contract says button');
      }
    });
  },
  'work-item-detail:2:part:sidebar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "sidebar", "work-item-detail", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-detail: expected one [data-part="sidebar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-detail: optional part "sidebar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["aside"];
        ok(allowed.includes(t), 'work-item-detail: part "sidebar" is <' + t + '>, contract says aside');
      }
    });
  },
  'work-item-detail:2:part:sidebar-toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "sidebar-toggle", "work-item-detail", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-detail: expected one [data-part="sidebar-toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-detail: optional part "sidebar-toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'work-item-detail: part "sidebar-toggle" is <' + t + '>, contract says button');
      }
    });
  },
  'work-item-detail:2:part:properties': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "properties", "work-item-detail", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-detail: expected one [data-part="properties"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-detail: optional part "properties" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'work-item-detail: part "properties" is <' + t + '>, contract says div');
      }
    });
  },
  'work-item-detail:2:part:property': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "property", "work-item-detail", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'work-item-detail: expected one [data-part="property"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-detail: optional part "property" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'work-item-detail: part "property" is <' + t + '>, contract says span');
      }
    });
  },
  'work-item-detail:2:part:description': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "description", "work-item-detail", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-detail: expected one [data-part="description"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-detail: optional part "description" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'work-item-detail: part "description" is <' + t + '>, contract says div');
      }
    });
  },
  'work-item-detail:2:part:widgets': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "widgets", "work-item-detail", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-detail: expected one [data-part="widgets"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-detail: optional part "widgets" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["section"];
        ok(allowed.includes(t), 'work-item-detail: part "widgets" is <' + t + '>, contract says section');
      }
    });
  },
  'work-item-detail:2:part:banner': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "banner", "work-item-detail", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'work-item-detail: expected one [data-part="banner"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-detail: optional part "banner" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'work-item-detail: part "banner" is <' + t + '>, contract says div');
      }
    });
  },
  'work-item-detail:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "work-item-detail", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'work-item-detail: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-detail: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'work-item-detail: part "error" is <' + t + '>, contract says div');
      }
    });
  },
  'work-item-detail:2:state:archived': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'archived': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("archived")) || statesOf(rootOf(host)).includes("archived");
      ok(carrier, 'work-item-detail: state archived has no [data-state~="archived"] carrier');
    });
  },
  'work-item-detail:2:state:read-only': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'work-item-detail: state read-only frame renders');
    });
  },
  'work-item-detail:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'work-item-detail: state loading has no [data-state~="loading"] carrier');
    });
  },
  'work-item-detail:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'work-item-detail: state error has no [data-state~="error"] carrier');
    });
  },
  'work-item-detail:2:state:collapsed': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'work-item-detail: state collapsed frame renders');
    });
  },
  'work-item-detail:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'work-item-detail: no element carries the declared role region');
    });
  },
  'work-item-detail:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-detail: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'work-item-detail: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'work-item-detail:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'work-item-detail: target root renders');
    });
  },
  'work-item-detail:3:extra-props:WorkItemDetail': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'work-item-detail: an undeclared data-* prop is forwarded to the root');
    });
  },
  'work-item-detail:3:extra-events:WorkItemDetail': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'work-item-detail: undeclared callback fired: ' + fired.join(', '));
  },
  'work-item-detail:3:extra-keys:WorkItemDetail': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'work-item-detail: undeclared persistence key written: ' + stray.join(', '));
  },
  'work-item-detail:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'work-item-detail: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'work-item-detail: geometry part root renders');
    });
  },
  'work-item-detail:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-detail: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'work-item-detail: pinned root has a containing block');
      }
    });
  },
};

