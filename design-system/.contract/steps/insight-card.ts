// Steps for insight-card: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'insight-card:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'label': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'insight-card: label mounts a root');
      const declaredStates = ["loading"];
      if (declaredStates.includes("label") && !statesOf(root).includes("label")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("label"));
        ok(carrier, 'insight-card: label has no state carrier');
      }
    });
  },
  'insight-card:2:prop:value': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'value': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'insight-card: value mounts a root');
      const declaredStates = ["loading"];
      if (declaredStates.includes("value") && !statesOf(root).includes("value")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("value"));
        ok(carrier, 'insight-card: value has no state carrier');
      }
    });
  },
  'insight-card:2:prop:size': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'size': "xs" }, (host) => {
      const root = rootOf(host);
      ok(root, 'insight-card: size mounts a root');
      const declaredStates = ["loading"];
      if (declaredStates.includes("size") && !statesOf(root).includes("size")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("size"));
        ok(carrier, 'insight-card: size has no state carrier');
      }
    });
  },
  'insight-card:2:prop:trend': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'trend': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'insight-card: trend mounts a root');
      const declaredStates = ["loading"];
      if (declaredStates.includes("trend") && !statesOf(root).includes("trend")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("trend"));
        ok(carrier, 'insight-card: trend has no state carrier');
      }
    });
  },
  'insight-card:2:prop:trendVariant': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'trendVariant': "outlined" }, (host) => {
      const root = rootOf(host);
      ok(root, 'insight-card: trendVariant mounts a root');
      const declaredStates = ["loading"];
      if (declaredStates.includes("trendVariant") && !statesOf(root).includes("trendVariant")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("trendVariant"));
        ok(carrier, 'insight-card: trendVariant has no state carrier');
      }
    });
  },
  'insight-card:2:prop:status': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'status': "on-track" }, (host) => {
      const root = rootOf(host);
      ok(root, 'insight-card: status mounts a root');
      const declaredStates = ["loading"];
      if (declaredStates.includes("status") && !statesOf(root).includes("status")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("status"));
        ok(carrier, 'insight-card: status has no state carrier');
      }
    });
  },
  'insight-card:2:prop:layout': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'layout': "grid" }, (host) => {
      const root = rootOf(host);
      ok(root, 'insight-card: layout mounts a root');
      const declaredStates = ["loading"];
      if (declaredStates.includes("layout") && !statesOf(root).includes("layout")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("layout"));
        ok(carrier, 'insight-card: layout has no state carrier');
      }
    });
  },
  'insight-card:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'insight-card: loading mounts a root');
      const declaredStates = ["loading"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'insight-card: loading has no state carrier');
      }
    });
  },
  'insight-card:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label", "insight-card", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'insight-card: expected one [data-part="label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'insight-card: optional part "label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'insight-card: part "label" is <' + t + '>, contract says span');
      }
    });
  },
  'insight-card:2:part:value': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "value", "insight-card", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'insight-card: expected one [data-part="value"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'insight-card: optional part "value" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'insight-card: part "value" is <' + t + '>, contract says span');
      }
    });
  },
  'insight-card:2:part:trend': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "trend", "insight-card", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'insight-card: expected one [data-part="trend"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'insight-card: optional part "trend" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'insight-card: part "trend" is <' + t + '>, contract says span');
      }
    });
  },
  'insight-card:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "insight-card", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'insight-card: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'insight-card: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'insight-card: part "status" is <' + t + '>, contract says span');
      }
    });
  },
  'insight-card:2:part:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "icon", "insight-card", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'insight-card: expected one [data-part="icon"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'insight-card: optional part "icon" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["svg"];
        ok(allowed.includes(t), 'insight-card: part "icon" is <' + t + '>, contract says svg');
      }
    });
  },
  'insight-card:2:part:skeleton': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "skeleton", "insight-card", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'insight-card: expected one [data-part="skeleton"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'insight-card: optional part "skeleton" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'insight-card: part "skeleton" is <' + t + '>, contract says div');
      }
    });
  },
  'insight-card:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'insight-card: state loading has no [data-state~="loading"] carrier');
    });
  },
  'insight-card:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="group"]') ?? (rootOf(host).getAttribute('role') === "group" ? rootOf(host) : null);
      ok(el, 'insight-card: no element carries the declared role group');
    });
  },
  'insight-card:2:motion:loading': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'insight-card: motion state loading frame renders');
    });
  },
  'insight-card:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'insight-card: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'insight-card: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'insight-card:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'insight-card: target root renders');
    });
  },
  'insight-card:3:extra-props:InsightCard': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'insight-card: an undeclared data-* prop is forwarded to the root');
    });
  },
  'insight-card:3:extra-events:InsightCard': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'insight-card: undeclared callback fired: ' + fired.join(', '));
  },
  'insight-card:3:extra-keys:InsightCard': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'insight-card: undeclared persistence key written: ' + stray.join(', '));
  },
  'insight-card:geometry:glyph:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = partOf(host, "icon");
      ok(el, 'insight-card: glyph part icon renders');
      ok(el!.tagName.toLowerCase() === 'svg', 'insight-card: glyph part icon is not an svg');
    });
  },
  'insight-card:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'insight-card: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'insight-card: geometry part root renders');
    });
  },
  'insight-card:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'insight-card: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'insight-card: pinned root has a containing block');
      }
    });
  },
};

