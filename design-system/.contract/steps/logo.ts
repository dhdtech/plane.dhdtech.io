// Steps for logo: one per prose fact. Each step asserts the fact its own case states, against the SHIPPED frame
// (logo/Logo.tsx). jsdom lays nothing out and applies no stylesheet, so a size or a tone fact is read off the
// carrier the frame declares for it -- the class on the part, or the asset src the registry handed over. The
// declared `fallback` state is reached the way the component's own Fallback story reaches it: with an empty
// asset registry behind the provider the logo reads its cuts from.
import { createElement, act, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Case, Env, Mounted, Step } from '../runtime';
import { Logo } from '../../logo/Logo';
import { LogoAssetsContext } from '../../logo/assets';

const ALT = 'My Demo App';

const CLogo = Logo as unknown as ComponentType<Record<string, unknown>>;
const Provider = LogoAssetsContext.Provider as unknown as ComponentType<{ value: Record<string, unknown>; children?: unknown }>;

/** Fail with the case's own words, never a bare throw. */
const check = (ok: unknown, msg: string): void => { if (!ok) throw new Error(msg); };

const rootOf = (host: ParentNode): HTMLElement => {
  const el = host.querySelector('[data-part="root"]');
  if (!(el instanceof HTMLElement)) throw new Error('no [data-part="root"] in the frame');
  return el;
};
const partOf = (host: ParentNode, name: string): HTMLElement | null =>
  host.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/** The cut the image part was handed, or null when no image part drew. */
const srcOf = (host: ParentNode): string | null => {
  const img = host.querySelector('[data-part="image"]') as HTMLImageElement | null;
  return img?.getAttribute('src') ?? null;
};
/** `data-state` read the way the runtime reads it: the tokens the element is IN. */
const statesOf = (el: Element): string[] => (el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
/** The className as a token set -- jsdom paints no Tailwind, so the carrier is the observable. */
const classesOf = (el: Element): string[] => (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);

/** Mount one set of args through the declared frame, run the body, always unmount. */
async function withFrame(env: Env, args: Record<string, unknown>, body: (m: Mounted) => Promise<void> | void): Promise<void> {
  const m = await env.mount(args);
  try { await body(m); } finally { await m.unmount(); }
}

/** Mount the logo with an asset registry the run supplied -- the only frame the declared `fallback` is reached
 *  in. Same React root the suite's own mount opens, with the provider the component reads its cuts from. */
async function withAssets(assets: Record<string, unknown>, args: Record<string, unknown>, body: (host: HTMLElement) => Promise<void> | void): Promise<void> {
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  await act(async () => { root.render(createElement(Provider, { value: assets }, createElement(CLogo, args))); });
  try { await body(host); } finally { await act(async () => root.unmount()); host.remove(); }
}

/** The size tokens the contract itself declares, keyed by the rung the frame names. */
const contractTokens = (): Record<string, { value: string }> =>
  (JSON.parse(readFileSync(resolve(process.cwd(), 'contract.json'), 'utf8')) as { tokens: Record<string, { value: string }> }).tokens;

export const steps: Record<string, Step> = {
  // {"when":"variant='mark'","observe":"the image part renders the mark alone; the full form draws the same mark beside the app name; wordmark renders the supplied wordmark asset. A requested form the run supplied no asset for falls back to the full lockup"}
  'logo:2:prop:variant': async (c: Case, env: Env) => {
    let markSrc: string | null = null;
    // mark: the image part renders the mark alone -- no title, no text.
    await withFrame(env, { alt: ALT, variant: 'mark' }, (m) => {
      const root = rootOf(m.host);
      check(root.getAttribute('data-variant') === 'mark', `${c.id}: variant=mark does not state its drawn form (${root.getAttribute('data-variant')})`);
      markSrc = srcOf(m.host);
      check(markSrc !== null, `${c.id}: the mark form renders no image part`);
      check(partOf(m.host, 'title') === null, `${c.id}: the mark form draws a title -- a mark is the mark alone`);
      check(root.textContent === '', `${c.id}: the mark form renders text "${root.textContent}"`);
    });
    // full: the SAME mark, beside the app name.
    await withFrame(env, { alt: ALT, variant: 'full' }, (m) => {
      const root = rootOf(m.host);
      check(root.getAttribute('data-variant') === 'full', `${c.id}: variant=full is not stated on the root (${root.getAttribute('data-variant')})`);
      const fullSrc = srcOf(m.host);
      check(fullSrc !== null && fullSrc === markSrc, `${c.id}: the full form draws a different mark (${fullSrc}) than the mark form (${markSrc})`);
      const title = partOf(m.host, 'title');
      check(title !== null, `${c.id}: the full form draws no app name beside the mark`);
      check(title!.textContent === ALT, `${c.id}: the full form draws "${title!.textContent}" beside the mark, not "${ALT}"`);
    });
    // wordmark: the run supplied no wordmark asset, so the requested form falls back to the full lockup.
    await withFrame(env, { alt: ALT, variant: 'wordmark' }, (m) => {
      const root = rootOf(m.host);
      check(root.getAttribute('data-variant') === 'full',
        `${c.id}: a form the run supplied no asset for does not fall back to the full lockup (drawn "${root.getAttribute('data-variant')}")`);
      check(srcOf(m.host) !== null && partOf(m.host, 'title')?.textContent === ALT,
        `${c.id}: the fallback lockup is not the full form -- mark beside the app name`);
    });
    // the unset variant IS the full form.
    await withFrame(env, { alt: ALT }, (m) => {
      check(rootOf(m.host).getAttribute('data-variant') === 'full', `${c.id}: an unset variant is not the full form`);
    });
  },

  // {"when":"size is set","observe":"the image part's height is that rung's component.logo.size token -- 24, 24, 24, 32 or 48 px, never below the 24px floor -- and the title steps with it through the library's type tokens"}
  'logo:2:prop:size': async (c: Case, env: Env) => {
    // The five declared rungs and their component.logo.size px -- the values the entry states (24, 24, 24, 32, 48).
    const TOKEN_PX: Record<string, number> = { xs: 24, sm: 24, md: 24, lg: 32, xl: 48 };
    const tokens = contractTokens();
    const titleSteps: string[] = [];
    for (const rung of ['xs', 'sm', 'md', 'lg', 'xl']) {
      const declared = tokens[`component.logo.size.${rung}`];
      check(declared !== undefined, `${c.id}: the contract declares no component.logo.size.${rung}`);
      const px = Number(/^(\d+(?:\.\d+)?)px$/.exec(declared.value.trim())?.[1]);
      check(px === TOKEN_PX[rung], `${c.id}: component.logo.size.${rung} is declared ${declared.value}, not ${TOKEN_PX[rung]}px`);
      check(px >= 24, `${c.id}: component.logo.size.${rung} is ${px}px, below the 24px floor`);
      await withFrame(env, { alt: ALT, size: rung }, (m) => {
        const root = rootOf(m.host);
        check(root.getAttribute('data-size') === rung, `${c.id}: size=${rung} is not stated on the root (${root.getAttribute('data-size')})`);
        const image = partOf(m.host, 'image');
        check(image !== null, `${c.id}: size=${rung} renders no image part`);
        check(classesOf(image!).includes(`h-[var(--component-logo-size-${rung})]`),
          `${c.id}: the mark at size=${rung} is not drawn at its rung's token (${classesOf(image!).join(' ')})`);
        const title = partOf(m.host, 'title');
        check(title !== null, `${c.id}: size=${rung} renders no title part`);
        const step = classesOf(title!).find((t) => /^text-(caption|body|heading|display)/.test(t)) ?? '';
        check(step !== '', `${c.id}: the title at size=${rung} carries no library type step (${classesOf(title!).join(' ')})`);
        titleSteps.push(step);
      });
    }
    check(new Set(titleSteps).size > 1, `${c.id}: the title does not step with the size -- one type token for every rung (${titleSteps.join(', ')})`);
  },

  // {"when":"tone='dark'","observe":"the image part renders the asset supplied for dark surfaces; auto follows the active theme"}
  'logo:2:prop:tone': async (c: Case, env: Env) => {
    const doc = document.documentElement;
    const prior = doc.dataset.theme;
    const srcAt = async (args: Record<string, unknown>, theme: 'light' | 'dark'): Promise<string | null> => {
      doc.dataset.theme = theme;
      let src: string | null = null;
      await withFrame(env, args, (m) => { src = srcOf(m.host); });
      return src;
    };
    try {
      const lightCut = await srcAt({ alt: ALT, tone: 'light' }, 'dark');
      const darkCut = await srcAt({ alt: ALT, tone: 'dark' }, 'light');
      check(lightCut !== null && darkCut !== null, `${c.id}: the tone axis renders no image part`);
      check(lightCut !== darkCut, `${c.id}: light and dark name the same asset -- the two cuts were not drawn for two surfaces`);
      // an explicit tone ignores the active theme.
      check(await srcAt({ alt: ALT, tone: 'light' }, 'dark') === lightCut, `${c.id}: tone=light does not read the light cut under the dark theme`);
      check(await srcAt({ alt: ALT, tone: 'dark' }, 'light') === darkCut, `${c.id}: tone=dark does not read the dark cut under the light theme`);
      // auto follows the active theme.
      check(await srcAt({ alt: ALT, tone: 'auto' }, 'light') === lightCut, `${c.id}: tone=auto does not follow the light theme`);
      check(await srcAt({ alt: ALT, tone: 'auto' }, 'dark') === darkCut, `${c.id}: tone=auto does not follow the dark theme`);
    } finally {
      if (prior === undefined) delete doc.dataset.theme; else doc.dataset.theme = prior;
    }
  },

  // {"when":"alt is set","observe":"the root's accessible name is alt, and the full form renders it as the visible title beside the mark"}
  'logo:2:prop:alt': async (c: Case, env: Env) => {
    const alt = 'Aplicação Ação 44';
    await withFrame(env, { alt }, (m) => {
      const root = rootOf(m.host);
      check(root.getAttribute('aria-label') === alt, `${c.id}: the root's accessible name is "${root.getAttribute('aria-label')}", not alt`);
      check(root.getAttribute('role') === 'img', `${c.id}: the named root is not a role=img`);
      const title = partOf(m.host, 'title');
      check(title !== null, `${c.id}: the full form draws no visible title for alt`);
      check(title!.textContent === alt, `${c.id}: the visible title is "${title!.textContent}", not alt`);
      // beside the mark: the mark is drawn too, and the title follows it.
      const image = partOf(m.host, 'image');
      check(image !== null, `${c.id}: the full form that names the root draws no mark beside it`);
      check((image!.compareDocumentPosition(title!) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
        `${c.id}: the title is not drawn beside (after) the mark`);
    });
  },

  // {"element":"img","multiplicity":"optional"}
  'logo:2:part:image': async (c: Case, env: Env) => {
    await withFrame(env, { alt: ALT }, (m) => {
      const imgs = m.host.querySelectorAll('[data-part="image"]');
      check(imgs.length === 1, `${c.id}: the frame carries ${imgs.length} image parts, not one`);
      check(imgs[0].tagName.toLowerCase() === 'img', `${c.id}: the image part is a <${imgs[0].tagName.toLowerCase()}>, not an <img>`);
    });
    // optional: with no asset at all the image part is absent -- it renders only when the page supplied one.
    await withAssets({}, { alt: ALT }, (host) => {
      check(partOf(host, 'image') === null, `${c.id}: the image part is drawn although the run supplied no asset`);
    });
  },

  // {"element":"span","multiplicity":"optional"}
  'logo:2:part:title': async (c: Case, env: Env) => {
    await withFrame(env, { alt: ALT, variant: 'full' }, (m) => {
      const titles = m.host.querySelectorAll('[data-part="title"]');
      check(titles.length === 1, `${c.id}: the full form carries ${titles.length} title parts, not one`);
      check(titles[0].tagName.toLowerCase() === 'span', `${c.id}: the title part is a <${titles[0].tagName.toLowerCase()}>, not a <span>`);
    });
    // optional: the mark form renders the mark alone, so no title part is drawn.
    await withFrame(env, { alt: ALT, variant: 'mark' }, (m) => {
      check(partOf(m.host, 'title') === null, `${c.id}: the mark form draws a title part`);
    });
  },

  // null
  'logo:2:state:fallback': async (c: Case, env: Env) => {
    // The declared `fallback`: the run supplied no asset for any form, so the root renders the name alone -- no
    // image part, no placeholder -- and carries the state. Reached the way the component's own Fallback story
    // reaches it: an empty registry behind the provider the logo reads its cuts from.
    await withAssets({}, { alt: ALT }, (host) => {
      const root = rootOf(host);
      check(statesOf(root).includes('fallback'), `${c.id}: the no-asset frame does not carry the declared fallback state`);
      check(partOf(host, 'image') === null, `${c.id}: the fallback renders an image part, never a broken one`);
      const title = partOf(host, 'title');
      check(title !== null, `${c.id}: the fallback renders no title part`);
      check(title!.textContent === ALT, `${c.id}: the fallback renders "${title!.textContent}", not the app name as plain text`);
      check(root.getAttribute('aria-label') === ALT, `${c.id}: the fallback is named "${root.getAttribute('aria-label')}", not alt`);
    });
    // the frame with an asset supplied is NOT the fallback.
    await withFrame(env, { alt: ALT }, (m) => {
      check(!statesOf(rootOf(m.host)).includes('fallback'), `${c.id}: the frame with a supplied asset carries the fallback state`);
    });
  },

  // "img"
  'logo:2:a11y:role': async (c: Case, env: Env) => {
    await withFrame(env, { alt: ALT }, (m) => {
      const role = rootOf(m.host).getAttribute('role');
      check(role === 'img', `${c.id}: the root's role is ${JSON.stringify(role)}, not img`);
    });
  },

  // "no motion"
  'logo:2:motion:reducedMotion': async (c: Case, env: Env) => {
    // `no motion`: every transform the frame carries is opt-in behind `motion-safe:` (Tailwind's
    // prefers-reduced-motion guard) or is the pack's own ambient `ds-*` layer, wrapped in tailwind.css at
    // prefers-reduced-motion: no-preference. An unguarded Tailwind motion utility on a node this component
    // authors would move whatever the preference says.
    const MOTION = /(animate-|transition|duration-|ease-|translate-|scale-|rotate-)/;
    await withFrame(env, { alt: ALT }, (m) => {
      const nodes = [rootOf(m.host), partOf(m.host, 'image'), partOf(m.host, 'title')].filter((el): el is HTMLElement => el !== null);
      const moving = nodes.flatMap((el) => classesOf(el)).filter((t) => MOTION.test(t) || t.startsWith('ds-'));
      const loose = moving.filter((t) => !t.startsWith('motion-safe:') && !t.startsWith('ds-') && !t.startsWith('[animation-delay:'));
      check(loose.length === 0, `${c.id}: ${loose.join(', ')} runs regardless of the reduced-motion preference`);
      check(moving.length > 0, `${c.id}: no motion hooks were found -- the check proved nothing`);
    });
  },

  // {"minW":0,"minH":0}
  'logo:2:target:min': async (c: Case, env: Env) => {
    // The declared floor is 0x0 -- the logo is not a control; the control around it owns the target. Any
    // min-w/min-h utility on a part may only restate that zero floor.
    const POSITIVE_MIN = /^min-[wh]-(?!0$).+/;
    await withFrame(env, { alt: ALT }, (m) => {
      const nodes = [rootOf(m.host), partOf(m.host, 'image'), partOf(m.host, 'title')].filter((el): el is HTMLElement => el !== null);
      const forced = nodes.flatMap((el) => classesOf(el)).filter((t) => POSITIVE_MIN.test(t));
      check(forced.length === 0, `${c.id}: the frame forces a hit area above the declared 0x0 floor: ${forced.join(', ')}`);
    });
  },

  // null
  'logo:3:extra-props:Logo': async (c: Case, env: Env) => {
    // The entry declares variant/size/tone/alt and nothing else. A prop outside that set can only reach the DOM
    // as an attribute on the root, so the root's own attribute surface is the observable closure.
    const declared = new Set(['role', 'class', 'aria-label', 'data-ui', 'data-part', 'data-variant', 'data-tone', 'data-size', 'data-state']);
    await withFrame(env, { alt: ALT }, (m) => {
      const extra = [...rootOf(m.host).attributes].map((a) => a.name).filter((n) => !declared.has(n));
      check(extra.length === 0, `${c.id}: the root carries undeclared prop attributes: ${extra.join(', ')}`);
    });
  },

  // null
  'logo:3:extra-events:Logo': async (c: Case, env: Env) => {
    // No event is declared: a click on the root changes nothing -- a hidden handler the contract does not declare
    // would move the frame here.
    await withFrame(env, { alt: ALT }, (m) => {
      const root = rootOf(m.host);
      const before = root.outerHTML;
      root.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      check(root.outerHTML === before, `${c.id}: a click changed the frame although the entry declares no events`);
    });
  },

  // null
  'logo:3:extra-keys:Logo': async (c: Case, env: Env) => {
    // No key is declared: the logo takes no keyboard surface -- it is not focusable and carries no key role.
    await withFrame(env, { alt: ALT }, (m) => {
      const root = rootOf(m.host);
      check(!root.hasAttribute('tabindex'), `${c.id}: the root carries tabindex="${root.getAttribute('tabindex')}" although the entry declares no keys`);
      check(root.tabIndex === -1, `${c.id}: the root is focusable (tabIndex ${root.tabIndex}) although the entry declares no keys`);
      check(!['button', 'link', 'textbox', 'tab', 'switch'].includes(root.getAttribute('role') ?? ''),
        `${c.id}: the root carries the interactive role "${root.getAttribute('role')}" although the entry declares no keys`);
    });
  },

  // {"kind":"containing-block","a":"root"}
  'logo:geometry:containing-block': async (c: Case, env: Env) => {
    await withFrame(env, { alt: ALT }, (m) => {
      const root = rootOf(m.host);
      const position = getComputedStyle(root).position || 'static';
      // An in-flow root needs no containing block; only a pinned one resolves against a parent that must have extent.
      if (position !== 'fixed' && position !== 'absolute') return;
      const box = root.parentElement?.getBoundingClientRect();
      check(((box?.width ?? 0) * (box?.height ?? 0)) > 0, `${c.id}: the pinned root resolves against a containing block with no extent`);
    });
  },
};
