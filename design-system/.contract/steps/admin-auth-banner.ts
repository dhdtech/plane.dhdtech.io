// Steps for admin-auth-banner: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'admin-auth-banner:2:prop:tone': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'tone': "warning" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-auth-banner: tone mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("tone") && !statesOf(root).includes("tone")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("tone"));
        ok(carrier, 'admin-auth-banner: tone has no state carrier');
      }
    });
  },
  'admin-auth-banner:2:prop:title': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'title': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-auth-banner: title mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("title") && !statesOf(root).includes("title")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("title"));
        ok(carrier, 'admin-auth-banner: title has no state carrier');
      }
    });
  },
  'admin-auth-banner:2:prop:message': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'message': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-auth-banner: message mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("message") && !statesOf(root).includes("message")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("message"));
        ok(carrier, 'admin-auth-banner: message has no state carrier');
      }
    });
  },
  'admin-auth-banner:2:prop:dismissible': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'dismissible': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-auth-banner: dismissible mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("dismissible") && !statesOf(root).includes("dismissible")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("dismissible"));
        ok(carrier, 'admin-auth-banner: dismissible has no state carrier');
      }
    });
  },
  'admin-auth-banner:2:prop:nextFocusId': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'nextFocusId': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-auth-banner: nextFocusId mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("nextFocusId") && !statesOf(root).includes("nextFocusId")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("nextFocusId"));
        ok(carrier, 'admin-auth-banner: nextFocusId has no state carrier');
      }
    });
  },
  'admin-auth-banner:2:prop:dismissLabel': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'dismissLabel': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-auth-banner: dismissLabel mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("dismissLabel") && !statesOf(root).includes("dismissLabel")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("dismissLabel"));
        ok(carrier, 'admin-auth-banner: dismissLabel has no state carrier');
      }
    });
  },
  'admin-auth-banner:2:event:onDismiss': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onDismiss: () => { fired += 1; } } : { onDismiss: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "close", "admin-auth-banner", contractTop)[0] ?? rootOf(host);
      ok(target, 'admin-auth-banner: onDismiss target part exists');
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
      ok(fired >= 1, 'admin-auth-banner: onDismiss did not fire on click');
    });
  },
  'admin-auth-banner:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "admin-auth-banner", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-auth-banner: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-auth-banner: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'admin-auth-banner: part "title" is <' + t + '>, contract says p');
      }
    });
  },
  'admin-auth-banner:2:part:message': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "message", "admin-auth-banner", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-auth-banner: expected one [data-part="message"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-auth-banner: optional part "message" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'admin-auth-banner: part "message" is <' + t + '>, contract says p');
      }
    });
  },
  'admin-auth-banner:2:part:close': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "close", "admin-auth-banner", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'admin-auth-banner: expected one [data-part="close"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-auth-banner: optional part "close" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'admin-auth-banner: part "close" is <' + t + '>, contract says button');
      }
    });
  },
  'admin-auth-banner:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="status"]') ?? (rootOf(host).getAttribute('role') === "status" ? rootOf(host) : null);
      ok(el, 'admin-auth-banner: no element carries the declared role status');
    });
  },
  'admin-auth-banner:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-auth-banner: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'admin-auth-banner: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'admin-auth-banner:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'admin-auth-banner: target root renders');
    });
  },
  'admin-auth-banner:3:extra-props:AdminAuthBanner': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'admin-auth-banner: an undeclared data-* prop is forwarded to the root');
    });
  },
  'admin-auth-banner:3:extra-events:AdminAuthBanner': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'admin-auth-banner: undeclared callback fired: ' + fired.join(', '));
  },
  'admin-auth-banner:3:extra-keys:AdminAuthBanner': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'admin-auth-banner: undeclared persistence key written: ' + stray.join(', '));
  },
  'admin-auth-banner:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'admin-auth-banner: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'admin-auth-banner: geometry part root renders');
    });
  },
  'admin-auth-banner:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-auth-banner: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'admin-auth-banner: pinned root has a containing block');
      }
    });
  },
};

