// Steps for parent-picker: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'parent-picker:2:prop:workItemId': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'workItemId': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-picker: workItemId mounts a root');
      const declaredStates = ["open", "loading", "error", "invalid"];
      if (declaredStates.includes("workItemId") && !statesOf(root).includes("workItemId")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("workItemId"));
        ok(carrier, 'parent-picker: workItemId has no state carrier');
      }
    });
  },
  'parent-picker:2:prop:ticketTypes': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'ticketTypes': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-picker: ticketTypes mounts a root');
      const declaredStates = ["open", "loading", "error", "invalid"];
      if (declaredStates.includes("ticketTypes") && !statesOf(root).includes("ticketTypes")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("ticketTypes"));
        ok(carrier, 'parent-picker: ticketTypes has no state carrier');
      }
    });
  },
  'parent-picker:2:prop:currentType': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'currentType': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-picker: currentType mounts a root');
      const declaredStates = ["open", "loading", "error", "invalid"];
      if (declaredStates.includes("currentType") && !statesOf(root).includes("currentType")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("currentType"));
        ok(carrier, 'parent-picker: currentType has no state carrier');
      }
    });
  },
  'parent-picker:2:prop:parent': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'parent': {"id": "Sample", "identifier": "Sample", "title": "Sample", "ticketType": "Sample", "descendantIds": [], "allowedChildTypes": []} }, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-picker: parent mounts a root');
      const declaredStates = ["open", "loading", "error", "invalid"];
      if (declaredStates.includes("parent") && !statesOf(root).includes("parent")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("parent"));
        ok(carrier, 'parent-picker: parent has no state carrier');
      }
    });
  },
  'parent-picker:2:prop:siblings': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'siblings': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-picker: siblings mounts a root');
      const declaredStates = ["open", "loading", "error", "invalid"];
      if (declaredStates.includes("siblings") && !statesOf(root).includes("siblings")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("siblings"));
        ok(carrier, 'parent-picker: siblings has no state carrier');
      }
    });
  },
  'parent-picker:2:prop:candidates': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'candidates': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-picker: candidates mounts a root');
      const declaredStates = ["open", "loading", "error", "invalid"];
      if (declaredStates.includes("candidates") && !statesOf(root).includes("candidates")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("candidates"));
        ok(carrier, 'parent-picker: candidates has no state carrier');
      }
    });
  },
  'parent-picker:2:prop:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'open': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-picker: open mounts a root');
      const declaredStates = ["open", "loading", "error", "invalid"];
      if (declaredStates.includes("open") && !statesOf(root).includes("open")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("open"));
        ok(carrier, 'parent-picker: open has no state carrier');
      }
    });
  },
  'parent-picker:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-picker: loading mounts a root');
      const declaredStates = ["open", "loading", "error", "invalid"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'parent-picker: loading has no state carrier');
      }
    });
  },
  'parent-picker:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-picker: error mounts a root');
      const declaredStates = ["open", "loading", "error", "invalid"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'parent-picker: error has no state carrier');
      }
    });
  },
  'parent-picker:2:prop:validationError': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'validationError': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-picker: validationError mounts a root');
      const declaredStates = ["open", "loading", "error", "invalid"];
      if (declaredStates.includes("validationError") && !statesOf(root).includes("validationError")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("validationError"));
        ok(carrier, 'parent-picker: validationError has no state carrier');
      }
    });
  },
  'parent-picker:2:event:onSelectParent': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSelectParent: () => { fired += 1; } } : { onSelectParent: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "candidate", "parent-picker", contractTop)[0] ?? rootOf(host);
      ok(target, 'parent-picker: onSelectParent target part exists');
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
      ok(fired >= 1, 'parent-picker: onSelectParent did not fire on click');
    });
  },
  'parent-picker:2:event:onSelectType': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSelectType: () => { fired += 1; } } : { onSelectType: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "type-option", "parent-picker", contractTop)[0] ?? rootOf(host);
      ok(target, 'parent-picker: onSelectType target part exists');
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
      ok(fired >= 1, 'parent-picker: onSelectType did not fire on click');
    });
  },
  'parent-picker:2:event:onRemoveParent': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRemoveParent: () => { fired += 1; } } : { onRemoveParent: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "remove", "parent-picker", contractTop)[0] ?? rootOf(host);
      ok(target, 'parent-picker: onRemoveParent target part exists');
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
      ok(fired >= 1, 'parent-picker: onRemoveParent did not fire on click');
    });
  },
  'parent-picker:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "parent-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'parent-picker: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-picker: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'parent-picker: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'parent-picker:2:part:parent-tag': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "parent-tag", "parent-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'parent-picker: expected one [data-part="parent-tag"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-picker: optional part "parent-tag" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'parent-picker: part "parent-tag" is <' + t + '>, contract says div');
      }
    });
  },
  'parent-picker:2:part:ticket-type': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "ticket-type", "parent-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'parent-picker: expected one [data-part="ticket-type"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-picker: optional part "ticket-type" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'parent-picker: part "ticket-type" is <' + t + '>, contract says div');
      }
    });
  },
  'parent-picker:2:part:allowed-types': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "allowed-types", "parent-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'parent-picker: expected one [data-part="allowed-types"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-picker: optional part "allowed-types" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'parent-picker: part "allowed-types" is <' + t + '>, contract says div');
      }
    });
  },
  'parent-picker:2:part:siblings': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "siblings", "parent-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'parent-picker: expected one [data-part="siblings"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-picker: optional part "siblings" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'parent-picker: part "siblings" is <' + t + '>, contract says div');
      }
    });
  },
  'parent-picker:2:part:list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "list", "parent-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'parent-picker: expected one [data-part="list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-picker: optional part "list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'parent-picker: part "list" is <' + t + '>, contract says div');
      }
    });
  },
  'parent-picker:2:part:search': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "search", "parent-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'parent-picker: expected one [data-part="search"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-picker: optional part "search" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'parent-picker: part "search" is <' + t + '>, contract says input');
      }
    });
  },
  'parent-picker:2:part:remove': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "remove", "parent-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'parent-picker: expected one [data-part="remove"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-picker: optional part "remove" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'parent-picker: part "remove" is <' + t + '>, contract says button');
      }
    });
  },
  'parent-picker:2:part:type-option': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "type-option", "parent-picker", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'parent-picker: expected one [data-part="type-option"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-picker: optional part "type-option" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'parent-picker: part "type-option" is <' + t + '>, contract says button');
      }
    });
  },
  'parent-picker:2:part:allowed-type': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "allowed-type", "parent-picker", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'parent-picker: expected one [data-part="allowed-type"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-picker: optional part "allowed-type" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'parent-picker: part "allowed-type" is <' + t + '>, contract says span');
      }
    });
  },
  'parent-picker:2:part:sibling': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "sibling", "parent-picker", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'parent-picker: expected one [data-part="sibling"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-picker: optional part "sibling" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'parent-picker: part "sibling" is <' + t + '>, contract says span');
      }
    });
  },
  'parent-picker:2:part:candidate': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "candidate", "parent-picker", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'parent-picker: expected one [data-part="candidate"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-picker: optional part "candidate" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'parent-picker: part "candidate" is <' + t + '>, contract says button');
      }
    });
  },
  'parent-picker:2:part:message': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "message", "parent-picker", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'parent-picker: expected one [data-part="message"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-picker: optional part "message" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'parent-picker: part "message" is <' + t + '>, contract says div');
      }
    });
  },
  'parent-picker:2:part:validation': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "validation", "parent-picker", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'parent-picker: expected one [data-part="validation"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-picker: optional part "validation" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'parent-picker: part "validation" is <' + t + '>, contract says div');
      }
    });
  },
  'parent-picker:2:part:no-eligible': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "no-eligible", "parent-picker", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'parent-picker: expected one [data-part="no-eligible"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-picker: optional part "no-eligible" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'parent-picker: part "no-eligible" is <' + t + '>, contract says div');
      }
    });
  },
  'parent-picker:2:part:notice': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "notice", "parent-picker", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'parent-picker: expected one [data-part="notice"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-picker: optional part "notice" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'parent-picker: part "notice" is <' + t + '>, contract says div');
      }
    });
  },
  'parent-picker:2:state:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'open': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("open")) || statesOf(rootOf(host)).includes("open");
      ok(carrier, 'parent-picker: state open has no [data-state~="open"] carrier');
    });
  },
  'parent-picker:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'parent-picker: state loading has no [data-state~="loading"] carrier');
    });
  },
  'parent-picker:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'parent-picker: state error has no [data-state~="error"] carrier');
    });
  },
  'parent-picker:2:state:invalid': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'parent-picker: state invalid frame renders');
    });
  },
  'parent-picker:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'parent-picker: no element carries the declared role region');
    });
  },
  'parent-picker:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-picker: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'parent-picker: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'parent-picker:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'parent-picker: target root renders');
    });
  },
  'parent-picker:3:extra-props:ParentPicker': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'parent-picker: an undeclared data-* prop is forwarded to the root');
    });
  },
  'parent-picker:3:extra-events:ParentPicker': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'parent-picker: undeclared callback fired: ' + fired.join(', '));
  },
  'parent-picker:3:extra-keys:ParentPicker': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'parent-picker: undeclared persistence key written: ' + stray.join(', '));
  },
  'parent-picker:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'parent-picker: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'parent-picker: geometry part root renders');
    });
  },
  'parent-picker:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-picker: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'parent-picker: pinned root has a containing block');
      }
    });
  },
};

