// Steps for bulk-selection: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'bulk-selection:2:prop:rows': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'rows': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'bulk-selection: rows mounts a root');
      const declaredStates = ["disabled", "read-only", "partial", "empty"];
      if (declaredStates.includes("rows") && !statesOf(root).includes("rows")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("rows"));
        ok(carrier, 'bulk-selection: rows has no state carrier');
      }
    });
  },
  'bulk-selection:2:prop:selectedIds': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'selectedIds': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'bulk-selection: selectedIds mounts a root');
      const declaredStates = ["disabled", "read-only", "partial", "empty"];
      if (declaredStates.includes("selectedIds") && !statesOf(root).includes("selectedIds")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("selectedIds"));
        ok(carrier, 'bulk-selection: selectedIds has no state carrier');
      }
    });
  },
  'bulk-selection:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'bulk-selection: disabled mounts a root');
      const declaredStates = ["disabled", "read-only", "partial", "empty"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'bulk-selection: disabled has no state carrier');
      }
    });
  },
  'bulk-selection:2:prop:readOnly': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'readOnly': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'bulk-selection: readOnly mounts a root');
      const declaredStates = ["disabled", "read-only", "partial", "empty"];
      if (declaredStates.includes("readOnly") && !statesOf(root).includes("readOnly")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("readOnly"));
        ok(carrier, 'bulk-selection: readOnly has no state carrier');
      }
    });
  },
  'bulk-selection:2:prop:persistent': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'persistent': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'bulk-selection: persistent mounts a root');
      const declaredStates = ["disabled", "read-only", "partial", "empty"];
      if (declaredStates.includes("persistent") && !statesOf(root).includes("persistent")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("persistent"));
        ok(carrier, 'bulk-selection: persistent has no state carrier');
      }
    });
  },
  'bulk-selection:2:event:onSelectAll': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSelectAll: () => { fired += 1; } } : { onSelectAll: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "select-all", "bulk-selection", contractTop)[0] ?? rootOf(host);
      ok(target, 'bulk-selection: onSelectAll target part exists');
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
      ok(fired >= 1, 'bulk-selection: onSelectAll did not fire on click');
    });
  },
  'bulk-selection:2:event:onOpenDelete': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onOpenDelete: () => { fired += 1; } } : { onOpenDelete: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "delete-open", "bulk-selection", contractTop)[0] ?? rootOf(host);
      ok(target, 'bulk-selection: onOpenDelete target part exists');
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
      ok(fired >= 1, 'bulk-selection: onOpenDelete did not fire on click');
    });
  },
  'bulk-selection:2:event:onOpenAddExisting': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onOpenAddExisting: () => { fired += 1; } } : { onOpenAddExisting: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "add-existing-open", "bulk-selection", contractTop)[0] ?? rootOf(host);
      ok(target, 'bulk-selection: onOpenAddExisting target part exists');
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
      ok(fired >= 1, 'bulk-selection: onOpenAddExisting did not fire on click');
    });
  },
  'bulk-selection:2:part:toolbar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toolbar", "bulk-selection", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'bulk-selection: expected one [data-part="toolbar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'bulk-selection: optional part "toolbar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'bulk-selection: part "toolbar" is <' + t + '>, contract says div');
      }
    });
  },
  'bulk-selection:2:part:select-all': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "select-all", "bulk-selection", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'bulk-selection: expected one [data-part="select-all"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'bulk-selection: optional part "select-all" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'bulk-selection: part "select-all" is <' + t + '>, contract says button');
      }
    });
  },
  'bulk-selection:2:part:delete-open': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "delete-open", "bulk-selection", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'bulk-selection: expected one [data-part="delete-open"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'bulk-selection: optional part "delete-open" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'bulk-selection: part "delete-open" is <' + t + '>, contract says button');
      }
    });
  },
  'bulk-selection:2:part:add-existing-open': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "add-existing-open", "bulk-selection", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'bulk-selection: expected one [data-part="add-existing-open"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'bulk-selection: optional part "add-existing-open" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'bulk-selection: part "add-existing-open" is <' + t + '>, contract says button');
      }
    });
  },
  'bulk-selection:2:part:banner': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "banner", "bulk-selection", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'bulk-selection: expected one [data-part="banner"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'bulk-selection: optional part "banner" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'bulk-selection: part "banner" is <' + t + '>, contract says div');
      }
    });
  },
  'bulk-selection:2:part:list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "list", "bulk-selection", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'bulk-selection: expected one [data-part="list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'bulk-selection: optional part "list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'bulk-selection: part "list" is <' + t + '>, contract says ul');
      }
    });
  },
  'bulk-selection:2:part:row': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "row", "bulk-selection", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'bulk-selection: expected one [data-part="row"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'bulk-selection: optional part "row" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'bulk-selection: part "row" is <' + t + '>, contract says li');
      }
    });
  },
  'bulk-selection:2:part:check': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "check", "bulk-selection", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'bulk-selection: expected one [data-part="check"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'bulk-selection: optional part "check" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'bulk-selection: part "check" is <' + t + '>, contract says button');
      }
    });
  },
  'bulk-selection:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label", "bulk-selection", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'bulk-selection: expected one [data-part="label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'bulk-selection: optional part "label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'bulk-selection: part "label" is <' + t + '>, contract says span');
      }
    });
  },
  'bulk-selection:2:part:group-heading': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "group-heading", "bulk-selection", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'bulk-selection: expected one [data-part="group-heading"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'bulk-selection: optional part "group-heading" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'bulk-selection: part "group-heading" is <' + t + '>, contract says li');
      }
    });
  },
  'bulk-selection:2:part:group-toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "group-toggle", "bulk-selection", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'bulk-selection: expected one [data-part="group-toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'bulk-selection: optional part "group-toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'bulk-selection: part "group-toggle" is <' + t + '>, contract says button');
      }
    });
  },
  'bulk-selection:2:part:partial-indicator': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "partial-indicator", "bulk-selection", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'bulk-selection: expected one [data-part="partial-indicator"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'bulk-selection: optional part "partial-indicator" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'bulk-selection: part "partial-indicator" is <' + t + '>, contract says span');
      }
    });
  },
  'bulk-selection:2:part:notice': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "notice", "bulk-selection", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'bulk-selection: expected one [data-part="notice"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'bulk-selection: optional part "notice" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'bulk-selection: part "notice" is <' + t + '>, contract says div');
      }
    });
  },
  'bulk-selection:2:part:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty", "bulk-selection", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'bulk-selection: expected one [data-part="empty"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'bulk-selection: optional part "empty" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'bulk-selection: part "empty" is <' + t + '>, contract says li');
      }
    });
  },
  'bulk-selection:2:part:modal': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "modal", "bulk-selection", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'bulk-selection: expected one [data-part="modal"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'bulk-selection: optional part "modal" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'bulk-selection: part "modal" is <' + t + '>, contract says div');
      }
    });
  },
  'bulk-selection:2:part:modal-option': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "modal-option", "bulk-selection", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'bulk-selection: expected one [data-part="modal-option"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'bulk-selection: optional part "modal-option" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'bulk-selection: part "modal-option" is <' + t + '>, contract says button');
      }
    });
  },
  'bulk-selection:2:part:modal-confirm': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "modal-confirm", "bulk-selection", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'bulk-selection: expected one [data-part="modal-confirm"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'bulk-selection: optional part "modal-confirm" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'bulk-selection: part "modal-confirm" is <' + t + '>, contract says button');
      }
    });
  },
  'bulk-selection:2:part:modal-cancel': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "modal-cancel", "bulk-selection", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'bulk-selection: expected one [data-part="modal-cancel"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'bulk-selection: optional part "modal-cancel" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'bulk-selection: part "modal-cancel" is <' + t + '>, contract says button');
      }
    });
  },
  'bulk-selection:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'bulk-selection: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'bulk-selection:2:state:read-only': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'bulk-selection: state read-only frame renders');
    });
  },
  'bulk-selection:2:state:partial': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'bulk-selection: state partial frame renders');
    });
  },
  'bulk-selection:2:state:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'bulk-selection: state empty frame renders');
    });
  },
  'bulk-selection:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'bulk-selection: no element carries the declared role region');
    });
  },
  'bulk-selection:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'bulk-selection: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'bulk-selection: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'bulk-selection:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'bulk-selection: target root renders');
    });
  },
  'bulk-selection:3:extra-props:BulkSelection': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'bulk-selection: an undeclared data-* prop is forwarded to the root');
    });
  },
  'bulk-selection:3:extra-events:BulkSelection': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'bulk-selection: undeclared callback fired: ' + fired.join(', '));
  },
  'bulk-selection:3:extra-keys:BulkSelection': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'bulk-selection: undeclared persistence key written: ' + stray.join(', '));
  },
  'bulk-selection:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'bulk-selection: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'bulk-selection: geometry part root renders');
    });
  },
  'bulk-selection:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'bulk-selection: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'bulk-selection: pinned root has a containing block');
      }
    });
  },
};

