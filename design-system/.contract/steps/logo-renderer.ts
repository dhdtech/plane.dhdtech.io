// Steps for logo-renderer: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'logo-renderer:2:prop:kind': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'kind': "icon" }, (host) => {
      const root = rootOf(host);
      ok(root, 'logo-renderer: kind mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("kind") && !statesOf(root).includes("kind")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("kind"));
        ok(carrier, 'logo-renderer: kind has no state carrier');
      }
    });
  },
  'logo-renderer:2:prop:emoji': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'emoji': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'logo-renderer: emoji mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("emoji") && !statesOf(root).includes("emoji")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("emoji"));
        ok(carrier, 'logo-renderer: emoji has no state carrier');
      }
    });
  },
  'logo-renderer:2:prop:icon': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'icon': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'logo-renderer: icon mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("icon") && !statesOf(root).includes("icon")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("icon"));
        ok(carrier, 'logo-renderer: icon has no state carrier');
      }
    });
  },
  'logo-renderer:2:prop:color': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'color': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'logo-renderer: color mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("color") && !statesOf(root).includes("color")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("color"));
        ok(carrier, 'logo-renderer: color has no state carrier');
      }
    });
  },
  'logo-renderer:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'label': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'logo-renderer: label mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("label") && !statesOf(root).includes("label")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("label"));
        ok(carrier, 'logo-renderer: label has no state carrier');
      }
    });
  },
  'logo-renderer:2:prop:size': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'size': "sm" }, (host) => {
      const root = rootOf(host);
      ok(root, 'logo-renderer: size mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("size") && !statesOf(root).includes("size")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("size"));
        ok(carrier, 'logo-renderer: size has no state carrier');
      }
    });
  },
  'logo-renderer:2:part:logo': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "logo", "logo-renderer", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'logo-renderer: expected one [data-part="logo"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'logo-renderer: optional part "logo" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'logo-renderer: part "logo" is <' + t + '>, contract says span');
      }
    });
  },
  'logo-renderer:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="img"]') ?? (rootOf(host).getAttribute('role') === "img" ? rootOf(host) : null);
      ok(el, 'logo-renderer: no element carries the declared role img');
    });
  },
  'logo-renderer:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'logo-renderer: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'logo-renderer: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'logo-renderer:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'logo-renderer: target root renders');
    });
  },
  'logo-renderer:3:extra-props:LogoRenderer': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'logo-renderer: an undeclared data-* prop is forwarded to the root');
    });
  },
  'logo-renderer:3:extra-events:LogoRenderer': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'logo-renderer: undeclared callback fired: ' + fired.join(', '));
  },
  'logo-renderer:3:extra-keys:LogoRenderer': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'logo-renderer: undeclared persistence key written: ' + stray.join(', '));
  },
  'logo-renderer:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'logo-renderer: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'logo-renderer: pinned root has a containing block');
      }
    });
  },
};

