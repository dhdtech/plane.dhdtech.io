// Steps for pdf-export: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'pdf-export:2:prop:documentId': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'documentId': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'pdf-export: documentId mounts a root');
      const declaredStates = ["empty", "exporting", "error", "succeeded"];
      if (declaredStates.includes("documentId") && !statesOf(root).includes("documentId")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("documentId"));
        ok(carrier, 'pdf-export: documentId has no state carrier');
      }
    });
  },
  'pdf-export:2:prop:title': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'title': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'pdf-export: title mounts a root');
      const declaredStates = ["empty", "exporting", "error", "succeeded"];
      if (declaredStates.includes("title") && !statesOf(root).includes("title")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("title"));
        ok(carrier, 'pdf-export: title has no state carrier');
      }
    });
  },
  'pdf-export:2:prop:nodes': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'nodes': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'pdf-export: nodes mounts a root');
      const declaredStates = ["empty", "exporting", "error", "succeeded"];
      if (declaredStates.includes("nodes") && !statesOf(root).includes("nodes")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("nodes"));
        ok(carrier, 'pdf-export: nodes has no state carrier');
      }
    });
  },
  'pdf-export:2:prop:pageSize': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'pageSize': "letter" }, (host) => {
      const root = rootOf(host);
      ok(root, 'pdf-export: pageSize mounts a root');
      const declaredStates = ["empty", "exporting", "error", "succeeded"];
      if (declaredStates.includes("pageSize") && !statesOf(root).includes("pageSize")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("pageSize"));
        ok(carrier, 'pdf-export: pageSize has no state carrier');
      }
    });
  },
  'pdf-export:2:prop:orientation': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'orientation': "landscape" }, (host) => {
      const root = rootOf(host);
      ok(root, 'pdf-export: orientation mounts a root');
      const declaredStates = ["empty", "exporting", "error", "succeeded"];
      if (declaredStates.includes("orientation") && !statesOf(root).includes("orientation")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("orientation"));
        ok(carrier, 'pdf-export: orientation has no state carrier');
      }
    });
  },
  'pdf-export:2:prop:metadata': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'metadata': {"title": "Sample", "author": "Sample", "subject": "Sample", "keywords": [], "createdAt": "Sample", "locale": "Sample"} }, (host) => {
      const root = rootOf(host);
      ok(root, 'pdf-export: metadata mounts a root');
      const declaredStates = ["empty", "exporting", "error", "succeeded"];
      if (declaredStates.includes("metadata") && !statesOf(root).includes("metadata")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("metadata"));
        ok(carrier, 'pdf-export: metadata has no state carrier');
      }
    });
  },
  'pdf-export:2:prop:fonts': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'fonts': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'pdf-export: fonts mounts a root');
      const declaredStates = ["empty", "exporting", "error", "succeeded"];
      if (declaredStates.includes("fonts") && !statesOf(root).includes("fonts")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("fonts"));
        ok(carrier, 'pdf-export: fonts has no state carrier');
      }
    });
  },
  'pdf-export:2:prop:colorMap': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'colorMap': {"text": "Sample", "heading": "Sample", "muted": "Sample", "link": "Sample", "border": "Sample", "surface": "Sample", "highlight": "Sample", "codeBackground": "Sample", "calloutInfo": "Sample", "calloutWarning": "Sample", "calloutError": "Sample", "calloutSuccess": "Sample"} }, (host) => {
      const root = rootOf(host);
      ok(root, 'pdf-export: colorMap mounts a root');
      const declaredStates = ["empty", "exporting", "error", "succeeded"];
      if (declaredStates.includes("colorMap") && !statesOf(root).includes("colorMap")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("colorMap"));
        ok(carrier, 'pdf-export: colorMap has no state carrier');
      }
    });
  },
  'pdf-export:2:prop:locale': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'locale': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'pdf-export: locale mounts a root');
      const declaredStates = ["empty", "exporting", "error", "succeeded"];
      if (declaredStates.includes("locale") && !statesOf(root).includes("locale")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("locale"));
        ok(carrier, 'pdf-export: locale has no state carrier');
      }
    });
  },
  'pdf-export:2:prop:printDpi': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'printDpi': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'pdf-export: printDpi mounts a root');
      const declaredStates = ["empty", "exporting", "error", "succeeded"];
      if (declaredStates.includes("printDpi") && !statesOf(root).includes("printDpi")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("printDpi"));
        ok(carrier, 'pdf-export: printDpi has no state carrier');
      }
    });
  },
  'pdf-export:2:prop:empty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'empty': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'pdf-export: empty mounts a root');
      const declaredStates = ["empty", "exporting", "error", "succeeded"];
      if (declaredStates.includes("empty") && !statesOf(root).includes("empty")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("empty"));
        ok(carrier, 'pdf-export: empty has no state carrier');
      }
    });
  },
  'pdf-export:2:prop:exporting': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'exporting': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'pdf-export: exporting mounts a root');
      const declaredStates = ["empty", "exporting", "error", "succeeded"];
      if (declaredStates.includes("exporting") && !statesOf(root).includes("exporting")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("exporting"));
        ok(carrier, 'pdf-export: exporting has no state carrier');
      }
    });
  },
  'pdf-export:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'pdf-export: error mounts a root');
      const declaredStates = ["empty", "exporting", "error", "succeeded"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'pdf-export: error has no state carrier');
      }
    });
  },
  'pdf-export:2:prop:succeeded': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'succeeded': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'pdf-export: succeeded mounts a root');
      const declaredStates = ["empty", "exporting", "error", "succeeded"];
      if (declaredStates.includes("succeeded") && !statesOf(root).includes("succeeded")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("succeeded"));
        ok(carrier, 'pdf-export: succeeded has no state carrier');
      }
    });
  },
  'pdf-export:2:event:onExport': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onExport: () => { fired += 1; } } : { onExport: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "trigger", "pdf-export", contractTop)[0] ?? rootOf(host);
      ok(target, 'pdf-export: onExport target part exists');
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
      ok(fired >= 1, 'pdf-export: onExport did not fire on activate');
    });
  },
  'pdf-export:2:event:onRetry': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRetry: () => { fired += 1; } } : { onRetry: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "retry", "pdf-export", contractTop)[0] ?? rootOf(host);
      ok(target, 'pdf-export: onRetry target part exists');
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
      ok(fired >= 1, 'pdf-export: onRetry did not fire on activate');
    });
  },
  'pdf-export:2:event:onEmptyAction': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onEmptyAction: () => { fired += 1; } } : { onEmptyAction: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "empty-action", "pdf-export", contractTop)[0] ?? rootOf(host);
      ok(target, 'pdf-export: onEmptyAction target part exists');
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
      ok(fired >= 1, 'pdf-export: onEmptyAction did not fire on activate');
    });
  },
  'pdf-export:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "pdf-export", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pdf-export: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pdf-export: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pdf-export: part "header" is <' + t + '>, contract says div');
      }
    });
  },
  'pdf-export:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "pdf-export", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pdf-export: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pdf-export: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'pdf-export: part "title" is <' + t + '>, contract says h2');
      }
    });
  },
  'pdf-export:2:part:meta': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "meta", "pdf-export", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pdf-export: expected one [data-part="meta"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pdf-export: optional part "meta" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'pdf-export: part "meta" is <' + t + '>, contract says span');
      }
    });
  },
  'pdf-export:2:part:metadata': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "metadata", "pdf-export", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pdf-export: expected one [data-part="metadata"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pdf-export: optional part "metadata" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pdf-export: part "metadata" is <' + t + '>, contract says div');
      }
    });
  },
  'pdf-export:2:part:fonts': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "fonts", "pdf-export", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pdf-export: expected one [data-part="fonts"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pdf-export: optional part "fonts" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pdf-export: part "fonts" is <' + t + '>, contract says div');
      }
    });
  },
  'pdf-export:2:part:color-map': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "color-map", "pdf-export", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pdf-export: expected one [data-part="color-map"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pdf-export: optional part "color-map" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pdf-export: part "color-map" is <' + t + '>, contract says div');
      }
    });
  },
  'pdf-export:2:part:swatch': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "swatch", "pdf-export", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'pdf-export: expected one [data-part="swatch"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pdf-export: optional part "swatch" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'pdf-export: part "swatch" is <' + t + '>, contract says span');
      }
    });
  },
  'pdf-export:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "pdf-export", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pdf-export: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pdf-export: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pdf-export: part "status" is <' + t + '>, contract says div');
      }
    });
  },
  'pdf-export:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "pdf-export", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pdf-export: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pdf-export: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pdf-export: part "error" is <' + t + '>, contract says div');
      }
    });
  },
  'pdf-export:2:part:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty", "pdf-export", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pdf-export: expected one [data-part="empty"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pdf-export: optional part "empty" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pdf-export: part "empty" is <' + t + '>, contract says div');
      }
    });
  },
  'pdf-export:2:part:empty-heading': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty-heading", "pdf-export", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pdf-export: expected one [data-part="empty-heading"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pdf-export: optional part "empty-heading" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h3"];
        ok(allowed.includes(t), 'pdf-export: part "empty-heading" is <' + t + '>, contract says h3');
      }
    });
  },
  'pdf-export:2:part:empty-body': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty-body", "pdf-export", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pdf-export: expected one [data-part="empty-body"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pdf-export: optional part "empty-body" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'pdf-export: part "empty-body" is <' + t + '>, contract says p');
      }
    });
  },
  'pdf-export:2:part:empty-action': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty-action", "pdf-export", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'pdf-export: expected one [data-part="empty-action"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pdf-export: optional part "empty-action" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'pdf-export: part "empty-action" is <' + t + '>, contract says button');
      }
    });
  },
  'pdf-export:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "pdf-export", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pdf-export: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pdf-export: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pdf-export: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'pdf-export:2:part:page': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "page", "pdf-export", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'pdf-export: expected one [data-part="page"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pdf-export: optional part "page" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["section"];
        ok(allowed.includes(t), 'pdf-export: part "page" is <' + t + '>, contract says section');
      }
    });
  },
  'pdf-export:2:part:page-number': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "page-number", "pdf-export", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'pdf-export: expected one [data-part="page-number"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pdf-export: optional part "page-number" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'pdf-export: part "page-number" is <' + t + '>, contract says span');
      }
    });
  },
  'pdf-export:2:part:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "icon", "pdf-export", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'pdf-export: expected one [data-part="icon"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pdf-export: optional part "icon" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["svg"];
        ok(allowed.includes(t), 'pdf-export: part "icon" is <' + t + '>, contract says svg');
      }
    });
  },
  'pdf-export:2:part:image': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "image", "pdf-export", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'pdf-export: expected one [data-part="image"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pdf-export: optional part "image" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["img"];
        ok(allowed.includes(t), 'pdf-export: part "image" is <' + t + '>, contract says img');
      }
    });
  },
  'pdf-export:2:part:image-fallback': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "image-fallback", "pdf-export", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'pdf-export: expected one [data-part="image-fallback"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pdf-export: optional part "image-fallback" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pdf-export: part "image-fallback" is <' + t + '>, contract says div');
      }
    });
  },
  'pdf-export:2:part:toolbar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toolbar", "pdf-export", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pdf-export: expected one [data-part="toolbar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pdf-export: optional part "toolbar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pdf-export: part "toolbar" is <' + t + '>, contract says div');
      }
    });
  },
  'pdf-export:2:part:trigger': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "trigger", "pdf-export", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'pdf-export: expected one [data-part="trigger"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pdf-export: optional part "trigger" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'pdf-export: part "trigger" is <' + t + '>, contract says button');
      }
    });
  },
  'pdf-export:2:part:retry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "retry", "pdf-export", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'pdf-export: expected one [data-part="retry"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pdf-export: optional part "retry" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'pdf-export: part "retry" is <' + t + '>, contract says button');
      }
    });
  },
  'pdf-export:2:state:empty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'empty': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("empty")) || statesOf(rootOf(host)).includes("empty");
      ok(carrier, 'pdf-export: state empty has no [data-state~="empty"] carrier');
    });
  },
  'pdf-export:2:state:exporting': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'exporting': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("exporting")) || statesOf(rootOf(host)).includes("exporting");
      ok(carrier, 'pdf-export: state exporting has no [data-state~="exporting"] carrier');
    });
  },
  'pdf-export:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'pdf-export: state error has no [data-state~="error"] carrier');
    });
  },
  'pdf-export:2:state:succeeded': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'succeeded': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("succeeded")) || statesOf(rootOf(host)).includes("succeeded");
      ok(carrier, 'pdf-export: state succeeded has no [data-state~="succeeded"] carrier');
    });
  },
  'pdf-export:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'pdf-export: no element carries the declared role region');
    });
  },
  'pdf-export:2:keyboard:Tab': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Tab");
      ok(rootOf(host), 'pdf-export: keyboard Tab keeps the frame mounted');
    });
  },
  'pdf-export:2:keyboard:Enter': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Enter");
      ok(rootOf(host), 'pdf-export: keyboard Enter keeps the frame mounted');
    });
  },
  'pdf-export:2:keyboard:Space': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Space");
      ok(rootOf(host), 'pdf-export: keyboard Space keeps the frame mounted');
    });
  },
  'pdf-export:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'pdf-export: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'pdf-export: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'pdf-export:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'pdf-export: target root renders');
    });
  },
  'pdf-export:3:extra-props:PdfExport': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'pdf-export: an undeclared data-* prop is forwarded to the root');
    });
  },
  'pdf-export:3:extra-events:PdfExport': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'pdf-export: undeclared callback fired: ' + fired.join(', '));
  },
  'pdf-export:3:extra-keys:PdfExport': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'pdf-export: undeclared persistence key written: ' + stray.join(', '));
  },
  'pdf-export:geometry:glyph:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = partOf(host, "icon");
      ok(el, 'pdf-export: glyph part icon renders');
      ok(el!.tagName.toLowerCase() === 'svg', 'pdf-export: glyph part icon is not an svg');
    });
  },
  'pdf-export:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'pdf-export: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'pdf-export: geometry part root renders');
    });
  },
  'pdf-export:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'pdf-export: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'pdf-export: pinned root has a containing block');
      }
    });
  },
};

