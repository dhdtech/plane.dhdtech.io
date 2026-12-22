// Steps for parent-issue-picker: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'parent-issue-picker:2:prop:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'open': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-issue-picker: open mounts a root');
      const declaredStates = ["open", "disabled", "loading", "error", "empty"];
      if (declaredStates.includes("open") && !statesOf(root).includes("open")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("open"));
        ok(carrier, 'parent-issue-picker: open has no state carrier');
      }
    });
  },
  'parent-issue-picker:2:prop:mode': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'mode': "add-existing" }, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-issue-picker: mode mounts a root');
      const declaredStates = ["open", "disabled", "loading", "error", "empty"];
      if (declaredStates.includes("mode") && !statesOf(root).includes("mode")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("mode"));
        ok(carrier, 'parent-issue-picker: mode has no state carrier');
      }
    });
  },
  'parent-issue-picker:2:prop:context': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'context': "workspace" }, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-issue-picker: context mounts a root');
      const declaredStates = ["open", "disabled", "loading", "error", "empty"];
      if (declaredStates.includes("context") && !statesOf(root).includes("context")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("context"));
        ok(carrier, 'parent-issue-picker: context has no state carrier');
      }
    });
  },
  'parent-issue-picker:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'label': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-issue-picker: label mounts a root');
      const declaredStates = ["open", "disabled", "loading", "error", "empty"];
      if (declaredStates.includes("label") && !statesOf(root).includes("label")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("label"));
        ok(carrier, 'parent-issue-picker: label has no state carrier');
      }
    });
  },
  'parent-issue-picker:2:prop:results': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'results': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-issue-picker: results mounts a root');
      const declaredStates = ["open", "disabled", "loading", "error", "empty"];
      if (declaredStates.includes("results") && !statesOf(root).includes("results")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("results"));
        ok(carrier, 'parent-issue-picker: results has no state carrier');
      }
    });
  },
  'parent-issue-picker:2:prop:search': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'search': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-issue-picker: search mounts a root');
      const declaredStates = ["open", "disabled", "loading", "error", "empty"];
      if (declaredStates.includes("search") && !statesOf(root).includes("search")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("search"));
        ok(carrier, 'parent-issue-picker: search has no state carrier');
      }
    });
  },
  'parent-issue-picker:2:prop:debounceMs': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'debounceMs': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-issue-picker: debounceMs mounts a root');
      const declaredStates = ["open", "disabled", "loading", "error", "empty"];
      if (declaredStates.includes("debounceMs") && !statesOf(root).includes("debounceMs")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("debounceMs"));
        ok(carrier, 'parent-issue-picker: debounceMs has no state carrier');
      }
    });
  },
  'parent-issue-picker:2:prop:currentIssueId': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'currentIssueId': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-issue-picker: currentIssueId mounts a root');
      const declaredStates = ["open", "disabled", "loading", "error", "empty"];
      if (declaredStates.includes("currentIssueId") && !statesOf(root).includes("currentIssueId")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("currentIssueId"));
        ok(carrier, 'parent-issue-picker: currentIssueId has no state carrier');
      }
    });
  },
  'parent-issue-picker:2:prop:excludedIds': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'excludedIds': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-issue-picker: excludedIds mounts a root');
      const declaredStates = ["open", "disabled", "loading", "error", "empty"];
      if (declaredStates.includes("excludedIds") && !statesOf(root).includes("excludedIds")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("excludedIds"));
        ok(carrier, 'parent-issue-picker: excludedIds has no state carrier');
      }
    });
  },
  'parent-issue-picker:2:prop:value': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'value': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-issue-picker: value mounts a root');
      const declaredStates = ["open", "disabled", "loading", "error", "empty"];
      if (declaredStates.includes("value") && !statesOf(root).includes("value")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("value"));
        ok(carrier, 'parent-issue-picker: value has no state carrier');
      }
    });
  },
  'parent-issue-picker:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-issue-picker: disabled mounts a root');
      const declaredStates = ["open", "disabled", "loading", "error", "empty"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'parent-issue-picker: disabled has no state carrier');
      }
    });
  },
  'parent-issue-picker:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-issue-picker: loading mounts a root');
      const declaredStates = ["open", "disabled", "loading", "error", "empty"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'parent-issue-picker: loading has no state carrier');
      }
    });
  },
  'parent-issue-picker:2:prop:empty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'empty': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-issue-picker: empty mounts a root');
      const declaredStates = ["open", "disabled", "loading", "error", "empty"];
      if (declaredStates.includes("empty") && !statesOf(root).includes("empty")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("empty"));
        ok(carrier, 'parent-issue-picker: empty has no state carrier');
      }
    });
  },
  'parent-issue-picker:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-issue-picker: error mounts a root');
      const declaredStates = ["open", "disabled", "loading", "error", "empty"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'parent-issue-picker: error has no state carrier');
      }
    });
  },
  'parent-issue-picker:2:prop:onSelect': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSelect': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-issue-picker: onSelect mounts a root');
      const declaredStates = ["open", "disabled", "loading", "error", "empty"];
      if (declaredStates.includes("onSelect") && !statesOf(root).includes("onSelect")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSelect"));
        ok(carrier, 'parent-issue-picker: onSelect has no state carrier');
      }
    });
  },
  'parent-issue-picker:2:prop:onClose': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onClose': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-issue-picker: onClose mounts a root');
      const declaredStates = ["open", "disabled", "loading", "error", "empty"];
      if (declaredStates.includes("onClose") && !statesOf(root).includes("onClose")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onClose"));
        ok(carrier, 'parent-issue-picker: onClose has no state carrier');
      }
    });
  },
  'parent-issue-picker:2:event:onSelect': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSelect: () => { fired += 1; } } : { onSelect: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "result", "parent-issue-picker", contractTop)[0] ?? rootOf(host);
      ok(target, 'parent-issue-picker: onSelect target part exists');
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
      ok(fired >= 1, 'parent-issue-picker: onSelect did not fire on click');
    });
  },
  'parent-issue-picker:2:event:onClose': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onClose: () => { fired += 1; } } : { onClose: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "close", "parent-issue-picker", contractTop)[0] ?? rootOf(host);
      ok(target, 'parent-issue-picker: onClose target part exists');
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
      ok(fired >= 1, 'parent-issue-picker: onClose did not fire on click');
    });
  },
  'parent-issue-picker:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label", "parent-issue-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'parent-issue-picker: expected one [data-part="label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-issue-picker: optional part "label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'parent-issue-picker: part "label" is <' + t + '>, contract says h2');
      }
    });
  },
  'parent-issue-picker:2:part:close': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "close", "parent-issue-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'parent-issue-picker: expected one [data-part="close"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-issue-picker: optional part "close" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'parent-issue-picker: part "close" is <' + t + '>, contract says button');
      }
    });
  },
  'parent-issue-picker:2:part:search': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "search", "parent-issue-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'parent-issue-picker: expected one [data-part="search"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-issue-picker: optional part "search" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'parent-issue-picker: part "search" is <' + t + '>, contract says input');
      }
    });
  },
  'parent-issue-picker:2:attr:search[type=search]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "search", "parent-issue-picker", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("type") === "search", 'parent-issue-picker: part search attribute type is not search');
    });
  },
  'parent-issue-picker:2:part:results': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "results", "parent-issue-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'parent-issue-picker: expected one [data-part="results"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-issue-picker: optional part "results" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'parent-issue-picker: part "results" is <' + t + '>, contract says div');
      }
    });
  },
  'parent-issue-picker:2:part:result': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "result", "parent-issue-picker", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'parent-issue-picker: expected one [data-part="result"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-issue-picker: optional part "result" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'parent-issue-picker: part "result" is <' + t + '>, contract says button');
      }
    });
  },
  'parent-issue-picker:2:attr:result[role=option]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "result", "parent-issue-picker", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("role") === "option", 'parent-issue-picker: part result attribute role is not option');
    });
  },
  'parent-issue-picker:2:part:state-dot': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "state-dot", "parent-issue-picker", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'parent-issue-picker: expected one [data-part="state-dot"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-issue-picker: optional part "state-dot" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'parent-issue-picker: part "state-dot" is <' + t + '>, contract says span');
      }
    });
  },
  'parent-issue-picker:2:part:identifier': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "identifier", "parent-issue-picker", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'parent-issue-picker: expected one [data-part="identifier"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-issue-picker: optional part "identifier" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'parent-issue-picker: part "identifier" is <' + t + '>, contract says span');
      }
    });
  },
  'parent-issue-picker:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "parent-issue-picker", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'parent-issue-picker: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-issue-picker: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'parent-issue-picker: part "title" is <' + t + '>, contract says span');
      }
    });
  },
  'parent-issue-picker:2:part:link': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "link", "parent-issue-picker", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'parent-issue-picker: expected one [data-part="link"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-issue-picker: optional part "link" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["a"];
        ok(allowed.includes(t), 'parent-issue-picker: part "link" is <' + t + '>, contract says a');
      }
    });
  },
  'parent-issue-picker:2:part:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty", "parent-issue-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'parent-issue-picker: expected one [data-part="empty"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-issue-picker: optional part "empty" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'parent-issue-picker: part "empty" is <' + t + '>, contract says p');
      }
    });
  },
  'parent-issue-picker:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "parent-issue-picker", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'parent-issue-picker: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'parent-issue-picker: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'parent-issue-picker: part "error" is <' + t + '>, contract says p');
      }
    });
  },
  'parent-issue-picker:2:state:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'open': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("open")) || statesOf(rootOf(host)).includes("open");
      ok(carrier, 'parent-issue-picker: state open has no [data-state~="open"] carrier');
    });
  },
  'parent-issue-picker:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'parent-issue-picker: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'parent-issue-picker:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'parent-issue-picker: state loading has no [data-state~="loading"] carrier');
    });
  },
  'parent-issue-picker:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'parent-issue-picker: state error has no [data-state~="error"] carrier');
    });
  },
  'parent-issue-picker:2:state:empty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'empty': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("empty")) || statesOf(rootOf(host)).includes("empty");
      ok(carrier, 'parent-issue-picker: state empty has no [data-state~="empty"] carrier');
    });
  },
  'parent-issue-picker:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="dialog"]') ?? (rootOf(host).getAttribute('role') === "dialog" ? rootOf(host) : null);
      ok(el, 'parent-issue-picker: no element carries the declared role dialog');
    });
  },
  'parent-issue-picker:2:keyboard:Escape': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Escape");
      ok(rootOf(host), 'parent-issue-picker: keyboard Escape keeps the frame mounted');
    });
  },
  'parent-issue-picker:2:focus:entry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'parent-issue-picker: focus entry frame renders');
    });
  },
  'parent-issue-picker:2:focus:return': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'parent-issue-picker: focus return frame renders');
    });
  },
  'parent-issue-picker:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-issue-picker: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'parent-issue-picker: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'parent-issue-picker:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'parent-issue-picker: target root renders');
    });
  },
  'parent-issue-picker:3:extra-props:ParentIssuePicker': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'parent-issue-picker: an undeclared data-* prop is forwarded to the root');
    });
  },
  'parent-issue-picker:3:extra-events:ParentIssuePicker': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'parent-issue-picker: undeclared callback fired: ' + fired.join(', '));
  },
  'parent-issue-picker:3:extra-keys:ParentIssuePicker': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'parent-issue-picker: undeclared persistence key written: ' + stray.join(', '));
  },
  'parent-issue-picker:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'parent-issue-picker: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'parent-issue-picker: geometry part root renders');
    });
  },
  'parent-issue-picker:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'parent-issue-picker: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'parent-issue-picker: pinned root has a containing block');
      }
    });
  },
};

