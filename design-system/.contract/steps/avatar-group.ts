// Steps for avatar-group: one per prose fact. Each step asserts the fact its own case states.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act } from 'react';
import { expect } from 'vitest';
import { type Step } from '../runtime';

const GROUP = 'avatar-group';
/** The contract's declared props and events -- the whole of the component's own surface (contract.json). */
const DECLARED_PROPS = ['avatars', 'max', 'overlapSpacing'];
const DECLARED_EVENTS = ['onOverflowClick'];

/** The group's own root: the one element advertising `data-ui="avatar-group"`. */
const groupRoot = (host: HTMLElement): HTMLElement => {
  const root = host.querySelector('[data-ui="avatar-group"]');
  if (!root) throw new Error('avatar-group: the frame renders no [data-ui="avatar-group"] root');
  return root as HTMLElement;
};

/** The group's OWN parts. A composed Avatar carries `data-ui="avatar"`, so its label/badge/initials are the
 *  primitive's parts and not the group's; the group's own parts are the ones outside any avatar subtree. */
const groupParts = (host: HTMLElement, name: string): HTMLElement[] =>
  ([...groupRoot(host).querySelectorAll(`[data-part="${name}"]`)] as HTMLElement[]).filter(
    (el) => el.closest('[data-ui="avatar"]') === null,
  );

/** The declared surface a frame renders: its role, its own parts, and the +N badge's text. */
const surface = (host: HTMLElement) => ({
  role: groupRoot(host).getAttribute('role'),
  parts: ([...groupRoot(host).querySelectorAll('[data-part]')] as HTMLElement[])
    .filter((el) => el.closest('[data-ui="avatar"]') === null)
    .map((el) => el.getAttribute('data-part'))
    .sort(),
  badge: groupParts(host, 'badge')[0]?.textContent ?? null,
});

/** A motion utility: the classes an animation moves a box with. A design-system `ds-*` animation is gated in
 *  the stylesheet (@media (prefers-reduced-motion: no-preference), tailwind.css:147), so it is not one. */
const MOTION = /^(?:-?(?:scale|rotate|translate|skew)-|animate-|transition(?:-|$)|duration-|ease-|will-change-)/;
const ungatedMotion = (el: HTMLElement): string[] =>
  (el.getAttribute('class') ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .filter((token) => {
      const at = token.lastIndexOf(':');
      const base = at < 0 ? token : token.slice(at + 1);
      const prefixes = at < 0 ? [] : token.slice(0, at).split(':');
      return MOTION.test(base) && !base.startsWith('ds-') && !prefixes.includes('motion-safe');
    });

export const steps: Record<string, Step> = {
  // {"when":"the list is longer than the rendered slots","observe":"a badge part renders the +N overflow count"}
  'avatar-group:2:prop:avatars': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const avatars = (env.args.avatars as unknown[] | undefined) ?? [];
      const items = groupParts(m.host, 'item');
      // The fixture is longer than the frame has slots: seven avatars, the narrow cap of three.
      expect(items.length).toBeLessThan(avatars.length);
      const badge = groupParts(m.host, 'badge');
      expect(badge.length).toBe(1);
      const overflow = avatars.length - items.length;
      expect(badge[0].textContent).toBe(`+${overflow}`);
    } finally { await m.unmount(); }
  },
  // {"when":"max=3 and avatars has seven entries","observe":"three item parts render and the badge reads +4, its accessible name the count it stands for"}
  'avatar-group:2:prop:max': async (c, env) => {
    const m = await env.mount({ ...env.args, max: 3 });
    try {
      const items = groupParts(m.host, 'item');
      expect(items.length).toBe(3);
      const badge = groupParts(m.host, 'badge');
      expect(badge.length).toBe(1);
      expect(badge[0].textContent).toBe('+4');
      // The accessible name is the label the control renders; it contains the bare count it stands for (WCAG 2.5.3).
      const name = badge[0].getAttribute('aria-label') ?? badge[0].textContent ?? '';
      expect(name).toContain('4');
    } finally { await m.unmount(); }
  },
  // {"via":"activate","on":"badge"}
  'avatar-group:2:event:onOverflowClick': async (c, env) => {
    let calls = 0;
    const m = await env.mount({ ...env.args, onOverflowClick: () => { calls += 1; } });
    try {
      const badge = groupParts(m.host, 'badge')[0];
      expect(badge.tagName).toBe('BUTTON');
      await act(async () => { badge.click(); });
      expect(calls).toBe(1);
    } finally { await m.unmount(); }
  },
  // {"element":"span","multiplicity":"many"}
  'avatar-group:2:part:item': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const items = groupParts(m.host, 'item');
      expect(items.length).toBeGreaterThan(1);
      for (const el of items) expect(el.tagName).toBe('SPAN');
    } finally { await m.unmount(); }
  },
  // {"element":"button","multiplicity":"one"}
  'avatar-group:2:part:badge': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const badges = groupParts(m.host, 'badge');
      expect(badges.length).toBe(1);
      expect(badges[0].tagName).toBe('BUTTON');
    } finally { await m.unmount(); }
  },
  // {"element":"li","multiplicity":"many"}
  'avatar-group:2:part:member': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const members = groupParts(m.host, 'member');
      expect(members.length).toBeGreaterThan(1);
      for (const el of members) expect(el.tagName).toBe('LI');
    } finally { await m.unmount(); }
  },
  // "group"
  'avatar-group:2:a11y:role': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      expect(groupRoot(m.host).getAttribute('role')).toBe(c.fact);
    } finally { await m.unmount(); }
  },
  // "no motion"
  'avatar-group:2:motion:reducedMotion': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = groupRoot(m.host);
      const owned = ([root, ...root.querySelectorAll('*')] as HTMLElement[]).filter(
        (el) => el.closest('[data-ui="avatar"]') === null,
      );
      const loose = owned.flatMap(ungatedMotion);
      // The declared path is "no motion": every motion utility the group names is gated behind `motion-safe:`.
      expect(loose, 'the group names no motion utility outside `motion-safe:`').toEqual([]);
    } finally { await m.unmount(); }
  },
  // {"minW":44,"minH":44}
  'avatar-group:2:target:min': async (c, env) => {
    const { minW, minH } = c.fact as { minW: number; minH: number };
    const m = await env.mount(env.args);
    try {
      const badge = groupParts(m.host, 'badge')[0];
      expect(badge.tagName).toBe('BUTTON');
      // The +N control is the group's one target: its box is the field-height token, never a second literal.
      expect(badge.getAttribute('class') ?? '').toContain('size-[var(--component-field-height)]');
      const css = readFileSync(resolve(process.cwd(), 'tokens.css'), 'utf8');
      const field = /--component-field-height:\s*([\d.]+)px/.exec(css);
      const px = field ? Number(field[1]) : NaN;
      expect(minW).toBe(44);
      expect(minH).toBe(44);
      expect(px).toBeGreaterThanOrEqual(minW);
      expect(px).toBeGreaterThanOrEqual(minH);
    } finally { await m.unmount(); }
  },
  // null
  'avatar-group:3:extra-props:AvatarGroup': async (c, env) => {
    // The declared props are avatars and max (DECLARED_PROPS): an undeclared prop adds no declared part,
    // no role and no +N text -- the declared frame is unchanged by one.
    expect(DECLARED_PROPS).toEqual(['avatars', 'max', 'overlapSpacing']);
    const base = await env.mount(env.args);
    const before = surface(base.host);
    await base.unmount();
    const extra = await env.mount({ ...env.args, variant: 'danger' });
    const after = surface(extra.host);
    await extra.unmount();
    expect(after).toEqual(before);
  },
  // null
  'avatar-group:3:extra-events:AvatarGroup': async (c, env) => {
    // The declared events are onOverflowClick (DECLARED_EVENTS): activating the frame's control emits it and
    // nothing else -- a handler for an event the contract does not declare is never invoked.
    expect(DECLARED_EVENTS).toEqual(['onOverflowClick']);
    let declared = 0;
    let undeclared = 0;
    const m = await env.mount({
      ...env.args,
      onOverflowClick: () => { declared += 1; },
      onOverflowDoubleClick: () => { undeclared += 1; },
    });
    try {
      await act(async () => { groupParts(m.host, 'badge')[0].click(); });
      expect(declared).toBe(1);
      expect(undeclared).toBe(0);
    } finally { await m.unmount(); }
  },
  // null
  'avatar-group:3:extra-keys:AvatarGroup': async (c, env) => {
    // The contract declares no keys (keys: []): the frame routes no keystroke of its own, so the common
    // activation keys leave the declared state exactly as it was.
    const m = await env.mount(env.args);
    try {
      const root = groupRoot(m.host);
      const roster = root.querySelector('ul') as HTMLElement;
      const badge = groupParts(m.host, 'badge')[0];
      const before = roster.getAttribute('data-state');
      badge.focus();
      for (const key of ['Enter', ' ', 'Escape', 'ArrowDown', 'ArrowUp', 'Home', 'End']) {
        await act(async () => {
          badge.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
          root.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
        });
      }
      expect(roster.getAttribute('data-state')).toBe(before);
    } finally { await m.unmount(); }
  },
  // {"kind":"containing-block","a":"root"}
  'avatar-group:geometry:containing-block': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = groupRoot(m.host);
      const position = getComputedStyle(root).position;
      if (position === 'fixed' || position === 'absolute') {
        // A pinned root resolves against its containing block, which must have extent (geometry.mjs:67).
        const cb = (root.offsetParent as HTMLElement | null) ?? (root.parentElement as HTMLElement | null);
        const box = cb?.getBoundingClientRect();
        expect((box?.width ?? 0) * (box?.height ?? 0), 'the root containing block has extent').toBeGreaterThan(0);
      }
      // In flow or pinned, the root's containing block is the mount host -- never a collapsed wrapper.
      expect(root.parentElement).toBe(m.host);
    } finally { await m.unmount(); }
  },
};
