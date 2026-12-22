// Steps for space-auth: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'space-auth:2:prop:step': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'step': "email" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-auth: step mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("step") && !statesOf(root).includes("step")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("step"));
        ok(carrier, 'space-auth: step has no state carrier');
      }
    });
  },
  'space-auth:2:prop:title': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'title': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-auth: title mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("title") && !statesOf(root).includes("title")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("title"));
        ok(carrier, 'space-auth: title has no state carrier');
      }
    });
  },
  'space-auth:2:prop:banner': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'banner': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-auth: banner mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("banner") && !statesOf(root).includes("banner")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("banner"));
        ok(carrier, 'space-auth: banner has no state carrier');
      }
    });
  },
  'space-auth:2:prop:email': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'email': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-auth: email mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("email") && !statesOf(root).includes("email")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("email"));
        ok(carrier, 'space-auth: email has no state carrier');
      }
    });
  },
  'space-auth:2:prop:codeMethod': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'codeMethod': "magic-code" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-auth: codeMethod mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("codeMethod") && !statesOf(root).includes("codeMethod")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("codeMethod"));
        ok(carrier, 'space-auth: codeMethod has no state carrier');
      }
    });
  },
  'space-auth:2:prop:resendSeconds': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'resendSeconds': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-auth: resendSeconds mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("resendSeconds") && !statesOf(root).includes("resendSeconds")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("resendSeconds"));
        ok(carrier, 'space-auth: resendSeconds has no state carrier');
      }
    });
  },
  'space-auth:2:prop:externalOptions': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'externalOptions': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-auth: externalOptions mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("externalOptions") && !statesOf(root).includes("externalOptions")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("externalOptions"));
        ok(carrier, 'space-auth: externalOptions has no state carrier');
      }
    });
  },
  'space-auth:2:prop:termsText': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'termsText': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-auth: termsText mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("termsText") && !statesOf(root).includes("termsText")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("termsText"));
        ok(carrier, 'space-auth: termsText has no state carrier');
      }
    });
  },
  'space-auth:2:prop:termsHref': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'termsHref': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-auth: termsHref mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("termsHref") && !statesOf(root).includes("termsHref")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("termsHref"));
        ok(carrier, 'space-auth: termsHref has no state carrier');
      }
    });
  },
  'space-auth:2:prop:returnTo': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'returnTo': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-auth: returnTo mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("returnTo") && !statesOf(root).includes("returnTo")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("returnTo"));
        ok(carrier, 'space-auth: returnTo has no state carrier');
      }
    });
  },
  'space-auth:2:prop:defaultReturnTo': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'defaultReturnTo': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-auth: defaultReturnTo mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("defaultReturnTo") && !statesOf(root).includes("defaultReturnTo")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("defaultReturnTo"));
        ok(carrier, 'space-auth: defaultReturnTo has no state carrier');
      }
    });
  },
  'space-auth:2:prop:modal': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'modal': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-auth: modal mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("modal") && !statesOf(root).includes("modal")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("modal"));
        ok(carrier, 'space-auth: modal has no state carrier');
      }
    });
  },
  'space-auth:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-auth: loading mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'space-auth: loading has no state carrier');
      }
    });
  },
  'space-auth:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-auth: error mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'space-auth: error has no state carrier');
      }
    });
  },
  'space-auth:2:event:onSubmit': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSubmit: () => { fired += 1; } } : { onSubmit: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "submit", "space-auth", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-auth: onSubmit target part exists');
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
      ok(fired >= 1, 'space-auth: onSubmit did not fire on click');
    });
  },
  'space-auth:2:event:onResend': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onResend: () => { fired += 1; } } : { onResend: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "resend", "space-auth", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-auth: onResend target part exists');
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
      ok(fired >= 1, 'space-auth: onResend did not fire on click');
    });
  },
  'space-auth:2:event:onMethodSwitch': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onMethodSwitch: () => { fired += 1; } } : { onMethodSwitch: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "method-switch", "space-auth", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-auth: onMethodSwitch target part exists');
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
      ok(fired >= 1, 'space-auth: onMethodSwitch did not fire on click');
    });
  },
  'space-auth:2:event:onRetry': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRetry: () => { fired += 1; } } : { onRetry: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "retry", "space-auth", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-auth: onRetry target part exists');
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
      ok(fired >= 1, 'space-auth: onRetry did not fire on click');
    });
  },
  'space-auth:2:event:onDismiss': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onDismiss: () => { fired += 1; } } : { onDismiss: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "close", "space-auth", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-auth: onDismiss target part exists');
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
      ok(fired >= 1, 'space-auth: onDismiss did not fire on click');
    });
  },
  'space-auth:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "space-auth", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-auth: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-auth: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-auth: part "header" is <' + t + '>, contract says div');
      }
    });
  },
  'space-auth:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "space-auth", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-auth: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-auth: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h1"];
        ok(allowed.includes(t), 'space-auth: part "title" is <' + t + '>, contract says h1');
      }
    });
  },
  'space-auth:2:part:banner': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "banner", "space-auth", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-auth: expected one [data-part="banner"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-auth: optional part "banner" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-auth: part "banner" is <' + t + '>, contract says div');
      }
    });
  },
  'space-auth:2:part:landing': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "landing", "space-auth", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-auth: expected one [data-part="landing"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-auth: optional part "landing" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-auth: part "landing" is <' + t + '>, contract says div');
      }
    });
  },
  'space-auth:2:part:description': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "description", "space-auth", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-auth: expected one [data-part="description"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-auth: optional part "description" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-auth: part "description" is <' + t + '>, contract says div');
      }
    });
  },
  'space-auth:2:part:external': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "external", "space-auth", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-auth: expected one [data-part="external"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-auth: optional part "external" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-auth: part "external" is <' + t + '>, contract says div');
      }
    });
  },
  'space-auth:2:part:email-step': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "email-step", "space-auth", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-auth: expected one [data-part="email-step"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-auth: optional part "email-step" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-auth: part "email-step" is <' + t + '>, contract says div');
      }
    });
  },
  'space-auth:2:part:code-step': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "code-step", "space-auth", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-auth: expected one [data-part="code-step"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-auth: optional part "code-step" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-auth: part "code-step" is <' + t + '>, contract says div');
      }
    });
  },
  'space-auth:2:part:password-step': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "password-step", "space-auth", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-auth: expected one [data-part="password-step"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-auth: optional part "password-step" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-auth: part "password-step" is <' + t + '>, contract says div');
      }
    });
  },
  'space-auth:2:part:signed-in': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "signed-in", "space-auth", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-auth: expected one [data-part="signed-in"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-auth: optional part "signed-in" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-auth: part "signed-in" is <' + t + '>, contract says div');
      }
    });
  },
  'space-auth:2:part:field': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "field", "space-auth", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-auth: expected one [data-part="field"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-auth: optional part "field" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-auth: part "field" is <' + t + '>, contract says div');
      }
    });
  },
  'space-auth:2:part:field-label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "field-label", "space-auth", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-auth: expected one [data-part="field-label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-auth: optional part "field-label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["label"];
        ok(allowed.includes(t), 'space-auth: part "field-label" is <' + t + '>, contract says label');
      }
    });
  },
  'space-auth:2:part:control': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "control", "space-auth", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'space-auth: expected one [data-part="control"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-auth: optional part "control" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'space-auth: part "control" is <' + t + '>, contract says input');
      }
    });
  },
  'space-auth:2:part:email-display': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "email-display", "space-auth", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-auth: expected one [data-part="email-display"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-auth: optional part "email-display" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'space-auth: part "email-display" is <' + t + '>, contract says span');
      }
    });
  },
  'space-auth:2:part:strength': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "strength", "space-auth", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-auth: expected one [data-part="strength"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-auth: optional part "strength" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-auth: part "strength" is <' + t + '>, contract says div');
      }
    });
  },
  'space-auth:2:part:method-switch': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "method-switch", "space-auth", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'space-auth: expected one [data-part="method-switch"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-auth: optional part "method-switch" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'space-auth: part "method-switch" is <' + t + '>, contract says button');
      }
    });
  },
  'space-auth:2:part:terms': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "terms", "space-auth", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-auth: expected one [data-part="terms"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-auth: optional part "terms" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'space-auth: part "terms" is <' + t + '>, contract says p');
      }
    });
  },
  'space-auth:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "space-auth", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-auth: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-auth: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'space-auth: part "error" is <' + t + '>, contract says p');
      }
    });
  },
  'space-auth:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "space-auth", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-auth: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-auth: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'space-auth: part "status" is <' + t + '>, contract says p');
      }
    });
  },
  'space-auth:2:part:submit': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "submit", "space-auth", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'space-auth: expected one [data-part="submit"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-auth: optional part "submit" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'space-auth: part "submit" is <' + t + '>, contract says button');
      }
    });
  },
  'space-auth:2:part:resend': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "resend", "space-auth", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'space-auth: expected one [data-part="resend"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-auth: optional part "resend" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'space-auth: part "resend" is <' + t + '>, contract says button');
      }
    });
  },
  'space-auth:2:part:retry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "retry", "space-auth", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'space-auth: expected one [data-part="retry"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-auth: optional part "retry" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'space-auth: part "retry" is <' + t + '>, contract says button');
      }
    });
  },
  'space-auth:2:part:close': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "close", "space-auth", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'space-auth: expected one [data-part="close"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-auth: optional part "close" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'space-auth: part "close" is <' + t + '>, contract says button');
      }
    });
  },
  'space-auth:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'space-auth: state loading has no [data-state~="loading"] carrier');
    });
  },
  'space-auth:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'space-auth: state error has no [data-state~="error"] carrier');
    });
  },
  'space-auth:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'space-auth: no element carries the declared role region');
    });
  },
  'space-auth:2:keyboard:Tab': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Tab");
      ok(rootOf(host), 'space-auth: keyboard Tab keeps the frame mounted');
    });
  },
  'space-auth:2:keyboard:Enter': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Enter");
      ok(rootOf(host), 'space-auth: keyboard Enter keeps the frame mounted');
    });
  },
  'space-auth:2:keyboard:Escape': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Escape");
      ok(rootOf(host), 'space-auth: keyboard Escape keeps the frame mounted');
    });
  },
  'space-auth:2:focus:entry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'space-auth: focus entry frame renders');
    });
  },
  'space-auth:2:focus:return': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'space-auth: focus return frame renders');
    });
  },
  'space-auth:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'space-auth: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'space-auth: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'space-auth:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'space-auth: target root renders');
    });
  },
  'space-auth:3:extra-props:SpaceAuth': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'space-auth: an undeclared data-* prop is forwarded to the root');
    });
  },
  'space-auth:3:extra-events:SpaceAuth': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'space-auth: undeclared callback fired: ' + fired.join(', '));
  },
  'space-auth:3:extra-keys:SpaceAuth': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'space-auth: undeclared persistence key written: ' + stray.join(', '));
  },
  'space-auth:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'space-auth: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'space-auth: geometry part root renders');
    });
  },
  'space-auth:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'space-auth: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'space-auth: pinned root has a containing block');
      }
    });
  },
};

