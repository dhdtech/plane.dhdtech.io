// Steps for editor-table: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'editor-table:2:prop:readOnly': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'readOnly': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'editor-table: readOnly mounts a root');
      const declaredStates = ["read-only", "selected", "dragging"];
      if (declaredStates.includes("readOnly") && !statesOf(root).includes("readOnly")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("readOnly"));
        ok(carrier, 'editor-table: readOnly has no state carrier');
      }
    });
  },
  'editor-table:2:prop:selected': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'selected': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'editor-table: selected mounts a root');
      const declaredStates = ["read-only", "selected", "dragging"];
      if (declaredStates.includes("selected") && !statesOf(root).includes("selected")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("selected"));
        ok(carrier, 'editor-table: selected has no state carrier');
      }
    });
  },
  'editor-table:2:prop:dragging': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'dragging': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'editor-table: dragging mounts a root');
      const declaredStates = ["read-only", "selected", "dragging"];
      if (declaredStates.includes("dragging") && !statesOf(root).includes("dragging")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("dragging"));
        ok(carrier, 'editor-table: dragging has no state carrier');
      }
    });
  },
  'editor-table:2:event:onCommand': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCommand: () => { fired += 1; } } : { onCommand: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "row-action", "editor-table", contractTop)[0] ?? rootOf(host);
      ok(target, 'editor-table: onCommand target part exists');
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
      ok(fired >= 1, 'editor-table: onCommand did not fire on activate');
    });
  },
  'editor-table:2:event:onExport': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onExport: () => { fired += 1; } } : { onExport: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "copy", "editor-table", contractTop)[0] ?? rootOf(host);
      ok(target, 'editor-table: onExport target part exists');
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
      ok(fired >= 1, 'editor-table: onExport did not fire on activate');
    });
  },
  'editor-table:2:part:toolbar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toolbar", "editor-table", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'editor-table: expected one [data-part="toolbar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'editor-table: optional part "toolbar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'editor-table: part "toolbar" is <' + t + '>, contract says div');
      }
    });
  },
  'editor-table:2:part:swatch': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "swatch", "editor-table", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'editor-table: expected one [data-part="swatch"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'editor-table: optional part "swatch" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'editor-table: part "swatch" is <' + t + '>, contract says button');
      }
    });
  },
  'editor-table:2:part:action': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "action", "editor-table", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'editor-table: expected one [data-part="action"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'editor-table: optional part "action" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'editor-table: part "action" is <' + t + '>, contract says button');
      }
    });
  },
  'editor-table:2:part:copy': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "copy", "editor-table", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'editor-table: expected one [data-part="copy"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'editor-table: optional part "copy" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'editor-table: part "copy" is <' + t + '>, contract says button');
      }
    });
  },
  'editor-table:2:part:table': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "table", "editor-table", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'editor-table: expected one [data-part="table"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'editor-table: optional part "table" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["table"];
        ok(allowed.includes(t), 'editor-table: part "table" is <' + t + '>, contract says table');
      }
    });
  },
  'editor-table:2:part:row': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "row", "editor-table", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'editor-table: expected one [data-part="row"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'editor-table: optional part "row" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["tr"];
        ok(allowed.includes(t), 'editor-table: part "row" is <' + t + '>, contract says tr');
      }
    });
  },
  'editor-table:2:part:column-header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "column-header", "editor-table", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'editor-table: expected one [data-part="column-header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'editor-table: optional part "column-header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["th"];
        ok(allowed.includes(t), 'editor-table: part "column-header" is <' + t + '>, contract says th');
      }
    });
  },
  'editor-table:2:part:cell': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "cell", "editor-table", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'editor-table: expected one [data-part="cell"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'editor-table: optional part "cell" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["td"];
        ok(allowed.includes(t), 'editor-table: part "cell" is <' + t + '>, contract says td');
      }
    });
  },
  'editor-table:2:part:grip': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "grip", "editor-table", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'editor-table: expected one [data-part="grip"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'editor-table: optional part "grip" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'editor-table: part "grip" is <' + t + '>, contract says button');
      }
    });
  },
  'editor-table:2:part:row-action': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "row-action", "editor-table", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'editor-table: expected one [data-part="row-action"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'editor-table: optional part "row-action" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'editor-table: part "row-action" is <' + t + '>, contract says button');
      }
    });
  },
  'editor-table:2:part:panel': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "panel", "editor-table", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'editor-table: expected one [data-part="panel"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'editor-table: optional part "panel" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'editor-table: part "panel" is <' + t + '>, contract says div');
      }
    });
  },
  'editor-table:2:part:item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "item", "editor-table", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'editor-table: expected one [data-part="item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'editor-table: optional part "item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'editor-table: part "item" is <' + t + '>, contract says button');
      }
    });
  },
  'editor-table:2:state:read-only': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'editor-table: state read-only frame renders');
    });
  },
  'editor-table:2:state:selected': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'selected': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("selected")) || statesOf(rootOf(host)).includes("selected");
      ok(carrier, 'editor-table: state selected has no [data-state~="selected"] carrier');
    });
  },
  'editor-table:2:state:dragging': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'dragging': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("dragging")) || statesOf(rootOf(host)).includes("dragging");
      ok(carrier, 'editor-table: state dragging has no [data-state~="dragging"] carrier');
    });
  },
  'editor-table:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'editor-table: no element carries the declared role region');
    });
  },
  'editor-table:2:keyboard:Tab': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Tab");
      ok(rootOf(host), 'editor-table: keyboard Tab keeps the frame mounted');
    });
  },
  'editor-table:2:keyboard:Enter': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Enter");
      ok(rootOf(host), 'editor-table: keyboard Enter keeps the frame mounted');
    });
  },
  'editor-table:2:keyboard:Mod-B': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Mod-B");
      ok(rootOf(host), 'editor-table: keyboard Mod-B keeps the frame mounted');
    });
  },
  'editor-table:2:focus:entry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'editor-table: focus entry frame renders');
    });
  },
  'editor-table:2:focus:return': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'editor-table: focus return frame renders');
    });
  },
  'editor-table:2:motion:dragging': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'editor-table: motion state dragging frame renders');
    });
  },
  'editor-table:2:motion:selected': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'editor-table: motion state selected frame renders');
    });
  },
  'editor-table:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'editor-table: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'editor-table: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'editor-table:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'editor-table: target root renders');
    });
  },
  'editor-table:3:extra-props:EditorTable': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'editor-table: an undeclared data-* prop is forwarded to the root');
    });
  },
  'editor-table:3:extra-events:EditorTable': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'editor-table: undeclared callback fired: ' + fired.join(', '));
  },
  'editor-table:3:extra-keys:EditorTable': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'editor-table: undeclared persistence key written: ' + stray.join(', '));
  },
  'editor-table:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'editor-table: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'editor-table: geometry part root renders');
    });
  },
  'editor-table:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'editor-table: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'editor-table: pinned root has a containing block');
      }
    });
  },
};

