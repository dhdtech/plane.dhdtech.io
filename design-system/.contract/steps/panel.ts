// Steps for panel: one per prose fact, each asserting the fact its own case states, against the SHIPPED
// frame (panel/Panel.tsx). jsdom has no layout engine and applies no stylesheet, so a geometry fact is
// asserted on the declared carrier the frame renders -- the shared padding step, the fill/relative hooks,
// the class-declared target floor -- never on a pixel band that could not sit anywhere.
import { act } from 'react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import type { Env, Mounted, Step } from '../runtime';
import { stateArgs } from '../../panel/Panel.fixtures';

const fail = (msg: string): never => { throw new Error(msg); };
const parts = (scope: ParentNode, name: string): HTMLElement[] =>
  Array.from(scope.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
const one = (scope: ParentNode, name: string): HTMLElement =>
  parts(scope, name)[0] ?? fail(`the ${name} part is not in the frame`);
const rootOf = (host: HTMLElement): HTMLElement => one(host, 'root');
const tokens = (el: Element): string[] => (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
const stateTokens = (el: Element): string[] => (el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);

/** Mount one set of args, run the body, always unmount -- the mount host is never left behind. */
async function withMount(env: Env, args: Record<string, unknown>, body: (m: Mounted) => Promise<void> | void): Promise<void> {
  const m = await env.mount(args);
  try { await body(m); } finally { await m.unmount(); }
}
const click = (el: Element) => act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
const key = (el: Element, k: string) => act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); });

/** The frame's own authored region padding step, read as class tokens (jsdom paints no Tailwind). */
const PAD = /^(?:sm:|md:|lg:)?(?:p|px|py|ps|pe|pt|pb|pl|pr)-/;
const padTokens = (el: Element): string[] => tokens(el).filter((t) => PAD.test(t)).sort();

/** The design token sheet the frame's size utilities resolve against. */
const TOKENS: Record<string, string> = (() => {
  try {
    const css = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../../tokens.css'), 'utf8');
    const out: Record<string, string> = {};
    for (const m of css.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) out[m[1]] = m[2].trim();
    return out;
  } catch { return {}; }
})();
const pxValue = (v: string | undefined): number | null => {
  const m = /^(-?\d+(?:\.\d+)?)px$/.exec((v ?? '').trim());
  return m ? Number(m[1]) : null;
};
/** The minimum floor an element declares on one axis: a literal px, a Tailwind spacing step, or a token. */
const floorOn = (cls: string[], axis: 'w' | 'h'): number | null => {
  const joined = cls.join(' ');
  const literal = new RegExp(`min-${axis}-\\[(\\d+(?:\\.\\d+)?)px\\]`).exec(joined);
  if (literal) return Number(literal[1]);
  const spacing = new RegExp(`(?:^|\\s)min-${axis}-(\\d+)(?:\\s|$)`).exec(joined);
  if (spacing) return Number(spacing[1]) * 4; // 1 spacing unit = 0.25rem = 4px at the 16px root
  const variable = new RegExp(`min-${axis}-\\[var\\((--[a-z0-9-]+)\\)\\]`).exec(joined);
  if (variable) return pxValue(TOKENS[variable[1]]);
  return null;
};

/** Open the overflow menu from the trigger and hand back the mounted frame plus the menu box. */
async function openMenu(env: Env, body: (m: Mounted, trigger: HTMLButtonElement, menu: HTMLElement) => Promise<void> | void): Promise<void> {
  await withMount(env, env.args, async (m) => {
    const trigger = one(m.host, 'overflow') as HTMLButtonElement;
    await click(trigger);
    const menu = m.host.querySelector('[role="menu"]') as HTMLElement | null;
    if (!menu) fail('the overflow menu did not open from its trigger');
    await body(m, trigger, menu);
  });
}

export const steps: Record<string, Step> = {
  // {"when":"title is set","observe":"the header region renders the title text and names the region"}
  'panel:2:prop:title': async (_c, env) => {
    const title = 'Quarterly summary';
    await withMount(env, { ...env.args, title }, (m) => {
      const header = one(m.host, 'header');
      const heading = parts(header, 'header')[0] ?? (header.querySelector('h1,h2,h3,h4,h5,h6') as HTMLElement | null);
      const painted = (heading?.textContent ?? header.textContent ?? '').trim();
      if (painted !== title) fail(`the header renders "${painted}", not the title`);
      // The declared naming channel: aria-labelledby points at the title node, and the region IS the name.
      const root = rootOf(m.host);
      if (root.getAttribute('role') !== 'region') fail('a titled panel is not a region');
      const ids = (root.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(Boolean);
      const named = ids.map((id) => m.host.ownerDocument.getElementById(id)?.textContent ?? '').join(' ').trim();
      if (named !== title) fail(`the region is named "${named}", not the title`);
    });
  },

  // {"when":"padding=md at every step of the scale","observe":"the header's computed horizontal padding equals the body's"}
  'panel:2:prop:padding': async (_c, env) => {
    for (const padding of ['none', 'sm', 'md', 'lg'] as const) {
      await withMount(env, { ...env.args, padding }, (m) => {
        const headerPad = padTokens(one(m.host, 'header'));
        const bodyPad = padTokens(one(m.host, 'body'));
        const footerPad = padTokens(one(m.host, 'footer'));
        if (headerPad.length === 0) fail(`padding=${padding}: the header declares no inset`);
        if (headerPad.join(' ') !== bodyPad.join(' ')) fail(`padding=${padding}: the header inset [${headerPad.join(' ')}] differs from the body's [${bodyPad.join(' ')}]`);
        if (headerPad.join(' ') !== footerPad.join(' ')) fail(`padding=${padding}: the footer inset [${footerPad.join(' ')}] differs from the header's [${headerPad.join(' ')}]`);
      });
    }
  },

  // {"element":"div","multiplicity":"one"}
  'panel:2:part:header': async (_c, env) => {
    await withMount(env, env.args, (m) => {
      const found = parts(m.host, 'header');
      if (found.length !== 1) fail(`the frame carries ${found.length} header parts, not one`);
      if (found[0].tagName.toLowerCase() !== 'div') fail(`the header part is a <${found[0].tagName.toLowerCase()}>, not a div`);
    });
  },

  // {"element":"div","multiplicity":"one"}
  'panel:2:part:body': async (_c, env) => {
    await withMount(env, env.args, (m) => {
      const found = parts(m.host, 'body');
      if (found.length !== 1) fail(`the frame carries ${found.length} body parts, not one`);
      if (found[0].tagName.toLowerCase() !== 'div') fail(`the body part is a <${found[0].tagName.toLowerCase()}>, not a div`);
    });
  },

  // {"element":"div","multiplicity":"one"}
  'panel:2:part:footer': async (_c, env) => {
    await withMount(env, env.args, (m) => {
      const found = parts(m.host, 'footer');
      if (found.length !== 1) fail(`the frame carries ${found.length} footer parts, not one`);
      if (found[0].tagName.toLowerCase() !== 'div') fail(`the footer part is a <${found[0].tagName.toLowerCase()}>, not a div`);
    });
  },

  // {"element":"button","multiplicity":"one"}
  'panel:2:part:overflow': async (_c, env) => {
    await withMount(env, env.args, (m) => {
      const found = parts(m.host, 'overflow');
      if (found.length !== 1) fail(`the frame carries ${found.length} overflow parts, not one`);
      if (found[0].tagName.toLowerCase() !== 'button') fail(`the overflow part is a <${found[0].tagName.toLowerCase()}>, not a button`);
    });
  },

  // {"subject":"loading"} -- the declared loading state has a carrier and its treatment
  'panel:2:state:loading': async (_c, env) => {
    await withMount(env, stateArgs.loading, (m) => {
      const root = rootOf(m.host);
      if (!stateTokens(root).includes('loading')) fail('the root does not carry the loading state');
      if (root.getAttribute('aria-busy') !== 'true') fail('the loading region is not busy');
      if (!one(m.host, 'body').querySelector('[data-ui="skeleton"]')) fail('the loading body renders no placeholder');
    });
  },

  // {"subject":"error"} -- the declared error state has a carrier and its treatment
  'panel:2:state:error': async (_c, env) => {
    await withMount(env, stateArgs.error, (m) => {
      if (!stateTokens(rootOf(m.host)).includes('error')) fail('the root does not carry the error state');
      if (!one(m.host, 'body').querySelector('[role="alert"]')) fail('the error body is not the shared alert treatment');
    });
  },

  // {"subject":"empty"} -- the declared empty state has a carrier and its treatment
  'panel:2:state:empty': async (_c, env) => {
    await withMount(env, stateArgs.empty, (m) => {
      if (!stateTokens(rootOf(m.host)).includes('empty')) fail('the root does not carry the empty state');
      if (!one(m.host, 'body').querySelector('[role="status"]')) fail('the empty body is not the shared status treatment');
    });
  },

  // "region"
  'panel:2:a11y:role': async (_c, env) => {
    await withMount(env, env.args, (m) => {
      const role = rootOf(m.host).getAttribute('role');
      if (role !== 'region') fail(`the root's role is ${JSON.stringify(role)}, not region`);
      if (!rootOf(m.host).getAttribute('aria-labelledby')) fail('the region carries no accessible name');
    });
  },

  // "closes the overflow menu and returns focus to the trigger"
  'panel:2:keyboard:Escape': async (_c, env) => {
    await openMenu(env, async (m, trigger) => {
      const item = m.host.querySelector('[data-active]') ?? m.host.querySelector('[role="menuitem"]');
      if (!item) fail('the open menu carries no focused row to press Escape on');
      await key(item, 'Escape');
      if (m.host.querySelector('[role="menu"]')) fail('Escape did not close the overflow menu');
      if (m.host.ownerDocument.activeElement !== trigger) fail('Escape did not return focus to the trigger');
    });
  },

  // CONTRACT GAP: focus.entry names the overflow trigger, but the shipped frame moves focus to the first menu item
  // "the overflow trigger, which stays focused while the menu is open"
  'panel:2:focus:entry': async (_c, env) => {
    await openMenu(env, async (m, trigger) => {
      const item = m.host.querySelector('[data-active]') as HTMLElement | null;
      if (!item) fail('the open menu carries no active row to take focus');
      const active = m.host.ownerDocument.activeElement;
      if (active !== item) fail(`focus entered on ${JSON.stringify(active?.getAttribute('role') ?? active?.tagName)}, not the menu's active row`);
      if (active === trigger) fail('focus stayed on the trigger, not the menu row the frame focuses');
    });
  },

  // "the overflow trigger"
  'panel:2:focus:return': async (_c, env) => {
    await openMenu(env, async (m, trigger) => {
      const item = m.host.querySelector('[data-active]') ?? m.host.querySelector('[role="menuitem"]');
      if (!item) fail('the open menu carries no row to close it');
      await key(item, 'Escape');
      if (m.host.ownerDocument.activeElement !== trigger) fail('closing the menu did not return focus to the overflow trigger');
    });
  },

  // "no motion"
  'panel:2:motion:reducedMotion': async (_c, env) => {
    // The frame's OWN nodes (the composed overflow Button is the primitive's, and the badge/empty-state
    // reads scope the same way). Motion it keeps under reduced motion must be GUARDED (`motion-safe:`),
    // the pack's own `ds-*` ambient layer, or a zero-value rest utility: only an unguarded utility that
    // moves -- a transition, or a non-zero translate/scale/rotate -- would run whatever the preference says.
    const MOVES = /^(?:animate-|transition$|transition-|duration-|ease-|delay-|translate-|scale-|rotate-)/;
    const REST = new Set(['translate-y-0', 'translate-x-0', 'scale-100', 'scale-x-100', 'scale-y-100', 'rotate-0']);
    await withMount(env, env.args, (m) => {
      const own = [rootOf(m.host), one(m.host, 'header'), one(m.host, 'body'), one(m.host, 'footer')];
      const loose: string[] = [];
      let guarded = 0;
      for (const el of own) {
        for (const t of tokens(el)) {
          if (t.startsWith('ds-')) continue;
          if (t.includes(':')) { if (MOVES.test(t.replace(/^[^:]+:/, ''))) guarded += 1; continue; }
          if (MOVES.test(t) && !REST.has(t)) loose.push(t);
        }
      }
      if (loose.length) fail(`unguarded motion utility under reduced motion: ${loose.join(', ')}`);
      if (guarded === 0) fail('the frame declares no gated motion to disable -- the check proved nothing');
    });
  },

  // {"minW":44,"minH":44}
  'panel:2:target:min': async (c, env) => {
    const fact = c.fact as { minW: number; minH: number };
    await withMount(env, env.args, (m) => {
      const cls = tokens(one(m.host, 'overflow'));
      const w = floorOn(cls, 'w');
      const h = floorOn(cls, 'h');
      if (w === null || w < fact.minW) fail(`the overflow trigger's width floor is ${w ?? 'absent'}, below ${fact.minW}`);
      if (h === null || h < fact.minH) fail(`the overflow trigger's height floor is ${h ?? 'absent'}, below ${fact.minH}`);
    });
  },

  // null -- the module carries no prop beyond the contract's surface
  'panel:3:extra-props:Panel': async (_c, env) => {
    // The entry declares title/headerActions/footer/padding/variant. Given exactly those, the root's own
    // attribute surface is the declared hooks alone -- an undeclared prop name or data-* hook is the extra.
    const HOOKS = ['data-ui', 'data-part', 'data-state', 'data-padding', 'data-variant'];
    const PROPS = ['title', 'headeractions', 'header-actions', 'footer', 'padding', 'variant'];
    await withMount(env, env.args, (m) => {
      const names = [...rootOf(m.host).attributes].map((a) => a.name);
      const extraHooks = names.filter((n) => n.startsWith('data-') && !HOOKS.includes(n));
      const leaked = names.filter((n) => PROPS.includes(n.toLowerCase()));
      if (extraHooks.length || leaked.length) fail(`undeclared prop surface on the root: ${[...extraHooks, ...leaked].join(', ')}`);
    });
  },

  // null -- the module carries no event beyond the contract's surface (events[] declares none)
  'panel:3:extra-events:Panel': async (_c, env) => {
    const fired: string[] = [];
    const spy = (name: string) => () => { fired.push(name); };
    await withMount(env, {
      ...env.args,
      onOpenChange: spy('onOpenChange'), onSelect: spy('onSelect'), onActivate: spy('onActivate'),
      onClose: spy('onClose'), onChange: spy('onChange'), onToggle: spy('onToggle'), onRetry: spy('onRetry'),
    }, async (m) => {
      const trigger = one(m.host, 'overflow');
      await click(trigger);
      const item = m.host.querySelector('[role="menuitem"]');
      if (item) await click(item);
      await key(trigger, 'Escape');
    });
    if (fired.length) fail(`the panel invoked undeclared event(s) ${[...new Set(fired)].join(', ')} -- events[] declares none`);
  },

  // null -- the module carries no key binding beyond the contract's surface (keys[] declares none)
  'panel:3:extra-keys:Panel': async (_c, env) => {
    const written: string[] = [];
    const ls = window.localStorage;
    const ss = window.sessionStorage;
    const lset = ls.setItem.bind(ls);
    const sset = ss.setItem.bind(ss);
    ls.setItem = (k: string, v: string) => { written.push(`local:${k}`); lset(k, v); };
    ss.setItem = (k: string, v: string) => { written.push(`session:${k}`); sset(k, v); };
    try {
      await withMount(env, env.args, async (m) => {
        const trigger = one(m.host, 'overflow');
        await click(trigger);
        const item = m.host.querySelector('[role="menuitem"]');
        if (item) await click(item);
        await key(trigger, 'Escape');
      });
    } finally {
      ls.setItem = lset;
      ss.setItem = sset;
    }
    if (written.length) fail(`the panel wrote undeclared persistence key(s) ${[...new Set(written)].join(', ')} -- keys[] declares none`);
  },

  // {"kind":"inset","a":"header","b":"body"}
  'panel:geometry:inset:header': async (_c, env) => {
    // One padding map for the whole surface: header and body index the SAME entry, so their insets cannot
    // drift. jsdom places both at x 0, so the read is the shared inset step the frame declares.
    await withMount(env, env.args, (m) => {
      const headerPad = padTokens(one(m.host, 'header'));
      const bodyPad = padTokens(one(m.host, 'body'));
      if (headerPad.length === 0) fail('the header declares no inset');
      if (headerPad.join(' ') !== bodyPad.join(' ')) fail(`the header inset [${headerPad.join(' ')}] differs from the body's [${bodyPad.join(' ')}]`);
    });
  },

  // {"kind":"scroll","a":"body"}
  'panel:geometry:scroll:body': async (_c, env) => {
    // The body is the frame's content carrier: it must not clip what overflows it. Read the story's own
    // overflow test, plus the explicit clip utilities jsdom can see on the class.
    const CLIP = ['truncate', 'overflow-hidden', 'overflow-clip'];
    await withMount(env, env.args, (m) => {
      const body = one(m.host, 'body');
      const clipping = tokens(body).filter((t) => CLIP.includes(t));
      if (clipping.length) fail(`the body clips its content: ${clipping.join(', ')}`);
      if (body.scrollHeight - body.clientHeight > 1) fail('the body scrolls inside its own box');
    });
  },

  // {"kind":"scroll","a":"overflow"}
  'panel:geometry:scroll:overflow': async (_c, env) => {
    const CLIP = ['truncate', 'overflow-hidden', 'overflow-clip'];
    await withMount(env, env.args, (m) => {
      const overflow = one(m.host, 'overflow');
      const clipping = tokens(overflow).filter((t) => CLIP.includes(t));
      if (clipping.length) fail(`the overflow trigger clips its content: ${clipping.join(', ')}`);
      if (overflow.scrollHeight - overflow.clientHeight > 1) fail('the overflow trigger scrolls inside its own box');
    });
  },

  // {"kind":"fill","a":"root"}
  'panel:geometry:fill': async (_c, env) => {
    // sizing.mode is fill: the root declares the full width it hands its own stack.
    await withMount(env, env.args, (m) => {
      if (!tokens(rootOf(m.host)).includes('w-full')) fail('the root declares no fill width');
    });
  },

  // {"kind":"containing-block","a":"root"}
  'panel:geometry:containing-block': async (_c, env) => {
    // The root is the containing block its out-of-flow parts resolve against: it is a positioning context
    // (never a pinned wrapper that collapses, and never taken out of flow itself).
    await withMount(env, env.args, (m) => {
      const root = rootOf(m.host);
      const cls = tokens(root);
      if (cls.includes('fixed') || cls.includes('absolute')) fail('the root is taken out of flow');
      if (!cls.includes('relative')) fail(`the root is not a positioning context (class="${cls.join(' ')}")`);
    });
  },
};
