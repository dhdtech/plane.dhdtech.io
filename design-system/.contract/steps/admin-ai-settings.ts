// Steps for admin-ai-settings: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'admin-ai-settings:2:prop:initialValues': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'initialValues': {"provider": "Sample", "model": "Sample", "apiKey": "Sample", "address": "Sample"} }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-ai-settings: initialValues mounts a root');
      const declaredStates = ["saving"];
      if (declaredStates.includes("initialValues") && !statesOf(root).includes("initialValues")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("initialValues"));
        ok(carrier, 'admin-ai-settings: initialValues has no state carrier');
      }
    });
  },
  'admin-ai-settings:2:prop:providers': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'providers': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-ai-settings: providers mounts a root');
      const declaredStates = ["saving"];
      if (declaredStates.includes("providers") && !statesOf(root).includes("providers")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("providers"));
        ok(carrier, 'admin-ai-settings: providers has no state carrier');
      }
    });
  },
  'admin-ai-settings:2:prop:saving': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'saving': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-ai-settings: saving mounts a root');
      const declaredStates = ["saving"];
      if (declaredStates.includes("saving") && !statesOf(root).includes("saving")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("saving"));
        ok(carrier, 'admin-ai-settings: saving has no state carrier');
      }
    });
  },
  'admin-ai-settings:2:event:onSubmit': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSubmit: () => { fired += 1; } } : { onSubmit: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "submit", "admin-ai-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'admin-ai-settings: onSubmit target part exists');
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
      ok(fired >= 1, 'admin-ai-settings: onSubmit did not fire on click');
    });
  },
  'admin-ai-settings:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "admin-ai-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-ai-settings: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-ai-settings: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'admin-ai-settings: part "title" is <' + t + '>, contract says h2');
      }
    });
  },
  'admin-ai-settings:2:part:description': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "description", "admin-ai-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'admin-ai-settings: expected one [data-part="description"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-ai-settings: optional part "description" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'admin-ai-settings: part "description" is <' + t + '>, contract says p');
      }
    });
  },
  'admin-ai-settings:2:part:field': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "field", "admin-ai-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'admin-ai-settings: expected one [data-part="field"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-ai-settings: optional part "field" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'admin-ai-settings: part "field" is <' + t + '>, contract says div');
      }
    });
  },
  'admin-ai-settings:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label", "admin-ai-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'admin-ai-settings: expected one [data-part="label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-ai-settings: optional part "label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["label"];
        ok(allowed.includes(t), 'admin-ai-settings: part "label" is <' + t + '>, contract says label');
      }
    });
  },
  'admin-ai-settings:2:part:select': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "select", "admin-ai-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-ai-settings: expected one [data-part="select"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-ai-settings: optional part "select" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["select"];
        ok(allowed.includes(t), 'admin-ai-settings: part "select" is <' + t + '>, contract says select');
      }
    });
  },
  'admin-ai-settings:2:part:control': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "control", "admin-ai-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'admin-ai-settings: expected one [data-part="control"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-ai-settings: optional part "control" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'admin-ai-settings: part "control" is <' + t + '>, contract says input');
      }
    });
  },
  'admin-ai-settings:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "admin-ai-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'admin-ai-settings: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-ai-settings: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'admin-ai-settings: part "error" is <' + t + '>, contract says p');
      }
    });
  },
  'admin-ai-settings:2:part:submit': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "submit", "admin-ai-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-ai-settings: expected one [data-part="submit"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-ai-settings: optional part "submit" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'admin-ai-settings: part "submit" is <' + t + '>, contract says button');
      }
    });
  },
  'admin-ai-settings:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "admin-ai-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-ai-settings: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-ai-settings: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'admin-ai-settings: part "status" is <' + t + '>, contract says p');
      }
    });
  },
  'admin-ai-settings:2:part:progress': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "progress", "admin-ai-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-ai-settings: expected one [data-part="progress"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-ai-settings: optional part "progress" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'admin-ai-settings: part "progress" is <' + t + '>, contract says div');
      }
    });
  },
  'admin-ai-settings:2:state:saving': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'saving': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("saving")) || statesOf(rootOf(host)).includes("saving");
      ok(carrier, 'admin-ai-settings: state saving has no [data-state~="saving"] carrier');
    });
  },
  'admin-ai-settings:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="form"]') ?? (rootOf(host).getAttribute('role') === "form" ? rootOf(host) : null);
      ok(el, 'admin-ai-settings: no element carries the declared role form');
    });
  },
  'admin-ai-settings:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-ai-settings: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'admin-ai-settings: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'admin-ai-settings:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'admin-ai-settings: target root renders');
    });
  },
  'admin-ai-settings:3:extra-props:AdminAiSettings': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'admin-ai-settings: an undeclared data-* prop is forwarded to the root');
    });
  },
  'admin-ai-settings:3:extra-events:AdminAiSettings': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'admin-ai-settings: undeclared callback fired: ' + fired.join(', '));
  },
  'admin-ai-settings:3:extra-keys:AdminAiSettings': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'admin-ai-settings: undeclared persistence key written: ' + stray.join(', '));
  },
  'admin-ai-settings:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'admin-ai-settings: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'admin-ai-settings: geometry part root renders');
    });
  },
  'admin-ai-settings:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-ai-settings: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'admin-ai-settings: pinned root has a containing block');
      }
    });
  },
};

