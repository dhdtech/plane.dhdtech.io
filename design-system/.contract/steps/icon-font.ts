// Steps for icon-font: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'icon-font:2:prop:name': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'name': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'icon-font: name mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("name") && !statesOf(root).includes("name")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("name"));
        ok(carrier, 'icon-font: name has no state carrier');
      }
    });
  },
  'icon-font:2:prop:size': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'size': "sm" }, (host) => {
      const root = rootOf(host);
      ok(root, 'icon-font: size mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("size") && !statesOf(root).includes("size")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("size"));
        ok(carrier, 'icon-font: size has no state carrier');
      }
    });
  },
  'icon-font:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'label': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'icon-font: label mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("label") && !statesOf(root).includes("label")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("label"));
        ok(carrier, 'icon-font: label has no state carrier');
      }
    });
  },
  'icon-font:2:prop:fallback': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'fallback': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'icon-font: fallback mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("fallback") && !statesOf(root).includes("fallback")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("fallback"));
        ok(carrier, 'icon-font: fallback has no state carrier');
      }
    });
  },
  'icon-font:2:part:glyph': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "glyph", "icon-font", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'icon-font: expected one [data-part="glyph"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'icon-font: optional part "glyph" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'icon-font: part "glyph" is <' + t + '>, contract says span');
      }
    });
  },
  'icon-font:2:part:fallback': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "fallback", "icon-font", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'icon-font: expected one [data-part="fallback"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'icon-font: optional part "fallback" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'icon-font: part "fallback" is <' + t + '>, contract says span');
      }
    });
  },
  'icon-font:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="img"]') ?? (rootOf(host).getAttribute('role') === "img" ? rootOf(host) : null);
      ok(el, 'icon-font: no element carries the declared role img');
    });
  },
  'icon-font:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'icon-font: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'icon-font: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'icon-font:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'icon-font: target root renders');
    });
  },
  'icon-font:3:extra-props:IconFont': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'icon-font: an undeclared data-* prop is forwarded to the root');
    });
  },
  'icon-font:3:extra-events:IconFont': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'icon-font: undeclared callback fired: ' + fired.join(', '));
  },
  'icon-font:3:extra-keys:IconFont': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'icon-font: undeclared persistence key written: ' + stray.join(', '));
  },
  'icon-font:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'icon-font: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'icon-font: pinned root has a containing block');
      }
    });
  },
};

