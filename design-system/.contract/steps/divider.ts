// Steps for divider: one per prose fact. Each entry runs the check its case states -- no `unfilled` is left.
import { expect } from 'vitest';
import { type Step } from '../runtime';

const rootOf = (host: HTMLElement) => host.querySelector('[data-part="root"]') as HTMLElement | null;
const labelOf = (host: HTMLElement) => host.querySelector('[data-part="label"]') as HTMLElement | null;
const attr = (el: Element, name: string) => el.getAttribute(name);
/** Drive the frame the way a pointer and a keyboard would, so an extra event/callback has a chance to fire. */
const drive = (el: HTMLElement) => {
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  el.dispatchEvent(new Event('focus', { bubbles: true }));
};

export const steps: Record<string, Step> = {
  // {"when":"label is set","observe":"the label part renders between the two rule segments and becomes the separator's accessible name"}
  'divider:2:prop:label': async (c, env) => {
    const m = await env.mount({ label: 'Section' });
    try {
      const root = rootOf(m.host);
      const label = labelOf(m.host);
      expect(root, 'the root is in the frame').not.toBeNull();
      expect(label, 'the label part renders when label is set').not.toBeNull();
      expect(label!.textContent, 'the label part carries the label text').toBe('Section');
      // The label is the node the two rule segments are split around: it sits on the rule, after the root.
      expect(root!.nextElementSibling, 'the label renders on the rule, after the root').toBe(label);
      // "becomes the separator's accessible name": the root names itself by the label part, whose text is
      // the whole word -- `aria-labelledby` to the label element IS the declared name path.
      expect(attr(root!, 'aria-labelledby'), "the root's aria-labelledby names the label part").toBe(label!.id);
    } finally { await m.unmount(); }
  },
  // {"when":"inset=start","observe":"the rule's start edge is inset by the spacing token while the end edge stays flush"}
  'divider:2:prop:inset': async (c, env) => {
    // The rule is the root's own `::before`, so the inset it declares is the token utility on the root.
    const classesAt = async (inset: string): Promise<string[]> => {
      const m = await env.mount({ inset });
      try { return [...rootOf(m.host)!.classList]; } finally { await m.unmount(); }
    };
    const none = await classesAt('none');
    expect(none, 'no inset leaves both rule edges flush').toContain('before:inset-x-0');
    const start = await classesAt('start');
    expect(start, "inset=start insets the rule's start edge by the spacing token").toContain('before:start-5');
    expect(start, "inset=start keeps the rule's end edge flush").toContain('before:end-0');
    expect(start, 'inset=start is not the un-inset rule').not.toContain('before:inset-x-0');
  },
  // {"part":"root","element":"hr[role=separator]","attr":"role=separator"}
  'divider:2:attr:root[role=separator]': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host)!;
      expect(root.tagName.toLowerCase(), 'the declared element is an hr').toBe('hr');
      expect(attr(root, 'role'), 'the declared attribute is role=separator').toBe('separator');
    } finally { await m.unmount(); }
  },
  // {"element":"span","multiplicity":"one"}
  'divider:2:part:label': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const labels = m.host.querySelectorAll('[data-part="label"]');
      expect(labels.length, 'exactly one label part renders').toBe(1);
      expect((labels[0] as HTMLElement).tagName.toLowerCase(), 'the label part is a span').toBe('span');
    } finally { await m.unmount(); }
  },
  // "separator"
  'divider:2:a11y:role': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host)!;
      expect(attr(root, 'role'), 'the root carries the declared role').toBe('separator');
      expect(root.tagName.toLowerCase(), 'the role rides the element the contract names').toBe('hr');
    } finally { await m.unmount(); }
  },
  // "no motion"
  'divider:2:motion:reducedMotion': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host)!;
      const label = labelOf(m.host)!;
      // "no motion": the frame attaches no transition/animation outside a `motion-safe:` guard, so under
      // `prefers-reduced-motion: reduce` nothing animates. The `ds-*` ambient classes it also carries are
      // themselves declared only inside the `no-preference` media query (tailwind.css), so they are inert.
      for (const el of [root, label]) {
        const unguarded = [...el.classList].filter((t) => /^(transition|animate)(-|$)/.test(t));
        expect(unguarded, 'no motion utility is attached outside a motion-safe: guard').toEqual([]);
        expect(el.style.animation, 'no inline animation is attached').toBe('');
        expect(el.style.transition, 'no inline transition is attached').toBe('');
      }
    } finally { await m.unmount(); }
  },
  // {"minW":0,"minH":0}
  'divider:2:target:min': async (c, env) => {
    const { minW, minH } = c.fact as { minW: number; minH: number };
    const m = await env.mount(env.args);
    try {
      const box = rootOf(m.host)!.getBoundingClientRect();
      expect(box.width, `the root meets the declared ${minW}px minimum width`).toBeGreaterThanOrEqual(minW);
      expect(box.height, `the root meets the declared ${minH}px minimum height`).toBeGreaterThanOrEqual(minH);
    } finally { await m.unmount(); }
  },
  // null
  'divider:3:extra-props:Divider': async (c, env) => {
    const m = await env.mount({ variant: 'subtle', label: 'X', inset: 'both', 'data-probe': 'forwards' });
    try {
      const root = rootOf(m.host)!;
      // No extras: the three declared props are CONSUMED by the component and never leaked onto the node...
      for (const p of ['variant', 'label', 'inset']) {
        expect(root.hasAttribute(p), `the declared prop ${p} is consumed, never leaked onto the node`).toBe(false);
      }
      // ...and a prop the contract does not declare is forwarded verbatim, never interpreted -- there is no
      // concealed fourth prop handler on the component.
      expect(attr(root, 'data-probe'), 'a prop the contract does not declare is forwarded verbatim').toBe('forwards');
    } finally { await m.unmount(); }
  },
  // null
  'divider:3:extra-events:Divider': async (c, env) => {
    const fired: string[] = [];
    // Probes are callback names the contract does NOT declare and React does not treat as DOM events, so a
    // fire is the component inventing an event of its own.
    const args: Record<string, unknown> = {};
    for (const p of ['onOpen', 'onClose', 'onToggle', 'onValueChange', 'onSelect', 'onDismiss', 'onSubmit']) {
      args[p] = () => fired.push(p);
    }
    const m = await env.mount(args);
    try { drive(rootOf(m.host)!); } finally { await m.unmount(); }
    expect(fired, 'the component invokes no callback the contract does not declare').toEqual([]);
  },
  // null
  'divider:3:extra-keys:Divider': async (c, env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      const m = await env.mount({ label: 'Section', variant: 'subtle', inset: 'both' });
      try { drive(rootOf(m.host)!); } finally { await m.unmount(); }
    } finally {
      proto.setItem = setItem;
    }
    expect(written, 'the component persists no key the contract does not declare').toEqual([]);
  },
  // {"kind":"fill","a":"root"}
  'divider:geometry:fill': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const host = m.host;
      const root = rootOf(host)!;
      // The room the frame is given is the host's content box (the read `geometryPlay` makes).
      const cs = getComputedStyle(host);
      const given = host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
      expect(given - root.getBoundingClientRect().width, 'the root fills the room it is given').toBeLessThanOrEqual(2);
    } finally { await m.unmount(); }
  },
  // {"kind":"containing-block","a":"root"}
  'divider:geometry:containing-block': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host)!;
      expect(root.parentElement, 'the root is inside a containing block').not.toBeNull();
      // A pinned root resolves against its wrapper: a wrapper with no extent lands the layer off-canvas while
      // every role assertion still passes. An in-flow root has nothing to pin, so the pair is vacuous for it.
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        const box = root.parentElement!.getBoundingClientRect();
        expect(box.width * box.height, 'the root containing block has extent').toBeGreaterThan(0);
      }
    } finally { await m.unmount(); }
  },
};
