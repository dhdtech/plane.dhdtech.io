// Steps for icon: one per prose fact. Each step asserts the fact its own case states -- read off contract.json.
// jsdom lays nothing out and loads no stylesheet, so a declared paint is read off the carrier the frame names
// (the class the node carries) and a frame fact off the node itself. The Icon root IS the slot's <svg>; the glyph
// the pack draws is its own child <svg>, filled to the root's box.
import { act } from 'react';
import { type Env, type Step } from '../runtime';

type Frame = { host: HTMLElement; root: SVGSVGElement; glyph: SVGSVGElement | null; done: () => Promise<void> };

/** Mount one set of args and hand back the root, the glyph it draws, and the unmount. */
async function frame(env: Env, args: Record<string, unknown>): Promise<Frame> {
  const m = await env.mount(args);
  const root = m.host.querySelector('[data-part="root"]') as SVGSVGElement | null;
  const done = async () => { await m.unmount(); };
  if (!root) { await done(); throw new Error('the frame renders no [data-part="root"]'); }
  const glyph = root.querySelector('svg') as SVGSVGElement | null;
  return { host: m.host, root, glyph, done };
}

/** The element's className as a token set -- jsdom paints no Tailwind, so the carrier is the observable. */
const classes = (el: Element): string[] => (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);

/** The glyph's lucide name class, when the pack drew one. */
const glyphName = (glyph: SVGSVGElement | null): string => {
  const token = (glyph ? classes(glyph) : []).find((t) => t.startsWith('lucide-') && t !== 'lucide');
  return token ? token.slice('lucide-'.length) : '';
};

/** Dispatch inside `act` so the state an event sets is committed before the step reads the DOM back. */
const fire = (el: Element, ev: Event): Promise<void> => act(async () => { el.dispatchEvent(ev); });

/** A pointer event under whichever name the environment carries; the component only reads the type. */
const pointer = (type: string): Event =>
  typeof PointerEvent === 'function'
    ? new PointerEvent(type, { bubbles: true, cancelable: true })
    : new Event(type, { bubbles: true, cancelable: true });

export const steps: Record<string, Step> = {
  // {"when":"name='trash'","observe":"the root renders that glyph from the chosen pack"}
  'icon:2:prop:name': async (c, env) => {
    const { root, glyph, done } = await frame(env, { name: 'trash' });
    try {
      if (root.tagName.toLowerCase() !== 'svg') throw new Error(`${c.id}: the root is not an <svg> slot`);
      if (!glyph) throw new Error(`${c.id}: name=trash rendered no glyph inside the root`);
      if (glyphName(glyph) !== 'trash')
        throw new Error(`${c.id}: name=trash drew the "${glyphName(glyph) || '(none)'}" glyph, not the pack's trash`);
    } finally { await done(); }
    // A different name renders a different glyph from the same pack -- the glyph tracks `name`.
    const other = await frame(env, { name: 'check' });
    try {
      if (glyphName(other.glyph) !== 'check')
        throw new Error(`${c.id}: name=check drew the "${glyphName(other.glyph) || '(none)'}" glyph, not the pack's check`);
    } finally { await other.done(); }
    // A name the pack does not carry renders an empty box -- never a throw, never a stand-in glyph.
    const missing = await frame(env, { name: 'definitely-not-a-glyph' });
    try {
      if (missing.glyph) throw new Error(`${c.id}: an unknown name rendered a glyph (${glyphName(missing.glyph)}) instead of an empty box`);
    } finally { await missing.done(); }
  },

  // {"when":"size is set","observe":"the glyph's rendered box equals the slot's rendered box, not the pack's intrinsic size"}
  'icon:2:prop:size': async (c, env) => {
    // The token names the FLOOR the size is set: the pack's own grid is 24x24 (the glyph's viewBox), so the
    // observable that the box is the SLOT's and not the pack's is that the glyph is stretched to 100% on both
    // axes -- it fills whatever box the root's `icon.size.*` class names.
    const { root, glyph, done } = await frame(env, { name: 'trash', size: 'lg' });
    try {
      const cls = classes(root);
      if (!cls.includes('w-[var(--icon-size-lg)]') || !cls.includes('h-[var(--icon-size-lg)]'))
        throw new Error(`${c.id}: size=lg does not set the root to the icon.size.lg box (${cls.join(' ')})`);
      if (!glyph) throw new Error(`${c.id}: size=lg rendered no glyph to fill the slot`);
      if (glyph.getAttribute('width') !== '100%' || glyph.getAttribute('height') !== '100%')
        throw new Error(`${c.id}: the glyph is ${glyph.getAttribute('width')}x${glyph.getAttribute('height')}, not the slot's 100%x100%`);
    } finally { await done(); }
    // The default step is md, and the glyph fills it the same way.
    const md = await frame(env, { name: 'trash' });
    try {
      if (!classes(md.root).includes('w-[var(--icon-size-md)]'))
        throw new Error(`${c.id}: the default size is not the declared md step (${classes(md.root).join(' ')})`);
      if (md.glyph?.getAttribute('width') !== '100%')
        throw new Error(`${c.id}: the glyph does not fill the md slot`);
    } finally { await md.done(); }
  },

  // "img, or aria-hidden when decorative"
  'icon:2:a11y:role': async (c, env) => {
    // Named -- by `aria-label` or `aria-labelledby` -- the root is an `img` carrying that name.
    const labelled = await frame(env, { name: 'trash', 'aria-label': 'Delete' });
    try {
      if (labelled.root.getAttribute('role') !== 'img')
        throw new Error(`${c.id}: a labelled glyph carries role ${JSON.stringify(labelled.root.getAttribute('role'))}, not img`);
      if (labelled.root.getAttribute('aria-label') !== 'Delete')
        throw new Error(`${c.id}: the root does not carry the forwarded aria-label`);
    } finally { await labelled.done(); }
    const byId = await frame(env, { name: 'trash', 'aria-labelledby': 'some-id' });
    try {
      if (byId.root.getAttribute('role') !== 'img')
        throw new Error(`${c.id}: an aria-labelledby glyph is not the named img the contract declares`);
    } finally { await byId.done(); }
    // Unlabelled, the glyph is decorative: hidden from assistive tech, never a nameless image.
    const bare = await frame(env, { name: 'trash' });
    try {
      if (bare.root.getAttribute('aria-hidden') !== 'true')
        throw new Error(`${c.id}: the unlabelled glyph is not hidden from assistive tech (aria-hidden=${JSON.stringify(bare.root.getAttribute('aria-hidden'))})`);
      if (bare.root.getAttribute('role') === 'img')
        throw new Error(`${c.id}: the decorative glyph still announces itself as an img`);
    } finally { await bare.done(); }
  },

  // "no motion"
  'icon:2:motion:reducedMotion': async (c, env) => {
    // Every transform/animation the frame carries is opt-in behind `motion-safe:`, which Tailwind drops under
    // prefers-reduced-motion: an unguarded motion utility is motion that runs whatever the preference says.
    const { root, done } = await frame(env, { name: 'trash' });
    try {
      const loose = classes(root).filter(
        (t) => !t.startsWith('motion-safe:') && (/(?:^|[:\-])(?:scale|translate|rotate)-/.test(t) || /^animate-/.test(t) || /^transition(?:$|-)/.test(t)),
      );
      if (loose.length) throw new Error(`${c.id}: ${loose.join(', ')} runs regardless of the reduced-motion preference`);
    } finally { await done(); }
  },

  // {"minW":0,"minH":0}
  'icon:2:target:min': async (c, env) => {
    // The declared floor is 0x0 -- a glyph is not a touch target and claims no hit-area minimum. Any min-w/min-h
    // floor above the declared minimum is a target the contract does not grant.
    const fact = c.fact as { minW: number; minH: number };
    const { root, done } = await frame(env, { name: 'trash' });
    try {
      const joined = classes(root).join(' ');
      for (const [axis, floor] of [['w', fact.minW], ['h', fact.minH]] as const) {
        const m = new RegExp(`min-${axis}-\\[(\\d+)px\\]`).exec(joined);
        if (m && Number(m[1]) > floor)
          throw new Error(`${c.id}: the root claims a min-${axis} floor of ${m[1]}px, above the declared ${floor}`);
      }
    } finally { await done(); }
  },

  // null
  'icon:3:extra-props:Icon': async (c, env) => {
    // The entry declares `name` and `size` and nothing else. An undeclared prop is not swallowed -- it forwards
    // straight through to the root as a plain DOM attribute; the two declared props are consumed, not forwarded.
    const { root, done } = await frame(env, { name: 'trash', 'data-extra-prop': 'forwarded' });
    try {
      if (root.getAttribute('data-extra-prop') !== 'forwarded')
        throw new Error(`${c.id}: an undeclared prop was swallowed instead of forwarded to the root`);
    } finally { await done(); }
    const declared = await frame(env, { name: 'trash', size: 'lg' });
    try {
      if (declared.root.hasAttribute('size'))
        throw new Error(`${c.id}: the consumed size prop leaked onto the root as a DOM attribute`);
    } finally { await declared.done(); }
  },

  // null
  'icon:3:extra-events:Icon': async (c, env) => {
    // `events[]` is empty: the component owns no event surface. Drive every gesture and record every callback the
    // component vocabulary could carry; anything that fires is an extra the contract declares none of.
    const fired: string[] = [];
    const spy = (name: string) => () => { fired.push(name); };
    const { root, done } = await frame(env, {
      name: 'trash',
      onActivate: spy('onActivate'), onSelect: spy('onSelect'), onOpenChange: spy('onOpenChange'),
      onDismiss: spy('onDismiss'), onNavigate: spy('onNavigate'), onToggle: spy('onToggle'), onChange: spy('onChange'),
    });
    try {
      const before = root.outerHTML;
      await fire(root, new MouseEvent('click', { bubbles: true, cancelable: true }));
      await fire(root, pointer('pointerdown'));
      await fire(root, pointer('pointerup'));
      await fire(root, new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      if (root.outerHTML !== before) throw new Error(`${c.id}: an interaction changed a frame the entry declares no events for`);
    } finally { await done(); }
    if (fired.length) throw new Error(`${c.id}: the component invoked undeclared event(s) ${[...new Set(fired)].join(', ')}`);
  },

  // null
  'icon:3:extra-keys:Icon': async (c, env) => {
    // `keys[]` is empty: the root takes no keyboard surface of its own -- not focusable, no key role -- and no
    // persistence key is written when the frame is driven.
    const written: string[] = [];
    const orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (this: Storage, k: string, v: string) { written.push(k); return orig.call(this, k, v); };
    try {
      const { root, done } = await frame(env, { name: 'trash' });
      try {
        if (root.hasAttribute('tabindex')) throw new Error(`${c.id}: the root carries tabindex="${root.getAttribute('tabindex')}" although the entry declares no keys`);
        if (root.tabIndex >= 0) throw new Error(`${c.id}: the root is focusable (tabIndex ${root.tabIndex}) although the entry declares no keys`);
        if (['button', 'link', 'textbox', 'tab', 'switch'].includes(root.getAttribute('role') ?? ''))
          throw new Error(`${c.id}: the root carries the interactive role "${root.getAttribute('role')}" although the entry declares no keys`);
        root.focus();
        if (root.ownerDocument.activeElement === root) throw new Error(`${c.id}: the root takes focus although the entry declares no keys`);
        await fire(root, new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      } finally { await done(); }
    } finally { Storage.prototype.setItem = orig; }
    if (written.length) throw new Error(`${c.id}: the component writes persistence key(s) the contract declares none of: ${[...new Set(written)].join(', ')}`);
  },

  // {"kind":"glyph","a":"root"}
  'icon:geometry:glyph': async (c, env) => {
    // The pair names the root: the root IS the glyph box, and the pack's glyph is drawn inside it on its own grid
    // (a viewBox) at the slot's full box -- the glyph the root renders.
    const { root, glyph, done } = await frame(env, { name: 'trash' });
    try {
      if (root.tagName.toLowerCase() !== 'svg') throw new Error(`${c.id}: the root a glyph pair names is not an <svg>`);
      if (!glyph) throw new Error(`${c.id}: the root renders no glyph`);
      if (glyph.parentElement !== root) throw new Error(`${c.id}: the glyph is not drawn inside the root`);
      if (!(glyph.getAttribute('viewBox') ?? '').length) throw new Error(`${c.id}: the glyph has no viewBox -- it is not drawn on its own grid`);
      if (glyph.getAttribute('width') !== '100%' || glyph.getAttribute('height') !== '100%')
        throw new Error(`${c.id}: the glyph does not fill the root's box`);
    } finally { await done(); }
  },

  // {"kind":"containing-block","a":"root"}
  'icon:geometry:containing-block': async (c, env) => {
    // The pair names the root: every part resolves against it. The glyph's box is the root's box (it is a direct
    // child stretched to 100%), and the root sits in normal flow -- it resolves against its parent, not the page.
    const { root, glyph, done } = await frame(env, { name: 'trash' });
    try {
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position))
        throw new Error(`${c.id}: the root is pinned, so it resolves against a block rather than containing its own parts`);
      if (!glyph) throw new Error(`${c.id}: the root contains no glyph to anchor`);
      if (glyph.closest('[data-part="root"]') !== root)
        throw new Error(`${c.id}: the glyph does not resolve inside the root's containing block`);
      if (glyph.getAttribute('width') !== '100%' || glyph.getAttribute('height') !== '100%')
        throw new Error(`${c.id}: the glyph does not resolve its box against the root (100%x100% of the containing block)`);
    } finally { await done(); }
  },
};
