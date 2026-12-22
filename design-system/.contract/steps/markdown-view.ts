// Steps for markdown-view: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'markdown-view:2:prop:source': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'source': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'markdown-view: source mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("source") && !statesOf(root).includes("source")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("source"));
        ok(carrier, 'markdown-view: source has no state carrier');
      }
    });
  },
  'markdown-view:2:prop:variant': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'variant': "compact" }, (host) => {
      const root = rootOf(host);
      ok(root, 'markdown-view: variant mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("variant") && !statesOf(root).includes("variant")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("variant"));
        ok(carrier, 'markdown-view: variant has no state carrier');
      }
    });
  },
  'markdown-view:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'label': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'markdown-view: label mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("label") && !statesOf(root).includes("label")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("label"));
        ok(carrier, 'markdown-view: label has no state carrier');
      }
    });
  },
  'markdown-view:2:part:heading': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "heading", "markdown-view", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'markdown-view: expected one [data-part="heading"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'markdown-view: optional part "heading" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'markdown-view: part "heading" is <' + t + '>, contract says div');
      }
    });
  },
  'markdown-view:2:part:paragraph': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "paragraph", "markdown-view", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'markdown-view: expected one [data-part="paragraph"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'markdown-view: optional part "paragraph" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'markdown-view: part "paragraph" is <' + t + '>, contract says p');
      }
    });
  },
  'markdown-view:2:part:list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "list", "markdown-view", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'markdown-view: expected one [data-part="list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'markdown-view: optional part "list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'markdown-view: part "list" is <' + t + '>, contract says div');
      }
    });
  },
  'markdown-view:2:part:item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "item", "markdown-view", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'markdown-view: expected one [data-part="item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'markdown-view: optional part "item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'markdown-view: part "item" is <' + t + '>, contract says div');
      }
    });
  },
  'markdown-view:2:part:quote': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "quote", "markdown-view", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'markdown-view: expected one [data-part="quote"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'markdown-view: optional part "quote" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["blockquote"];
        ok(allowed.includes(t), 'markdown-view: part "quote" is <' + t + '>, contract says blockquote');
      }
    });
  },
  'markdown-view:2:part:code': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "code", "markdown-view", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'markdown-view: expected one [data-part="code"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'markdown-view: optional part "code" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["code"];
        ok(allowed.includes(t), 'markdown-view: part "code" is <' + t + '>, contract says code');
      }
    });
  },
  'markdown-view:2:part:block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "block", "markdown-view", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'markdown-view: expected one [data-part="block"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'markdown-view: optional part "block" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["pre"];
        ok(allowed.includes(t), 'markdown-view: part "block" is <' + t + '>, contract says pre');
      }
    });
  },
  'markdown-view:2:part:link': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "link", "markdown-view", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'markdown-view: expected one [data-part="link"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'markdown-view: optional part "link" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["a"];
        ok(allowed.includes(t), 'markdown-view: part "link" is <' + t + '>, contract says a');
      }
    });
  },
  'markdown-view:2:part:notice': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "notice", "markdown-view", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'markdown-view: expected one [data-part="notice"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'markdown-view: optional part "notice" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'markdown-view: part "notice" is <' + t + '>, contract says div');
      }
    });
  },
  'markdown-view:2:part:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty", "markdown-view", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'markdown-view: expected one [data-part="empty"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'markdown-view: optional part "empty" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'markdown-view: part "empty" is <' + t + '>, contract says div');
      }
    });
  },
  'markdown-view:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="article"]') ?? (rootOf(host).getAttribute('role') === "article" ? rootOf(host) : null);
      ok(el, 'markdown-view: no element carries the declared role article');
    });
  },
  'markdown-view:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'markdown-view: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'markdown-view: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'markdown-view:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'markdown-view: target root renders');
    });
  },
  'markdown-view:3:extra-props:MarkdownView': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'markdown-view: an undeclared data-* prop is forwarded to the root');
    });
  },
  'markdown-view:3:extra-events:MarkdownView': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'markdown-view: undeclared callback fired: ' + fired.join(', '));
  },
  'markdown-view:3:extra-keys:MarkdownView': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'markdown-view: undeclared persistence key written: ' + stray.join(', '));
  },
  'markdown-view:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'markdown-view: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'markdown-view: geometry part root renders');
    });
  },
  'markdown-view:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'markdown-view: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'markdown-view: pinned root has a containing block');
      }
    });
  },
};

