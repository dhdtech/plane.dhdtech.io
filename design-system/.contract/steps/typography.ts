// Steps for typography: one per prose fact. Each step asserts the fact its own case states against the
// shipped frame; a case is never skipped. Nothing is imported from the component -- the mount is the frame.
import { type Case, type Env, type Step } from '../runtime';

const fail = (msg: string): never => { throw new Error(msg); };
const tag = (el: HTMLElement): string => el.tagName.toLowerCase();

/** Mount the fixture's resting frame, read it, always unmount -- the same host the runtime's cases use. */
const inFrame = async <T,>(env: Env, fn: (host: HTMLElement) => T): Promise<T> => {
  const m = await env.mount(env.args);
  try { return fn(m.host); } finally { await m.unmount(); }
};

const inFrameWith = async <T,>(env: Env, args: Record<string, unknown>, fn: (host: HTMLElement) => T): Promise<T> => {
  const m = await env.mount({ ...env.args, ...args });
  try { return fn(m.host); } finally { await m.unmount(); }
};

const nodes = (host: HTMLElement, part: string): HTMLElement[] =>
  Array.from(host.querySelectorAll(`[data-part="${part}"]`)) as HTMLElement[];

const rootOf = (host: HTMLElement, c: Case): HTMLElement => {
  const root = host.matches('[data-part="root"]') ? host : (host.querySelector('[data-part="root"]') as HTMLElement | null);
  if (!root) fail(`${c.id}: no [data-part="root"] in the frame`);
  return root;
};

/** Every element of the frame, the mount host included. */
const frame = (host: HTMLElement): HTMLElement[] => [host, ...(Array.from(host.querySelectorAll('*')) as HTMLElement[])];

/** One declared part: every instance renders the declared element, and a `many` part renders more than one. */
const declaredPart = (part: string, element: string, multiplicity: 'one' | 'many' | 'optional'): Step =>
  async (c, env) => inFrame(env, (host) => {
    const found = nodes(host, part);
    if (found.length === 0) fail(`${c.id}: the frame renders no [data-part="${part}"]`);
    if (multiplicity === 'many' && found.length < 2) fail(`${c.id}: the declared many ${part} renders only ${found.length}`);
    for (const el of found) if (tag(el) !== element) fail(`${c.id}: [data-part="${part}"] renders <${tag(el)}>, not <${element}>`);
  });

export const steps: Record<string, Step> = {
  // {"when":"section is set","observe":"section=scale renders the 9-40 px size ramp and 300-800 weight matrix, headings renders heading levels 1-6, captions renders caption md/sm/xs, prose renders a prose specimen and icon renders an icon-font glyph specimen, each row keeping its specimen and metric captions"}
  'typography:2:prop:section': async (c, env) => {
    const labelsFor = (section: string) =>
      inFrameWith(env, { section }, (host) => nodes(host, 'label').map((el) => (el.textContent ?? '').trim()));
    const specimensFor = (section: string) =>
      inFrameWith(env, { section }, (host) => nodes(host, 'specimen').map((el) => (el.textContent ?? '').trim()));
    const scale = await labelsFor('scale');
    if (scale.length !== 19) fail(`${c.id}: section=scale rendered ${scale.length} rows, not the 13 size + 6 weight ramp`);
    if (!scale.some((label) => label === 'Size 9 px') || !scale.some((label) => label === 'Size 40 px')) fail(`${c.id}: the 9-40 px size ramp is incomplete`);
    if (!scale.some((label) => label === 'Weight 300') || !scale.some((label) => label === 'Weight 800')) fail(`${c.id}: the 300-800 weight matrix is incomplete`);
    const headings = await labelsFor('headings');
    if (headings.join('|') !== 'Heading 1|Heading 2|Heading 3|Heading 4|Heading 5|Heading 6') fail(`${c.id}: section=headings rendered ${headings.join('|')}`);
    const captions = await labelsFor('captions');
    if (captions.join('|') !== 'Caption md|Caption sm|Caption xs') fail(`${c.id}: section=captions rendered ${captions.join('|')}`);
    const prose = await labelsFor('prose');
    if (prose.join('|') !== 'Prose') fail(`${c.id}: section=prose rendered ${prose.join('|')}`);
    if ((await specimensFor('prose')).join('').length === 0) fail(`${c.id}: section=prose rendered no prose specimen`);
    const icon = await labelsFor('icon');
    if (icon.join('|') !== 'Icon font') fail(`${c.id}: section=icon rendered ${icon.join('|')}`);
    if ((await specimensFor('icon')).join('') !== 'settings') fail(`${c.id}: section=icon rendered no icon-font glyph`);
    // The default frame is untouched: omitting section still renders the five base styles.
    const base = await inFrameWith(env, {}, (host) => nodes(host, 'label').map((el) => (el.textContent ?? '').trim()));
    if (base.join('|') !== 'Display|Heading|Body|Caption|Mono') fail(`${c.id}: the base scale changed to ${base.join('|')}`);
  },
  // {"element":"div","multiplicity":"many"} -- one row per style, each a div.
  'typography:2:part:item': declaredPart('item', 'div', 'many'),
  // {"element":"span","multiplicity":"many"} -- one label per style row, each a span.
  'typography:2:part:label': declaredPart('label', 'span', 'many'),
  // {"element":"span","multiplicity":"many"} -- one caption per metric, each a span.
  'typography:2:part:caption': declaredPart('caption', 'span', 'many'),
  // {"element":"p","multiplicity":"many"} -- one specimen per style row, each a paragraph.
  'typography:2:part:specimen': declaredPart('specimen', 'p', 'many'),

  // "region" -- the root is the region landmark, and it carries the accessible name the region role needs.
  'typography:2:a11y:role': async (c, env) => inFrame(env, (host) => {
    const root = rootOf(host, c);
    const role = root.getAttribute('role');
    if (role !== 'region') fail(`${c.id}: the root role is ${JSON.stringify(role)}, not "region"`);
    if (!root.getAttribute('aria-label')?.trim()) fail(`${c.id}: the region carries no accessible name`);
  }),

  // "no motion" -- the frame's motion lives only where the reduced-motion query guards it. jsdom runs no
  // stylesheet, so the declaration is read off the DOM: an inline animation/transition, or a motion utility
  // that is not `motion-safe:`/`motion-reduce:`-guarded, is motion a reduced-motion reader still gets.
  'typography:2:motion:reducedMotion': async (c, env) => inFrame(env, (host) => {
    const MOTION = /(?:^|:)(animate|transition|duration|delay|ease)(?:-|:|$)/;
    const GUARDED = /^motion-(?:safe|reduce):/;
    for (const el of frame(host)) {
      for (const css of ['animation', 'animationName', 'transition', 'transitionProperty'] as const) {
        const v = el.style[css];
        if (v && v !== 'none' && v !== 'all') fail(`${c.id}: <${tag(el)}> declares an inline ${css} (${v}) -- motion reduced motion cannot suspend`);
      }
      for (const cls of Array.from(el.classList)) {
        if (MOTION.test(cls) && !GUARDED.test(cls) && !cls.startsWith('ds-')) fail(`${c.id}: <${tag(el)}> carries the unguarded motion class "${cls}"`);
      }
    }
  }),

  // {"minW":44,"minH":44} -- the declared hit-area floor. jsdom computes no layout, so every element that IS
  // a target is measured against the floor, and the surface the floor would sit on must be laid out (not
  // `display:none`): a control the floor does not reach fails here in a browser and is read here structurally.
  'typography:2:target:min': async (c, env) => inFrame(env, (host) => {
    const root = rootOf(host, c);
    if (getComputedStyle(root).display === 'none') fail(`${c.id}: the root is display:none -- the 44x44 floor has no carrier`);
    const targets = Array.from(host.querySelectorAll('a[href], button, input, select, textarea, [role="button"], [role="link"], [role="checkbox"], [role="switch"], [role="tab"], [tabindex]')) as HTMLElement[];
    for (const el of targets) {
      const r = el.getBoundingClientRect();
      if (r.width < 44 || r.height < 44) fail(`${c.id}: the target <${tag(el)}> is ${r.width}x${r.height}, under the declared 44x44 floor`);
    }
  }),

  // null -- no prop beyond the declared surface. The frame's `data-*` hooks are exactly the declared set.
  'typography:3:extra-props:Typography': async (c, env) => inFrame(env, (host) => {
    const DECLARED = new Set(['data-ui', 'data-part', 'data-variant', 'data-text']);
    for (const el of frame(host)) {
      for (const attr of Array.from(el.attributes)) {
        if (attr.name.startsWith('data-') && !DECLARED.has(attr.name)) fail(`${c.id}: <${tag(el)}> carries the undeclared hook "${attr.name}"`);
      }
    }
  }),

  // null -- no event surface. React renders no handler as an attribute; one that leaks is an extra event.
  'typography:3:extra-events:Typography': async (c, env) => inFrame(env, (host) => {
    for (const el of frame(host)) {
      for (const attr of Array.from(el.attributes)) {
        if (/^on/i.test(attr.name)) fail(`${c.id}: <${tag(el)}> carries the undeclared event attribute "${attr.name}"`);
      }
    }
  }),

  // null -- no keyboard surface: the specimen declares no keys and no focus entry, so nothing is focusable.
  'typography:3:extra-keys:Typography': async (c, env) => inFrame(env, (host) => {
    for (const el of frame(host)) {
      if (el.hasAttribute('accesskey')) fail(`${c.id}: <${tag(el)}> declares an accesskey the entry does not`);
      if (el.hasAttribute('tabindex')) fail(`${c.id}: <${tag(el)}> declares a tabindex the entry's empty keys/focus do not`);
    }
  }),

  // {"kind":"fill","a":"root"} -- the root fills the room it is given. The read is the one the generated
  // Geometry play makes (host content box against the root's box), and the fill declaration is `w-full`.
  'typography:geometry:fill': async (c, env) => inFrame(env, (host) => {
    const root = rootOf(host, c);
    const cs = getComputedStyle(host);
    const given = host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
    if (given - root.getBoundingClientRect().width > 2) fail(`${c.id}: the root does not fill the room it is given`);
    if (!root.classList.contains('w-full')) fail(`${c.id}: the root carries no full-width fill declaration`);
  }),

  // {"kind":"containing-block","a":"root"} -- a pinned root must sit in a block with extent; a static root
  // is laid out in flow and this asserts nothing, exactly as the generated Geometry play reads it.
  'typography:geometry:containing-block': async (c, env) => inFrame(env, (host) => {
    const root = rootOf(host, c);
    if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
      const r = root.parentElement?.getBoundingClientRect();
      if (!r || r.width * r.height <= 0) fail(`${c.id}: the pinned root resolves against a containing block with no extent`);
    }
  }),
};
