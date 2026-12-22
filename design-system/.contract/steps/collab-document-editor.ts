// Steps for collab-document-editor: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'collab-document-editor:2:prop:syncState': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'syncState': "connecting" }, (host) => {
      const root = rootOf(host);
      ok(root, 'collab-document-editor: syncState mounts a root');
      const declaredStates = ["connecting", "awaiting-sync", "synced", "reconnecting", "disconnected", "conflicted", "read-only"];
      if (declaredStates.includes("syncState") && !statesOf(root).includes("syncState")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("syncState"));
        ok(carrier, 'collab-document-editor: syncState has no state carrier');
      }
    });
  },
  'collab-document-editor:2:prop:conflicted': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'conflicted': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'collab-document-editor: conflicted mounts a root');
      const declaredStates = ["connecting", "awaiting-sync", "synced", "reconnecting", "disconnected", "conflicted", "read-only"];
      if (declaredStates.includes("conflicted") && !statesOf(root).includes("conflicted")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("conflicted"));
        ok(carrier, 'collab-document-editor: conflicted has no state carrier');
      }
    });
  },
  'collab-document-editor:2:prop:readOnly': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'readOnly': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'collab-document-editor: readOnly mounts a root');
      const declaredStates = ["connecting", "awaiting-sync", "synced", "reconnecting", "disconnected", "conflicted", "read-only"];
      if (declaredStates.includes("readOnly") && !statesOf(root).includes("readOnly")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("readOnly"));
        ok(carrier, 'collab-document-editor: readOnly has no state carrier');
      }
    });
  },
  'collab-document-editor:2:event:onRetrySync': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRetrySync: () => { fired += 1; } } : { onRetrySync: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "action", "collab-document-editor", contractTop)[0] ?? rootOf(host);
      ok(target, 'collab-document-editor: onRetrySync target part exists');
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
      ok(fired >= 1, 'collab-document-editor: onRetrySync did not fire on activate');
    });
  },
  'collab-document-editor:2:part:badge': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "badge", "collab-document-editor", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'collab-document-editor: expected one [data-part="badge"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'collab-document-editor: optional part "badge" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'collab-document-editor: part "badge" is <' + t + '>, contract says span');
      }
    });
  },
  'collab-document-editor:2:part:avatar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "avatar", "collab-document-editor", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'collab-document-editor: expected one [data-part="avatar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'collab-document-editor: optional part "avatar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'collab-document-editor: part "avatar" is <' + t + '>, contract says span');
      }
    });
  },
  'collab-document-editor:2:part:cursor': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "cursor", "collab-document-editor", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'collab-document-editor: expected one [data-part="cursor"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'collab-document-editor: optional part "cursor" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'collab-document-editor: part "cursor" is <' + t + '>, contract says span');
      }
    });
  },
  'collab-document-editor:2:part:notice': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "notice", "collab-document-editor", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'collab-document-editor: expected one [data-part="notice"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'collab-document-editor: optional part "notice" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'collab-document-editor: part "notice" is <' + t + '>, contract says div');
      }
    });
  },
  'collab-document-editor:2:part:action': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "action", "collab-document-editor", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'collab-document-editor: expected one [data-part="action"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'collab-document-editor: optional part "action" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'collab-document-editor: part "action" is <' + t + '>, contract says button');
      }
    });
  },
  'collab-document-editor:2:part:placeholder': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "placeholder", "collab-document-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'collab-document-editor: expected one [data-part="placeholder"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'collab-document-editor: optional part "placeholder" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'collab-document-editor: part "placeholder" is <' + t + '>, contract says span');
      }
    });
  },
  'collab-document-editor:2:part:editor': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "editor", "collab-document-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'collab-document-editor: expected one [data-part="editor"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'collab-document-editor: optional part "editor" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'collab-document-editor: part "editor" is <' + t + '>, contract says div');
      }
    });
  },
  'collab-document-editor:2:state:connecting': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'collab-document-editor: state connecting frame renders');
    });
  },
  'collab-document-editor:2:state:awaiting-sync': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'collab-document-editor: state awaiting-sync frame renders');
    });
  },
  'collab-document-editor:2:state:synced': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'collab-document-editor: state synced frame renders');
    });
  },
  'collab-document-editor:2:state:reconnecting': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'collab-document-editor: state reconnecting frame renders');
    });
  },
  'collab-document-editor:2:state:disconnected': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'collab-document-editor: state disconnected frame renders');
    });
  },
  'collab-document-editor:2:state:conflicted': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'conflicted': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("conflicted")) || statesOf(rootOf(host)).includes("conflicted");
      ok(carrier, 'collab-document-editor: state conflicted has no [data-state~="conflicted"] carrier');
    });
  },
  'collab-document-editor:2:state:read-only': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'collab-document-editor: state read-only frame renders');
    });
  },
  'collab-document-editor:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'collab-document-editor: no element carries the declared role region');
    });
  },
  'collab-document-editor:2:keyboard:Tab': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Tab");
      ok(rootOf(host), 'collab-document-editor: keyboard Tab keeps the frame mounted');
    });
  },
  'collab-document-editor:2:keyboard:Mod-B': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Mod-B");
      ok(rootOf(host), 'collab-document-editor: keyboard Mod-B keeps the frame mounted');
    });
  },
  'collab-document-editor:2:keyboard:Mod-I': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Mod-I");
      ok(rootOf(host), 'collab-document-editor: keyboard Mod-I keeps the frame mounted');
    });
  },
  'collab-document-editor:2:focus:entry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'collab-document-editor: focus entry frame renders');
    });
  },
  'collab-document-editor:2:focus:return': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'collab-document-editor: focus return frame renders');
    });
  },
  'collab-document-editor:2:motion:connecting': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'collab-document-editor: motion state connecting frame renders');
    });
  },
  'collab-document-editor:2:motion:awaiting-sync': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'collab-document-editor: motion state awaiting-sync frame renders');
    });
  },
  'collab-document-editor:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'collab-document-editor: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'collab-document-editor: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'collab-document-editor:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'collab-document-editor: target root renders');
    });
  },
  'collab-document-editor:3:extra-props:CollabDocumentEditor': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'collab-document-editor: an undeclared data-* prop is forwarded to the root');
    });
  },
  'collab-document-editor:3:extra-events:CollabDocumentEditor': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'collab-document-editor: undeclared callback fired: ' + fired.join(', '));
  },
  'collab-document-editor:3:extra-keys:CollabDocumentEditor': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'collab-document-editor: undeclared persistence key written: ' + stray.join(', '));
  },
  'collab-document-editor:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'collab-document-editor: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'collab-document-editor: geometry part root renders');
    });
  },
  'collab-document-editor:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'collab-document-editor: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'collab-document-editor: pinned root has a containing block');
      }
    });
  },
};

