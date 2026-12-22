// Steps for admin-link-field: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'admin-link-field:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'label': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-link-field: label mounts a root');
      const declaredStates = ["error"];
      if (declaredStates.includes("label") && !statesOf(root).includes("label")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("label"));
        ok(carrier, 'admin-link-field: label has no state carrier');
      }
    });
  },
  'admin-link-field:2:prop:value': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'value': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-link-field: value mounts a root');
      const declaredStates = ["error"];
      if (declaredStates.includes("value") && !statesOf(root).includes("value")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("value"));
        ok(carrier, 'admin-link-field: value has no state carrier');
      }
    });
  },
  'admin-link-field:2:prop:linkLabel': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'linkLabel': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-link-field: linkLabel mounts a root');
      const declaredStates = ["error"];
      if (declaredStates.includes("linkLabel") && !statesOf(root).includes("linkLabel")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("linkLabel"));
        ok(carrier, 'admin-link-field: linkLabel has no state carrier');
      }
    });
  },
  'admin-link-field:2:prop:description': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'description': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-link-field: description mounts a root');
      const declaredStates = ["error"];
      if (declaredStates.includes("description") && !statesOf(root).includes("description")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("description"));
        ok(carrier, 'admin-link-field: description has no state carrier');
      }
    });
  },
  'admin-link-field:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-link-field: error mounts a root');
      const declaredStates = ["error"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'admin-link-field: error has no state carrier');
      }
    });
  },
  'admin-link-field:2:prop:copyLabel': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'copyLabel': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-link-field: copyLabel mounts a root');
      const declaredStates = ["error"];
      if (declaredStates.includes("copyLabel") && !statesOf(root).includes("copyLabel")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("copyLabel"));
        ok(carrier, 'admin-link-field: copyLabel has no state carrier');
      }
    });
  },
  'admin-link-field:2:event:onCopy': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCopy: () => { fired += 1; } } : { onCopy: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "copy", "admin-link-field", contractTop)[0] ?? rootOf(host);
      ok(target, 'admin-link-field: onCopy target part exists');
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
      ok(fired >= 1, 'admin-link-field: onCopy did not fire on click');
    });
  },
  'admin-link-field:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label", "admin-link-field", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-link-field: expected one [data-part="label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-link-field: optional part "label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["label"];
        ok(allowed.includes(t), 'admin-link-field: part "label" is <' + t + '>, contract says label');
      }
    });
  },
  'admin-link-field:2:part:control': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "control", "admin-link-field", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-link-field: expected one [data-part="control"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-link-field: optional part "control" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'admin-link-field: part "control" is <' + t + '>, contract says div');
      }
    });
  },
  'admin-link-field:2:part:link': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "link", "admin-link-field", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'admin-link-field: expected one [data-part="link"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-link-field: optional part "link" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["a"];
        ok(allowed.includes(t), 'admin-link-field: part "link" is <' + t + '>, contract says a');
      }
    });
  },
  'admin-link-field:2:part:value': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "value", "admin-link-field", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'admin-link-field: expected one [data-part="value"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-link-field: optional part "value" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'admin-link-field: part "value" is <' + t + '>, contract says span');
      }
    });
  },
  'admin-link-field:2:part:copy': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "copy", "admin-link-field", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-link-field: expected one [data-part="copy"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-link-field: optional part "copy" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'admin-link-field: part "copy" is <' + t + '>, contract says button');
      }
    });
  },
  'admin-link-field:2:part:description': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "description", "admin-link-field", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-link-field: expected one [data-part="description"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-link-field: optional part "description" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'admin-link-field: part "description" is <' + t + '>, contract says p');
      }
    });
  },
  'admin-link-field:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "admin-link-field", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-link-field: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-link-field: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'admin-link-field: part "error" is <' + t + '>, contract says p');
      }
    });
  },
  'admin-link-field:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "admin-link-field", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-link-field: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-link-field: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'admin-link-field: part "status" is <' + t + '>, contract says span');
      }
    });
  },
  'admin-link-field:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'admin-link-field: state error has no [data-state~="error"] carrier');
    });
  },
  'admin-link-field:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="group"]') ?? (rootOf(host).getAttribute('role') === "group" ? rootOf(host) : null);
      ok(el, 'admin-link-field: no element carries the declared role group');
    });
  },
  'admin-link-field:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-link-field: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'admin-link-field: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'admin-link-field:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'admin-link-field: target root renders');
    });
  },
  'admin-link-field:3:extra-props:AdminLinkField': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'admin-link-field: an undeclared data-* prop is forwarded to the root');
    });
  },
  'admin-link-field:3:extra-events:AdminLinkField': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'admin-link-field: undeclared callback fired: ' + fired.join(', '));
  },
  'admin-link-field:3:extra-keys:AdminLinkField': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'admin-link-field: undeclared persistence key written: ' + stray.join(', '));
  },
  'admin-link-field:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'admin-link-field: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'admin-link-field: geometry part root renders');
    });
  },
  'admin-link-field:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-link-field: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'admin-link-field: pinned root has a containing block');
      }
    });
  },
};

