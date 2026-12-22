// Steps for custom-theme-editor: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'custom-theme-editor:2:prop:palette': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'palette': {"primary": "Sample", "background": "Sample", "darkBackground": "Sample"} }, (host) => {
      const root = rootOf(host);
      ok(root, 'custom-theme-editor: palette mounts a root');
      const declaredStates = ["disabled", "saving", "error"];
      if (declaredStates.includes("palette") && !statesOf(root).includes("palette")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("palette"));
        ok(carrier, 'custom-theme-editor: palette has no state carrier');
      }
    });
  },
  'custom-theme-editor:2:prop:importText': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'importText': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'custom-theme-editor: importText mounts a root');
      const declaredStates = ["disabled", "saving", "error"];
      if (declaredStates.includes("importText") && !statesOf(root).includes("importText")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("importText"));
        ok(carrier, 'custom-theme-editor: importText has no state carrier');
      }
    });
  },
  'custom-theme-editor:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'label': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'custom-theme-editor: label mounts a root');
      const declaredStates = ["disabled", "saving", "error"];
      if (declaredStates.includes("label") && !statesOf(root).includes("label")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("label"));
        ok(carrier, 'custom-theme-editor: label has no state carrier');
      }
    });
  },
  'custom-theme-editor:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'custom-theme-editor: disabled mounts a root');
      const declaredStates = ["disabled", "saving", "error"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'custom-theme-editor: disabled has no state carrier');
      }
    });
  },
  'custom-theme-editor:2:prop:saving': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'saving': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'custom-theme-editor: saving mounts a root');
      const declaredStates = ["disabled", "saving", "error"];
      if (declaredStates.includes("saving") && !statesOf(root).includes("saving")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("saving"));
        ok(carrier, 'custom-theme-editor: saving has no state carrier');
      }
    });
  },
  'custom-theme-editor:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'custom-theme-editor: error mounts a root');
      const declaredStates = ["disabled", "saving", "error"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'custom-theme-editor: error has no state carrier');
      }
    });
  },
  'custom-theme-editor:2:prop:onApply': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onApply': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'custom-theme-editor: onApply mounts a root');
      const declaredStates = ["disabled", "saving", "error"];
      if (declaredStates.includes("onApply") && !statesOf(root).includes("onApply")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onApply"));
        ok(carrier, 'custom-theme-editor: onApply has no state carrier');
      }
    });
  },
  'custom-theme-editor:2:prop:onExport': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onExport': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'custom-theme-editor: onExport mounts a root');
      const declaredStates = ["disabled", "saving", "error"];
      if (declaredStates.includes("onExport") && !statesOf(root).includes("onExport")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onExport"));
        ok(carrier, 'custom-theme-editor: onExport has no state carrier');
      }
    });
  },
  'custom-theme-editor:2:prop:onImport': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onImport': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'custom-theme-editor: onImport mounts a root');
      const declaredStates = ["disabled", "saving", "error"];
      if (declaredStates.includes("onImport") && !statesOf(root).includes("onImport")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onImport"));
        ok(carrier, 'custom-theme-editor: onImport has no state carrier');
      }
    });
  },
  'custom-theme-editor:2:event:onApply': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onApply: () => { fired += 1; } } : { onApply: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "apply", "custom-theme-editor", contractTop)[0] ?? rootOf(host);
      ok(target, 'custom-theme-editor: onApply target part exists');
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
      ok(fired >= 1, 'custom-theme-editor: onApply did not fire on click');
    });
  },
  'custom-theme-editor:2:event:onExport': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onExport: () => { fired += 1; } } : { onExport: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "export-button", "custom-theme-editor", contractTop)[0] ?? rootOf(host);
      ok(target, 'custom-theme-editor: onExport target part exists');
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
      ok(fired >= 1, 'custom-theme-editor: onExport did not fire on click');
    });
  },
  'custom-theme-editor:2:event:onImport': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onImport: () => { fired += 1; } } : { onImport: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "import-button", "custom-theme-editor", contractTop)[0] ?? rootOf(host);
      ok(target, 'custom-theme-editor: onImport target part exists');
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
      ok(fired >= 1, 'custom-theme-editor: onImport did not fire on click');
    });
  },
  'custom-theme-editor:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label", "custom-theme-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'custom-theme-editor: expected one [data-part="label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'custom-theme-editor: optional part "label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'custom-theme-editor: part "label" is <' + t + '>, contract says h2');
      }
    });
  },
  'custom-theme-editor:2:part:primary-label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "primary-label", "custom-theme-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'custom-theme-editor: expected one [data-part="primary-label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'custom-theme-editor: optional part "primary-label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["label"];
        ok(allowed.includes(t), 'custom-theme-editor: part "primary-label" is <' + t + '>, contract says label');
      }
    });
  },
  'custom-theme-editor:2:part:primary-input': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "primary-input", "custom-theme-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'custom-theme-editor: expected one [data-part="primary-input"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'custom-theme-editor: optional part "primary-input" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'custom-theme-editor: part "primary-input" is <' + t + '>, contract says input');
      }
    });
  },
  'custom-theme-editor:2:attr:primary-input[type=text]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "primary-input", "custom-theme-editor", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("type") === "text", 'custom-theme-editor: part primary-input attribute type is not text');
    });
  },
  'custom-theme-editor:2:part:background-label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "background-label", "custom-theme-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'custom-theme-editor: expected one [data-part="background-label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'custom-theme-editor: optional part "background-label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["label"];
        ok(allowed.includes(t), 'custom-theme-editor: part "background-label" is <' + t + '>, contract says label');
      }
    });
  },
  'custom-theme-editor:2:part:background-input': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "background-input", "custom-theme-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'custom-theme-editor: expected one [data-part="background-input"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'custom-theme-editor: optional part "background-input" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'custom-theme-editor: part "background-input" is <' + t + '>, contract says input');
      }
    });
  },
  'custom-theme-editor:2:attr:background-input[type=text]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "background-input", "custom-theme-editor", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("type") === "text", 'custom-theme-editor: part background-input attribute type is not text');
    });
  },
  'custom-theme-editor:2:part:dark-label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "dark-label", "custom-theme-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'custom-theme-editor: expected one [data-part="dark-label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'custom-theme-editor: optional part "dark-label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["label"];
        ok(allowed.includes(t), 'custom-theme-editor: part "dark-label" is <' + t + '>, contract says label');
      }
    });
  },
  'custom-theme-editor:2:part:dark-input': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "dark-input", "custom-theme-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'custom-theme-editor: expected one [data-part="dark-input"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'custom-theme-editor: optional part "dark-input" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'custom-theme-editor: part "dark-input" is <' + t + '>, contract says input');
      }
    });
  },
  'custom-theme-editor:2:attr:dark-input[type=text]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "dark-input", "custom-theme-editor", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("type") === "text", 'custom-theme-editor: part dark-input attribute type is not text');
    });
  },
  'custom-theme-editor:2:part:preview': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "preview", "custom-theme-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'custom-theme-editor: expected one [data-part="preview"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'custom-theme-editor: optional part "preview" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'custom-theme-editor: part "preview" is <' + t + '>, contract says div');
      }
    });
  },
  'custom-theme-editor:2:part:apply': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "apply", "custom-theme-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'custom-theme-editor: expected one [data-part="apply"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'custom-theme-editor: optional part "apply" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'custom-theme-editor: part "apply" is <' + t + '>, contract says button');
      }
    });
  },
  'custom-theme-editor:2:part:export-button': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "export-button", "custom-theme-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'custom-theme-editor: expected one [data-part="export-button"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'custom-theme-editor: optional part "export-button" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'custom-theme-editor: part "export-button" is <' + t + '>, contract says button');
      }
    });
  },
  'custom-theme-editor:2:part:import-input': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "import-input", "custom-theme-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'custom-theme-editor: expected one [data-part="import-input"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'custom-theme-editor: optional part "import-input" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["textarea"];
        ok(allowed.includes(t), 'custom-theme-editor: part "import-input" is <' + t + '>, contract says textarea');
      }
    });
  },
  'custom-theme-editor:2:part:import-button': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "import-button", "custom-theme-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'custom-theme-editor: expected one [data-part="import-button"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'custom-theme-editor: optional part "import-button" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'custom-theme-editor: part "import-button" is <' + t + '>, contract says button');
      }
    });
  },
  'custom-theme-editor:2:part:toast': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toast", "custom-theme-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'custom-theme-editor: expected one [data-part="toast"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'custom-theme-editor: optional part "toast" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'custom-theme-editor: part "toast" is <' + t + '>, contract says p');
      }
    });
  },
  'custom-theme-editor:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "custom-theme-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'custom-theme-editor: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'custom-theme-editor: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'custom-theme-editor: part "error" is <' + t + '>, contract says p');
      }
    });
  },
  'custom-theme-editor:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'custom-theme-editor: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'custom-theme-editor:2:state:saving': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'saving': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("saving")) || statesOf(rootOf(host)).includes("saving");
      ok(carrier, 'custom-theme-editor: state saving has no [data-state~="saving"] carrier');
    });
  },
  'custom-theme-editor:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'custom-theme-editor: state error has no [data-state~="error"] carrier');
    });
  },
  'custom-theme-editor:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="group"]') ?? (rootOf(host).getAttribute('role') === "group" ? rootOf(host) : null);
      ok(el, 'custom-theme-editor: no element carries the declared role group');
    });
  },
  'custom-theme-editor:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'custom-theme-editor: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'custom-theme-editor: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'custom-theme-editor:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'custom-theme-editor: target root renders');
    });
  },
  'custom-theme-editor:3:extra-props:CustomThemeEditor': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'custom-theme-editor: an undeclared data-* prop is forwarded to the root');
    });
  },
  'custom-theme-editor:3:extra-events:CustomThemeEditor': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'custom-theme-editor: undeclared callback fired: ' + fired.join(', '));
  },
  'custom-theme-editor:3:extra-keys:CustomThemeEditor': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'custom-theme-editor: undeclared persistence key written: ' + stray.join(', '));
  },
  'custom-theme-editor:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'custom-theme-editor: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'custom-theme-editor: geometry part root renders');
    });
  },
  'custom-theme-editor:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'custom-theme-editor: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'custom-theme-editor: pinned root has a containing block');
      }
    });
  },
};

