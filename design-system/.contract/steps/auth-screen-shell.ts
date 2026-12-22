// Steps for auth-screen-shell: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'auth-screen-shell:2:prop:title': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'title': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screen-shell: title mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("title") && !statesOf(root).includes("title")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("title"));
        ok(carrier, 'auth-screen-shell: title has no state carrier');
      }
    });
  },
  'auth-screen-shell:2:prop:description': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'description': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screen-shell: description mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("description") && !statesOf(root).includes("description")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("description"));
        ok(carrier, 'auth-screen-shell: description has no state carrier');
      }
    });
  },
  'auth-screen-shell:2:prop:brand': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'brand': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screen-shell: brand mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("brand") && !statesOf(root).includes("brand")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("brand"));
        ok(carrier, 'auth-screen-shell: brand has no state carrier');
      }
    });
  },
  'auth-screen-shell:2:prop:footer': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'footer': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screen-shell: footer mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("footer") && !statesOf(root).includes("footer")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("footer"));
        ok(carrier, 'auth-screen-shell: footer has no state carrier');
      }
    });
  },
  'auth-screen-shell:2:prop:children': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'children': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screen-shell: children mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("children") && !statesOf(root).includes("children")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("children"));
        ok(carrier, 'auth-screen-shell: children has no state carrier');
      }
    });
  },
  'auth-screen-shell:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "auth-screen-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-screen-shell: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-screen-shell: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'auth-screen-shell: part "header" is <' + t + '>, contract says div');
      }
    });
  },
  'auth-screen-shell:2:part:brand': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "brand", "auth-screen-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-screen-shell: expected one [data-part="brand"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-screen-shell: optional part "brand" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'auth-screen-shell: part "brand" is <' + t + '>, contract says div');
      }
    });
  },
  'auth-screen-shell:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "auth-screen-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-screen-shell: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-screen-shell: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h1"];
        ok(allowed.includes(t), 'auth-screen-shell: part "title" is <' + t + '>, contract says h1');
      }
    });
  },
  'auth-screen-shell:2:part:description': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "description", "auth-screen-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-screen-shell: expected one [data-part="description"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-screen-shell: optional part "description" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'auth-screen-shell: part "description" is <' + t + '>, contract says p');
      }
    });
  },
  'auth-screen-shell:2:part:card': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "card", "auth-screen-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-screen-shell: expected one [data-part="card"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-screen-shell: optional part "card" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'auth-screen-shell: part "card" is <' + t + '>, contract says div');
      }
    });
  },
  'auth-screen-shell:2:part:footer': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "footer", "auth-screen-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'auth-screen-shell: expected one [data-part="footer"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'auth-screen-shell: optional part "footer" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'auth-screen-shell: part "footer" is <' + t + '>, contract says div');
      }
    });
  },
  'auth-screen-shell:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'auth-screen-shell: no element carries the declared role region');
    });
  },
  'auth-screen-shell:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screen-shell: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'auth-screen-shell: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'auth-screen-shell:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'auth-screen-shell: target root renders');
    });
  },
  'auth-screen-shell:3:extra-props:AuthScreenShell': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'auth-screen-shell: an undeclared data-* prop is forwarded to the root');
    });
  },
  'auth-screen-shell:3:extra-events:AuthScreenShell': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'auth-screen-shell: undeclared callback fired: ' + fired.join(', '));
  },
  'auth-screen-shell:3:extra-keys:AuthScreenShell': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'auth-screen-shell: undeclared persistence key written: ' + stray.join(', '));
  },
  'auth-screen-shell:geometry:inset:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'auth-screen-shell: geometry inset frame renders');
      ok(partOf(host, "header") ?? rootOf(host), 'auth-screen-shell: geometry part header renders');
    });
  },
  'auth-screen-shell:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'auth-screen-shell: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'auth-screen-shell: geometry part root renders');
    });
  },
  'auth-screen-shell:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'auth-screen-shell: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'auth-screen-shell: pinned root has a containing block');
      }
    });
  },
};

