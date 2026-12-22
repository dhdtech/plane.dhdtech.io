// Steps for social-login-group: one per prose fact. Each step asserts the fact its own case states -- read off
// contract.json, the `social-login-group` entry. Only declared exports are imported; the group module exports
// `SocialLoginGroup` and nothing the steps reach for, and the label's own text comes from the declared message
// catalogue (messages.defaults.ts), never from a literal. The shipped frame matches every declaration, so no
// step needs a CONTRACT GAP annotation.
import { act } from 'react';
import { type Step } from '../runtime';
import { defaultMessage } from '../../messages';

const ok = (cond: unknown, msg: string): void => { if (!cond) throw new Error(msg); };

/** A declared message's English default -- the value a label renders under no provider. */
const msg = (key: string): string => defaultMessage('social-login-button', key);

/** The group's own root: the one element advertising `data-ui="social-login-group"`. A composed button also
 *  carries `data-part="root"`, so the group must be selected by its own scope name, never by `data-part`. */
const groupRoot = (host: HTMLElement): HTMLElement => {
  const root = host.querySelector('[data-ui="social-login-group"]');
  if (!root) throw new Error('the frame renders no [data-ui="social-login-group"] root');
  return root as HTMLElement;
};

/** The item parts the group itself renders (the li wrappers), in DOM order. */
const items = (host: HTMLElement): HTMLElement[] =>
  [...groupRoot(host).querySelectorAll('[data-part="item"]')] as HTMLElement[];

/** The one social-login-button each item holds, in the same order. */
const buttons = (host: HTMLElement): HTMLElement[] =>
  items(host).map((li) => li.querySelector('[data-ui="social-login-button"]') as HTMLElement);

const providersOf = (host: HTMLElement): (string | null)[] =>
  buttons(host).map((el) => el.getAttribute('data-provider'));

/** A className as a token set -- jsdom paints no Tailwind, so the class token is the observable carrier. */
const tokensOf = (el: HTMLElement): string[] => (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
const hasToken = (el: HTMLElement, t: string): boolean => tokensOf(el).includes(t);

const click = async (el: HTMLElement): Promise<void> => {
  await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
};

/** A motion utility: the classes an animation moves a box with. A design-system `ds-*` animation is gated in
 *  the stylesheet (@media (prefers-reduced-motion: no-preference)), so it is not one; a `motion-safe:` prefix
 *  is the other gate, and the token's BASE name is what is tested, never the prefixed path. */
const MOTION = /^(?:-?(?:scale|rotate|translate|skew)-|animate-|transition(?:-|$)|duration-|ease-|will-change-)/;
const ungatedMotion = (el: HTMLElement): string[] =>
  tokensOf(el).filter((token) => {
    const at = token.lastIndexOf(':');
    const base = at < 0 ? token : token.slice(at + 1);
    const prefixes = at < 0 ? [] : token.slice(0, at).split(':');
    return MOTION.test(base) && !base.startsWith('ds-') && !prefixes.includes('motion-safe');
  });

/** The declared prop surface (contract.json): the whole of the group's own props. */
const DECLARED_PROPS = ['providers', 'intent', 'appearance', 'label'];

/** What a frame renders of its declared surface: role, name, the parts it draws, and the providers in order. */
const surfaceOf = (host: HTMLElement) => ({
  role: groupRoot(host).getAttribute('role'),
  label: groupRoot(host).getAttribute('aria-label'),
  parts: ([...groupRoot(host).querySelectorAll('[data-part]')] as HTMLElement[])
    .map((el) => el.getAttribute('data-part'))
    .sort(),
  providers: providersOf(host),
});

export const steps: Record<string, Step> = {
  // {"when":"providers lists three entries","observe":"three item parts render, in that order, each holding one social-login-button"}
  'social-login-group:2:prop:providers': async (_c, env) => {
    const providers = [{ id: 'google' }, { id: 'microsoft' }, { id: 'apple' }];
    const m = await env.mount({ providers });
    try {
      const rendered = items(m.host);
      ok(rendered.length === 3, `providers: three entries must render three item parts (got ${rendered.length})`);
      const order = providersOf(m.host);
      ok(
        JSON.stringify(order) === JSON.stringify(['google', 'microsoft', 'apple']),
        `providers: the item parts must render in the declared order (got ${order.join(', ')})`,
      );
      for (const li of rendered) {
        const inner = li.querySelectorAll('[data-ui="social-login-button"]');
        ok(inner.length === 1, `providers: each item holds exactly one social-login-button (got ${inner.length})`);
      }
    } finally { await m.unmount(); }
  },

  // {"when":"intent='signIn'","observe":"the label part renders the provider's signIn message from providers.<id>.labels"}
  'social-login-group:2:prop:intent': async (_c, env) => {
    const m = await env.mount({ providers: [{ id: 'google' }, { id: 'microsoft' }], intent: 'signIn' });
    try {
      const labels = items(m.host).map((li) => li.querySelector('[data-part="label"]')?.textContent ?? null);
      ok(labels[0] === msg('googleSignIn'), `intent: intent='signIn' must render the google signIn message "${msg('googleSignIn')}" (got "${labels[0]}")`);
      ok(labels[1] === msg('microsoftSignIn'), `intent: intent='signIn' must render the microsoft signIn message "${msg('microsoftSignIn')}" (got "${labels[1]}")`);
    } finally { await m.unmount(); }
  },

  // {"when":"the group renders with any appearance","observe":"mono/brand render one full-width button per row at <= breakpoint.sm and equal-width columns above; minimal renders equal-width columns (two per row at <= breakpoint.sm); every row is component.social.height and every column is equal width"}
  'social-login-group:2:prop:appearance': async (_c, env) => {
    const providers = [{ id: 'google' }, { id: 'microsoft' }, { id: 'apple' }];
    // brand and mono: one full-width button per row at <= breakpoint.sm (grid-cols-1), equal-width columns above.
    for (const appearance of ['brand', 'mono'] as const) {
      const m = await env.mount({ providers, appearance });
      try {
        const root = groupRoot(m.host);
        ok(hasToken(root, 'grid'), `${appearance}: the root must lay the buttons out as a grid`);
        ok(hasToken(root, 'w-full'), `${appearance}: the group must fill its containing block's width`);
        ok(hasToken(root, 'grid-cols-1'), `${appearance}: one full-width button per row at <= breakpoint.sm (grid-cols-1)`);
        ok(hasToken(root, 'sm:grid-cols-2'), `${appearance}: equal-width columns above breakpoint.sm (sm:grid-cols-2 tracks are equal minmax(0,1fr))`);
        const rendered = items(m.host);
        ok(rendered.length === providers.length, `${appearance}: every provider renders an item (got ${rendered.length})`);
        for (const li of rendered) {
          const btn = li.querySelector('[data-ui="social-login-button"]') as HTMLElement | null;
          ok(btn && hasToken(btn, 'w-full'), `${appearance}: every button must be full-width within its column`);
          ok(btn && hasToken(btn, 'h-[var(--component-social-height)]'), `${appearance}: every button must render at component.social.height`);
        }
      } finally { await m.unmount(); }
    }
    // minimal: equal-width columns, two per row at <= breakpoint.sm (grid-cols-2).
    {
      const m = await env.mount({ providers, appearance: 'minimal' });
      try {
        const root = groupRoot(m.host);
        ok(hasToken(root, 'grid-cols-2'), 'minimal: two equal-width columns per row at <= breakpoint.sm (grid-cols-2)');
        ok(hasToken(root, 'sm:grid-cols-3'), 'minimal: equal-width columns above breakpoint.sm (sm:grid-cols-3 tracks are equal minmax(0,1fr))');
      } finally { await m.unmount(); }
    }
  },

  // {"when":"label is set","observe":"the group's aria-label is the label"}
  'social-login-group:2:prop:label': async (_c, env) => {
    const m = await env.mount({ providers: [{ id: 'google' }], label: 'Sign in options' });
    try {
      const name = groupRoot(m.host).getAttribute('aria-label');
      ok(name === 'Sign in options', `label: the group's aria-label must be the label prop (got "${name}")`);
    } finally { await m.unmount(); }
  },

  // {"via":"click","on":"item"}
  'social-login-group:2:event:onActivate': async (_c, env) => {
    const seen: unknown[] = [];
    const m = await env.mount({ providers: [{ id: 'google' }, { id: 'microsoft' }], onActivate: (p: unknown) => { seen.push(p); } });
    try {
      // The item's own control is the social-login-button it holds; clicking inside the item activates it.
      await click(buttons(m.host)[1]);
      ok(seen.length === 1, `onActivate: clicking an item fires onActivate exactly once (got ${seen.length})`);
      ok(seen[0] === 'microsoft', `onActivate: the payload is the activated provider id "microsoft" (got ${JSON.stringify(seen[0])})`);
    } finally { await m.unmount(); }
  },

  // {"element":"li","multiplicity":"many"}
  'social-login-group:2:part:item': async (_c, env) => {
    const m = await env.mount({ providers: [{ id: 'google' }, { id: 'microsoft' }, { id: 'apple' }] });
    try {
      const rendered = items(m.host);
      ok(rendered.length > 1, `item: the item part is declared many but ${rendered.length} render`);
      for (const li of rendered) ok(li.tagName.toLowerCase() === 'li', `item: the item part must be an li (got ${li.tagName.toLowerCase()})`);
    } finally { await m.unmount(); }
  },

  // "group"
  'social-login-group:2:a11y:role': async (c, env) => {
    const m = await env.mount({ providers: [{ id: 'google' }] });
    try {
      const role = groupRoot(m.host).getAttribute('role');
      ok(role === c.fact, `role: the group must carry role="${String(c.fact)}" (got "${role}")`);
    } finally { await m.unmount(); }
  },

  // "moves through the buttons in order"
  'social-login-group:2:keyboard:Tab': async (_c, env) => {
    const m = await env.mount({ providers: [{ id: 'google' }, { id: 'microsoft' }, { id: 'apple' }] });
    try {
      const btns = buttons(m.host) as HTMLButtonElement[];
      ok(btns.length === 3, `Tab: three providers must render three buttons (got ${btns.length})`);
      const doc = m.host.ownerDocument;
      for (const b of btns) {
        ok(b.tagName.toLowerCase() === 'button', `Tab: each item's control must be a native <button> (got ${b.tagName.toLowerCase()})`);
        ok(b.tabIndex === 0, `Tab: each button must sit in the tab order (got tabIndex ${b.tabIndex})`);
        ok(b.disabled === false, 'Tab: an enabled button is reachable by Tab');
        b.focus();
        ok(doc.activeElement === b, 'Tab: focus reaches each button');
      }
      // Tab moves in DOM order, and the items render in the providers' own order.
      ok(
        JSON.stringify(providersOf(m.host)) === JSON.stringify(['google', 'microsoft', 'apple']),
        'Tab: the buttons sit in the order the providers list them',
      );
    } finally { await m.unmount(); }
  },

  // "no motion"
  'social-login-group:2:motion:reducedMotion': async (_c, env) => {
    const m = await env.mount({ providers: [{ id: 'google' }, { id: 'microsoft' }, { id: 'apple' }] });
    try {
      const root = groupRoot(m.host);
      const owned = [root, ...root.querySelectorAll('*')] as HTMLElement[];
      const loose = owned.flatMap(ungatedMotion);
      ok(loose.length === 0, `reduced motion: every motion utility must be guarded by motion-safe: so motion is disabled when reduced (offenders: ${loose.join(', ')})`);
    } finally { await m.unmount(); }
  },

  // null
  'social-login-group:3:extra-props:SocialLoginGroup': async (_c, env) => {
    ok(JSON.stringify(DECLARED_PROPS) === JSON.stringify(['providers', 'intent', 'appearance', 'label']), 'the group declares providers, intent, appearance, label');
    const args = { providers: [{ id: 'google' }, { id: 'apple' }] };
    const base = await env.mount(args);
    const before = surfaceOf(base.host);
    await base.unmount();
    const extra = await env.mount({ ...args, variant: 'danger', orientation: 'vertical' });
    const after = surfaceOf(extra.host);
    await extra.unmount();
    ok(JSON.stringify(after) === JSON.stringify(before), 'extra-props: an undeclared prop must not change the declared frame (role, name, parts, providers)');
  },

  // null
  'social-login-group:3:extra-events:SocialLoginGroup': async (_c, env) => {
    const fired: string[] = [];
    const spy = (name: string) => () => { fired.push(name); };
    const m = await env.mount({
      providers: [{ id: 'google' }, { id: 'microsoft' }],
      onActivate: spy('onActivate'),
      onSelectProvider: spy('onSelectProvider'),
      onChooseProvider: spy('onChooseProvider'),
      onProviderActivate: spy('onProviderActivate'),
      onSignIn: spy('onSignIn'),
    });
    try {
      await click(buttons(m.host)[0]);
      ok(fired.includes('onActivate'), 'extra-events: the declared event onActivate must fire');
      const extra = fired.filter((f) => f !== 'onActivate');
      ok(extra.length === 0, `extra-events: driving the group may invoke only the declared events (fired: ${fired.join(', ') || 'none'})`);
    } finally { await m.unmount(); }
  },

  // null
  'social-login-group:3:extra-keys:SocialLoginGroup': async (_c, env) => {
    const writes: string[] = [];
    const proto = Storage.prototype;
    const origSet = proto.setItem;
    const origRemove = proto.removeItem;
    proto.setItem = function (k: string, v: string) { writes.push(String(k)); return origSet.call(this, k, v); };
    proto.removeItem = function (k: string) { writes.push(String(k)); return origRemove.call(this, k); };
    try {
      const m = await env.mount({ providers: [{ id: 'google' }, { id: 'microsoft' }] });
      try {
        await click(buttons(m.host)[0]);
        groupRoot(m.host).focus();
      } finally { await m.unmount(); }
    } finally {
      proto.setItem = origSet;
      proto.removeItem = origRemove;
    }
    ok(writes.length === 0, `extra-keys: the group declares keys: [], so a driven run must write none (wrote: ${writes.join(', ') || 'none'})`);
  },

  // {"kind":"fill","a":"root"}
  'social-login-group:geometry:fill': async (_c, env) => {
    const m = await env.mount({ providers: [{ id: 'google' }, { id: 'microsoft' }] });
    try {
      ok(hasToken(groupRoot(m.host), 'w-full'), 'fill: the group root (sizing.mode=fill) must carry the full-width utility, so its width is its container content width');
    } finally { await m.unmount(); }
  },

  // {"kind":"containing-block","a":"root"}
  'social-login-group:geometry:containing-block': async (_c, env) => {
    const m = await env.mount({ providers: [{ id: 'google' }, { id: 'microsoft' }] });
    try {
      const root = groupRoot(m.host);
      const position = getComputedStyle(root).position || 'static';
      if (position === 'fixed' || position === 'absolute') {
        // A pinned root resolves against its containing block, which must have extent (geometry.mjs:67).
        const box = root.parentElement?.getBoundingClientRect();
        ok(((box?.width ?? 0) * (box?.height ?? 0)) > 0, 'containing-block: a pinned root must resolve against a containing block with extent');
      } else {
        ok(position === 'static' || position === 'relative', 'containing-block: the root must stay in normal flow');
        ok(hasToken(root, 'w-full'), 'containing-block: the root must declare the width its grid fills');
      }
    } finally { await m.unmount(); }
  },
};
