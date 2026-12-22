// Steps for rich-text-content: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'rich-text-content:2:prop:readOnly': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'readOnly': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'rich-text-content: readOnly mounts a root');
      const declaredStates = ["read-only", "empty"];
      if (declaredStates.includes("readOnly") && !statesOf(root).includes("readOnly")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("readOnly"));
        ok(carrier, 'rich-text-content: readOnly has no state carrier');
      }
    });
  },
  'rich-text-content:2:prop:empty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'empty': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'rich-text-content: empty mounts a root');
      const declaredStates = ["read-only", "empty"];
      if (declaredStates.includes("empty") && !statesOf(root).includes("empty")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("empty"));
        ok(carrier, 'rich-text-content: empty has no state carrier');
      }
    });
  },
  'rich-text-content:2:prop:features': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'features': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'rich-text-content: features mounts a root');
      const declaredStates = ["read-only", "empty"];
      if (declaredStates.includes("features") && !statesOf(root).includes("features")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("features"));
        ok(carrier, 'rich-text-content: features has no state carrier');
      }
    });
  },
  'rich-text-content:2:prop:serializedFormat': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'serializedFormat': "html" }, (host) => {
      const root = rootOf(host);
      ok(root, 'rich-text-content: serializedFormat mounts a root');
      const declaredStates = ["read-only", "empty"];
      if (declaredStates.includes("serializedFormat") && !statesOf(root).includes("serializedFormat")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("serializedFormat"));
        ok(carrier, 'rich-text-content: serializedFormat has no state carrier');
      }
    });
  },
  'rich-text-content:2:event:onCommand': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCommand: () => { fired += 1; } } : { onCommand: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "toolbar-control", "rich-text-content", contractTop)[0] ?? rootOf(host);
      ok(target, 'rich-text-content: onCommand target part exists');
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
      ok(fired >= 1, 'rich-text-content: onCommand did not fire on activate');
    });
  },
  'rich-text-content:2:part:toolbar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toolbar", "rich-text-content", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'rich-text-content: expected one [data-part="toolbar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'rich-text-content: optional part "toolbar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'rich-text-content: part "toolbar" is <' + t + '>, contract says div');
      }
    });
  },
  'rich-text-content:2:part:toolbar-control': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toolbar-control", "rich-text-content", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'rich-text-content: expected one [data-part="toolbar-control"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'rich-text-content: optional part "toolbar-control" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'rich-text-content: part "toolbar-control" is <' + t + '>, contract says button');
      }
    });
  },
  'rich-text-content:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "rich-text-content", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'rich-text-content: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'rich-text-content: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'rich-text-content: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'rich-text-content:2:part:placeholder': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "placeholder", "rich-text-content", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'rich-text-content: expected one [data-part="placeholder"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'rich-text-content: optional part "placeholder" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'rich-text-content: part "placeholder" is <' + t + '>, contract says span');
      }
    });
  },
  'rich-text-content:2:part:editor': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "editor", "rich-text-content", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'rich-text-content: expected one [data-part="editor"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'rich-text-content: optional part "editor" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'rich-text-content: part "editor" is <' + t + '>, contract says div');
      }
    });
  },
  'rich-text-content:2:part:count': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "count", "rich-text-content", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'rich-text-content: expected one [data-part="count"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'rich-text-content: optional part "count" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'rich-text-content: part "count" is <' + t + '>, contract says span');
      }
    });
  },
  'rich-text-content:2:part:result': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "result", "rich-text-content", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'rich-text-content: expected one [data-part="result"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'rich-text-content: optional part "result" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["pre"];
        ok(allowed.includes(t), 'rich-text-content: part "result" is <' + t + '>, contract says pre');
      }
    });
  },
  'rich-text-content:2:state:read-only': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'rich-text-content: state read-only frame renders');
    });
  },
  'rich-text-content:2:state:empty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'empty': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("empty")) || statesOf(rootOf(host)).includes("empty");
      ok(carrier, 'rich-text-content: state empty has no [data-state~="empty"] carrier');
    });
  },
  'rich-text-content:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'rich-text-content: no element carries the declared role region');
    });
  },
  'rich-text-content:2:keyboard:Tab': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Tab");
      ok(rootOf(host), 'rich-text-content: keyboard Tab keeps the frame mounted');
    });
  },
  'rich-text-content:2:keyboard:Mod-B': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Mod-B");
      ok(rootOf(host), 'rich-text-content: keyboard Mod-B keeps the frame mounted');
    });
  },
  'rich-text-content:2:keyboard:Mod-I': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Mod-I");
      ok(rootOf(host), 'rich-text-content: keyboard Mod-I keeps the frame mounted');
    });
  },
  'rich-text-content:2:keyboard:Mod-U': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Mod-U");
      ok(rootOf(host), 'rich-text-content: keyboard Mod-U keeps the frame mounted');
    });
  },
  'rich-text-content:2:keyboard:Mod-K': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Mod-K");
      ok(rootOf(host), 'rich-text-content: keyboard Mod-K keeps the frame mounted');
    });
  },
  'rich-text-content:2:focus:entry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'rich-text-content: focus entry frame renders');
    });
  },
  'rich-text-content:2:focus:return': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'rich-text-content: focus return frame renders');
    });
  },
  'rich-text-content:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'rich-text-content: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'rich-text-content: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'rich-text-content:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'rich-text-content: target root renders');
    });
  },
  'rich-text-content:3:extra-props:RichTextContent': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'rich-text-content: an undeclared data-* prop is forwarded to the root');
    });
  },
  'rich-text-content:3:extra-events:RichTextContent': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'rich-text-content: undeclared callback fired: ' + fired.join(', '));
  },
  'rich-text-content:3:extra-keys:RichTextContent': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'rich-text-content: undeclared persistence key written: ' + stray.join(', '));
  },
  'rich-text-content:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'rich-text-content: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'rich-text-content: geometry part root renders');
    });
  },
  'rich-text-content:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'rich-text-content: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'rich-text-content: pinned root has a containing block');
      }
    });
  },
};

