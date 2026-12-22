// Steps for auth-method-card: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'auth-method-card:2:prop:name': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'name': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-method-card: name mounts a root');
      const declaredStates = ["configured", "unconfigured", "unavailable", "disabled"];
      if (declaredStates.includes("name") && !statesOf(root).includes("name")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("name"));
        ok(carrier, 'auth-method-card: name has no state carrier');
      }
    });
  },
  'auth-method-card:2:prop:description': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'description': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-method-card: description mounts a root');
      const declaredStates = ["configured", "unconfigured", "unavailable", "disabled"];
      if (declaredStates.includes("description") && !statesOf(root).includes("description")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("description"));
        ok(carrier, 'auth-method-card: description has no state carrier');
      }
    });
  },
  'auth-method-card:2:prop:icon': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'icon': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-method-card: icon mounts a root');
      const declaredStates = ["configured", "unconfigured", "unavailable", "disabled"];
      if (declaredStates.includes("icon") && !statesOf(root).includes("icon")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("icon"));
        ok(carrier, 'auth-method-card: icon has no state carrier');
      }
    });
  },
  'auth-method-card:2:prop:configured': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'configured': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-method-card: configured mounts a root');
      const declaredStates = ["configured", "unconfigured", "unavailable", "disabled"];
      if (declaredStates.includes("configured") && !statesOf(root).includes("configured")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("configured"));
        ok(carrier, 'auth-method-card: configured has no state carrier');
      }
    });
  },
  'auth-method-card:2:prop:unconfigured': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'unconfigured': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-method-card: unconfigured mounts a root');
      const declaredStates = ["configured", "unconfigured", "unavailable", "disabled"];
      if (declaredStates.includes("unconfigured") && !statesOf(root).includes("unconfigured")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("unconfigured"));
        ok(carrier, 'auth-method-card: unconfigured has no state carrier');
      }
    });
  },
  'auth-method-card:2:prop:unavailable': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'unavailable': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-method-card: unavailable mounts a root');
      const declaredStates = ["configured", "unconfigured", "unavailable", "disabled"];
      if (declaredStates.includes("unavailable") && !statesOf(root).includes("unavailable")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("unavailable"));
        ok(carrier, 'auth-method-card: unavailable has no state carrier');
      }
    });
  },
  'auth-method-card:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-method-card: disabled mounts a root');
      const declaredStates = ["configured", "unconfigured", "unavailable", "disabled"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'auth-method-card: disabled has no state carrier');
      }
    });
  },
  'auth-method-card:2:prop:enabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'enabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-method-card: enabled mounts a root');
      const declaredStates = ["configured", "unconfigured", "unavailable", "disabled"];
      if (declaredStates.includes("enabled") && !statesOf(root).includes("enabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("enabled"));
        ok(carrier, 'auth-method-card: enabled has no state carrier');
      }
    });
  },
  'auth-method-card:2:prop:editLabel': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'editLabel': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-method-card: editLabel mounts a root');
      const declaredStates = ["configured", "unconfigured", "unavailable", "disabled"];
      if (declaredStates.includes("editLabel") && !statesOf(root).includes("editLabel")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("editLabel"));
        ok(carrier, 'auth-method-card: editLabel has no state carrier');
      }
    });
  },
  'auth-method-card:2:prop:configureLabel': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'configureLabel': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-method-card: configureLabel mounts a root');
      const declaredStates = ["configured", "unconfigured", "unavailable", "disabled"];
      if (declaredStates.includes("configureLabel") && !statesOf(root).includes("configureLabel")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("configureLabel"));
        ok(carrier, 'auth-method-card: configureLabel has no state carrier');
      }
    });
  },
  'auth-method-card:2:event:onEnabledChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onEnabledChange: () => { fired += 1; } } : { onEnabledChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "toggle", "auth-method-card", contractTop)[0] ?? rootOf(host);
      ok(target, 'auth-method-card: onEnabledChange target part exists');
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
      ok(fired >= 1, 'auth-method-card: onEnabledChange did not fire on toggle');
    });
  },
  'auth-method-card:2:event:onConfigure': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onConfigure: () => { fired += 1; } } : { onConfigure: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "action", "auth-method-card", contractTop)[0] ?? rootOf(host);
      ok(target, 'auth-method-card: onConfigure target part exists');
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
      ok(fired >= 1, 'auth-method-card: onConfigure did not fire on click');
    });
  },
  'auth-method-card:2:part:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "icon", "auth-method-card", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-method-card: expected one [data-part="icon"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-method-card: optional part "icon" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'auth-method-card: part "icon" is <' + t + '>, contract says span');
      }
    });
  },
  'auth-method-card:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "auth-method-card", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-method-card: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-method-card: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h3"];
        ok(allowed.includes(t), 'auth-method-card: part "title" is <' + t + '>, contract says h3');
      }
    });
  },
  'auth-method-card:2:part:description': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "description", "auth-method-card", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-method-card: expected one [data-part="description"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-method-card: optional part "description" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'auth-method-card: part "description" is <' + t + '>, contract says p');
      }
    });
  },
  'auth-method-card:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "auth-method-card", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-method-card: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-method-card: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'auth-method-card: part "status" is <' + t + '>, contract says span');
      }
    });
  },
  'auth-method-card:2:part:actions': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "actions", "auth-method-card", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-method-card: expected one [data-part="actions"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-method-card: optional part "actions" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'auth-method-card: part "actions" is <' + t + '>, contract says div');
      }
    });
  },
  'auth-method-card:2:part:toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toggle", "auth-method-card", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-method-card: expected one [data-part="toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-method-card: optional part "toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'auth-method-card: part "toggle" is <' + t + '>, contract says button');
      }
    });
  },
  'auth-method-card:2:part:action': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "action", "auth-method-card", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-method-card: expected one [data-part="action"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-method-card: optional part "action" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'auth-method-card: part "action" is <' + t + '>, contract says button');
      }
    });
  },
  'auth-method-card:2:state:configured': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'configured': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("configured")) || statesOf(rootOf(host)).includes("configured");
      ok(carrier, 'auth-method-card: state configured has no [data-state~="configured"] carrier');
    });
  },
  'auth-method-card:2:state:unconfigured': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'unconfigured': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("unconfigured")) || statesOf(rootOf(host)).includes("unconfigured");
      ok(carrier, 'auth-method-card: state unconfigured has no [data-state~="unconfigured"] carrier');
    });
  },
  'auth-method-card:2:state:unavailable': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'unavailable': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("unavailable")) || statesOf(rootOf(host)).includes("unavailable");
      ok(carrier, 'auth-method-card: state unavailable has no [data-state~="unavailable"] carrier');
    });
  },
  'auth-method-card:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'auth-method-card: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'auth-method-card:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'auth-method-card: no element carries the declared role region');
    });
  },
  'auth-method-card:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-method-card: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'auth-method-card: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'auth-method-card:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'auth-method-card: target root renders');
    });
  },
  'auth-method-card:3:extra-props:AuthMethodCard': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'auth-method-card: an undeclared data-* prop is forwarded to the root');
    });
  },
  'auth-method-card:3:extra-events:AuthMethodCard': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'auth-method-card: undeclared callback fired: ' + fired.join(', '));
  },
  'auth-method-card:3:extra-keys:AuthMethodCard': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'auth-method-card: undeclared persistence key written: ' + stray.join(', '));
  },
  'auth-method-card:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'auth-method-card: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'auth-method-card: geometry part root renders');
    });
  },
  'auth-method-card:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-method-card: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'auth-method-card: pinned root has a containing block');
      }
    });
  },
};

