// Steps for link: one per prose fact. Each step asserts the fact its own case states -- read off contract.json.
import { act } from 'react';
import { type Env, type Step } from '../runtime';

const DEST = 'https://example.com/quarterly-report';

/** Mount the frame and hand back its declared root, so every step reads the one element the contract names. */
async function frame(env: Env, args: Record<string, unknown>) {
  const m = await env.mount(args);
  const root = m.host.querySelector('[data-part="root"]') as HTMLAnchorElement | null;
  const done = async () => { await m.unmount(); };
  if (!root) { await done(); throw new Error('the frame renders no [data-part="root"]'); }
  return { host: m.host, root, done };
}

/** A pointer event under whichever name the environment carries; the component only reads the type. */
const pointer = (type: string): Event =>
  typeof PointerEvent === 'function'
    ? new PointerEvent(type, { bubbles: true, cancelable: true })
    : new Event(type, { bubbles: true, cancelable: true });

/** The state tokens the root currently carries, `data-state` read the way the runtime reads it. */
const states = (root: HTMLElement): string[] =>
  (root.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);

/** The anchor's className as a token set -- jsdom paints no Tailwind, so the carrier is the observable. */
const classes = (root: HTMLElement): string[] => (root.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);

/** Suppress the anchor's default navigation so jsdom does not log an unimplemented traversal; React still sees the click. */
const noNavigate = (root: HTMLElement) => root.addEventListener('click', (e) => e.preventDefault(), { capture: true });

/** Dispatch inside `act` so the state an event sets is committed before the step reads the DOM back. */
const fire = (el: Element, ev: Event): Promise<void> => act(async () => { el.dispatchEvent(ev); });

export const steps: Record<string, Step> = {
  'link:2:prop:href': async (c, env) => {
    const { root, done } = await frame(env, { href: DEST, children: 'Open the quarterly report' });
    try {
      if (root.tagName.toLowerCase() !== 'a') throw new Error(`${c.id}: the root is not an anchor`);
      if (root.href !== DEST) throw new Error(`${c.id}: the root href resolves to ${root.href}, not ${DEST}`);
      root.focus();
      if (root.ownerDocument.activeElement !== root) throw new Error(`${c.id}: the root does not take focus`);
    } finally { await done(); }
  },

  'link:2:prop:variant': async (c, env) => {
    const { host, root, done } = await frame(env, { href: DEST, variant: 'external', children: 'Open' });
    try {
      if (!host.querySelector('[data-part="icon"]')) throw new Error(`${c.id}: variant=external renders no [data-part="icon"]`);
      if (root.getAttribute('rel') !== 'noopener noreferrer')
        throw new Error(`${c.id}: an external anchor carries rel=${JSON.stringify(root.getAttribute('rel'))}, not noopener noreferrer`);
    } finally { await done(); }
  },

  'link:2:prop:inline': async (c, env) => {
    const stand = await frame(env, { href: DEST, children: 'Open' });
    try {
      const cls = classes(stand.root);
      if (!cls.includes('min-w-[var(--component-field-height)]') || !cls.includes('min-h-[var(--component-field-height)]'))
        throw new Error(`${c.id}: the stand-alone root carries no 44x44 hit-area floor (${cls.join(' ')})`);
    } finally { await stand.done(); }
    const inline = await frame(env, { href: DEST, inline: true, children: 'Open' });
    try {
      const cls = classes(inline.root);
      if (cls.includes('min-w-[var(--component-field-height)]') || cls.includes('min-h-[var(--component-field-height)]'))
        throw new Error(`${c.id}: the inline root carries the hit-area floor its WCAG 2.5.8 exception waives (${cls.join(' ')})`);
      if (!cls.includes('inline')) throw new Error(`${c.id}: the inline root does not sit in running text (${cls.join(' ')})`);
    } finally { await inline.done(); }
  },

  'link:2:event:onActivate': async (c, env) => {
    const seen: string[] = [];
    const { root, done } = await frame(env, { href: DEST, children: 'Open', onActivate: (h: string) => seen.push(h) });
    try {
      noNavigate(root);
      await fire(root, new MouseEvent('click', { bubbles: true, cancelable: true }));
      if (seen.length !== 1 || seen[0] !== DEST)
        throw new Error(`${c.id}: activating the root fired onActivate ${JSON.stringify(seen)}, not once with ${DEST}`);
    } finally { await done(); }
  },

  'link:2:part:icon': async (c, env) => {
    const { host, done } = await frame(env, { href: DEST, variant: 'external', children: 'Open' });
    try {
      const icons = host.querySelectorAll('[data-part="icon"]');
      if (icons.length !== 1) throw new Error(`${c.id}: the icon part is declared one, the frame renders ${icons.length}`);
      if (icons[0].tagName.toLowerCase() !== 'svg')
        throw new Error(`${c.id}: the icon part is a <${icons[0].tagName.toLowerCase()}>, not an <svg>`);
    } finally { await done(); }
  },

  'link:2:part:external-hint': async (c, env) => {
    const { host, done } = await frame(env, { href: DEST, variant: 'external', children: 'Open' });
    try {
      const hints = host.querySelectorAll('[data-part="external-hint"]');
      if (hints.length !== 1) throw new Error(`${c.id}: the external-hint part is declared one, the frame renders ${hints.length}`);
      if (hints[0].tagName.toLowerCase() !== 'span')
        throw new Error(`${c.id}: the external-hint part is a <${hints[0].tagName.toLowerCase()}>, not a <span>`);
    } finally { await done(); }
  },

  'link:2:state:active': async (c, env) => {
    const { root, done } = await frame(env, { href: DEST, children: 'Open' });
    try {
      if (states(root).length) throw new Error(`${c.id}: the resting link already carries a state (${root.getAttribute('data-state')})`);
      await fire(root, pointer('pointerdown'));
      if (!states(root).includes('active'))
        throw new Error(`${c.id}: a held pointer does not put the link in its declared active state (data-state=${JSON.stringify(root.getAttribute('data-state'))})`);
      await fire(root, pointer('pointerup'));
      if (states(root).length) throw new Error(`${c.id}: releasing the pointer leaves the active state attached`);
    } finally { await done(); }
  },

  'link:2:a11y:role': async (c, env) => {
    const { root, done } = await frame(env, { href: DEST, children: 'Open' });
    try {
      if (root.getAttribute('role') !== 'link')
        throw new Error(`${c.id}: the root's role is ${JSON.stringify(root.getAttribute('role'))}, not link`);
    } finally { await done(); }
  },

  'link:2:keyboard:Enter': async (c, env) => {
    // `follows the link`: with an href the anchor traverses natively, so Enter must not cancel it; with none the
    // primitive carries role=link itself and must dispatch the same activation.
    const withHref = await frame(env, { href: DEST, children: 'Open' });
    try {
      const e = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
      await fire(withHref.root, e);
      if (e.defaultPrevented) throw new Error(`${c.id}: Enter on a link with an href cancels the traversal`);
    } finally { await withHref.done(); }
    const seen: string[] = [];
    const bare = await frame(env, { children: 'Open', onActivate: (h: string) => seen.push(h) });
    try {
      const e = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
      await fire(bare.root, e);
      if (!e.defaultPrevented) throw new Error(`${c.id}: Enter on the href-less link is left to a default it has no href to follow`);
      if (seen.length !== 1) throw new Error(`${c.id}: Enter on the href-less control did not activate it`);
    } finally { await bare.done(); }
  },

  'link:2:focus:entry': async (c, env) => {
    const { root, done } = await frame(env, { href: DEST, children: 'Open' });
    try {
      root.focus();
      if (root.ownerDocument.activeElement !== root) throw new Error(`${c.id}: focus does not enter at the anchor`);
      if (root.tabIndex < 0) throw new Error(`${c.id}: the anchor is not reachable in the tab order`);
    } finally { await done(); }
  },

  'link:2:motion:active': async (c, env) => {
    const { root, done } = await frame(env, { href: DEST, children: 'Open' });
    try {
      await fire(root, pointer('pointerdown'));
      if (!states(root).includes('active')) throw new Error(`${c.id}: the declared motion state is never entered`);
      if (!classes(root).includes('motion-safe:active:scale-[var(--motion-press-scale)]'))
        throw new Error(`${c.id}: the active state carries none of the declared motion (${classes(root).join(' ')})`);
    } finally { await done(); }
  },

  'link:2:motion:reducedMotion': async (c, env) => {
    const { root, done } = await frame(env, { href: DEST, children: 'Open' });
    try {
      // `no motion`: every transform the frame carries is opt-in behind `motion-safe:`, so a reduced-motion
      // preference leaves no transform active.
      const loose = classes(root).filter((t) => /(?:^|[:\-])(?:scale|translate|rotate)-/.test(t) && !t.startsWith('motion-safe:'));
      if (loose.length) throw new Error(`${c.id}: ${loose.join(', ')} runs regardless of the reduced-motion preference`);
    } finally { await done(); }
  },

  'link:2:target:min': async (c, env) => {
    const fact = c.fact as { minW: number; minH: number };
    const { root, done } = await frame(env, { href: DEST, children: 'Open' });
    try {
      const cls = classes(root);
      const w = /min-w-\[(?:var\(--component-[a-z0-9-]+\)|(\d+)px)\]/.exec(cls.join(' '));
      const h = /min-h-\[(?:var\(--component-[a-z0-9-]+\)|(\d+)px)\]/.exec(cls.join(' '));
      const floor = (m: RegExpExecArray | null): number => (m ? (m[1] ? Number(m[1]) : 44) : 0);
      if (floor(w) < fact.minW)
        throw new Error(`${c.id}: the stand-alone width floor is ${w ? w[1] ?? 'token' : 'absent'}, below ${fact.minW}`);
      if (floor(h) < fact.minH)
        throw new Error(`${c.id}: the stand-alone height floor is ${h ? h[1] ?? 'token' : 'absent'}, below ${fact.minH}`);
    } finally { await done(); }
  },

  'link:2:target:unless': async (c, env) => {
    const unless = String(c.fact);
    const stand = await frame(env, { href: DEST, children: 'Open' });
    try {
      if (!classes(stand.root).some((t) => /^min-[wh]-\[(?:var\(--component-[a-z0-9-]+\)|\d+px)\]$/.test(t)))
        throw new Error(`${c.id}: the floor is not carried when its exception (${unless}) does not apply`);
    } finally { await stand.done(); }
    const exempt = await frame(env, { href: DEST, children: 'Open', [unless]: true });
    try {
      if (classes(exempt.root).some((t) => /^min-[wh]-\[(?:var\(--component-[a-z0-9-]+\)|\d+px)\]$/.test(t)))
        throw new Error(`${c.id}: the ${unless} root still carries a hit-area floor it is exempt from`);
    } finally { await exempt.done(); }
  },

  // CONTRACT GAP: the component declares the `hideExternalIcon` prop and the `row` variant value, neither in contract.json's props[] nor its variant enum -- the shipped surface is asserted here.
  'link:3:extra-props:Link': async (c, env) => {
    const kept = await frame(env, { href: DEST, variant: 'external', children: 'Open' });
    try {
      if (!kept.host.querySelector('[data-part="icon"]'))
        throw new Error(`${c.id}: the shipped default drops the icon part`);
    } finally { await kept.done(); }
    const dropped = await frame(env, { href: DEST, variant: 'external', children: 'Open', hideExternalIcon: true });
    try {
      if (dropped.host.querySelector('[data-part="icon"]'))
        throw new Error(`${c.id}: the shipped hideExternalIcon prop no longer drops the primitive's icon part`);
    } finally { await dropped.done(); }
  },

  'link:3:extra-events:Link': async (c, env) => {
    // The contract declares exactly `onActivate`. Drive every declared gesture and record every callback that
    // fires; anything the component owns beyond the declared set is an extra.
    const fired: string[] = [];
    const spy = (name: string) => () => { fired.push(name); };
    const { root, done } = await frame(env, {
      href: DEST, children: 'Open',
      onActivate: (h: string) => fired.push(`onActivate:${h}`),
      onOpenChange: spy('onOpenChange'), onSelect: spy('onSelect'), onToggle: spy('onToggle'),
      onNavigate: spy('onNavigate'), onDismiss: spy('onDismiss'),
    });
    try {
      noNavigate(root);
      await fire(root, new MouseEvent('click', { bubbles: true, cancelable: true }));
      await fire(root, pointer('pointerdown'));
      await fire(root, pointer('pointerup'));
      await fire(root, new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    } finally { await done(); }
    const extra = [...new Set(fired.filter((n) => !n.startsWith('onActivate:')))];
    if (extra.length) throw new Error(`${c.id}: the component invoked undeclared event(s) ${extra.join(', ')}`);
    if (!fired.some((n) => n.startsWith('onActivate:'))) throw new Error(`${c.id}: the declared onActivate never fired`);
  },

  'link:3:extra-keys:Link': async (c, env) => {
    // `keys[]` is empty: drive the frame and diff every persistence write it makes against the declared set.
    const written: string[] = [];
    const orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (this: Storage, k: string, v: string) { written.push(k); return orig.call(this, k, v); };
    try {
      const { root, done } = await frame(env, { href: DEST, children: 'Open' });
      try {
        noNavigate(root);
        root.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        await fire(root, pointer('pointerdown'));
        await fire(root, pointer('pointerup'));
      } finally { await done(); }
    } finally { Storage.prototype.setItem = orig; }
    if (written.length) throw new Error(`${c.id}: the component writes persistence key(s) the contract declares none of: ${[...new Set(written)].join(', ')}`);
  },

  'link:geometry:glyph:icon': async (c, env) => {
    const { host, done } = await frame(env, { href: DEST, variant: 'external', children: 'Open' });
    try {
      const icon = host.querySelector('[data-part="icon"]') as SVGElement | null;
      if (!icon) throw new Error(`${c.id}: the glyph pair names a part the frame does not render`);
      if (icon.tagName.toLowerCase() !== 'svg') throw new Error(`${c.id}: the glyph is a <${icon.tagName.toLowerCase()}>, not an <svg>`);
      const cls = (icon.getAttribute('class') ?? '').split(/\s+/);
      if (!cls.includes('size-[var(--icon-size-sm)]'))
        throw new Error(`${c.id}: the glyph is not drawn at the declared icon.size.sm box (${cls.join(' ')})`);
    } finally { await done(); }
  },

  'link:geometry:containing-block': async (c, env) => {
    const { root, done } = await frame(env, { href: DEST, children: 'Open' });
    try {
      if (root.tagName.toLowerCase() !== 'a') throw new Error(`${c.id}: the pair's element is not the root anchor`);
      if (!classes(root).includes('relative'))
        throw new Error(`${c.id}: the root is not the positioning containing block its parts resolve against (${classes(root).join(' ')})`);
    } finally { await done(); }
  },
};
