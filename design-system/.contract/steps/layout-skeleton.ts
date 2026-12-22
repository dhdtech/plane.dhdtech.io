// Steps for layout-skeleton: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'layout-skeleton:2:prop:layout': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'layout': "kanban-columns" }, (host) => {
      const root = rootOf(host);
      ok(root, 'layout-skeleton: layout mounts a root');
      const declaredStates = ["loading"];
      if (declaredStates.includes("layout") && !statesOf(root).includes("layout")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("layout"));
        ok(carrier, 'layout-skeleton: layout has no state carrier');
      }
    });
  },
  'layout-skeleton:2:prop:rows': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'rows': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'layout-skeleton: rows mounts a root');
      const declaredStates = ["loading"];
      if (declaredStates.includes("rows") && !statesOf(root).includes("rows")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("rows"));
        ok(carrier, 'layout-skeleton: rows has no state carrier');
      }
    });
  },
  'layout-skeleton:2:prop:columns': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'columns': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'layout-skeleton: columns mounts a root');
      const declaredStates = ["loading"];
      if (declaredStates.includes("columns") && !statesOf(root).includes("columns")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("columns"));
        ok(carrier, 'layout-skeleton: columns has no state carrier');
      }
    });
  },
  'layout-skeleton:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'label': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'layout-skeleton: label mounts a root');
      const declaredStates = ["loading"];
      if (declaredStates.includes("label") && !statesOf(root).includes("label")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("label"));
        ok(carrier, 'layout-skeleton: label has no state carrier');
      }
    });
  },
  'layout-skeleton:2:part:item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "item", "layout-skeleton", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'layout-skeleton: expected one [data-part="item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'layout-skeleton: optional part "item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'layout-skeleton: part "item" is <' + t + '>, contract says div');
      }
    });
  },
  'layout-skeleton:2:part:skeleton': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "skeleton", "layout-skeleton", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'layout-skeleton: expected one [data-part="skeleton"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'layout-skeleton: optional part "skeleton" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'layout-skeleton: part "skeleton" is <' + t + '>, contract says div');
      }
    });
  },
  'layout-skeleton:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'layout-skeleton: state loading frame renders');
    });
  },
  'layout-skeleton:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="status"]') ?? (rootOf(host).getAttribute('role') === "status" ? rootOf(host) : null);
      ok(el, 'layout-skeleton: no element carries the declared role status');
    });
  },
  'layout-skeleton:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'layout-skeleton: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'layout-skeleton: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'layout-skeleton:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'layout-skeleton: target root renders');
    });
  },
  'layout-skeleton:3:extra-props:LayoutSkeleton': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'layout-skeleton: an undeclared data-* prop is forwarded to the root');
    });
  },
  'layout-skeleton:3:extra-events:LayoutSkeleton': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'layout-skeleton: undeclared callback fired: ' + fired.join(', '));
  },
  'layout-skeleton:3:extra-keys:LayoutSkeleton': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'layout-skeleton: undeclared persistence key written: ' + stray.join(', '));
  },
  'layout-skeleton:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'layout-skeleton: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'layout-skeleton: geometry part root renders');
    });
  },
  'layout-skeleton:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'layout-skeleton: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'layout-skeleton: pinned root has a containing block');
      }
    });
  },
};

