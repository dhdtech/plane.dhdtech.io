// Steps for project-insights: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'project-insights:2:prop:title': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'title': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-insights: title mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("title") && !statesOf(root).includes("title")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("title"));
        ok(carrier, 'project-insights: title has no state carrier');
      }
    });
  },
  'project-insights:2:prop:insights': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'insights': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-insights: insights mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("insights") && !statesOf(root).includes("insights")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("insights"));
        ok(carrier, 'project-insights: insights has no state carrier');
      }
    });
  },
  'project-insights:2:prop:projects': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'projects': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-insights: projects mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("projects") && !statesOf(root).includes("projects")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("projects"));
        ok(carrier, 'project-insights: projects has no state carrier');
      }
    });
  },
  'project-insights:2:prop:summary': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'summary': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-insights: summary mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("summary") && !statesOf(root).includes("summary")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("summary"));
        ok(carrier, 'project-insights: summary has no state carrier');
      }
    });
  },
  'project-insights:2:prop:columns': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'columns': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-insights: columns mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("columns") && !statesOf(root).includes("columns")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("columns"));
        ok(carrier, 'project-insights: columns has no state carrier');
      }
    });
  },
  'project-insights:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-insights: loading mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'project-insights: loading has no state carrier');
      }
    });
  },
  'project-insights:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-insights: error mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'project-insights: error has no state carrier');
      }
    });
  },
  'project-insights:2:prop:onRetry': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onRetry': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'project-insights: onRetry mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("onRetry") && !statesOf(root).includes("onRetry")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onRetry"));
        ok(carrier, 'project-insights: onRetry has no state carrier');
      }
    });
  },
  'project-insights:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "project-insights", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-insights: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-insights: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'project-insights: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'project-insights:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "project-insights", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-insights: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-insights: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'project-insights: part "title" is <' + t + '>, contract says h2');
      }
    });
  },
  'project-insights:2:part:grid': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "grid", "project-insights", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-insights: expected one [data-part="grid"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-insights: optional part "grid" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'project-insights: part "grid" is <' + t + '>, contract says div');
      }
    });
  },
  'project-insights:2:part:radar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "radar", "project-insights", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-insights: expected one [data-part="radar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-insights: optional part "radar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'project-insights: part "radar" is <' + t + '>, contract says div');
      }
    });
  },
  'project-insights:2:part:avatar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "avatar", "project-insights", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-insights: expected one [data-part="avatar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-insights: optional part "avatar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'project-insights: part "avatar" is <' + t + '>, contract says span');
      }
    });
  },
  'project-insights:2:part:list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "list", "project-insights", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-insights: expected one [data-part="list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-insights: optional part "list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'project-insights: part "list" is <' + t + '>, contract says ul');
      }
    });
  },
  'project-insights:2:part:row': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "row", "project-insights", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-insights: expected one [data-part="row"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-insights: optional part "row" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'project-insights: part "row" is <' + t + '>, contract says li');
      }
    });
  },
  'project-insights:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label", "project-insights", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-insights: expected one [data-part="label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-insights: optional part "label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'project-insights: part "label" is <' + t + '>, contract says span');
      }
    });
  },
  'project-insights:2:part:timestamp': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "timestamp", "project-insights", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'project-insights: expected one [data-part="timestamp"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-insights: optional part "timestamp" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'project-insights: part "timestamp" is <' + t + '>, contract says span');
      }
    });
  },
  'project-insights:2:part:summary': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "summary", "project-insights", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-insights: expected one [data-part="summary"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-insights: optional part "summary" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'project-insights: part "summary" is <' + t + '>, contract says p');
      }
    });
  },
  'project-insights:2:part:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty", "project-insights", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-insights: expected one [data-part="empty"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-insights: optional part "empty" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'project-insights: part "empty" is <' + t + '>, contract says div');
      }
    });
  },
  'project-insights:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "project-insights", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-insights: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-insights: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'project-insights: part "error" is <' + t + '>, contract says div');
      }
    });
  },
  'project-insights:2:part:indicator': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "indicator", "project-insights", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'project-insights: expected one [data-part="indicator"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'project-insights: optional part "indicator" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'project-insights: part "indicator" is <' + t + '>, contract says div');
      }
    });
  },
  'project-insights:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'project-insights: state loading has no [data-state~="loading"] carrier');
    });
  },
  'project-insights:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'project-insights: state error has no [data-state~="error"] carrier');
    });
  },
  'project-insights:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'project-insights: no element carries the declared role region');
    });
  },
  'project-insights:2:motion:loading': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'project-insights: motion state loading frame renders');
    });
  },
  'project-insights:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'project-insights: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'project-insights: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'project-insights:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'project-insights: target root renders');
    });
  },
  'project-insights:3:extra-props:ProjectInsights': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'project-insights: an undeclared data-* prop is forwarded to the root');
    });
  },
  'project-insights:3:extra-events:ProjectInsights': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'project-insights: undeclared callback fired: ' + fired.join(', '));
  },
  'project-insights:3:extra-keys:ProjectInsights': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'project-insights: undeclared persistence key written: ' + stray.join(', '));
  },
  'project-insights:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'project-insights: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'project-insights: geometry part root renders');
    });
  },
  'project-insights:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'project-insights: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'project-insights: pinned root has a containing block');
      }
    });
  },
};

