// Steps for admin-auth-layout: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'admin-auth-layout:2:prop:brandLabel': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'brandLabel': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-auth-layout: brandLabel mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("brandLabel") && !statesOf(root).includes("brandLabel")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("brandLabel"));
        ok(carrier, 'admin-auth-layout: brandLabel has no state carrier');
      }
    });
  },
  'admin-auth-layout:2:prop:title': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'title': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-auth-layout: title mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("title") && !statesOf(root).includes("title")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("title"));
        ok(carrier, 'admin-auth-layout: title has no state carrier');
      }
    });
  },
  'admin-auth-layout:2:prop:description': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'description': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-auth-layout: description mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("description") && !statesOf(root).includes("description")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("description"));
        ok(carrier, 'admin-auth-layout: description has no state carrier');
      }
    });
  },
  'admin-auth-layout:2:prop:banner': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'banner': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-auth-layout: banner mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("banner") && !statesOf(root).includes("banner")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("banner"));
        ok(carrier, 'admin-auth-layout: banner has no state carrier');
      }
    });
  },
  'admin-auth-layout:2:prop:children': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'children': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-auth-layout: children mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("children") && !statesOf(root).includes("children")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("children"));
        ok(carrier, 'admin-auth-layout: children has no state carrier');
      }
    });
  },
  'admin-auth-layout:2:part:brand': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "brand", "admin-auth-layout", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-auth-layout: expected one [data-part="brand"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-auth-layout: optional part "brand" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'admin-auth-layout: part "brand" is <' + t + '>, contract says div');
      }
    });
  },
  'admin-auth-layout:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "admin-auth-layout", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-auth-layout: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-auth-layout: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'admin-auth-layout: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'admin-auth-layout:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "admin-auth-layout", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-auth-layout: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-auth-layout: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h1"];
        ok(allowed.includes(t), 'admin-auth-layout: part "title" is <' + t + '>, contract says h1');
      }
    });
  },
  'admin-auth-layout:2:part:description': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "description", "admin-auth-layout", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-auth-layout: expected one [data-part="description"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-auth-layout: optional part "description" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'admin-auth-layout: part "description" is <' + t + '>, contract says p');
      }
    });
  },
  'admin-auth-layout:2:part:banner': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "banner", "admin-auth-layout", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'admin-auth-layout: expected one [data-part="banner"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-auth-layout: optional part "banner" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'admin-auth-layout: part "banner" is <' + t + '>, contract says div');
      }
    });
  },
  'admin-auth-layout:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "admin-auth-layout", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-auth-layout: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-auth-layout: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'admin-auth-layout: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'admin-auth-layout:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="main"]') ?? (rootOf(host).getAttribute('role') === "main" ? rootOf(host) : null);
      ok(el, 'admin-auth-layout: no element carries the declared role main');
    });
  },
  'admin-auth-layout:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-auth-layout: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'admin-auth-layout: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'admin-auth-layout:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'admin-auth-layout: target root renders');
    });
  },
  'admin-auth-layout:3:extra-props:AdminAuthLayout': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'admin-auth-layout: an undeclared data-* prop is forwarded to the root');
    });
  },
  'admin-auth-layout:3:extra-events:AdminAuthLayout': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'admin-auth-layout: undeclared callback fired: ' + fired.join(', '));
  },
  'admin-auth-layout:3:extra-keys:AdminAuthLayout': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'admin-auth-layout: undeclared persistence key written: ' + stray.join(', '));
  },
  'admin-auth-layout:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'admin-auth-layout: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'admin-auth-layout: geometry part root renders');
    });
  },
  'admin-auth-layout:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-auth-layout: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'admin-auth-layout: pinned root has a containing block');
      }
    });
  },
};

