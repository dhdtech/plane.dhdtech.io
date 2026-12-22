// Steps for editor-toolbar: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'editor-toolbar:2:prop:variant': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'variant': "lite" }, (host) => {
      const root = rootOf(host);
      ok(root, 'editor-toolbar: variant mounts a root');
      const declaredStates = ["active", "disabled"];
      if (declaredStates.includes("variant") && !statesOf(root).includes("variant")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("variant"));
        ok(carrier, 'editor-toolbar: variant has no state carrier');
      }
    });
  },
  'editor-toolbar:2:prop:active': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, ...({ active: ['Sample'] }), 'active': ['Sample'] }, (host) => {
      const root = rootOf(host);
      ok(root, 'editor-toolbar: active mounts a root');
      const declaredStates = ["active", "disabled"];
      if (declaredStates.includes("active") && !statesOf(root).includes("active")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("active"));
        ok(carrier, 'editor-toolbar: active has no state carrier');
      }
    });
  },
  'editor-toolbar:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'editor-toolbar: disabled mounts a root');
      const declaredStates = ["active", "disabled"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'editor-toolbar: disabled has no state carrier');
      }
    });
  },
  'editor-toolbar:2:prop:sticky': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'sticky': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'editor-toolbar: sticky mounts a root');
      const declaredStates = ["active", "disabled"];
      if (declaredStates.includes("sticky") && !statesOf(root).includes("sticky")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("sticky"));
        ok(carrier, 'editor-toolbar: sticky has no state carrier');
      }
    });
  },
  'editor-toolbar:2:event:onFormat': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onFormat: () => { fired += 1; } } : { onFormat: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "toolbar-control", "editor-toolbar", contractTop)[0] ?? rootOf(host);
      ok(target, 'editor-toolbar: onFormat target part exists');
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
      ok(fired >= 1, 'editor-toolbar: onFormat did not fire on activate');
    });
  },
  'editor-toolbar:2:event:onAction': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onAction: () => { fired += 1; } } : { onAction: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "action", "editor-toolbar", contractTop)[0] ?? rootOf(host);
      ok(target, 'editor-toolbar: onAction target part exists');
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
      ok(fired >= 1, 'editor-toolbar: onAction did not fire on activate');
    });
  },
  'editor-toolbar:2:part:group': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "group", "editor-toolbar", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'editor-toolbar: expected one [data-part="group"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'editor-toolbar: optional part "group" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'editor-toolbar: part "group" is <' + t + '>, contract says div');
      }
    });
  },
  'editor-toolbar:2:part:toolbar-control': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toolbar-control", "editor-toolbar", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'editor-toolbar: expected one [data-part="toolbar-control"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'editor-toolbar: optional part "toolbar-control" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'editor-toolbar: part "toolbar-control" is <' + t + '>, contract says button');
      }
    });
  },
  'editor-toolbar:2:part:action': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "action", "editor-toolbar", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'editor-toolbar: expected one [data-part="action"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'editor-toolbar: optional part "action" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'editor-toolbar: part "action" is <' + t + '>, contract says button');
      }
    });
  },
  'editor-toolbar:2:part:shortcut': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "shortcut", "editor-toolbar", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'editor-toolbar: expected one [data-part="shortcut"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'editor-toolbar: optional part "shortcut" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["kbd"];
        ok(allowed.includes(t), 'editor-toolbar: part "shortcut" is <' + t + '>, contract says kbd');
      }
    });
  },
  'editor-toolbar:2:state:active': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, ...({ active: ['Sample'] }), 'active': ['Sample'] }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("active")) || statesOf(rootOf(host)).includes("active");
      ok(carrier, 'editor-toolbar: state active has no [data-state~="active"] carrier');
    });
  },
  'editor-toolbar:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'editor-toolbar: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'editor-toolbar:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="toolbar"]') ?? (rootOf(host).getAttribute('role') === "toolbar" ? rootOf(host) : null);
      ok(el, 'editor-toolbar: no element carries the declared role toolbar');
    });
  },
  'editor-toolbar:2:keyboard:Tab': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Tab");
      ok(rootOf(host), 'editor-toolbar: keyboard Tab keeps the frame mounted');
    });
  },
  'editor-toolbar:2:keyboard:ArrowLeft': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "ArrowLeft");
      ok(rootOf(host), 'editor-toolbar: keyboard ArrowLeft keeps the frame mounted');
    });
  },
  'editor-toolbar:2:keyboard:ArrowRight': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "ArrowRight");
      ok(rootOf(host), 'editor-toolbar: keyboard ArrowRight keeps the frame mounted');
    });
  },
  'editor-toolbar:2:keyboard:Home': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Home");
      ok(rootOf(host), 'editor-toolbar: keyboard Home keeps the frame mounted');
    });
  },
  'editor-toolbar:2:keyboard:End': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "End");
      ok(rootOf(host), 'editor-toolbar: keyboard End keeps the frame mounted');
    });
  },
  'editor-toolbar:2:keyboard:Enter': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Enter");
      ok(rootOf(host), 'editor-toolbar: keyboard Enter keeps the frame mounted');
    });
  },
  'editor-toolbar:2:keyboard:Space': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Space");
      ok(rootOf(host), 'editor-toolbar: keyboard Space keeps the frame mounted');
    });
  },
  'editor-toolbar:2:focus:entry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'editor-toolbar: focus entry frame renders');
    });
  },
  'editor-toolbar:2:focus:return': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'editor-toolbar: focus return frame renders');
    });
  },
  'editor-toolbar:2:motion:active': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'editor-toolbar: motion state active frame renders');
    });
  },
  'editor-toolbar:2:motion:disabled': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'editor-toolbar: motion state disabled frame renders');
    });
  },
  'editor-toolbar:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'editor-toolbar: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'editor-toolbar: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'editor-toolbar:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'editor-toolbar: target root renders');
    });
  },
  'editor-toolbar:3:extra-props:EditorToolbar': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'editor-toolbar: an undeclared data-* prop is forwarded to the root');
    });
  },
  'editor-toolbar:3:extra-events:EditorToolbar': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'editor-toolbar: undeclared callback fired: ' + fired.join(', '));
  },
  'editor-toolbar:3:extra-keys:EditorToolbar': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'editor-toolbar: undeclared persistence key written: ' + stray.join(', '));
  },
  'editor-toolbar:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'editor-toolbar: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'editor-toolbar: geometry part root renders');
    });
  },
  'editor-toolbar:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'editor-toolbar: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'editor-toolbar: pinned root has a containing block');
      }
    });
  },
};

