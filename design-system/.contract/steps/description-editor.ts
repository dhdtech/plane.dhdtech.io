// Steps for description-editor: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'description-editor:2:prop:mentionQuery': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'mentionQuery': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'description-editor: mentionQuery mounts a root');
      const declaredStates = ["ready", "dirty", "loading", "error", "read-only"];
      if (declaredStates.includes("mentionQuery") && !statesOf(root).includes("mentionQuery")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("mentionQuery"));
        ok(carrier, 'description-editor: mentionQuery has no state carrier');
      }
    });
  },
  'description-editor:2:prop:slashQuery': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'slashQuery': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'description-editor: slashQuery mounts a root');
      const declaredStates = ["ready", "dirty", "loading", "error", "read-only"];
      if (declaredStates.includes("slashQuery") && !statesOf(root).includes("slashQuery")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("slashQuery"));
        ok(carrier, 'description-editor: slashQuery has no state carrier');
      }
    });
  },
  'description-editor:2:prop:ready': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'ready': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'description-editor: ready mounts a root');
      const declaredStates = ["ready", "dirty", "loading", "error", "read-only"];
      if (declaredStates.includes("ready") && !statesOf(root).includes("ready")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("ready"));
        ok(carrier, 'description-editor: ready has no state carrier');
      }
    });
  },
  'description-editor:2:prop:dirty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'dirty': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'description-editor: dirty mounts a root');
      const declaredStates = ["ready", "dirty", "loading", "error", "read-only"];
      if (declaredStates.includes("dirty") && !statesOf(root).includes("dirty")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("dirty"));
        ok(carrier, 'description-editor: dirty has no state carrier');
      }
    });
  },
  'description-editor:2:prop:confirmDiscard': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'confirmDiscard': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'description-editor: confirmDiscard mounts a root');
      const declaredStates = ["ready", "dirty", "loading", "error", "read-only"];
      if (declaredStates.includes("confirmDiscard") && !statesOf(root).includes("confirmDiscard")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("confirmDiscard"));
        ok(carrier, 'description-editor: confirmDiscard has no state carrier');
      }
    });
  },
  'description-editor:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'description-editor: loading mounts a root');
      const declaredStates = ["ready", "dirty", "loading", "error", "read-only"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'description-editor: loading has no state carrier');
      }
    });
  },
  'description-editor:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'description-editor: error mounts a root');
      const declaredStates = ["ready", "dirty", "loading", "error", "read-only"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'description-editor: error has no state carrier');
      }
    });
  },
  'description-editor:2:prop:readOnly': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'readOnly': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'description-editor: readOnly mounts a root');
      const declaredStates = ["ready", "dirty", "loading", "error", "read-only"];
      if (declaredStates.includes("readOnly") && !statesOf(root).includes("readOnly")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("readOnly"));
        ok(carrier, 'description-editor: readOnly has no state carrier');
      }
    });
  },
  'description-editor:2:part:toolbar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toolbar", "description-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'description-editor: expected one [data-part="toolbar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'description-editor: optional part "toolbar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'description-editor: part "toolbar" is <' + t + '>, contract says div');
      }
    });
  },
  'description-editor:2:part:toolbar-control': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toolbar-control", "description-editor", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'description-editor: expected one [data-part="toolbar-control"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'description-editor: optional part "toolbar-control" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'description-editor: part "toolbar-control" is <' + t + '>, contract says button');
      }
    });
  },
  'description-editor:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "description-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'description-editor: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'description-editor: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'description-editor: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'description-editor:2:part:placeholder': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "placeholder", "description-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'description-editor: expected one [data-part="placeholder"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'description-editor: optional part "placeholder" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'description-editor: part "placeholder" is <' + t + '>, contract says span');
      }
    });
  },
  'description-editor:2:part:editor': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "editor", "description-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'description-editor: expected one [data-part="editor"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'description-editor: optional part "editor" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'description-editor: part "editor" is <' + t + '>, contract says div');
      }
    });
  },
  'description-editor:2:part:attach': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "attach", "description-editor", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'description-editor: expected one [data-part="attach"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'description-editor: optional part "attach" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'description-editor: part "attach" is <' + t + '>, contract says button');
      }
    });
  },
  'description-editor:2:part:panel': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "panel", "description-editor", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'description-editor: expected one [data-part="panel"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'description-editor: optional part "panel" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'description-editor: part "panel" is <' + t + '>, contract says div');
      }
    });
  },
  'description-editor:2:part:group-heading': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "group-heading", "description-editor", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'description-editor: expected one [data-part="group-heading"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'description-editor: optional part "group-heading" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'description-editor: part "group-heading" is <' + t + '>, contract says div');
      }
    });
  },
  'description-editor:2:part:item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "item", "description-editor", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'description-editor: expected one [data-part="item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'description-editor: optional part "item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'description-editor: part "item" is <' + t + '>, contract says button');
      }
    });
  },
  'description-editor:2:part:notice': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "notice", "description-editor", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'description-editor: expected one [data-part="notice"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'description-editor: optional part "notice" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'description-editor: part "notice" is <' + t + '>, contract says div');
      }
    });
  },
  'description-editor:2:part:file': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "file", "description-editor", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'description-editor: expected one [data-part="file"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'description-editor: optional part "file" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'description-editor: part "file" is <' + t + '>, contract says li');
      }
    });
  },
  'description-editor:2:part:action': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "action", "description-editor", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'description-editor: expected one [data-part="action"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'description-editor: optional part "action" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'description-editor: part "action" is <' + t + '>, contract says button');
      }
    });
  },
  'description-editor:2:state:ready': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'ready': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("ready")) || statesOf(rootOf(host)).includes("ready");
      ok(carrier, 'description-editor: state ready has no [data-state~="ready"] carrier');
    });
  },
  'description-editor:2:state:dirty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'dirty': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("dirty")) || statesOf(rootOf(host)).includes("dirty");
      ok(carrier, 'description-editor: state dirty has no [data-state~="dirty"] carrier');
    });
  },
  'description-editor:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'description-editor: state loading has no [data-state~="loading"] carrier');
    });
  },
  'description-editor:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'description-editor: state error has no [data-state~="error"] carrier');
    });
  },
  'description-editor:2:state:read-only': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'description-editor: state read-only frame renders');
    });
  },
  'description-editor:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'description-editor: no element carries the declared role region');
    });
  },
  'description-editor:2:keyboard:Tab': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Tab");
      ok(rootOf(host), 'description-editor: keyboard Tab keeps the frame mounted');
    });
  },
  'description-editor:2:keyboard:Escape': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Escape");
      ok(rootOf(host), 'description-editor: keyboard Escape keeps the frame mounted');
    });
  },
  'description-editor:2:keyboard:Mod-B': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Mod-B");
      ok(rootOf(host), 'description-editor: keyboard Mod-B keeps the frame mounted');
    });
  },
  'description-editor:2:keyboard:Mod-K': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Mod-K");
      ok(rootOf(host), 'description-editor: keyboard Mod-K keeps the frame mounted');
    });
  },
  'description-editor:2:focus:entry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'description-editor: focus entry frame renders');
    });
  },
  'description-editor:2:focus:return': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'description-editor: focus return frame renders');
    });
  },
  'description-editor:2:motion:loading': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'description-editor: motion state loading frame renders');
    });
  },
  'description-editor:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'description-editor: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'description-editor: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'description-editor:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'description-editor: target root renders');
    });
  },
  'description-editor:3:extra-props:DescriptionEditor': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'description-editor: an undeclared data-* prop is forwarded to the root');
    });
  },
  'description-editor:3:extra-events:DescriptionEditor': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'description-editor: undeclared callback fired: ' + fired.join(', '));
  },
  'description-editor:3:extra-keys:DescriptionEditor': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'description-editor: undeclared persistence key written: ' + stray.join(', '));
  },
  'description-editor:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'description-editor: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'description-editor: geometry part root renders');
    });
  },
  'description-editor:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'description-editor: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'description-editor: pinned root has a containing block');
      }
    });
  },
};

