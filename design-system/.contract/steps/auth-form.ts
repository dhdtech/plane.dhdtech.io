// Steps for auth-form: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'auth-form:2:prop:mode': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'mode': "sign-up" }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-form: mode mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("mode") && !statesOf(root).includes("mode")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("mode"));
        ok(carrier, 'auth-form: mode has no state carrier');
      }
    });
  },
  'auth-form:2:prop:email': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'email': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-form: email mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("email") && !statesOf(root).includes("email")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("email"));
        ok(carrier, 'auth-form: email has no state carrier');
      }
    });
  },
  'auth-form:2:prop:password': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'password': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-form: password mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("password") && !statesOf(root).includes("password")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("password"));
        ok(carrier, 'auth-form: password has no state carrier');
      }
    });
  },
  'auth-form:2:prop:confirmPassword': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'confirmPassword': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-form: confirmPassword mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("confirmPassword") && !statesOf(root).includes("confirmPassword")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("confirmPassword"));
        ok(carrier, 'auth-form: confirmPassword has no state carrier');
      }
    });
  },
  'auth-form:2:prop:code': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'code': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-form: code mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("code") && !statesOf(root).includes("code")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("code"));
        ok(carrier, 'auth-form: code has no state carrier');
      }
    });
  },
  'auth-form:2:prop:resendSeconds': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'resendSeconds': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-form: resendSeconds mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("resendSeconds") && !statesOf(root).includes("resendSeconds")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("resendSeconds"));
        ok(carrier, 'auth-form: resendSeconds has no state carrier');
      }
    });
  },
  'auth-form:2:prop:title': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'title': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-form: title mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("title") && !statesOf(root).includes("title")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("title"));
        ok(carrier, 'auth-form: title has no state carrier');
      }
    });
  },
  'auth-form:2:prop:description': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'description': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-form: description mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("description") && !statesOf(root).includes("description")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("description"));
        ok(carrier, 'auth-form: description has no state carrier');
      }
    });
  },
  'auth-form:2:prop:helper': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'helper': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-form: helper mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("helper") && !statesOf(root).includes("helper")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("helper"));
        ok(carrier, 'auth-form: helper has no state carrier');
      }
    });
  },
  'auth-form:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-form: error mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'auth-form: error has no state carrier');
      }
    });
  },
  'auth-form:2:prop:success': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'success': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-form: success mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("success") && !statesOf(root).includes("success")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("success"));
        ok(carrier, 'auth-form: success has no state carrier');
      }
    });
  },
  'auth-form:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-form: disabled mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'auth-form: disabled has no state carrier');
      }
    });
  },
  'auth-form:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-form: loading mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'auth-form: loading has no state carrier');
      }
    });
  },
  'auth-form:2:prop:social': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'social': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-form: social mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("social") && !statesOf(root).includes("social")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("social"));
        ok(carrier, 'auth-form: social has no state carrier');
      }
    });
  },
  'auth-form:2:prop:onSubmit': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSubmit': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-form: onSubmit mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("onSubmit") && !statesOf(root).includes("onSubmit")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSubmit"));
        ok(carrier, 'auth-form: onSubmit has no state carrier');
      }
    });
  },
  'auth-form:2:prop:onModeChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onModeChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-form: onModeChange mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("onModeChange") && !statesOf(root).includes("onModeChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onModeChange"));
        ok(carrier, 'auth-form: onModeChange has no state carrier');
      }
    });
  },
  'auth-form:2:prop:onResend': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onResend': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-form: onResend mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("onResend") && !statesOf(root).includes("onResend")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onResend"));
        ok(carrier, 'auth-form: onResend has no state carrier');
      }
    });
  },
  'auth-form:2:prop:onForgotPassword': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onForgotPassword': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-form: onForgotPassword mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("onForgotPassword") && !statesOf(root).includes("onForgotPassword")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onForgotPassword"));
        ok(carrier, 'auth-form: onForgotPassword has no state carrier');
      }
    });
  },
  'auth-form:2:prop:onEmailChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onEmailChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-form: onEmailChange mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("onEmailChange") && !statesOf(root).includes("onEmailChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onEmailChange"));
        ok(carrier, 'auth-form: onEmailChange has no state carrier');
      }
    });
  },
  'auth-form:2:prop:onPasswordChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onPasswordChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-form: onPasswordChange mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("onPasswordChange") && !statesOf(root).includes("onPasswordChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onPasswordChange"));
        ok(carrier, 'auth-form: onPasswordChange has no state carrier');
      }
    });
  },
  'auth-form:2:prop:onConfirmPasswordChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onConfirmPasswordChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-form: onConfirmPasswordChange mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("onConfirmPasswordChange") && !statesOf(root).includes("onConfirmPasswordChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onConfirmPasswordChange"));
        ok(carrier, 'auth-form: onConfirmPasswordChange has no state carrier');
      }
    });
  },
  'auth-form:2:prop:onCodeChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onCodeChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-form: onCodeChange mounts a root');
      const declaredStates = ["disabled", "loading", "error"];
      if (declaredStates.includes("onCodeChange") && !statesOf(root).includes("onCodeChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onCodeChange"));
        ok(carrier, 'auth-form: onCodeChange has no state carrier');
      }
    });
  },
  'auth-form:2:event:onSubmit': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSubmit: () => { fired += 1; } } : { onSubmit: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "submit", "auth-form", contractTop)[0] ?? rootOf(host);
      ok(target, 'auth-form: onSubmit target part exists');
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
      ok(fired >= 1, 'auth-form: onSubmit did not fire on click');
    });
  },
  'auth-form:2:event:onModeChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onModeChange: () => { fired += 1; } } : { onModeChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "mode-switch", "auth-form", contractTop)[0] ?? rootOf(host);
      ok(target, 'auth-form: onModeChange target part exists');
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
      ok(fired >= 1, 'auth-form: onModeChange did not fire on click');
    });
  },
  'auth-form:2:event:onResend': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onResend: () => { fired += 1; } } : { onResend: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "resend", "auth-form", contractTop)[0] ?? rootOf(host);
      ok(target, 'auth-form: onResend target part exists');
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
      ok(fired >= 1, 'auth-form: onResend did not fire on click');
    });
  },
  'auth-form:2:event:onForgotPassword': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onForgotPassword: () => { fired += 1; } } : { onForgotPassword: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "forgot", "auth-form", contractTop)[0] ?? rootOf(host);
      ok(target, 'auth-form: onForgotPassword target part exists');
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
      ok(fired >= 1, 'auth-form: onForgotPassword did not fire on click');
    });
  },
  'auth-form:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "auth-form", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-form: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-form: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'auth-form: part "title" is <' + t + '>, contract says h2');
      }
    });
  },
  'auth-form:2:part:description': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "description", "auth-form", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-form: expected one [data-part="description"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-form: optional part "description" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'auth-form: part "description" is <' + t + '>, contract says p');
      }
    });
  },
  'auth-form:2:part:email-label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "email-label", "auth-form", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'auth-form: expected one [data-part="email-label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-form: optional part "email-label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["label"];
        ok(allowed.includes(t), 'auth-form: part "email-label" is <' + t + '>, contract says label');
      }
    });
  },
  'auth-form:2:part:email': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "email", "auth-form", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-form: expected one [data-part="email"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-form: optional part "email" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'auth-form: part "email" is <' + t + '>, contract says input');
      }
    });
  },
  'auth-form:2:attr:email[type=email]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "email", "auth-form", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("type") === "email", 'auth-form: part email attribute type is not email');
    });
  },
  'auth-form:2:part:password-label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "password-label", "auth-form", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'auth-form: expected one [data-part="password-label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-form: optional part "password-label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["label"];
        ok(allowed.includes(t), 'auth-form: part "password-label" is <' + t + '>, contract says label');
      }
    });
  },
  'auth-form:2:part:password': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "password", "auth-form", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-form: expected one [data-part="password"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-form: optional part "password" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'auth-form: part "password" is <' + t + '>, contract says input');
      }
    });
  },
  'auth-form:2:attr:password[type=password]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "password", "auth-form", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("type") === "password", 'auth-form: part password attribute type is not password');
    });
  },
  'auth-form:2:part:confirm-label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "confirm-label", "auth-form", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'auth-form: expected one [data-part="confirm-label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-form: optional part "confirm-label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["label"];
        ok(allowed.includes(t), 'auth-form: part "confirm-label" is <' + t + '>, contract says label');
      }
    });
  },
  'auth-form:2:part:confirm-control': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "confirm-control", "auth-form", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-form: expected one [data-part="confirm-control"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-form: optional part "confirm-control" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'auth-form: part "confirm-control" is <' + t + '>, contract says input');
      }
    });
  },
  'auth-form:2:attr:confirm-control[type=password]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "confirm-control", "auth-form", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("type") === "password", 'auth-form: part confirm-control attribute type is not password');
    });
  },
  'auth-form:2:part:code-label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "code-label", "auth-form", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'auth-form: expected one [data-part="code-label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-form: optional part "code-label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["label"];
        ok(allowed.includes(t), 'auth-form: part "code-label" is <' + t + '>, contract says label');
      }
    });
  },
  'auth-form:2:part:code': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "code", "auth-form", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-form: expected one [data-part="code"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-form: optional part "code" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'auth-form: part "code" is <' + t + '>, contract says input');
      }
    });
  },
  'auth-form:2:attr:code[type=text]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "code", "auth-form", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("type") === "text", 'auth-form: part code attribute type is not text');
    });
  },
  'auth-form:2:attr:code[inputmode=numeric]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = ownParts(host, "code", "auth-form", contractTop)[0];
      if (!el) return;
      ok(el.getAttribute("inputmode") === "numeric", 'auth-form: part code attribute inputmode is not numeric');
    });
  },
  'auth-form:2:part:resend': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "resend", "auth-form", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-form: expected one [data-part="resend"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-form: optional part "resend" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'auth-form: part "resend" is <' + t + '>, contract says button');
      }
    });
  },
  'auth-form:2:part:timer': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "timer", "auth-form", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-form: expected one [data-part="timer"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-form: optional part "timer" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'auth-form: part "timer" is <' + t + '>, contract says span');
      }
    });
  },
  'auth-form:2:part:helper': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "helper", "auth-form", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-form: expected one [data-part="helper"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-form: optional part "helper" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'auth-form: part "helper" is <' + t + '>, contract says p');
      }
    });
  },
  'auth-form:2:part:submit': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "submit", "auth-form", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-form: expected one [data-part="submit"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-form: optional part "submit" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'auth-form: part "submit" is <' + t + '>, contract says button');
      }
    });
  },
  'auth-form:2:part:mode-switch': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "mode-switch", "auth-form", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-form: expected one [data-part="mode-switch"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-form: optional part "mode-switch" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'auth-form: part "mode-switch" is <' + t + '>, contract says button');
      }
    });
  },
  'auth-form:2:part:forgot': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "forgot", "auth-form", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-form: expected one [data-part="forgot"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-form: optional part "forgot" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'auth-form: part "forgot" is <' + t + '>, contract says button');
      }
    });
  },
  'auth-form:2:part:social': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "social", "auth-form", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-form: expected one [data-part="social"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-form: optional part "social" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'auth-form: part "social" is <' + t + '>, contract says div');
      }
    });
  },
  'auth-form:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'auth-form: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'auth-form:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'auth-form: state loading has no [data-state~="loading"] carrier');
    });
  },
  'auth-form:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'auth-form: state error has no [data-state~="error"] carrier');
    });
  },
  'auth-form:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="form"]') ?? (rootOf(host).getAttribute('role') === "form" ? rootOf(host) : null);
      ok(el, 'auth-form: no element carries the declared role form');
    });
  },
  'auth-form:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-form: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'auth-form: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'auth-form:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'auth-form: target root renders');
    });
  },
  'auth-form:3:extra-props:AuthForm': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'auth-form: an undeclared data-* prop is forwarded to the root');
    });
  },
  'auth-form:3:extra-events:AuthForm': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'auth-form: undeclared callback fired: ' + fired.join(', '));
  },
  'auth-form:3:extra-keys:AuthForm': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'auth-form: undeclared persistence key written: ' + stray.join(', '));
  },
  'auth-form:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'auth-form: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'auth-form: geometry part root renders');
    });
  },
  'auth-form:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-form: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'auth-form: pinned root has a containing block');
      }
    });
  },
};

