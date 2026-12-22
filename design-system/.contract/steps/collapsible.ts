// Steps for collapsible: controlled and uncontrolled disclosure, disabled state, labelled region and keyboard.
import { act } from 'react';
import type { Env, Step } from '../runtime';

const ok = (cond: unknown, msg: string): void => { if (!cond) throw new Error(msg); };
const rootOf = (host: ParentNode): HTMLElement => host.querySelector('[data-ui="collapsible"]') as HTMLElement;
const partOf = (host: ParentNode, name: string): HTMLElement => host.querySelector(`[data-part="${name}"]`) as HTMLElement;
const click = async (el: HTMLElement): Promise<void> => {
  await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
};
const mount = async (env: Env, args: Record<string, unknown>, body: (host: HTMLElement) => Promise<void> | void): Promise<void> => {
  const m = await env.mount(args);
  try { await body(m.host); } finally { await m.unmount(); }
};

export const steps: Record<string, Step> = {
  'collapsible:2:event:onToggle': async (_c, env) => {
    const seen: boolean[] = [];
    await mount(env, { label: 'Details', children: 'Body', onToggle: (open: boolean) => seen.push(open) }, async (host) => {
      const trigger = partOf(host, 'trigger');
      await click(trigger);
      ok(seen[0] === true, 'first activation emits onToggle(true)');
      ok(trigger.getAttribute('aria-expanded') === 'true', 'aria-expanded follows the open state');
      await click(trigger);
      ok(seen[1] === false, 'second activation emits onToggle(false)');
    });
  },

  'collapsible:2:part:trigger': async (_c, env) => {
    await mount(env, env.args, (host) => {
      const trigger = partOf(host, 'trigger');
      ok(trigger.tagName.toLowerCase() === 'button', 'trigger is a button');
      ok(trigger.getAttribute('aria-controls'), 'trigger controls the content region');
    });
  },

  'collapsible:2:part:content': async (_c, env) => {
    await mount(env, env.args, (host) => {
      const content = partOf(host, 'content');
      ok(content.tagName.toLowerCase() === 'div', 'content is a div');
      ok(content.getAttribute('role') === 'region', 'content is a labelled region');
    });
  },

  'collapsible:2:state:open': async (_c, env) => {
    await mount(env, { ...env.args, isOpen: true }, (host) => {
      ok((rootOf(host).getAttribute('data-state') ?? '').includes('open'), 'controlled open state is carried');
      ok(!partOf(host, 'content').hidden, 'content is visible when open');
    });
  },

  'collapsible:2:state:closed': async (_c, env) => {
    await mount(env, { ...env.args, isOpen: false }, (host) => {
      ok((rootOf(host).getAttribute('data-state') ?? '').includes('closed'), 'closed state is carried');
      ok(partOf(host, 'content').hidden, 'content is hidden when closed');
    });
  },

  'collapsible:2:state:disabled': async (_c, env) => {
    await mount(env, { ...env.args, disabled: true }, async (host) => {
      const trigger = partOf(host, 'trigger') as HTMLButtonElement;
      ok((rootOf(host).getAttribute('data-state') ?? '').includes('disabled'), 'disabled state is carried');
      ok(trigger.disabled === true, 'disabled trigger is inert');
      await click(trigger);
      ok(trigger.getAttribute('aria-expanded') === 'false', 'disabled collapsible stays closed');
    });
  },

  'collapsible:2:a11y:role': async (_c, env) => {
    await mount(env, env.args, (host) => {
      const content = partOf(host, 'content');
      const trigger = partOf(host, 'trigger');
      ok(content.getAttribute('role') === 'region', 'the labelled content is a region');
      ok(content.getAttribute('aria-labelledby') === trigger.id, 'the region is labelled by its trigger');
    });
  },

  'collapsible:2:keyboard:Enter': async (_c, env) => {
    await mount(env, env.args, async (host) => {
      const trigger = partOf(host, 'trigger') as HTMLButtonElement;
      ok(trigger.tagName.toLowerCase() === 'button' && trigger.type === 'button', 'trigger activates with Enter as a native button');
      await click(trigger);
      ok(trigger.getAttribute('aria-expanded') === 'true', 'activation toggles');
    });
  },

  'collapsible:2:keyboard:Space': async (_c, env) => {
    await mount(env, env.args, async (host) => {
      const trigger = partOf(host, 'trigger') as HTMLButtonElement;
      ok(trigger.tagName.toLowerCase() === 'button' && !trigger.disabled, 'trigger activates with Space as a native button');
      await click(trigger);
      ok(trigger.getAttribute('aria-expanded') === 'true', 'activation toggles');
    });
  },

  'collapsible:2:motion:reducedMotion': async (_c, env) => {
    await mount(env, env.args, (host) => {
      const unguarded = [...rootOf(host).classList].filter((t) => /^(transition|animate)(-|$)/.test(t));
      ok(unguarded.length === 0, `unguarded motion utility: ${unguarded.join(', ')}`);
    });
  },

  'collapsible:2:target:min': async (_c, env) => {
    await mount(env, env.args, (host) => {
      const trigger = partOf(host, 'trigger');
      ok(trigger.classList.contains('min-h-[var(--component-field-height)]'), 'trigger declares the 44px floor');
    });
  },

  'collapsible:3:extra-props:Collapsible': async (_c, env) => {
    await mount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'undeclared data-* prop forwards to root');
    });
  },

  'collapsible:3:extra-events:Collapsible': async (_c, env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = {};
    for (const p of ['onOpen', 'onClose', 'onToggle', 'onValueChange', 'onSelect', 'onDismiss', 'onSubmit']) probes[p] = () => fired.push(p);
    await mount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, `undeclared callbacks fired: ${fired.join(', ')}`);
  },

  'collapsible:3:extra-keys:Collapsible': async (_c, env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const orig = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return orig.call(this, k, v); };
    try {
      await mount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = orig; }
    ok(written.length === 0, 'no persistence key is written');
  },

  'collapsible:geometry:containing-block': async (_c, env) => {
    await mount(env, env.args, (host) => {
      ok(rootOf(host), 'the root renders in its containing block');
    });
  },

  'collapsible:geometry:fill': async (_c, env) => {
    await mount(env, env.args, (host) => {
      ok(rootOf(host).classList.contains('w-full'), 'the root fills the width it is given');
    });
  },
};
