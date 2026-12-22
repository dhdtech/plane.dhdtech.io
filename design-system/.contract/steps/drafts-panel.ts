// Steps for drafts-panel: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'drafts-panel:2:prop:drafts': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'drafts': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'drafts-panel: drafts mounts a root');
      const declaredStates = ["loading", "error", "empty", "cleared"];
      if (declaredStates.includes("drafts") && !statesOf(root).includes("drafts")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("drafts"));
        ok(carrier, 'drafts-panel: drafts has no state carrier');
      }
    });
  },
  'drafts-panel:2:prop:projectOptions': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'projectOptions': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'drafts-panel: projectOptions mounts a root');
      const declaredStates = ["loading", "error", "empty", "cleared"];
      if (declaredStates.includes("projectOptions") && !statesOf(root).includes("projectOptions")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("projectOptions"));
        ok(carrier, 'drafts-panel: projectOptions has no state carrier');
      }
    });
  },
  'drafts-panel:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'drafts-panel: loading mounts a root');
      const declaredStates = ["loading", "error", "empty", "cleared"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'drafts-panel: loading has no state carrier');
      }
    });
  },
  'drafts-panel:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'drafts-panel: error mounts a root');
      const declaredStates = ["loading", "error", "empty", "cleared"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'drafts-panel: error has no state carrier');
      }
    });
  },
  'drafts-panel:2:prop:cleared': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, ...({ drafts: [] }), 'cleared': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'drafts-panel: cleared mounts a root');
      const declaredStates = ["loading", "error", "empty", "cleared"];
      if (declaredStates.includes("cleared") && !statesOf(root).includes("cleared")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("cleared"));
        ok(carrier, 'drafts-panel: cleared has no state carrier');
      }
    });
  },
  'drafts-panel:2:prop:draftEnabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'draftEnabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'drafts-panel: draftEnabled mounts a root');
      const declaredStates = ["loading", "error", "empty", "cleared"];
      if (declaredStates.includes("draftEnabled") && !statesOf(root).includes("draftEnabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("draftEnabled"));
        ok(carrier, 'drafts-panel: draftEnabled has no state carrier');
      }
    });
  },
  'drafts-panel:2:prop:createMore': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'createMore': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'drafts-panel: createMore mounts a root');
      const declaredStates = ["loading", "error", "empty", "cleared"];
      if (declaredStates.includes("createMore") && !statesOf(root).includes("createMore")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("createMore"));
        ok(carrier, 'drafts-panel: createMore has no state carrier');
      }
    });
  },
  'drafts-panel:2:event:onOpen': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onOpen: () => { fired += 1; } } : { onOpen: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "open", "drafts-panel", contractTop)[0] ?? rootOf(host);
      ok(target, 'drafts-panel: onOpen target part exists');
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
      ok(fired >= 1, 'drafts-panel: onOpen did not fire on click');
    });
  },
  'drafts-panel:2:event:onOpenMove': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onOpenMove: () => { fired += 1; } } : { onOpenMove: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "move", "drafts-panel", contractTop)[0] ?? rootOf(host);
      ok(target, 'drafts-panel: onOpenMove target part exists');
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
      ok(fired >= 1, 'drafts-panel: onOpenMove did not fire on click');
    });
  },
  'drafts-panel:2:event:onToggleDraft': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onToggleDraft: () => { fired += 1; } } : { onToggleDraft: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "toggle", "drafts-panel", contractTop)[0] ?? rootOf(host);
      ok(target, 'drafts-panel: onToggleDraft target part exists');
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
      ok(fired >= 1, 'drafts-panel: onToggleDraft did not fire on click');
    });
  },
  'drafts-panel:2:event:onToggleCreateMore': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onToggleCreateMore: () => { fired += 1; } } : { onToggleCreateMore: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "create-more", "drafts-panel", contractTop)[0] ?? rootOf(host);
      ok(target, 'drafts-panel: onToggleCreateMore target part exists');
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
      ok(fired >= 1, 'drafts-panel: onToggleCreateMore did not fire on click');
    });
  },
  'drafts-panel:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "drafts-panel", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'drafts-panel: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'drafts-panel: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'drafts-panel: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'drafts-panel:2:part:path': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "path", "drafts-panel", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'drafts-panel: expected one [data-part="path"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'drafts-panel: optional part "path" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'drafts-panel: part "path" is <' + t + '>, contract says span');
      }
    });
  },
  'drafts-panel:2:part:toolbar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toolbar", "drafts-panel", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'drafts-panel: expected one [data-part="toolbar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'drafts-panel: optional part "toolbar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'drafts-panel: part "toolbar" is <' + t + '>, contract says div');
      }
    });
  },
  'drafts-panel:2:part:toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toggle", "drafts-panel", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'drafts-panel: expected one [data-part="toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'drafts-panel: optional part "toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'drafts-panel: part "toggle" is <' + t + '>, contract says button');
      }
    });
  },
  'drafts-panel:2:part:create-more': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "create-more", "drafts-panel", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'drafts-panel: expected one [data-part="create-more"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'drafts-panel: optional part "create-more" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'drafts-panel: part "create-more" is <' + t + '>, contract says button');
      }
    });
  },
  'drafts-panel:2:part:list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "list", "drafts-panel", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'drafts-panel: expected one [data-part="list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'drafts-panel: optional part "list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'drafts-panel: part "list" is <' + t + '>, contract says ul');
      }
    });
  },
  'drafts-panel:2:part:item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "item", "drafts-panel", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'drafts-panel: expected one [data-part="item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'drafts-panel: optional part "item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'drafts-panel: part "item" is <' + t + '>, contract says li');
      }
    });
  },
  'drafts-panel:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "drafts-panel", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'drafts-panel: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'drafts-panel: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'drafts-panel: part "title" is <' + t + '>, contract says span');
      }
    });
  },
  'drafts-panel:2:part:meta': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "meta", "drafts-panel", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'drafts-panel: expected one [data-part="meta"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'drafts-panel: optional part "meta" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'drafts-panel: part "meta" is <' + t + '>, contract says span');
      }
    });
  },
  'drafts-panel:2:part:open': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "open", "drafts-panel", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'drafts-panel: expected one [data-part="open"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'drafts-panel: optional part "open" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'drafts-panel: part "open" is <' + t + '>, contract says button');
      }
    });
  },
  'drafts-panel:2:part:peek': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "peek", "drafts-panel", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'drafts-panel: expected one [data-part="peek"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'drafts-panel: optional part "peek" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'drafts-panel: part "peek" is <' + t + '>, contract says button');
      }
    });
  },
  'drafts-panel:2:part:move': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "move", "drafts-panel", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'drafts-panel: expected one [data-part="move"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'drafts-panel: optional part "move" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'drafts-panel: part "move" is <' + t + '>, contract says button');
      }
    });
  },
  'drafts-panel:2:part:discard': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "discard", "drafts-panel", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'drafts-panel: expected one [data-part="discard"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'drafts-panel: optional part "discard" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'drafts-panel: part "discard" is <' + t + '>, contract says button');
      }
    });
  },
  'drafts-panel:2:part:asset-mark': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "asset-mark", "drafts-panel", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'drafts-panel: expected one [data-part="asset-mark"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'drafts-panel: optional part "asset-mark" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'drafts-panel: part "asset-mark" is <' + t + '>, contract says div');
      }
    });
  },
  'drafts-panel:2:part:item-error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "item-error", "drafts-panel", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'drafts-panel: expected one [data-part="item-error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'drafts-panel: optional part "item-error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'drafts-panel: part "item-error" is <' + t + '>, contract says div');
      }
    });
  },
  'drafts-panel:2:part:retry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "retry", "drafts-panel", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'drafts-panel: expected one [data-part="retry"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'drafts-panel: optional part "retry" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'drafts-panel: part "retry" is <' + t + '>, contract says button');
      }
    });
  },
  'drafts-panel:2:part:notice': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "notice", "drafts-panel", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'drafts-panel: expected one [data-part="notice"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'drafts-panel: optional part "notice" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'drafts-panel: part "notice" is <' + t + '>, contract says div');
      }
    });
  },
  'drafts-panel:2:part:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty", "drafts-panel", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'drafts-panel: expected one [data-part="empty"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'drafts-panel: optional part "empty" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'drafts-panel: part "empty" is <' + t + '>, contract says li');
      }
    });
  },
  'drafts-panel:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "drafts-panel", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'drafts-panel: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'drafts-panel: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'drafts-panel: part "error" is <' + t + '>, contract says div');
      }
    });
  },
  'drafts-panel:2:part:move-modal': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "move-modal", "drafts-panel", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'drafts-panel: expected one [data-part="move-modal"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'drafts-panel: optional part "move-modal" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'drafts-panel: part "move-modal" is <' + t + '>, contract says div');
      }
    });
  },
  'drafts-panel:2:part:move-select': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "move-select", "drafts-panel", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'drafts-panel: expected one [data-part="move-select"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'drafts-panel: optional part "move-select" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["select"];
        ok(allowed.includes(t), 'drafts-panel: part "move-select" is <' + t + '>, contract says select');
      }
    });
  },
  'drafts-panel:2:part:move-confirm': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "move-confirm", "drafts-panel", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'drafts-panel: expected one [data-part="move-confirm"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'drafts-panel: optional part "move-confirm" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'drafts-panel: part "move-confirm" is <' + t + '>, contract says button');
      }
    });
  },
  'drafts-panel:2:part:move-cancel': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "move-cancel", "drafts-panel", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'drafts-panel: expected one [data-part="move-cancel"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'drafts-panel: optional part "move-cancel" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'drafts-panel: part "move-cancel" is <' + t + '>, contract says button');
      }
    });
  },
  'drafts-panel:2:part:confirm-discard': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "confirm-discard", "drafts-panel", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'drafts-panel: expected one [data-part="confirm-discard"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'drafts-panel: optional part "confirm-discard" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'drafts-panel: part "confirm-discard" is <' + t + '>, contract says div');
      }
    });
  },
  'drafts-panel:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'drafts-panel: state loading has no [data-state~="loading"] carrier');
    });
  },
  'drafts-panel:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'drafts-panel: state error has no [data-state~="error"] carrier');
    });
  },
  'drafts-panel:2:state:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'drafts-panel: state empty frame renders');
    });
  },
  'drafts-panel:2:state:cleared': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, ...({ drafts: [] }), 'cleared': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("cleared")) || statesOf(rootOf(host)).includes("cleared");
      ok(carrier, 'drafts-panel: state cleared has no [data-state~="cleared"] carrier');
    });
  },
  'drafts-panel:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'drafts-panel: no element carries the declared role region');
    });
  },
  'drafts-panel:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'drafts-panel: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'drafts-panel: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'drafts-panel:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'drafts-panel: target root renders');
    });
  },
  'drafts-panel:3:extra-props:DraftsPanel': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'drafts-panel: an undeclared data-* prop is forwarded to the root');
    });
  },
  'drafts-panel:3:extra-events:DraftsPanel': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'drafts-panel: undeclared callback fired: ' + fired.join(', '));
  },
  'drafts-panel:3:extra-keys:DraftsPanel': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'drafts-panel: undeclared persistence key written: ' + stray.join(', '));
  },
  'drafts-panel:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'drafts-panel: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'drafts-panel: geometry part root renders');
    });
  },
  'drafts-panel:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'drafts-panel: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'drafts-panel: pinned root has a containing block');
      }
    });
  },
};

