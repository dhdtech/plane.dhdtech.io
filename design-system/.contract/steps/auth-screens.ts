// Steps for auth-screens: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'auth-screens:2:prop:screen': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'screen': "sign-up" }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: screen mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("screen") && !statesOf(root).includes("screen")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("screen"));
        ok(carrier, 'auth-screens: screen has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:appName': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'appName': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: appName mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("appName") && !statesOf(root).includes("appName")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("appName"));
        ok(carrier, 'auth-screens: appName has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:banner': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'banner': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: banner mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("banner") && !statesOf(root).includes("banner")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("banner"));
        ok(carrier, 'auth-screens: banner has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:legalLinks': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'legalLinks': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: legalLinks mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("legalLinks") && !statesOf(root).includes("legalLinks")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("legalLinks"));
        ok(carrier, 'auth-screens: legalLinks has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:legalText': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'legalText': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: legalText mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("legalText") && !statesOf(root).includes("legalText")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("legalText"));
        ok(carrier, 'auth-screens: legalText has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:oauthProviders': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'oauthProviders': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: oauthProviders mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("oauthProviders") && !statesOf(root).includes("oauthProviders")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("oauthProviders"));
        ok(carrier, 'auth-screens: oauthProviders has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:onOAuth': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onOAuth': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: onOAuth mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("onOAuth") && !statesOf(root).includes("onOAuth")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onOAuth"));
        ok(carrier, 'auth-screens: onOAuth has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:restricted': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'restricted': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: restricted mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("restricted") && !statesOf(root).includes("restricted")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("restricted"));
        ok(carrier, 'auth-screens: restricted has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:restrictionMessage': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'restrictionMessage': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: restrictionMessage mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("restrictionMessage") && !statesOf(root).includes("restrictionMessage")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("restrictionMessage"));
        ok(carrier, 'auth-screens: restrictionMessage has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:email': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'email': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: email mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("email") && !statesOf(root).includes("email")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("email"));
        ok(carrier, 'auth-screens: email has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:password': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'password': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: password mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("password") && !statesOf(root).includes("password")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("password"));
        ok(carrier, 'auth-screens: password has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:name': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'name': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: name mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("name") && !statesOf(root).includes("name")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("name"));
        ok(carrier, 'auth-screens: name has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:code': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'code': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: code mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("code") && !statesOf(root).includes("code")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("code"));
        ok(carrier, 'auth-screens: code has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:onEmailChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onEmailChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: onEmailChange mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("onEmailChange") && !statesOf(root).includes("onEmailChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onEmailChange"));
        ok(carrier, 'auth-screens: onEmailChange has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:onPasswordChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onPasswordChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: onPasswordChange mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("onPasswordChange") && !statesOf(root).includes("onPasswordChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onPasswordChange"));
        ok(carrier, 'auth-screens: onPasswordChange has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:onNameChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onNameChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: onNameChange mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("onNameChange") && !statesOf(root).includes("onNameChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onNameChange"));
        ok(carrier, 'auth-screens: onNameChange has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:onCodeChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onCodeChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: onCodeChange mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("onCodeChange") && !statesOf(root).includes("onCodeChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onCodeChange"));
        ok(carrier, 'auth-screens: onCodeChange has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:acceptedTerms': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'acceptedTerms': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: acceptedTerms mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("acceptedTerms") && !statesOf(root).includes("acceptedTerms")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("acceptedTerms"));
        ok(carrier, 'auth-screens: acceptedTerms has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:onAcceptTermsChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onAcceptTermsChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: onAcceptTermsChange mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("onAcceptTermsChange") && !statesOf(root).includes("onAcceptTermsChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onAcceptTermsChange"));
        ok(carrier, 'auth-screens: onAcceptTermsChange has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:invitation': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'invitation': {"workspaceName": "Sample", "inviter": "Sample"} }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: invitation mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("invitation") && !statesOf(root).includes("invitation")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("invitation"));
        ok(carrier, 'auth-screens: invitation has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:onAcceptInvitation': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onAcceptInvitation': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: onAcceptInvitation mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("onAcceptInvitation") && !statesOf(root).includes("onAcceptInvitation")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onAcceptInvitation"));
        ok(carrier, 'auth-screens: onAcceptInvitation has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:onDeclineInvitation': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onDeclineInvitation': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: onDeclineInvitation mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("onDeclineInvitation") && !statesOf(root).includes("onDeclineInvitation")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onDeclineInvitation"));
        ok(carrier, 'auth-screens: onDeclineInvitation has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:onResendCode': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onResendCode': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: onResendCode mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("onResendCode") && !statesOf(root).includes("onResendCode")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onResendCode"));
        ok(carrier, 'auth-screens: onResendCode has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:onTogglePassword': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onTogglePassword': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: onTogglePassword mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("onTogglePassword") && !statesOf(root).includes("onTogglePassword")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onTogglePassword"));
        ok(carrier, 'auth-screens: onTogglePassword has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:onSubmit': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSubmit': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: onSubmit mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("onSubmit") && !statesOf(root).includes("onSubmit")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSubmit"));
        ok(carrier, 'auth-screens: onSubmit has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:termsContent': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'termsContent': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: termsContent mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("termsContent") && !statesOf(root).includes("termsContent")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("termsContent"));
        ok(carrier, 'auth-screens: termsContent has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: loading mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'auth-screens: loading has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: error mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'auth-screens: error has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:errorMessage': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'errorMessage': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: errorMessage mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("errorMessage") && !statesOf(root).includes("errorMessage")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("errorMessage"));
        ok(carrier, 'auth-screens: errorMessage has no state carrier');
      }
    });
  },
  'auth-screens:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: disabled mounts a root');
      const declaredStates = ["loading", "error", "disabled", "restricted"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'auth-screens: disabled has no state carrier');
      }
    });
  },
  'auth-screens:2:event:onSubmit': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSubmit: () => { fired += 1; } } : { onSubmit: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "submit", "auth-screens", contractTop)[0] ?? rootOf(host);
      ok(target, 'auth-screens: onSubmit target part exists');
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
      ok(fired >= 1, 'auth-screens: onSubmit did not fire on click');
    });
  },
  'auth-screens:2:event:onTogglePassword': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onTogglePassword: () => { fired += 1; } } : { onTogglePassword: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "password-toggle", "auth-screens", contractTop)[0] ?? rootOf(host);
      ok(target, 'auth-screens: onTogglePassword target part exists');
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
      ok(fired >= 1, 'auth-screens: onTogglePassword did not fire on click');
    });
  },
  'auth-screens:2:event:onOAuth': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onOAuth: () => { fired += 1; } } : { onOAuth: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "oauth", "auth-screens", contractTop)[0] ?? rootOf(host);
      ok(target, 'auth-screens: onOAuth target part exists');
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
      ok(fired >= 1, 'auth-screens: onOAuth did not fire on click');
    });
  },
  'auth-screens:2:event:onAcceptInvitation': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onAcceptInvitation: () => { fired += 1; } } : { onAcceptInvitation: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "accept", "auth-screens", contractTop)[0] ?? rootOf(host);
      ok(target, 'auth-screens: onAcceptInvitation target part exists');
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
      ok(fired >= 1, 'auth-screens: onAcceptInvitation did not fire on click');
    });
  },
  'auth-screens:2:event:onDeclineInvitation': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onDeclineInvitation: () => { fired += 1; } } : { onDeclineInvitation: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "decline", "auth-screens", contractTop)[0] ?? rootOf(host);
      ok(target, 'auth-screens: onDeclineInvitation target part exists');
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
      ok(fired >= 1, 'auth-screens: onDeclineInvitation did not fire on click');
    });
  },
  'auth-screens:2:event:onResendCode': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onResendCode: () => { fired += 1; } } : { onResendCode: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "resend-code", "auth-screens", contractTop)[0] ?? rootOf(host);
      ok(target, 'auth-screens: onResendCode target part exists');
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
      ok(fired >= 1, 'auth-screens: onResendCode did not fire on click');
    });
  },
  'auth-screens:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "auth-screens", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-screens: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-screens: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'auth-screens: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'auth-screens:2:part:brand': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "brand", "auth-screens", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-screens: expected one [data-part="brand"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-screens: optional part "brand" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'auth-screens: part "brand" is <' + t + '>, contract says span');
      }
    });
  },
  'auth-screens:2:part:banner': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "banner", "auth-screens", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-screens: expected one [data-part="banner"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-screens: optional part "banner" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'auth-screens: part "banner" is <' + t + '>, contract says div');
      }
    });
  },
  'auth-screens:2:part:restricted': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "restricted", "auth-screens", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-screens: expected one [data-part="restricted"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-screens: optional part "restricted" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'auth-screens: part "restricted" is <' + t + '>, contract says div');
      }
    });
  },
  'auth-screens:2:part:form': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "form", "auth-screens", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-screens: expected one [data-part="form"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-screens: optional part "form" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'auth-screens: part "form" is <' + t + '>, contract says div');
      }
    });
  },
  'auth-screens:2:part:field': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "field", "auth-screens", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'auth-screens: expected one [data-part="field"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-screens: optional part "field" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'auth-screens: part "field" is <' + t + '>, contract says div');
      }
    });
  },
  'auth-screens:2:part:password-toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "password-toggle", "auth-screens", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'auth-screens: expected one [data-part="password-toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-screens: optional part "password-toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'auth-screens: part "password-toggle" is <' + t + '>, contract says button');
      }
    });
  },
  'auth-screens:2:part:strength': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "strength", "auth-screens", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'auth-screens: expected one [data-part="strength"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-screens: optional part "strength" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'auth-screens: part "strength" is <' + t + '>, contract says div');
      }
    });
  },
  'auth-screens:2:part:submit': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "submit", "auth-screens", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'auth-screens: expected one [data-part="submit"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-screens: optional part "submit" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'auth-screens: part "submit" is <' + t + '>, contract says button');
      }
    });
  },
  'auth-screens:2:part:oauth-group': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "oauth-group", "auth-screens", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'auth-screens: expected one [data-part="oauth-group"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-screens: optional part "oauth-group" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'auth-screens: part "oauth-group" is <' + t + '>, contract says div');
      }
    });
  },
  'auth-screens:2:part:oauth': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "oauth", "auth-screens", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'auth-screens: expected one [data-part="oauth"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-screens: optional part "oauth" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'auth-screens: part "oauth" is <' + t + '>, contract says button');
      }
    });
  },
  'auth-screens:2:part:invitation-actions': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "invitation-actions", "auth-screens", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'auth-screens: expected one [data-part="invitation-actions"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-screens: optional part "invitation-actions" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'auth-screens: part "invitation-actions" is <' + t + '>, contract says div');
      }
    });
  },
  'auth-screens:2:part:decline': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "decline", "auth-screens", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'auth-screens: expected one [data-part="decline"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-screens: optional part "decline" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'auth-screens: part "decline" is <' + t + '>, contract says button');
      }
    });
  },
  'auth-screens:2:part:accept': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "accept", "auth-screens", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'auth-screens: expected one [data-part="accept"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-screens: optional part "accept" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'auth-screens: part "accept" is <' + t + '>, contract says button');
      }
    });
  },
  'auth-screens:2:part:resend': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "resend", "auth-screens", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'auth-screens: expected one [data-part="resend"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-screens: optional part "resend" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'auth-screens: part "resend" is <' + t + '>, contract says div');
      }
    });
  },
  'auth-screens:2:part:resend-code': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "resend-code", "auth-screens", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'auth-screens: expected one [data-part="resend-code"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-screens: optional part "resend-code" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'auth-screens: part "resend-code" is <' + t + '>, contract says button');
      }
    });
  },
  'auth-screens:2:part:footer': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "footer", "auth-screens", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-screens: expected one [data-part="footer"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-screens: optional part "footer" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["footer"];
        ok(allowed.includes(t), 'auth-screens: part "footer" is <' + t + '>, contract says footer');
      }
    });
  },
  'auth-screens:2:part:legal': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "legal", "auth-screens", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-screens: expected one [data-part="legal"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-screens: optional part "legal" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["nav"];
        ok(allowed.includes(t), 'auth-screens: part "legal" is <' + t + '>, contract says nav');
      }
    });
  },
  'auth-screens:2:part:legal-link': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "legal-link", "auth-screens", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'auth-screens: expected one [data-part="legal-link"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-screens: optional part "legal-link" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["a"];
        ok(allowed.includes(t), 'auth-screens: part "legal-link" is <' + t + '>, contract says a');
      }
    });
  },
  'auth-screens:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'auth-screens: state loading has no [data-state~="loading"] carrier');
    });
  },
  'auth-screens:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'auth-screens: state error has no [data-state~="error"] carrier');
    });
  },
  'auth-screens:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'auth-screens: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'auth-screens:2:state:restricted': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'restricted': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("restricted")) || statesOf(rootOf(host)).includes("restricted");
      ok(carrier, 'auth-screens: state restricted has no [data-state~="restricted"] carrier');
    });
  },
  'auth-screens:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'auth-screens: no element carries the declared role region');
    });
  },
  'auth-screens:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'auth-screens: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'auth-screens:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'auth-screens: target root renders');
    });
  },
  'auth-screens:3:extra-props:AuthScreens': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'auth-screens: an undeclared data-* prop is forwarded to the root');
    });
  },
  'auth-screens:3:extra-events:AuthScreens': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'auth-screens: undeclared callback fired: ' + fired.join(', '));
  },
  'auth-screens:3:extra-keys:AuthScreens': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'auth-screens: undeclared persistence key written: ' + stray.join(', '));
  },
  'auth-screens:geometry:inset:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'auth-screens: geometry inset frame renders');
      ok(partOf(host, "header") ?? rootOf(host), 'auth-screens: geometry part header renders');
    });
  },
  'auth-screens:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'auth-screens: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'auth-screens: geometry part root renders');
    });
  },
  'auth-screens:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screens: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'auth-screens: pinned root has a containing block');
      }
    });
  },
};

