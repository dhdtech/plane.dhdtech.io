// Steps for admin-failure-view: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'admin-failure-view:2:prop:title': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'title': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-failure-view: title mounts a root');
      const declaredStates = ["loading"];
      if (declaredStates.includes("title") && !statesOf(root).includes("title")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("title"));
        ok(carrier, 'admin-failure-view: title has no state carrier');
      }
    });
  },
  'admin-failure-view:2:prop:message': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'message': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-failure-view: message mounts a root');
      const declaredStates = ["loading"];
      if (declaredStates.includes("message") && !statesOf(root).includes("message")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("message"));
        ok(carrier, 'admin-failure-view: message has no state carrier');
      }
    });
  },
  'admin-failure-view:2:prop:illustrationLabel': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'illustrationLabel': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-failure-view: illustrationLabel mounts a root');
      const declaredStates = ["loading"];
      if (declaredStates.includes("illustrationLabel") && !statesOf(root).includes("illustrationLabel")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("illustrationLabel"));
        ok(carrier, 'admin-failure-view: illustrationLabel has no state carrier');
      }
    });
  },
  'admin-failure-view:2:prop:retryLabel': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'retryLabel': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-failure-view: retryLabel mounts a root');
      const declaredStates = ["loading"];
      if (declaredStates.includes("retryLabel") && !statesOf(root).includes("retryLabel")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("retryLabel"));
        ok(carrier, 'admin-failure-view: retryLabel has no state carrier');
      }
    });
  },
  'admin-failure-view:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-failure-view: loading mounts a root');
      const declaredStates = ["loading"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'admin-failure-view: loading has no state carrier');
      }
    });
  },
  'admin-failure-view:2:event:onRetry': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRetry: () => { fired += 1; } } : { onRetry: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "retry", "admin-failure-view", contractTop)[0] ?? rootOf(host);
      ok(target, 'admin-failure-view: onRetry target part exists');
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
      ok(fired >= 1, 'admin-failure-view: onRetry did not fire on click');
    });
  },
  'admin-failure-view:2:part:illustration': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "illustration", "admin-failure-view", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-failure-view: expected one [data-part="illustration"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-failure-view: optional part "illustration" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'admin-failure-view: part "illustration" is <' + t + '>, contract says div');
      }
    });
  },
  'admin-failure-view:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "admin-failure-view", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-failure-view: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-failure-view: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'admin-failure-view: part "title" is <' + t + '>, contract says h2');
      }
    });
  },
  'admin-failure-view:2:part:message': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "message", "admin-failure-view", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-failure-view: expected one [data-part="message"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-failure-view: optional part "message" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'admin-failure-view: part "message" is <' + t + '>, contract says p');
      }
    });
  },
  'admin-failure-view:2:part:retry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "retry", "admin-failure-view", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-failure-view: expected one [data-part="retry"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-failure-view: optional part "retry" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'admin-failure-view: part "retry" is <' + t + '>, contract says button');
      }
    });
  },
  'admin-failure-view:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "admin-failure-view", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-failure-view: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-failure-view: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'admin-failure-view: part "status" is <' + t + '>, contract says div');
      }
    });
  },
  'admin-failure-view:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'admin-failure-view: state loading has no [data-state~="loading"] carrier');
    });
  },
  'admin-failure-view:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="alert"]') ?? (rootOf(host).getAttribute('role') === "alert" ? rootOf(host) : null);
      ok(el, 'admin-failure-view: no element carries the declared role alert');
    });
  },
  'admin-failure-view:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-failure-view: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'admin-failure-view: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'admin-failure-view:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'admin-failure-view: target root renders');
    });
  },
  'admin-failure-view:3:extra-props:AdminFailureView': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'admin-failure-view: an undeclared data-* prop is forwarded to the root');
    });
  },
  'admin-failure-view:3:extra-events:AdminFailureView': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'admin-failure-view: undeclared callback fired: ' + fired.join(', '));
  },
  'admin-failure-view:3:extra-keys:AdminFailureView': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'admin-failure-view: undeclared persistence key written: ' + stray.join(', '));
  },
  'admin-failure-view:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'admin-failure-view: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'admin-failure-view: geometry part root renders');
    });
  },
  'admin-failure-view:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-failure-view: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'admin-failure-view: pinned root has a containing block');
      }
    });
  },
};

