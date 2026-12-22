// Steps for preferences-panel: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'preferences-panel:2:prop:timezone': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'timezone': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'preferences-panel: timezone mounts a root');
      const declaredStates = ["loading", "saving", "error"];
      if (declaredStates.includes("timezone") && !statesOf(root).includes("timezone")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("timezone"));
        ok(carrier, 'preferences-panel: timezone has no state carrier');
      }
    });
  },
  'preferences-panel:2:prop:locale': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'locale': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'preferences-panel: locale mounts a root');
      const declaredStates = ["loading", "saving", "error"];
      if (declaredStates.includes("locale") && !statesOf(root).includes("locale")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("locale"));
        ok(carrier, 'preferences-panel: locale has no state carrier');
      }
    });
  },
  'preferences-panel:2:prop:startOfWeek': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'startOfWeek': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'preferences-panel: startOfWeek mounts a root');
      const declaredStates = ["loading", "saving", "error"];
      if (declaredStates.includes("startOfWeek") && !statesOf(root).includes("startOfWeek")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("startOfWeek"));
        ok(carrier, 'preferences-panel: startOfWeek has no state carrier');
      }
    });
  },
  'preferences-panel:2:prop:timezones': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'timezones': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'preferences-panel: timezones mounts a root');
      const declaredStates = ["loading", "saving", "error"];
      if (declaredStates.includes("timezones") && !statesOf(root).includes("timezones")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("timezones"));
        ok(carrier, 'preferences-panel: timezones has no state carrier');
      }
    });
  },
  'preferences-panel:2:prop:locales': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'locales': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'preferences-panel: locales mounts a root');
      const declaredStates = ["loading", "saving", "error"];
      if (declaredStates.includes("locales") && !statesOf(root).includes("locales")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("locales"));
        ok(carrier, 'preferences-panel: locales has no state carrier');
      }
    });
  },
  'preferences-panel:2:prop:scope': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'scope': "workspace" }, (host) => {
      const root = rootOf(host);
      ok(root, 'preferences-panel: scope mounts a root');
      const declaredStates = ["loading", "saving", "error"];
      if (declaredStates.includes("scope") && !statesOf(root).includes("scope")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("scope"));
        ok(carrier, 'preferences-panel: scope has no state carrier');
      }
    });
  },
  'preferences-panel:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'preferences-panel: loading mounts a root');
      const declaredStates = ["loading", "saving", "error"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'preferences-panel: loading has no state carrier');
      }
    });
  },
  'preferences-panel:2:prop:saving': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'saving': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'preferences-panel: saving mounts a root');
      const declaredStates = ["loading", "saving", "error"];
      if (declaredStates.includes("saving") && !statesOf(root).includes("saving")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("saving"));
        ok(carrier, 'preferences-panel: saving has no state carrier');
      }
    });
  },
  'preferences-panel:2:prop:saved': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'saved': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'preferences-panel: saved mounts a root');
      const declaredStates = ["loading", "saving", "error"];
      if (declaredStates.includes("saved") && !statesOf(root).includes("saved")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("saved"));
        ok(carrier, 'preferences-panel: saved has no state carrier');
      }
    });
  },
  'preferences-panel:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'preferences-panel: error mounts a root');
      const declaredStates = ["loading", "saving", "error"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'preferences-panel: error has no state carrier');
      }
    });
  },
  'preferences-panel:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'label': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'preferences-panel: label mounts a root');
      const declaredStates = ["loading", "saving", "error"];
      if (declaredStates.includes("label") && !statesOf(root).includes("label")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("label"));
        ok(carrier, 'preferences-panel: label has no state carrier');
      }
    });
  },
  'preferences-panel:2:prop:onChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'preferences-panel: onChange mounts a root');
      const declaredStates = ["loading", "saving", "error"];
      if (declaredStates.includes("onChange") && !statesOf(root).includes("onChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onChange"));
        ok(carrier, 'preferences-panel: onChange has no state carrier');
      }
    });
  },
  'preferences-panel:2:prop:onSave': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSave': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'preferences-panel: onSave mounts a root');
      const declaredStates = ["loading", "saving", "error"];
      if (declaredStates.includes("onSave") && !statesOf(root).includes("onSave")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSave"));
        ok(carrier, 'preferences-panel: onSave has no state carrier');
      }
    });
  },
  'preferences-panel:2:prop:onRetry': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onRetry': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'preferences-panel: onRetry mounts a root');
      const declaredStates = ["loading", "saving", "error"];
      if (declaredStates.includes("onRetry") && !statesOf(root).includes("onRetry")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onRetry"));
        ok(carrier, 'preferences-panel: onRetry has no state carrier');
      }
    });
  },
  'preferences-panel:2:event:onChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onChange: () => { fired += 1; } } : { onChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "week-control", "preferences-panel", contractTop)[0] ?? rootOf(host);
      ok(target, 'preferences-panel: onChange target part exists');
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
      ok(fired >= 1, 'preferences-panel: onChange did not fire on change');
    });
  },
  'preferences-panel:2:event:onSave': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSave: () => { fired += 1; } } : { onSave: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "save", "preferences-panel", contractTop)[0] ?? rootOf(host);
      ok(target, 'preferences-panel: onSave target part exists');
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
      ok(fired >= 1, 'preferences-panel: onSave did not fire on click');
    });
  },
  'preferences-panel:2:event:onRetry': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRetry: () => { fired += 1; } } : { onRetry: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "retry", "preferences-panel", contractTop)[0] ?? rootOf(host);
      ok(target, 'preferences-panel: onRetry target part exists');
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
      ok(fired >= 1, 'preferences-panel: onRetry did not fire on click');
    });
  },
  'preferences-panel:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "preferences-panel", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'preferences-panel: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'preferences-panel: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'preferences-panel: part "title" is <' + t + '>, contract says h2');
      }
    });
  },
  'preferences-panel:2:part:timezone-label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "timezone-label", "preferences-panel", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'preferences-panel: expected one [data-part="timezone-label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'preferences-panel: optional part "timezone-label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["label"];
        ok(allowed.includes(t), 'preferences-panel: part "timezone-label" is <' + t + '>, contract says label');
      }
    });
  },
  'preferences-panel:2:part:timezone': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "timezone", "preferences-panel", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'preferences-panel: expected one [data-part="timezone"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'preferences-panel: optional part "timezone" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["select"];
        ok(allowed.includes(t), 'preferences-panel: part "timezone" is <' + t + '>, contract says select');
      }
    });
  },
  'preferences-panel:2:part:locale-label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "locale-label", "preferences-panel", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'preferences-panel: expected one [data-part="locale-label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'preferences-panel: optional part "locale-label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["label"];
        ok(allowed.includes(t), 'preferences-panel: part "locale-label" is <' + t + '>, contract says label');
      }
    });
  },
  'preferences-panel:2:part:locale': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "locale", "preferences-panel", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'preferences-panel: expected one [data-part="locale"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'preferences-panel: optional part "locale" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["select"];
        ok(allowed.includes(t), 'preferences-panel: part "locale" is <' + t + '>, contract says select');
      }
    });
  },
  'preferences-panel:2:part:week-label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "week-label", "preferences-panel", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'preferences-panel: expected one [data-part="week-label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'preferences-panel: optional part "week-label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["label"];
        ok(allowed.includes(t), 'preferences-panel: part "week-label" is <' + t + '>, contract says label');
      }
    });
  },
  'preferences-panel:2:part:week-control': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "week-control", "preferences-panel", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'preferences-panel: expected one [data-part="week-control"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'preferences-panel: optional part "week-control" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["select"];
        ok(allowed.includes(t), 'preferences-panel: part "week-control" is <' + t + '>, contract says select');
      }
    });
  },
  'preferences-panel:2:part:save': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "save", "preferences-panel", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'preferences-panel: expected one [data-part="save"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'preferences-panel: optional part "save" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'preferences-panel: part "save" is <' + t + '>, contract says button');
      }
    });
  },
  'preferences-panel:2:part:retry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "retry", "preferences-panel", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'preferences-panel: expected one [data-part="retry"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'preferences-panel: optional part "retry" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'preferences-panel: part "retry" is <' + t + '>, contract says button');
      }
    });
  },
  'preferences-panel:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "preferences-panel", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'preferences-panel: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'preferences-panel: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'preferences-panel: part "status" is <' + t + '>, contract says span');
      }
    });
  },
  'preferences-panel:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "preferences-panel", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'preferences-panel: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'preferences-panel: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'preferences-panel: part "error" is <' + t + '>, contract says p');
      }
    });
  },
  'preferences-panel:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'preferences-panel: state loading has no [data-state~="loading"] carrier');
    });
  },
  'preferences-panel:2:state:saving': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'saving': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("saving")) || statesOf(rootOf(host)).includes("saving");
      ok(carrier, 'preferences-panel: state saving has no [data-state~="saving"] carrier');
    });
  },
  'preferences-panel:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'preferences-panel: state error has no [data-state~="error"] carrier');
    });
  },
  'preferences-panel:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="group"]') ?? (rootOf(host).getAttribute('role') === "group" ? rootOf(host) : null);
      ok(el, 'preferences-panel: no element carries the declared role group');
    });
  },
  'preferences-panel:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'preferences-panel: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'preferences-panel: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'preferences-panel:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'preferences-panel: target root renders');
    });
  },
  'preferences-panel:3:extra-props:PreferencesPanel': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'preferences-panel: an undeclared data-* prop is forwarded to the root');
    });
  },
  'preferences-panel:3:extra-events:PreferencesPanel': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'preferences-panel: undeclared callback fired: ' + fired.join(', '));
  },
  'preferences-panel:3:extra-keys:PreferencesPanel': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'preferences-panel: undeclared persistence key written: ' + stray.join(', '));
  },
  'preferences-panel:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'preferences-panel: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'preferences-panel: geometry part root renders');
    });
  },
  'preferences-panel:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'preferences-panel: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'preferences-panel: pinned root has a containing block');
      }
    });
  },
};

