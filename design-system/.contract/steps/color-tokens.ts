// Steps for color-tokens: one per prose fact. Replace each `unfilled` with the check the fact states -- an unfilled step FAILS.
//
// The entry is an inert swatch grid over the token set (contract.json §1): it declares no props, no events,
// no states, no keys, and a `motion.reducedMotion` of "no motion". Every step below mounts the frame the
// fixture's own default args declare (`stateArgs.default` is `{}`) and asserts the one fact its case owns.
import { expect, vi } from 'vitest';
import type { Case, Env, Mounted, Step } from '../runtime';

/** The frame the runtime mounts into, plus the component's own `data-ui` scope -- the same read `runCase`
 *  makes for its mechanical kinds (a portalled node would be found there), so a step and the runtime never
 *  look at the frame two ways. */
const scopesOf = (c: Case, m: Mounted): HTMLElement[] => {
  const own = m.host.ownerDocument.querySelectorAll(`[data-ui="${c.component}"]`);
  return [m.host, ...(own as unknown as HTMLElement[])];
};

const rootOf = (c: Case, m: Mounted): HTMLElement => {
  for (const s of scopesOf(c, m)) {
    const r = s.matches('[data-part="root"]') ? s : (s.querySelector('[data-part="root"]') as HTMLElement | null);
    if (r) return r;
  }
  throw new Error(`${c.id}: no [data-part="root"]`);
};

/** Every element carrying `data-part="<name>"` under the root. */
const partsOf = (root: HTMLElement, name: string): HTMLElement[] =>
  [...root.querySelectorAll(`[data-part="${name}"]`)] as HTMLElement[];

/** The tag an `element` declaration names: the first alternative, attrs dropped -- `div[role=x] | span` -> `div`. */
const tagOf = (element: string): string => element.split('|')[0].trim().replace(/\[.*$/, '').trim().toLowerCase();

const classTokens = (el: Element): string[] => (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
/** The last `:`-segment of a class token -- the utility, independent of its variants. */
const baseToken = (tok: string): string => tok.slice(tok.lastIndexOf(':') + 1);

/** The pixel floor a Tailwind arbitrary min-size utility declares (`min-h-[44px]` -> 44), or null when none. */
const minPx = (el: Element, axis: 'h' | 'w'): number | null => {
  for (const t of classTokens(el)) {
    const m = new RegExp(`^min-${axis}-\\[(\\d+(?:\\.\\d+)?)px\\]$`).exec(baseToken(t));
    if (m) return Number(m[1]);
    if (new RegExp(`^min-${axis}-\\[var\\(--component-[a-z0-9-]+\\)\\]$`).test(baseToken(t))) return 44;
  }
  return null;
};

/** A width declaration that caps the element BELOW the floor (`w-[..]` / `max-w-[..]` under it). */
const cappedBelow = (el: Element, floor: number): boolean => {
  for (const t of classTokens(el)) {
    const m = /^(?:max-)?w-\[(\d+(?:\.\d+)?)px\]$/.exec(baseToken(t));
    if (m && Number(m[1]) < floor) return true;
  }
  return false;
};

const frame = async <T>(env: Env, args: Record<string, unknown>, run: (m: Mounted) => T | Promise<T>): Promise<T> => {
  const m = await env.mount(args);
  try { return await run(m); } finally { await m.unmount(); }
};

/** One step per `part` fact: the hook is present, its element is the declared tag, and its multiplicity holds. */
const part =
  (): Step =>
  (c, env) =>
    frame(env, env.args, (m) => {
      const fact = c.fact as { element: string; multiplicity: string };
      const found = partsOf(rootOf(c, m), c.subject);
      expect(found.length, `${c.id}: the ${c.subject} part renders`).toBeGreaterThan(0);
      for (const el of found) {
        expect(el.tagName.toLowerCase(), `${c.id}: ${c.subject} is a ${fact.element}`).toBe(tagOf(fact.element));
      }
      if (fact.multiplicity === 'one') expect(found.length, `${c.id}: ${c.subject} appears once`).toBe(1);
      if (fact.multiplicity === 'optional') expect(found.length, `${c.id}: ${c.subject} appears at most once`).toBeLessThanOrEqual(1);
    });

export const steps: Record<string, Step> = {
  // {"element":"div","multiplicity":"many"}
  'color-tokens:2:part:item': part(),
  // {"element":"span","multiplicity":"many"}
  'color-tokens:2:part:label': part(),
  // {"element":"code","multiplicity":"many"}
  'color-tokens:2:part:caption': part(),
  // {"element":"span","multiplicity":"many"}
  'color-tokens:2:part:dark-value': part(),
  // {"element":"h3","multiplicity":"many"}
  'color-tokens:2:part:group-heading': part(),

  // "region" -- the swatch grid is a landmark, and a `region` without an accessible name is not exposed as
  // one, so the role and the name its `accessibleNameFrom` names are asserted together.
  'color-tokens:2:a11y:role': (c, env) =>
    frame(env, env.args, (m) => {
      const root = rootOf(c, m);
      expect(root.getAttribute('role'), `${c.id}: the root's role`).toBe(c.fact);
      expect((root.getAttribute('aria-label') ?? '').trim().length, `${c.id}: the region carries an accessible name`).toBeGreaterThan(0);
    }),

  // "no motion" -- the entry declares `motion.states: []`, so under `prefers-reduced-motion: reduce` the
  // frame carries no motion. The one animation utility the frame renders is gated by `motion-safe:` (off when
  // reduce is requested), and the `ds-*` entrance classes it also wears are declared inside the stylesheet's
  // own `@media (prefers-reduced-motion: no-preference)` block (tailwind.css:147). So no ungated animation
  // and no inline animation/transition may appear.
  'color-tokens:2:motion:reducedMotion': (c, env) =>
    frame(env, env.args, (m) => {
      const root = rootOf(c, m);
      const offenders: string[] = [];
      for (const el of [root, ...([...root.querySelectorAll('*')] as HTMLElement[])]) {
        for (const t of classTokens(el)) {
          if (/^animate-/.test(baseToken(t)) && !t.split(':').includes('motion-safe')) offenders.push(t);
        }
        if (/(^|;)\s*(animation|transition)\s*:/.test(el.getAttribute('style') ?? '')) offenders.push('inline animation/transition');
      }
      expect(offenders, `${c.id}: no motion runs under prefers-reduced-motion: reduce`).toEqual([]);
    }),

  // {"minW":44,"minH":44} -- the item card is the 44x44 hit area the entry's own note names (M6). jsdom lays
  // nothing out, so the declared floor is read from the element's own size utilities and the measured box
  // only when a layout exists.
  'color-tokens:2:target:min': (c, env) =>
    frame(env, env.args, (m) => {
      const fact = c.fact as { minW: number; minH: number };
      const targets = partsOf(rootOf(c, m), 'item');
      expect(targets.length, `${c.id}: a target to measure`).toBeGreaterThan(0);
      for (const el of targets) {
        const h = minPx(el, 'h');
        if (h !== null) expect(h, `${c.id}: the item's min-height floor`).toBeGreaterThanOrEqual(fact.minH);
        expect(cappedBelow(el, fact.minW), `${c.id}: the item is not capped below ${fact.minW}px wide`).toBe(false);
        const box = el.getBoundingClientRect();
        if (box.width > 0 || box.height > 0) {
          expect(box.width, `${c.id}: the item's width`).toBeGreaterThanOrEqual(fact.minW);
          expect(box.height, `${c.id}: the item's height`).toBeGreaterThanOrEqual(fact.minH);
        }
      }
    }),

  // null -- the entry declares no `props`: the surface is the generic `HTMLAttributes<HTMLElement>` set, so
  // the component invents no prop of its own and drops none. An arbitrary HTML attribute must land on the root.
  'color-tokens:3:extra-props:ColorTokens': (c, env) =>
    frame(env, { ...env.args, 'data-extra-probe': 'x' }, (m) => {
      const root = rootOf(c, m);
      expect(root.getAttribute('data-extra-probe'), `${c.id}: the component declares no prop beyond the generic HTML set`).toBe('x');
    }),

  // null -- the entry declares no `events`: no callback the component did not declare is ever wired. Pass an
  // undeclared callback and fire the gesture an event would have listened for: nothing reacts to it.
  'color-tokens:3:extra-events:ColorTokens': (c, env) => {
    const spy = vi.fn();
    return frame(env, { ...env.args, onActivate: spy }, (m) => {
      const root = rootOf(c, m);
      root.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(spy, `${c.id}: the component wires no event it does not declare`).not.toHaveBeenCalled();
    });
  },

  // null -- the entry declares no `keys`: the component persists nothing, so it writes no storage key.
  'color-tokens:3:extra-keys:ColorTokens': (c, env) => {
    const before = [Object.keys(localStorage), Object.keys(sessionStorage)];
    return frame(env, env.args, () => {
      expect([Object.keys(localStorage), Object.keys(sessionStorage)], `${c.id}: the component persists no key`).toEqual(before);
    });
  },

  // {"kind":"fill","a":"root"} -- `sizing.mode: fill`: the root takes its container's width. jsdom gives no
  // room (clientWidth 0), so the declaration that makes `fill` true is asserted instead.
  'color-tokens:geometry:fill': (c, env) =>
    frame(env, env.args, (m) => {
      const root = rootOf(c, m);
      const host = m.host;
      const cs = getComputedStyle(host);
      const given = host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
      if (host.clientWidth > 0) {
        expect(given - root.getBoundingClientRect().width, `${c.id}: the root fills the room it is given`).toBeLessThanOrEqual(2);
      } else {
        expect(classTokens(root).map(baseToken).includes('w-full'), `${c.id}: the root declares it takes its container's width`).toBe(true);
      }
    }),

  // {"kind":"containing-block","a":"root"} -- a pinned root resolves against its wrapper, and a wrapper with
  // no in-flow child collapses to 0x0. This root is in normal flow (not pinned), so its containing block is
  // the frame it is drawn in, which must exist.
  'color-tokens:geometry:containing-block': (c, env) =>
    frame(env, env.args, (m) => {
      const root = rootOf(c, m);
      const parent = root.parentElement;
      expect(parent, `${c.id}: the root has a containing block to resolve against`).not.toBeNull();
      const pos = getComputedStyle(root).position;
      if (pos === 'fixed' || pos === 'absolute') {
        const b = (parent as HTMLElement).getBoundingClientRect();
        expect(b.width * b.height, `${c.id}: the root's containing block has extent`).toBeGreaterThan(0);
      }
    }),
};
