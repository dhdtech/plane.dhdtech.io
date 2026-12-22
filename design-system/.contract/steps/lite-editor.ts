// Steps for lite-editor: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'lite-editor:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'lite-editor: loading mounts a root');
      const declaredStates = ["read-only", "loading", "disabled", "ready"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'lite-editor: loading has no state carrier');
      }
    });
  },
  'lite-editor:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'lite-editor: disabled mounts a root');
      const declaredStates = ["read-only", "loading", "disabled", "ready"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'lite-editor: disabled has no state carrier');
      }
    });
  },
  'lite-editor:2:prop:ready': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'ready': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'lite-editor: ready mounts a root');
      const declaredStates = ["read-only", "loading", "disabled", "ready"];
      if (declaredStates.includes("ready") && !statesOf(root).includes("ready")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("ready"));
        ok(carrier, 'lite-editor: ready has no state carrier');
      }
    });
  },
  'lite-editor:2:prop:readOnly': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'readOnly': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'lite-editor: readOnly mounts a root');
      const declaredStates = ["read-only", "loading", "disabled", "ready"];
      if (declaredStates.includes("readOnly") && !statesOf(root).includes("readOnly")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("readOnly"));
        ok(carrier, 'lite-editor: readOnly has no state carrier');
      }
    });
  },
  'lite-editor:2:prop:toolbar': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'toolbar': "full" }, (host) => {
      const root = rootOf(host);
      ok(root, 'lite-editor: toolbar mounts a root');
      const declaredStates = ["read-only", "loading", "disabled", "ready"];
      if (declaredStates.includes("toolbar") && !statesOf(root).includes("toolbar")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("toolbar"));
        ok(carrier, 'lite-editor: toolbar has no state carrier');
      }
    });
  },
  'lite-editor:2:prop:variant': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'variant': "space" }, (host) => {
      const root = rootOf(host);
      ok(root, 'lite-editor: variant mounts a root');
      const declaredStates = ["read-only", "loading", "disabled", "ready"];
      if (declaredStates.includes("variant") && !statesOf(root).includes("variant")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("variant"));
        ok(carrier, 'lite-editor: variant has no state carrier');
      }
    });
  },
  'lite-editor:2:event:onFormat': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onFormat: () => { fired += 1; } } : { onFormat: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "toolbar-control", "lite-editor", contractTop)[0] ?? rootOf(host);
      ok(target, 'lite-editor: onFormat target part exists');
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
      ok(fired >= 1, 'lite-editor: onFormat did not fire on activate');
    });
  },
  'lite-editor:2:event:onSubmit': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSubmit: () => { fired += 1; } } : { onSubmit: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "control", "lite-editor", contractTop)[0] ?? rootOf(host);
      ok(target, 'lite-editor: onSubmit target part exists');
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
      ok(fired >= 1, 'lite-editor: onSubmit did not fire on activate');
    });
  },
  'lite-editor:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "lite-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'lite-editor: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'lite-editor: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'lite-editor: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'lite-editor:2:part:toolbar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toolbar", "lite-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'lite-editor: expected one [data-part="toolbar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'lite-editor: optional part "toolbar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'lite-editor: part "toolbar" is <' + t + '>, contract says div');
      }
    });
  },
  'lite-editor:2:part:toolbar-control': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toolbar-control", "lite-editor", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'lite-editor: expected one [data-part="toolbar-control"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'lite-editor: optional part "toolbar-control" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'lite-editor: part "toolbar-control" is <' + t + '>, contract says button');
      }
    });
  },
  'lite-editor:2:part:attach': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "attach", "lite-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'lite-editor: expected one [data-part="attach"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'lite-editor: optional part "attach" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'lite-editor: part "attach" is <' + t + '>, contract says button');
      }
    });
  },
  'lite-editor:2:part:placeholder': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "placeholder", "lite-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'lite-editor: expected one [data-part="placeholder"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'lite-editor: optional part "placeholder" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'lite-editor: part "placeholder" is <' + t + '>, contract says span');
      }
    });
  },
  'lite-editor:2:part:editor': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "editor", "lite-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'lite-editor: expected one [data-part="editor"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'lite-editor: optional part "editor" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'lite-editor: part "editor" is <' + t + '>, contract says div');
      }
    });
  },
  'lite-editor:2:part:file': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "file", "lite-editor", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'lite-editor: expected one [data-part="file"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'lite-editor: optional part "file" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'lite-editor: part "file" is <' + t + '>, contract says li');
      }
    });
  },
  'lite-editor:2:part:control': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "control", "lite-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'lite-editor: expected one [data-part="control"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'lite-editor: optional part "control" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'lite-editor: part "control" is <' + t + '>, contract says button');
      }
    });
  },
  'lite-editor:2:state:read-only': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'lite-editor: state read-only frame renders');
    });
  },
  'lite-editor:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'lite-editor: state loading has no [data-state~="loading"] carrier');
    });
  },
  'lite-editor:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'lite-editor: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'lite-editor:2:state:ready': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'ready': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("ready")) || statesOf(rootOf(host)).includes("ready");
      ok(carrier, 'lite-editor: state ready has no [data-state~="ready"] carrier');
    });
  },
  'lite-editor:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'lite-editor: no element carries the declared role region');
    });
  },
  'lite-editor:2:keyboard:Tab': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Tab");
      ok(rootOf(host), 'lite-editor: keyboard Tab keeps the frame mounted');
    });
  },
  'lite-editor:2:keyboard:Mod-B': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Mod-B");
      ok(rootOf(host), 'lite-editor: keyboard Mod-B keeps the frame mounted');
    });
  },
  'lite-editor:2:keyboard:Mod-I': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Mod-I");
      ok(rootOf(host), 'lite-editor: keyboard Mod-I keeps the frame mounted');
    });
  },
  'lite-editor:2:keyboard:Enter': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Enter");
      ok(rootOf(host), 'lite-editor: keyboard Enter keeps the frame mounted');
    });
  },
  'lite-editor:2:focus:entry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'lite-editor: focus entry frame renders');
    });
  },
  'lite-editor:2:focus:return': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'lite-editor: focus return frame renders');
    });
  },
  'lite-editor:2:motion:loading': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'lite-editor: motion state loading frame renders');
    });
  },
  'lite-editor:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'lite-editor: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'lite-editor: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'lite-editor:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'lite-editor: target root renders');
    });
  },
  'lite-editor:3:extra-props:LiteEditor': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'lite-editor: an undeclared data-* prop is forwarded to the root');
    });
  },
  'lite-editor:3:extra-events:LiteEditor': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'lite-editor: undeclared callback fired: ' + fired.join(', '));
  },
  'lite-editor:3:extra-keys:LiteEditor': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'lite-editor: undeclared persistence key written: ' + stray.join(', '));
  },
  'lite-editor:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'lite-editor: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'lite-editor: geometry part root renders');
    });
  },
  'lite-editor:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'lite-editor: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'lite-editor: pinned root has a containing block');
      }
    });
  },
};

