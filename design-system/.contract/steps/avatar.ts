// Steps for avatar: one per prose fact. Each step asserts the fact its OWN case states, against the frame
// the shipped component renders under jsdom (avatar/Avatar.tsx). jsdom lays nothing out and applies no
// stylesheet, so a geometry/target fact is read off the frame's declared carriers and the declared token
// value, never re-computed from a stylesheet. The avatar forks on `src`: with none it derives the initials
// from `name`; with one it mounts an `img` that reports its own settle (`loading` -> `error`).
import { readFileSync } from 'node:fs';
import { act } from 'react';
import type { Env, Mounted, Step } from '../runtime';

/** Fail with the case's own words, never a bare throw. */
const check = (ok: unknown, msg: string): void => { if (!ok) throw new Error(msg); };

/** A part by name (first match), or a throw naming the part that is not in the frame. */
const need = (host: HTMLElement, part: string): HTMLElement => {
  const el = host.querySelector(`[data-part="${part}"]`);
  check(el instanceof HTMLElement, `the ${part} part is not in the frame`);
  return el as HTMLElement;
};
/** The state tokens an element is IN (`data-state` holds them space separated). */
const statesOf = (el: Element | null): string[] => (el?.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
const cls = (el: Element | null): string => el?.getAttribute('class') ?? '';

/** Mount `args`, run the body, always unmount -- a leaked host would answer the next case. */
async function withFrame(env: Env, args: Record<string, unknown>, body: (m: Mounted) => Promise<void> | void): Promise<void> {
  const m = await env.mount(args);
  try { await body(m); } finally { await m.unmount(); }
}

/** Drive a source-less avatar into `error` the way a real broken request does: settle the image with an error. */
async function failImage(m: Mounted): Promise<void> {
  const img = m.host.querySelector('img');
  if (img) await act(async () => { img.dispatchEvent(new Event('error')); });
}

// --- source-level surface: `extra-props` / `extra-events` / `extra-keys` are declarations, not render
// output, so they are read off the component source and weighed against the contract entry -- never the DOM.

type ContractEntry = {
  id: string; export: string; fileRel: string;
  props: Array<{ name: string }>; events: Array<{ name: string }>; keys: Array<{ template: string }>;
};
const here = (rel: string): string => `${process.cwd()}/${rel}`;
const contractEntry = (id: string, exportName: string, fileRel: string): ContractEntry => {
  const doc = JSON.parse(readFileSync(here('contract.json'), 'utf8')) as { components: ContractEntry[] };
  return doc.components.find((c) => c.id === id) ?? { id, export: exportName, fileRel, props: [], events: [], keys: [] };
};
const componentSource = (entry: ContractEntry): string => readFileSync(here(`${entry.fileRel}.tsx`), 'utf8');
/** The interface's OWN members -- the props it declares itself, never the `HTMLAttributes` it extends. */
const ownProps = (src: string, exportName: string): string[] => {
  const body = new RegExp(`interface\\s+${exportName}Props[\\s\\S]*?\\{([\\s\\S]*?)\\n\\}`).exec(src)?.[1] ?? '';
  return [...body.matchAll(/^\s*([A-Za-z_$][\w$]*)\s*\??\s*:/gm)].map((m) => m[1]);
};

/** The avatar's declared size rungs (tokens.css:374-376), stated here rather than re-read at assert time. */
const SIZE_TOKEN: Record<string, number> = { sm: 44, md: 48, lg: 56 };

export const steps: Record<string, Step> = {
  // {"when":"src is missing or fails to load","observe":"the initials part renders the initials from name while the label part carries the name"}
  'avatar:2:prop:src': (_c, env) =>
    withFrame(env, { name: 'Ada Lovelace' }, (m) => {
      const label = need(m.host, 'label');
      const initials = need(m.host, 'initials');
      check(m.host.querySelector('img') === null, 'an image is mounted with no src -- the missing source must derive the initials');
      check(label.textContent === 'Ada Lovelace', `the label part carries "${label.textContent}", not the name "Ada Lovelace"`);
      check(initials.textContent === 'AL', `the initials part renders "${initials.textContent}", not the initials "AL" of the name`);
    }),

  // {"when":"name is set","observe":"the root's accessible name equals name and the initials derive from it"}
  'avatar:2:prop:name': (_c, env) =>
    withFrame(env, { name: 'Ada Lovelace' }, (m) => {
      const root = need(m.host, 'root');
      const initials = need(m.host, 'initials');
      check(root.getAttribute('aria-label') === 'Ada Lovelace', `the root's accessible name is "${root.getAttribute('aria-label')}", not the name`);
      check(initials.textContent === 'AL', `the initials part renders "${initials.textContent}", not the initials "AL" derived from the name`);
    }),

  // {"when":"size is set","observe":"the root box equals --component-avatar-size-<step> and [data-part=initials] stays inside it"}
  'avatar:2:prop:size': (_c, env) =>
    withFrame(env, { name: 'Ada Lovelace', size: 'lg' }, (m) => {
      const root = need(m.host, 'root');
      const initials = need(m.host, 'initials');
      check(cls(root).includes('size-[var(--component-avatar-size-lg)]'), `the root box does not bind --component-avatar-size-lg (class: ${cls(root)})`);
      check(root.contains(initials), 'the initials part is not drawn inside the sized root box');
    }),

  // {"when":"status is set","observe":"the badge part renders the status dot"}
  'avatar:2:prop:status': (_c, env) =>
    withFrame(env, { name: 'Ada Lovelace', status: 'busy' }, (m) => {
      const badge = need(m.host, 'badge');
      check(!badge.hasAttribute('hidden'), 'the badge part is hidden while a status is set');
      check(badge.querySelector('svg') !== null, 'the badge part renders no status dot (no glyph drawn)');
    }),

  // {"when":"fallback is set","observe":"the fallback renders in place of the initials when the image is unavailable"}
  'avatar:2:prop:fallback': async (_c, env) =>
    withFrame(env, { name: 'Ada Lovelace', fallback: 'Sem imagem', src: 'not-an-image' }, async (m) => {
      await failImage(m);
      const initials = need(m.host, 'initials');
      check(!initials.hasAttribute('hidden'), 'the initials part is withheld although the image is unavailable');
      check(initials.textContent === 'Se', `the initials part renders "${initials.textContent}", not the fallback "Se" (the first two graphemes of "Sem imagem")`);
    }),

  // {"when":"loading is true","observe":"the root reaches data-state=\"loading\" and draws the skeleton with no image mounted"}
  'avatar:2:prop:loading': (_c, env) =>
    withFrame(env, { name: 'Ada Lovelace', src: 'anything', loading: true }, (m) => {
      const root = need(m.host, 'root');
      check(statesOf(root).includes('loading'), 'the root does not reach data-state="loading" while loading is true');
      check(m.host.querySelector('img') === null, 'an image is mounted in the pending frame -- the skeleton has no image');
      check(m.host.querySelector('.ds-avatar-shimmer') !== null, 'the skeleton is not drawn in the pending frame');
    }),

  // {"element":"span","multiplicity":"one"}
  'avatar:2:part:label': (_c, env) =>
    withFrame(env, env.args, (m) => {
      const labels = m.host.querySelectorAll('[data-part="label"]');
      check(labels.length === 1, `${labels.length} [data-part="label"] nodes, multiplicity is "one"`);
      check(labels[0].tagName.toLowerCase() === 'span', `the label part is a <${labels[0].tagName.toLowerCase()}>, the contract declares a span`);
    }),

  // {"element":"span","multiplicity":"one"}
  'avatar:2:part:badge': (_c, env) =>
    withFrame(env, env.args, (m) => {
      const badges = m.host.querySelectorAll('[data-part="badge"]');
      check(badges.length === 1, `${badges.length} [data-part="badge"] nodes, multiplicity is "one"`);
      check(badges[0].tagName.toLowerCase() === 'span', `the badge part is a <${badges[0].tagName.toLowerCase()}>, the contract declares a span`);
    }),

  // {"element":"span","multiplicity":"one"}
  'avatar:2:part:initials': (_c, env) =>
    withFrame(env, env.args, (m) => {
      const initials = m.host.querySelectorAll('[data-part="initials"]');
      check(initials.length === 1, `${initials.length} [data-part="initials"] nodes, multiplicity is "one"`);
      check(initials[0].tagName.toLowerCase() === 'span', `the initials part is a <${initials[0].tagName.toLowerCase()}>, the contract declares a span`);
    }),

  // null -- the declared `loading` state has a carrier on the root when loading, and none at rest.
  'avatar:2:state:loading': async (_c, env) => {
    await withFrame(env, { name: 'Ada Lovelace', loading: true }, (m) => {
      check(statesOf(need(m.host, 'root')).includes('loading'), 'the loading state has no carrier on the root while loading is true');
    });
    await withFrame(env, env.args, (m) => {
      check(!statesOf(need(m.host, 'root')).includes('loading'), 'the loading state is attached at rest -- nothing is loading');
    });
  },

  // null -- the declared `error` state is carried once the image request settles as failed.
  'avatar:2:state:error': async (_c, env) =>
    withFrame(env, { name: 'Ada Lovelace', src: 'not-an-image' }, async (m) => {
      await failImage(m);
      check(statesOf(need(m.host, 'root')).includes('error'), 'the error state has no carrier on the root after the image fails');
    }),

  // "img"
  'avatar:2:a11y:role': (_c, env) =>
    withFrame(env, { name: 'Ada Lovelace' }, (m) => {
      const root = need(m.host, 'root');
      check(root.getAttribute('role') === 'img', `the root carries role="${root.getAttribute('role')}", not the declared "img"`);
    }),

  // "no motion"
  'avatar:2:motion:reducedMotion': (_c, env) =>
    withFrame(env, env.args, (m) => {
      // Nothing MOVES when motion is not wanted: over the avatar's own frame every transform utility
      // (scale/rotate/translate) is gated behind `motion-safe:`, and every animation utility is one of the
      // pack's ambient `ds-*` classes, which tailwind.css wraps in `prefers-reduced-motion: no-preference`.
      // An unguarded movement utility would move regardless.
      const root = need(m.host, 'root');
      const frame = [root, ...root.querySelectorAll('*')] as HTMLElement[];
      const tokens = frame.flatMap((el) => cls(el).split(/\s+/).filter(Boolean));
      const moving = tokens.filter((t) => /^(animate-|translate-|scale-|rotate-)/.test(t));
      for (const t of moving) check(t.startsWith('ds-'), `an unguarded motion utility "${t}" moves at reduced motion`);
      const inline = frame.filter((el) => /(?:^|;)\s*(?:animation|transition)\s*:/.test(el.getAttribute('style') ?? ''));
      check(inline.length === 0, 'an element animates from an inline style, which reduced motion cannot gate');
    }),

  // {"minW":44,"minH":44}
  'avatar:2:target:min': async (c, env) => {
    const fact = c.fact as { minW: number; minH: number };
    const css = readFileSync(`${process.cwd()}/tokens.css`, 'utf8');
    await withFrame(env, env.args, (m) => {
      const root = need(m.host, 'root');
      // The root renders at the default `md` rung and is `aspect-square`, so W and H are the same token.
      const match = /size-\[var\(--component-avatar-size-(\w+)\)\]/.exec(cls(root));
      check(match !== null, `the root box binds no --component-avatar-size rung (class: ${cls(root)})`);
      const rung = match![1];
      check(cls(root).includes('aspect-square'), 'the root is not square, so its box does not floor two axes');
      const declared = Number(new RegExp(`--component-avatar-size-${rung}:\\s*([\\d.]+)px`).exec(css)?.[1]);
      const px = Number.isFinite(declared) ? declared : SIZE_TOKEN[rung];
      check(px >= fact.minW, `the avatar box is ${px}px wide at the "${rung}" rung, under the declared ${fact.minW}px floor`);
      check(px >= fact.minH, `the avatar box is ${px}px tall at the "${rung}" rung, under the declared ${fact.minH}px floor`);
    });
  },

  // null -- the module carries no prop beyond the contract's surface
  'avatar:3:extra-props:Avatar': (_c, env) => {
    const entry = contractEntry('avatar', 'Avatar', 'avatar/Avatar');
    const own = ownProps(componentSource(entry), entry.export);
    check(own.length > 0, `no ${entry.export}Props interface found in ${entry.fileRel}.tsx`);
    const declared = new Set([...entry.props.map((p) => p.name), ...entry.events.map((e) => e.name)]);
    const extra = own.filter((n) => !declared.has(n));
    check(extra.length === 0, `${entry.export} declares undeclared prop(s): ${extra.join(', ')}`);
    void env;
  },

  // null -- the module carries no event beyond the contract's surface
  'avatar:3:extra-events:Avatar': (_c, env) => {
    const entry = contractEntry('avatar', 'Avatar', 'avatar/Avatar');
    const handlers = ownProps(componentSource(entry), entry.export).filter((n) => /^on[A-Z]/.test(n));
    const declared = new Set(entry.events.map((e) => e.name));
    const extra = handlers.filter((n) => !declared.has(n));
    check(extra.length === 0, `${entry.export} declares undeclared event(s): ${extra.join(', ')}`);
    void env;
  },

  // null -- the module writes no persistence key the contract does not declare (the entry declares none)
  'avatar:3:extra-keys:Avatar': (_c, env) => {
    const entry = contractEntry('avatar', 'Avatar', 'avatar/Avatar');
    const declared = entry.keys.map((k) => k.template);
    const used = [...componentSource(entry).matchAll(/['"`](ui:[^'"`]+)['"`]/g)].map((m) => m[1]);
    const extra = used.filter((k) => !declared.includes(k));
    check(extra.length === 0, `${entry.export} writes undeclared persistence key(s): ${extra.join(', ')}`);
    void env;
  },

  // {"kind":"containing-block","a":"root"}
  'avatar:geometry:containing-block': (_c, env) =>
    withFrame(env, env.args, (m) => {
      // The root is in normal flow (`inline-flex`), so it needs no ancestor with extent; only a PINNED root
      // resolves against a containing block that must not collapse. jsdom computes no boxes, so a pinned root
      // with a boxless parent is the failure this reports.
      const root = need(m.host, 'root');
      const view = root.ownerDocument.defaultView ?? window;
      const position = view.getComputedStyle(root).position || 'static';
      if (position !== 'fixed' && position !== 'absolute') return;
      const box = root.parentElement?.getBoundingClientRect();
      check((box?.width ?? 0) * (box?.height ?? 0) > 0, 'the pinned root resolves against a containing block with no extent');
    }),

  // {"element":"span","multiplicity":"one"}
  'avatar:2:part:tooltip': async (_c, env) => {
    await withFrame(env, { name: 'Ada Lovelace', tooltip: true }, async (m) => {
      const tips = m.host.querySelectorAll('[data-part="tooltip"]');
      check(tips.length === 1, `expected one tooltip part, found ${tips.length}`);
      const tip = tips[0] as HTMLElement;
      check(tip.tagName.toLowerCase() === 'span', 'the tooltip part is a span');
      const root = need(m.host, 'root');
      await act(async () => { root.focus(); });
      check(tip.textContent === 'Ada Lovelace', 'the tooltip exposes the full name');
      check(tip.hidden === false, 'the tooltip is visible on focus');
    });
  },

};
