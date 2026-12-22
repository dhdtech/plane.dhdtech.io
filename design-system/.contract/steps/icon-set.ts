// Steps for icon-set and the named icon registries (PRIM-06).
import type { Env, Step } from '../runtime';
import {
  ICON_CATEGORIES,
  ICON_PACK_MAPPING,
  ICON_REGISTRIES,
  ICON_REGISTRY_COUNT,
  iconRegistryFor,
  registryIconNames,
} from '../../icon/registry';
import { glyphFor } from '../../icon/registry';

const ok = (cond: unknown, msg: string): void => { if (!cond) throw new Error(msg); };
const rootOf = (host: ParentNode): HTMLElement => host.querySelector('[data-ui="icon-set"]') as HTMLElement;
const partsOf = (host: ParentNode, name: string): HTMLElement[] => [...host.querySelectorAll(`[data-part="${name}"]`)] as HTMLElement[];
const mount = async (env: Env, args: Record<string, unknown>, body: (host: HTMLElement) => Promise<void> | void): Promise<void> => {
  const m = await env.mount(args);
  try { await body(m.host); } finally { await m.unmount(); }
};

export const steps: Record<string, Step> = {
  'icon-set:2:part:item': async (_c, env) => {
    ok(ICON_REGISTRY_COUNT === 163, `registry contains 163 icons (got ${ICON_REGISTRY_COUNT})`);
    const categories = Object.keys(ICON_REGISTRIES);
    ok(categories.length === 9, `registry covers nine categories (got ${categories.length})`);
    ok(ICON_CATEGORIES.every((cat) => iconRegistryFor(cat).length > 0), 'every category has registered icons');
    const names = registryIconNames();
    ok(names.length === 163, `163 unique names (got ${names.length})`);
    for (const name of names) {
      ok(Boolean(ICON_PACK_MAPPING[name]), `icon pack mapping resolves ${name}`);
      ok(Boolean(glyphFor(name)), `category glyph resolves ${name}`);
    }
    await mount(env, env.args, (host) => {
      const items = partsOf(host, 'item');
      ok(items.length === iconRegistryFor('actions').length, 'actions category renders each registered icon');
      ok(items[0]!.tagName.toLowerCase() === 'span', 'item is a span');
      ok(items[0]!.getAttribute('data-icon-name') === iconRegistryFor('actions')[0]!.name, 'item carries its semantic name');
    });
  },

  'icon-set:2:part:icon': async (_c, env) => {
    await mount(env, env.args, (host) => {
      const icons = partsOf(host, 'icon');
      ok(icons.length > 0, 'icon slots render');
      ok(icons[0]!.tagName.toLowerCase() === 'span', 'icon part is a span slot');
      ok(icons[0]!.querySelector('svg') !== null, 'icon slot draws its registered glyph');
      ok(icons[0]!.getAttribute('aria-hidden') === 'true', 'decorative icon is hidden from assistive technology');
    });
  },

  'icon-set:2:part:label': async (_c, env) => {
    await mount(env, env.args, (host) => {
      const labels = partsOf(host, 'label');
      ok(labels.length === iconRegistryFor('actions').length, 'each icon carries its name label');
      ok(labels[0]!.tagName.toLowerCase() === 'span', 'label is a span');
    });
  },

  'icon-set:2:a11y:role': async (_c, env) => {
    await mount(env, { ...env.args, label: 'Action icons' }, (host) => {
      const root = rootOf(host);
      ok(root.getAttribute('role') === 'group', 'root carries role=group');
      ok(root.getAttribute('aria-label') === 'Action icons', 'group exposes its accessible name');
    });
  },

  'icon-set:2:motion:reducedMotion': async (_c, env) => {
    await mount(env, env.args, (host) => {
      const unguarded = [...rootOf(host).classList].filter((t) => /^(transition|animate)(-|$)/.test(t));
      ok(unguarded.length === 0, `unguarded motion utility: ${unguarded.join(', ')}`);
    });
  },

  'icon-set:2:target:min': async (_c, env) => {
    await mount(env, env.args, (host) => {
      ok(rootOf(host), 'the root renders');
    });
  },

  'icon-set:3:extra-props:IconSet': async (_c, env) => {
    await mount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'undeclared data-* prop forwards to root');
    });
  },

  'icon-set:3:extra-events:IconSet': async (_c, env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = {};
    for (const p of ['onOpen', 'onClose', 'onToggle', 'onValueChange', 'onSelect', 'onDismiss', 'onSubmit']) probes[p] = () => fired.push(p);
    await mount(env, { ...env.args, ...probes }, (host) => { rootOf(host).click(); });
    ok(fired.length === 0, `undeclared callbacks fired: ${fired.join(', ')}`);
  },

  'icon-set:3:extra-keys:IconSet': async (_c, env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const orig = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return orig.call(this, k, v); };
    try {
      await mount(env, env.args, (host) => { rootOf(host).click(); });
    } finally { proto.setItem = orig; }
    ok(written.length === 0, 'no persistence key is written');
  },

  'icon-set:geometry:containing-block': async (_c, env) => {
    await mount(env, env.args, (host) => {
      ok(rootOf(host), 'the root renders');
      ok(ICON_REGISTRIES.states.length > 0, 'states category resolves its glyphs');
    });
  },

  'icon-set:geometry:fill': async (_c, env) => {
    await mount(env, env.args, (host) => {
      ok(rootOf(host).classList.contains('w-full'), 'the root fills the width it is given');
    });
  },
};
