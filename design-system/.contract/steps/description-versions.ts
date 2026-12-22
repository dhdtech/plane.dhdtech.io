// Steps for description-versions: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'description-versions:2:prop:versions': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'versions': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'description-versions: versions mounts a root');
      const declaredStates = ["open", "loading", "error"];
      if (declaredStates.includes("versions") && !statesOf(root).includes("versions")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("versions"));
        ok(carrier, 'description-versions: versions has no state carrier');
      }
    });
  },
  'description-versions:2:prop:description': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'description': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'description-versions: description mounts a root');
      const declaredStates = ["open", "loading", "error"];
      if (declaredStates.includes("description") && !statesOf(root).includes("description")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("description"));
        ok(carrier, 'description-versions: description has no state carrier');
      }
    });
  },
  'description-versions:2:prop:descriptionSlot': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'descriptionSlot': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'description-versions: descriptionSlot mounts a root');
      const declaredStates = ["open", "loading", "error"];
      if (declaredStates.includes("descriptionSlot") && !statesOf(root).includes("descriptionSlot")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("descriptionSlot"));
        ok(carrier, 'description-versions: descriptionSlot has no state carrier');
      }
    });
  },
  'description-versions:2:prop:diffSlot': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'diffSlot': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'description-versions: diffSlot mounts a root');
      const declaredStates = ["open", "loading", "error"];
      if (declaredStates.includes("diffSlot") && !statesOf(root).includes("diffSlot")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("diffSlot"));
        ok(carrier, 'description-versions: diffSlot has no state carrier');
      }
    });
  },
  'description-versions:2:prop:activity': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'activity': {"id": "Sample", "actor": "Sample", "createdAt": "Sample", "assetIds": [], "text": "Sample"} }, (host) => {
      const root = rootOf(host);
      ok(root, 'description-versions: activity mounts a root');
      const declaredStates = ["open", "loading", "error"];
      if (declaredStates.includes("activity") && !statesOf(root).includes("activity")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("activity"));
        ok(carrier, 'description-versions: activity has no state carrier');
      }
    });
  },
  'description-versions:2:prop:mode': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'mode': "dropdown" }, (host) => {
      const root = rootOf(host);
      ok(root, 'description-versions: mode mounts a root');
      const declaredStates = ["open", "loading", "error"];
      if (declaredStates.includes("mode") && !statesOf(root).includes("mode")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("mode"));
        ok(carrier, 'description-versions: mode has no state carrier');
      }
    });
  },
  'description-versions:2:prop:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'open': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'description-versions: open mounts a root');
      const declaredStates = ["open", "loading", "error"];
      if (declaredStates.includes("open") && !statesOf(root).includes("open")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("open"));
        ok(carrier, 'description-versions: open has no state carrier');
      }
    });
  },
  'description-versions:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'description-versions: loading mounts a root');
      const declaredStates = ["open", "loading", "error"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'description-versions: loading has no state carrier');
      }
    });
  },
  'description-versions:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'description-versions: error mounts a root');
      const declaredStates = ["open", "loading", "error"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'description-versions: error has no state carrier');
      }
    });
  },
  'description-versions:2:prop:selectedVersionId': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'selectedVersionId': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'description-versions: selectedVersionId mounts a root');
      const declaredStates = ["open", "loading", "error"];
      if (declaredStates.includes("selectedVersionId") && !statesOf(root).includes("selectedVersionId")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("selectedVersionId"));
        ok(carrier, 'description-versions: selectedVersionId has no state carrier');
      }
    });
  },
  'description-versions:2:event:onRestore': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRestore: () => { fired += 1; } } : { onRestore: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "restore", "description-versions", contractTop)[0] ?? rootOf(host);
      ok(target, 'description-versions: onRestore target part exists');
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
      ok(fired >= 1, 'description-versions: onRestore did not fire on click');
    });
  },
  'description-versions:2:event:onSelectVersion': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSelectVersion: () => { fired += 1; } } : { onSelectVersion: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "version", "description-versions", contractTop)[0] ?? rootOf(host);
      ok(target, 'description-versions: onSelectVersion target part exists');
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
      ok(fired >= 1, 'description-versions: onSelectVersion did not fire on click');
    });
  },
  'description-versions:2:event:onClose': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onClose: () => { fired += 1; } } : { onClose: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "close", "description-versions", contractTop)[0] ?? rootOf(host);
      ok(target, 'description-versions: onClose target part exists');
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
      ok(fired >= 1, 'description-versions: onClose did not fire on click');
    });
  },
  'description-versions:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "description-versions", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'description-versions: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'description-versions: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'description-versions: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'description-versions:2:part:editor': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "editor", "description-versions", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'description-versions: expected one [data-part="editor"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'description-versions: optional part "editor" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'description-versions: part "editor" is <' + t + '>, contract says div');
      }
    });
  },
  'description-versions:2:part:list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "list", "description-versions", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'description-versions: expected one [data-part="list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'description-versions: optional part "list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'description-versions: part "list" is <' + t + '>, contract says div');
      }
    });
  },
  'description-versions:2:part:close': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "close", "description-versions", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'description-versions: expected one [data-part="close"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'description-versions: optional part "close" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'description-versions: part "close" is <' + t + '>, contract says button');
      }
    });
  },
  'description-versions:2:part:restore': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "restore", "description-versions", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'description-versions: expected one [data-part="restore"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'description-versions: optional part "restore" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'description-versions: part "restore" is <' + t + '>, contract says button');
      }
    });
  },
  'description-versions:2:part:diff': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "diff", "description-versions", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'description-versions: expected one [data-part="diff"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'description-versions: optional part "diff" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'description-versions: part "diff" is <' + t + '>, contract says div');
      }
    });
  },
  'description-versions:2:part:activity': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "activity", "description-versions", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'description-versions: expected one [data-part="activity"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'description-versions: optional part "activity" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'description-versions: part "activity" is <' + t + '>, contract says div');
      }
    });
  },
  'description-versions:2:part:version': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "version", "description-versions", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'description-versions: expected one [data-part="version"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'description-versions: optional part "version" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'description-versions: part "version" is <' + t + '>, contract says button');
      }
    });
  },
  'description-versions:2:part:timestamp': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "timestamp", "description-versions", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'description-versions: expected one [data-part="timestamp"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'description-versions: optional part "timestamp" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["time"];
        ok(allowed.includes(t), 'description-versions: part "timestamp" is <' + t + '>, contract says time');
      }
    });
  },
  'description-versions:2:part:author': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "author", "description-versions", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'description-versions: expected one [data-part="author"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'description-versions: optional part "author" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'description-versions: part "author" is <' + t + '>, contract says span');
      }
    });
  },
  'description-versions:2:part:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty", "description-versions", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'description-versions: expected one [data-part="empty"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'description-versions: optional part "empty" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'description-versions: part "empty" is <' + t + '>, contract says div');
      }
    });
  },
  'description-versions:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "description-versions", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'description-versions: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'description-versions: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'description-versions: part "error" is <' + t + '>, contract says div');
      }
    });
  },
  'description-versions:2:part:asset': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "asset", "description-versions", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'description-versions: expected one [data-part="asset"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'description-versions: optional part "asset" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'description-versions: part "asset" is <' + t + '>, contract says span');
      }
    });
  },
  'description-versions:2:state:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'open': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("open")) || statesOf(rootOf(host)).includes("open");
      ok(carrier, 'description-versions: state open has no [data-state~="open"] carrier');
    });
  },
  'description-versions:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'description-versions: state loading has no [data-state~="loading"] carrier');
    });
  },
  'description-versions:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'description-versions: state error has no [data-state~="error"] carrier');
    });
  },
  'description-versions:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'description-versions: no element carries the declared role region');
    });
  },
  'description-versions:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'description-versions: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'description-versions: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'description-versions:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'description-versions: target root renders');
    });
  },
  'description-versions:3:extra-props:DescriptionVersions': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'description-versions: an undeclared data-* prop is forwarded to the root');
    });
  },
  'description-versions:3:extra-events:DescriptionVersions': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'description-versions: undeclared callback fired: ' + fired.join(', '));
  },
  'description-versions:3:extra-keys:DescriptionVersions': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'description-versions: undeclared persistence key written: ' + stray.join(', '));
  },
  'description-versions:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'description-versions: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'description-versions: geometry part root renders');
    });
  },
  'description-versions:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'description-versions: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'description-versions: pinned root has a containing block');
      }
    });
  },
};

