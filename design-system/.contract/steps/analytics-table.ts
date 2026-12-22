// Steps for analytics-table: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'analytics-table:2:prop:columns': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'columns': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'analytics-table: columns mounts a root');
      const declaredStates = ["loading", "error", "expanded"];
      if (declaredStates.includes("columns") && !statesOf(root).includes("columns")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("columns"));
        ok(carrier, 'analytics-table: columns has no state carrier');
      }
    });
  },
  'analytics-table:2:prop:rows': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'rows': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'analytics-table: rows mounts a root');
      const declaredStates = ["loading", "error", "expanded"];
      if (declaredStates.includes("rows") && !statesOf(root).includes("rows")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("rows"));
        ok(carrier, 'analytics-table: rows has no state carrier');
      }
    });
  },
  'analytics-table:2:prop:headerText': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'headerText': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'analytics-table: headerText mounts a root');
      const declaredStates = ["loading", "error", "expanded"];
      if (declaredStates.includes("headerText") && !statesOf(root).includes("headerText")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("headerText"));
        ok(carrier, 'analytics-table: headerText has no state carrier');
      }
    });
  },
  'analytics-table:2:prop:caption': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'caption': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'analytics-table: caption mounts a root');
      const declaredStates = ["loading", "error", "expanded"];
      if (declaredStates.includes("caption") && !statesOf(root).includes("caption")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("caption"));
        ok(carrier, 'analytics-table: caption has no state carrier');
      }
    });
  },
  'analytics-table:2:prop:search': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'search': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'analytics-table: search mounts a root');
      const declaredStates = ["loading", "error", "expanded"];
      if (declaredStates.includes("search") && !statesOf(root).includes("search")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("search"));
        ok(carrier, 'analytics-table: search has no state carrier');
      }
    });
  },
  'analytics-table:2:prop:selectedColumns': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'selectedColumns': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'analytics-table: selectedColumns mounts a root');
      const declaredStates = ["loading", "error", "expanded"];
      if (declaredStates.includes("selectedColumns") && !statesOf(root).includes("selectedColumns")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("selectedColumns"));
        ok(carrier, 'analytics-table: selectedColumns has no state carrier');
      }
    });
  },
  'analytics-table:2:prop:selectable': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'selectable': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'analytics-table: selectable mounts a root');
      const declaredStates = ["loading", "error", "expanded"];
      if (declaredStates.includes("selectable") && !statesOf(root).includes("selectable")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("selectable"));
        ok(carrier, 'analytics-table: selectable has no state carrier');
      }
    });
  },
  'analytics-table:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'analytics-table: loading mounts a root');
      const declaredStates = ["loading", "error", "expanded"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'analytics-table: loading has no state carrier');
      }
    });
  },
  'analytics-table:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'analytics-table: error mounts a root');
      const declaredStates = ["loading", "error", "expanded"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'analytics-table: error has no state carrier');
      }
    });
  },
  'analytics-table:2:prop:expanded': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'expanded': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'analytics-table: expanded mounts a root');
      const declaredStates = ["loading", "error", "expanded"];
      if (declaredStates.includes("expanded") && !statesOf(root).includes("expanded")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("expanded"));
        ok(carrier, 'analytics-table: expanded has no state carrier');
      }
    });
  },
  'analytics-table:2:prop:onRetry': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onRetry': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'analytics-table: onRetry mounts a root');
      const declaredStates = ["loading", "error", "expanded"];
      if (declaredStates.includes("onRetry") && !statesOf(root).includes("onRetry")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onRetry"));
        ok(carrier, 'analytics-table: onRetry has no state carrier');
      }
    });
  },
  'analytics-table:2:event:onSearchChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSearchChange: () => { fired += 1; } } : { onSearchChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "search", "analytics-table", contractTop)[0] ?? rootOf(host);
      ok(target, 'analytics-table: onSearchChange target part exists');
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
      ok(fired >= 1, 'analytics-table: onSearchChange did not fire on change');
    });
  },
  'analytics-table:2:event:onExport': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = {"selectable": false} as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onExport: () => { fired += 1; } } : { onExport: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "export", "analytics-table", contractTop)[0] ?? rootOf(host);
      ok(target, 'analytics-table: onExport target part exists');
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
      ok(fired >= 1, 'analytics-table: onExport did not fire on activate');
    });
  },
  'analytics-table:2:event:onSelectionChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSelectionChange: () => { fired += 1; } } : { onSelectionChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "row-select", "analytics-table", contractTop)[0] ?? rootOf(host);
      ok(target, 'analytics-table: onSelectionChange target part exists');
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
      ok(fired >= 1, 'analytics-table: onSelectionChange did not fire on toggle');
    });
  },
  'analytics-table:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "analytics-table", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'analytics-table: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'analytics-table: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'analytics-table: part "header" is <' + t + '>, contract says div');
      }
    });
  },
  'analytics-table:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "analytics-table", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'analytics-table: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'analytics-table: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'analytics-table: part "title" is <' + t + '>, contract says h2');
      }
    });
  },
  'analytics-table:2:part:search': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "search", "analytics-table", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'analytics-table: expected one [data-part="search"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'analytics-table: optional part "search" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'analytics-table: part "search" is <' + t + '>, contract says input');
      }
    });
  },
  'analytics-table:2:part:count': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "count", "analytics-table", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'analytics-table: expected one [data-part="count"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'analytics-table: optional part "count" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'analytics-table: part "count" is <' + t + '>, contract says span');
      }
    });
  },
  'analytics-table:2:part:export': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "export", "analytics-table", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'analytics-table: expected one [data-part="export"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'analytics-table: optional part "export" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'analytics-table: part "export" is <' + t + '>, contract says button');
      }
    });
  },
  'analytics-table:2:part:table': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "table", "analytics-table", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'analytics-table: expected one [data-part="table"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'analytics-table: optional part "table" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["table"];
        ok(allowed.includes(t), 'analytics-table: part "table" is <' + t + '>, contract says table');
      }
    });
  },
  'analytics-table:2:part:caption': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "caption", "analytics-table", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'analytics-table: expected one [data-part="caption"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'analytics-table: optional part "caption" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["caption"];
        ok(allowed.includes(t), 'analytics-table: part "caption" is <' + t + '>, contract says caption');
      }
    });
  },
  'analytics-table:2:part:row': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "row", "analytics-table", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'analytics-table: expected one [data-part="row"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'analytics-table: optional part "row" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["tr"];
        ok(allowed.includes(t), 'analytics-table: part "row" is <' + t + '>, contract says tr');
      }
    });
  },
  'analytics-table:2:part:row-select': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "row-select", "analytics-table", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'analytics-table: expected one [data-part="row-select"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'analytics-table: optional part "row-select" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'analytics-table: part "row-select" is <' + t + '>, contract says button');
      }
    });
  },
  'analytics-table:2:part:column-header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "column-header", "analytics-table", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'analytics-table: expected one [data-part="column-header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'analytics-table: optional part "column-header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["th"];
        ok(allowed.includes(t), 'analytics-table: part "column-header" is <' + t + '>, contract says th');
      }
    });
  },
  'analytics-table:2:part:cell': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "cell", "analytics-table", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'analytics-table: expected one [data-part="cell"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'analytics-table: optional part "cell" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["td"];
        ok(allowed.includes(t), 'analytics-table: part "cell" is <' + t + '>, contract says td');
      }
    });
  },
  'analytics-table:2:part:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty", "analytics-table", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'analytics-table: expected one [data-part="empty"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'analytics-table: optional part "empty" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'analytics-table: part "empty" is <' + t + '>, contract says div');
      }
    });
  },
  'analytics-table:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "analytics-table", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'analytics-table: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'analytics-table: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'analytics-table: part "error" is <' + t + '>, contract says div');
      }
    });
  },
  'analytics-table:2:part:indicator': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "indicator", "analytics-table", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'analytics-table: expected one [data-part="indicator"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'analytics-table: optional part "indicator" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'analytics-table: part "indicator" is <' + t + '>, contract says div');
      }
    });
  },
  'analytics-table:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "analytics-table", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'analytics-table: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'analytics-table: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'analytics-table: part "status" is <' + t + '>, contract says span');
      }
    });
  },
  'analytics-table:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'analytics-table: state loading has no [data-state~="loading"] carrier');
    });
  },
  'analytics-table:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'analytics-table: state error has no [data-state~="error"] carrier');
    });
  },
  'analytics-table:2:state:expanded': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'expanded': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("expanded")) || statesOf(rootOf(host)).includes("expanded");
      ok(carrier, 'analytics-table: state expanded has no [data-state~="expanded"] carrier');
    });
  },
  'analytics-table:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'analytics-table: no element carries the declared role region');
    });
  },
  'analytics-table:2:motion:loading': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'analytics-table: motion state loading frame renders');
    });
  },
  'analytics-table:2:motion:expanded': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'analytics-table: motion state expanded frame renders');
    });
  },
  'analytics-table:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'analytics-table: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'analytics-table: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'analytics-table:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'analytics-table: target root renders');
    });
  },
  'analytics-table:3:extra-props:AnalyticsTable': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'analytics-table: an undeclared data-* prop is forwarded to the root');
    });
  },
  'analytics-table:3:extra-events:AnalyticsTable': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'analytics-table: undeclared callback fired: ' + fired.join(', '));
  },
  'analytics-table:3:extra-keys:AnalyticsTable': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'analytics-table: undeclared persistence key written: ' + stray.join(', '));
  },
  'analytics-table:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'analytics-table: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'analytics-table: geometry part root renders');
    });
  },
  'analytics-table:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'analytics-table: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'analytics-table: pinned root has a containing block');
      }
    });
  },
};

