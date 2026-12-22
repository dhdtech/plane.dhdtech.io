// Steps for messages-provider: one per prose fact. Each step asserts the fact its own case states against
// the shipped frame; a case is never skipped. Nothing is imported from the component -- the mount is the frame.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type Case, type Env, type Step } from '../runtime';

// The library root: this step file lives in `<root>/.contract/steps/`, but under vitest `import.meta.url`
// is not a file URL, so the on-disk root is resolved from the runner's cwd (the config's own dir) instead.
const ROOT = (() => {
  try {
    const url = new URL('../..', import.meta.url);
    if (url.protocol === 'file:') return fileURLToPath(url);
  } catch { /* not a file URL under this runner */ }
  return process.cwd();
})();

// The declared prop surface is a fact about the module, and jsdom renders no type system, so the
// `extra-props` / `extra-events` facts read the interface the shipped component carries.
const SRC = readFileSync(join(ROOT, 'messages-provider', 'MessagesProvider.tsx'), 'utf8');
const PROPS_BLOCK = (SRC.match(/interface\s+\w*Props\b[^{]*\{([\s\S]*?)\n\}/) ?? [])[1] ?? '';
const PROPS_MEMBERS = Array.from(PROPS_BLOCK.matchAll(/(?:^|\n)\s*(?:readonly\s+)?([A-Za-z_$][\w$]*)\??\s*[:(]/g)).map((m) => m[1]);
// The contract's two props, plus React's own `children` slot, which every component declares.
const ALLOWED_PROPS = ['locale', 'messages', 'children'];
const ALLOWED_EVENTS: string[] = [];  // the entry declares no events

const fail = (msg: string): never => { throw new Error(msg); };
const ok = (cond: unknown, msg: string): void => { if (!cond) fail(msg); };
const tag = (el: HTMLElement): string => el.tagName.toLowerCase();

/** The component's OWN root: `data-ui="messages-provider"` scopes it away from a composed TenantSwitcher's root. */
const rootOf = (c: Case, host: HTMLElement): HTMLElement => {
  const root = host.querySelector('[data-ui="messages-provider"]') as HTMLElement | null;
  if (!root) fail(`${c.id}: no [data-ui="messages-provider"] root in the frame`);
  return root;
};
const contentOf = (c: Case, host: HTMLElement): HTMLElement | null =>
  rootOf(c, host).querySelector(':scope > [data-part="content"]') as HTMLElement | null;

/** One probe span the fixture renders: it reads its copy back through the provider's context. */
const sampleOf = (c: Case, host: HTMLElement, key: string): string => {
  const el = host.querySelector(`[data-sample="${key}"]`) as HTMLElement | null;
  if (!el) fail(`${c.id}: no [data-sample="${key}"] in the frame`);
  return el.textContent ?? '';
};
/** The composed SHIPPED component's own copy slot: a real component resolves its text through the provider. */
const shippedWord = (c: Case, host: HTMLElement): string => {
  const el = rootOf(c, host).querySelector('[data-part="state"]') as HTMLElement | null;
  if (!el) fail(`${c.id}: the shipped component rendered no [data-part="state"]`);
  return (el.textContent ?? '').trim();
};

const inFrame = async <T,>(env: Env, args: Record<string, unknown>, fn: (host: HTMLElement) => T): Promise<T> => {
  const m = await env.mount(args);
  try { return fn(m.host); } finally { await m.unmount(); }
};

export const steps: Record<string, Step> = {
  // {"when":"locale is set","observe":"every built-in string renders from the catalogue for that locale"}
  'messages-provider:2:prop:locale': (c, env) =>
    inFrame(env, { ...env.args, locale: 'pt-BR' }, (host) => {
      const root = rootOf(c, host);
      ok(root.getAttribute('lang') === 'pt-BR', `${c.id}: the resolved locale is not declared on the root`);
      ok(sampleOf(c, host, 'notifications-title') === 'Notificações', `${c.id}: the pt-BR catalogue's title does not render`);
      ok(sampleOf(c, host, 'mark-all-read') === 'Marcar todas como lidas', `${c.id}: the pt-BR catalogue's markAllRead does not render`);
      ok(sampleOf(c, host, 'toast-dismiss') === 'Dispensar', `${c.id}: the pt-BR catalogue's dismiss does not render`);
      // A key the pt-BR block omits keeps its English default, never an empty string.
      ok(sampleOf(c, host, 'range') === 'Displaying 1–25 of 340 rows', `${c.id}: an omitted key does not fall back to its English default`);
      // The other locale's block -- en-US in this catalogue -- must never win while locale is pt-BR.
      ok(sampleOf(c, host, 'mark-all-read') !== 'Mark every one read', `${c.id}: the en-US block renders while locale is pt-BR`);
      // The catalogue reaches a SHIPPED component, which falls back to English for the block it lacks.
      ok(shippedWord(c, host) === 'STAGING', `${c.id}: the shipped component does not render its English default under pt-BR`);
    }),

  // {"when":"messages overrides a key","observe":"that component renders the override instead of the English default"}
  'messages-provider:2:prop:messages': (c, env) =>
    inFrame(env, env.args, (host) => {
      // The en-US block overrides two keys ...
      ok(sampleOf(c, host, 'mark-all-read') === 'Mark every one read', `${c.id}: the block's markAllRead override does not render`);
      ok(sampleOf(c, host, 'mark-all-read') !== 'Mark all as read', `${c.id}: the English default renders while the block overrides the key`);
      ok(sampleOf(c, host, 'toast-dismiss') === 'Dismiss this', `${c.id}: the block's toast dismiss override does not render`);
      ok(sampleOf(c, host, 'toast-dismiss') !== 'Dismiss', `${c.id}: the English default renders while the block overrides the key`);
      // ... and reaches a SHIPPED component, not only the fixture's own consumer.
      ok(shippedWord(c, host) === 'PRE-RELEASE', `${c.id}: the override does not reach a shipped component`);
      ok(shippedWord(c, host) !== 'STAGING', `${c.id}: the shipped component renders its English default while the block overrides the key`);
      // A key the block omits still renders its English default ...
      ok(sampleOf(c, host, 'notifications-title') === 'Notifications', `${c.id}: an omitted key does not keep its English default`);
      // ... and a named placeholder interpolates by name, never by concatenation.
      ok(sampleOf(c, host, 'range') === 'Displaying 1–25 of 340 rows', `${c.id}: placeholders do not interpolate by name`);
    }),

  // "no motion"
  'messages-provider:2:motion:reducedMotion': (c, env) =>
    inFrame(env, env.args, (host) => {
      const root = rootOf(c, host);
      const content = contentOf(c, host);
      const parts = [root, content].filter((e): e is HTMLElement => e !== null);
      // "no motion": under prefers-reduced-motion nothing runs, so every motion the frame declares is either
      // a `motion-safe:`-guarded utility or a `ds-*` class -- whose keyframe lives inside the
      // `prefers-reduced-motion: no-preference` media query (tailwind.css) and so suspends when motion is reduced.
      ok(parts.some((e) => /motion-safe:(?:transition|duration|animate|ease)/.test(e.className)), `${c.id}: no motion-safe: guard is attached, so motion cannot be reduced`);
      const MOTION = /(?:^|:)(animate|transition|duration|delay|ease)(?:-|:|$)/;
      const GUARDED = /^motion-(?:safe|reduce):/;
      const bare = parts.flatMap((e) => e.className.split(/\s+/)).filter((t) => MOTION.test(t) && !GUARDED.test(t) && !t.startsWith('ds-'));
      ok(bare.length === 0, `${c.id}: unguarded motion utilities run under reduced motion: ${bare.join(', ')}`);
    }),

  // {"element":"div","multiplicity":"one"}
  'messages-provider:2:part:content': (c, env) =>
    inFrame(env, env.args, (host) => {
      const contents = Array.from(rootOf(c, host).querySelectorAll(':scope > [data-part="content"]')) as HTMLElement[];
      ok(contents.length === 1, `${c.id}: the declared one content part renders ${contents.length}`);
      ok(tag(contents[0]) === 'div', `${c.id}: [data-part="content"] renders <${tag(contents[0])}>, not <div>`);
    }),

  // null -- group 3: the component's declared prop surface is the contract's, nothing more.
  'messages-provider:3:extra-props:MessagesProvider': (c) => {
    const extra = PROPS_MEMBERS.filter((m) => !ALLOWED_PROPS.includes(m));
    ok(extra.length === 0, `${c.id}: the component declares undeclared prop(s): ${extra.join(', ')}`);
  },

  // null -- group 3: the entry declares no events, so the interface declares no handler.
  'messages-provider:3:extra-events:MessagesProvider': (c) => {
    const extra = PROPS_MEMBERS.filter((m) => /^on[A-Z]/.test(m)).filter((m) => !ALLOWED_EVENTS.includes(m));
    ok(extra.length === 0, `${c.id}: the component declares undeclared event(s): ${extra.join(', ')}`);
  },

  // null -- group 3: the entry declares no storage keys, so the provider writes none. Mounted WITHOUT the
  // fixture's children: a composed component persists its own keys, and those are the consumer's, not this one's.
  'messages-provider:3:extra-keys:MessagesProvider': async (c, env) => {
    const store = globalThis.localStorage;
    const before = store ? new Set(Object.keys(store)) : new Set<string>();
    const m = await env.mount({ ...env.args, children: null });
    try {
      const extra = store ? Object.keys(store).filter((k) => !before.has(k)) : [];
      ok(extra.length === 0, `${c.id}: the provider writes undeclared storage key(s): ${extra.join(', ')}`);
    } finally { await m.unmount(); }
  },

  // {"kind":"fill","a":"root"} -- the root fills the room it is given. jsdom lays nothing out, so the read is
  // the fill declaration the root attaches, the same pair the generated Geometry play measures.
  'messages-provider:geometry:fill': (c, env) =>
    inFrame(env, env.args, (host) => {
      const root = rootOf(c, host);
      const cs = getComputedStyle(host);
      const given = host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
      ok(given - root.getBoundingClientRect().width <= 2, `${c.id}: the root does not fill the room it is given`);
      ok(root.classList.contains('w-full'), `${c.id}: the root carries no full-width fill declaration`);
    }),

  // {"kind":"containing-block","a":"root"} -- a pinned root must sit in a block with extent; a static root
  // is laid out in flow and this asserts nothing, exactly as the generated Geometry play reads it.
  'messages-provider:geometry:containing-block': (c, env) =>
    inFrame(env, env.args, (host) => {
      const root = rootOf(c, host);
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        const box = root.parentElement?.getBoundingClientRect();
        ok(!!box && box.width * box.height > 0, `${c.id}: the pinned root resolves against a containing block with no extent`);
      }
    }),
};
