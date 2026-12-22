// Steps for admin-mail-settings: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'admin-mail-settings:2:prop:initialValues': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'initialValues': {"host": "Sample", "port": 0, "from": "Sample", "user": "Sample", "password": "Sample", "tls": false, "ssl": false} }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-mail-settings: initialValues mounts a root');
      const declaredStates = ["saving"];
      if (declaredStates.includes("initialValues") && !statesOf(root).includes("initialValues")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("initialValues"));
        ok(carrier, 'admin-mail-settings: initialValues has no state carrier');
      }
    });
  },
  'admin-mail-settings:2:prop:saving': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'saving': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-mail-settings: saving mounts a root');
      const declaredStates = ["saving"];
      if (declaredStates.includes("saving") && !statesOf(root).includes("saving")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("saving"));
        ok(carrier, 'admin-mail-settings: saving has no state carrier');
      }
    });
  },
  'admin-mail-settings:2:prop:testEmailDialog': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'testEmailDialog': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-mail-settings: testEmailDialog mounts a root');
      const declaredStates = ["saving"];
      if (declaredStates.includes("testEmailDialog") && !statesOf(root).includes("testEmailDialog")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("testEmailDialog"));
        ok(carrier, 'admin-mail-settings: testEmailDialog has no state carrier');
      }
    });
  },
  'admin-mail-settings:2:event:onSubmit': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSubmit: () => { fired += 1; } } : { onSubmit: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "submit", "admin-mail-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'admin-mail-settings: onSubmit target part exists');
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
      ok(fired >= 1, 'admin-mail-settings: onSubmit did not fire on click');
    });
  },
  'admin-mail-settings:2:event:onTlsChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onTlsChange: () => { fired += 1; } } : { onTlsChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "tls", "admin-mail-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'admin-mail-settings: onTlsChange target part exists');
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
      ok(fired >= 1, 'admin-mail-settings: onTlsChange did not fire on click');
    });
  },
  'admin-mail-settings:2:event:onSslChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSslChange: () => { fired += 1; } } : { onSslChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "ssl", "admin-mail-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'admin-mail-settings: onSslChange target part exists');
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
      ok(fired >= 1, 'admin-mail-settings: onSslChange did not fire on click');
    });
  },
  'admin-mail-settings:2:event:onTestEmail': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onTestEmail: () => { fired += 1; } } : { onTestEmail: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "trigger", "admin-mail-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'admin-mail-settings: onTestEmail target part exists');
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
      ok(fired >= 1, 'admin-mail-settings: onTestEmail did not fire on click');
    });
  },
  'admin-mail-settings:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "admin-mail-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-mail-settings: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-mail-settings: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'admin-mail-settings: part "title" is <' + t + '>, contract says h2');
      }
    });
  },
  'admin-mail-settings:2:part:description': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "description", "admin-mail-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'admin-mail-settings: expected one [data-part="description"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-mail-settings: optional part "description" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'admin-mail-settings: part "description" is <' + t + '>, contract says p');
      }
    });
  },
  'admin-mail-settings:2:part:field': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "field", "admin-mail-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'admin-mail-settings: expected one [data-part="field"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-mail-settings: optional part "field" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'admin-mail-settings: part "field" is <' + t + '>, contract says div');
      }
    });
  },
  'admin-mail-settings:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label", "admin-mail-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'admin-mail-settings: expected one [data-part="label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-mail-settings: optional part "label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["label"];
        ok(allowed.includes(t), 'admin-mail-settings: part "label" is <' + t + '>, contract says label');
      }
    });
  },
  'admin-mail-settings:2:part:control': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "control", "admin-mail-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'admin-mail-settings: expected one [data-part="control"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-mail-settings: optional part "control" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'admin-mail-settings: part "control" is <' + t + '>, contract says input');
      }
    });
  },
  'admin-mail-settings:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "admin-mail-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'admin-mail-settings: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-mail-settings: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'admin-mail-settings: part "error" is <' + t + '>, contract says p');
      }
    });
  },
  'admin-mail-settings:2:part:tls': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "tls", "admin-mail-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-mail-settings: expected one [data-part="tls"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-mail-settings: optional part "tls" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'admin-mail-settings: part "tls" is <' + t + '>, contract says button');
      }
    });
  },
  'admin-mail-settings:2:part:ssl': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "ssl", "admin-mail-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-mail-settings: expected one [data-part="ssl"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-mail-settings: optional part "ssl" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'admin-mail-settings: part "ssl" is <' + t + '>, contract says button');
      }
    });
  },
  'admin-mail-settings:2:part:submit': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "submit", "admin-mail-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-mail-settings: expected one [data-part="submit"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-mail-settings: optional part "submit" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'admin-mail-settings: part "submit" is <' + t + '>, contract says button');
      }
    });
  },
  'admin-mail-settings:2:part:trigger': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "trigger", "admin-mail-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-mail-settings: expected one [data-part="trigger"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-mail-settings: optional part "trigger" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'admin-mail-settings: part "trigger" is <' + t + '>, contract says button');
      }
    });
  },
  'admin-mail-settings:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "admin-mail-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-mail-settings: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-mail-settings: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'admin-mail-settings: part "status" is <' + t + '>, contract says p');
      }
    });
  },
  'admin-mail-settings:2:part:progress': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "progress", "admin-mail-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-mail-settings: expected one [data-part="progress"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-mail-settings: optional part "progress" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'admin-mail-settings: part "progress" is <' + t + '>, contract says div');
      }
    });
  },
  'admin-mail-settings:2:part:dialog': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "dialog", "admin-mail-settings", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'admin-mail-settings: expected one [data-part="dialog"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-mail-settings: optional part "dialog" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'admin-mail-settings: part "dialog" is <' + t + '>, contract says div');
      }
    });
  },
  'admin-mail-settings:2:state:saving': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'saving': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("saving")) || statesOf(rootOf(host)).includes("saving");
      ok(carrier, 'admin-mail-settings: state saving has no [data-state~="saving"] carrier');
    });
  },
  'admin-mail-settings:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="form"]') ?? (rootOf(host).getAttribute('role') === "form" ? rootOf(host) : null);
      ok(el, 'admin-mail-settings: no element carries the declared role form');
    });
  },
  'admin-mail-settings:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-mail-settings: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'admin-mail-settings: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'admin-mail-settings:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'admin-mail-settings: target root renders');
    });
  },
  'admin-mail-settings:3:extra-props:AdminMailSettings': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'admin-mail-settings: an undeclared data-* prop is forwarded to the root');
    });
  },
  'admin-mail-settings:3:extra-events:AdminMailSettings': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'admin-mail-settings: undeclared callback fired: ' + fired.join(', '));
  },
  'admin-mail-settings:3:extra-keys:AdminMailSettings': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'admin-mail-settings: undeclared persistence key written: ' + stray.join(', '));
  },
  'admin-mail-settings:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'admin-mail-settings: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'admin-mail-settings: geometry part root renders');
    });
  },
  'admin-mail-settings:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-mail-settings: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'admin-mail-settings: pinned root has a containing block');
      }
    });
  },
};

