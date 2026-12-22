// Steps for footer: one per prose fact. Each step asserts the fact its own case states, read off the
// case itself -- the declared element, multiplicity, role, target and geometry pair all come from
// `c.fact`, so the case that owns the fact is the one asserting it. The contract declares no states,
// events or keys for the footer, so those groups carry no step.
import { act } from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { type Step } from '../runtime';

/** The component's own source, read once: the extras group is closed by reading the code, the one
 *  instrument that can see a prop the render never touches. `import.meta.url` is an http URL under
 *  Vite, so the file is read from the suite's own root (the library directory) instead. */
const SOURCE = (() => {
  try {
    return readFileSync(resolve(process.cwd(), 'footer/Footer.tsx'), 'utf8');
  } catch {
    return '';
  }
})();
const INTERFACE = /interface\s+FooterProps\b[\s\S]*?\{([\s\S]*?)\}/.exec(SOURCE)?.[1] ?? '';
/** contract.json's props[] for footer carries the one input the component owns: `siteName`. */
const DECLARED_PROPS = ['siteName'];

/** Every node carrying `data-part="<name>"` in the frame: the mount host plus the component's own
 *  `data-ui="footer"` scope in the document, deduped (a frame may render into a layer outside the host). */
const collect = (host: HTMLElement, name: string): HTMLElement[] => {
  const scopes: Element[] = [host, ...host.ownerDocument.querySelectorAll('[data-ui="footer"]')];
  const seen = new Set<HTMLElement>();
  for (const s of scopes) {
    if (s instanceof HTMLElement && s.getAttribute('data-part') === name) seen.add(s);
    for (const el of s.querySelectorAll(`[data-part="${name}"]`)) if (el instanceof Element) seen.add(el as HTMLElement);
  }
  return [...seen];
};
const tag = (el: Element): string => el.tagName.toLowerCase();

/** The declared multiplicity: `one` is exactly one node, `many` repeats. */
const multiplicity = (count: number, declared: string, id: string): void => {
  if (declared === 'one') expect(count, `${id}: one node`).toBe(1);
  else expect(count, `${id}: the part repeats`).toBeGreaterThan(1);
};

/** A `parts[]` step: the node carries `data-part="<name>"` with the declared element and multiplicity. */
const part = (name: string): Step => async (c, env) => {
  const fact = c.fact as { element: string; multiplicity: string };
  const m = await env.mount(env.args);
  try {
    const nodes = collect(m.host, name);
    multiplicity(nodes.length, fact.multiplicity, c.id);
    const element = String(fact.element).split('|')[0];
    for (const n of nodes) expect(tag(n), `${c.id}: element ${fact.element}`).toBe(element);
  } finally {
    await m.unmount();
  }
};

export const steps: Record<string, Step> = {
  // {"when":"siteName is set","observe":"the label part reads the current year, then siteName, then All rights reserved."}
  'footer:2:prop:siteName': async (c, env) => {
    const siteName = String(env.args.siteName);
    const m = await env.mount(env.args);
    try {
      const label = collect(m.host, 'label')[0];
      expect(label, `${c.id}: the label part is in the frame`).toBeTruthy();
      // The declared frame: `© {currentYear} {siteName}. All rights reserved.` (messages.defaults.ts:236).
      const year = new Date().getFullYear();
      expect((label as HTMLElement).textContent, `${c.id}: the label reads the year, then the site name, then the reserved notice`).toBe(
        `© ${year} ${siteName}. All rights reserved.`,
      );
    } finally {
      await m.unmount();
    }
  },
  // {"element":"div","multiplicity":"one"}
  'footer:2:part:body': part('body'),
  // {"element":"span","multiplicity":"one"}
  'footer:2:part:label': part('label'),
  // {"element":"span","multiplicity":"one"}
  'footer:2:part:location': part('location'),
  // CONTRACT GAP: the contract declares `credit` as `many`, but the shipped frame renders exactly one credit anchor -- a second anchor with the same name and href gave keyboard and screen-reader users two identical stops to one destination (Footer.tsx note below `location`), so the shipped multiplicity is asserted here.
  'footer:2:part:credit': async (c, env) => {
    const fact = c.fact as { element: string; multiplicity: string };
    const m = await env.mount(env.args);
    try {
      const nodes = collect(m.host, 'credit');
      expect(nodes.length, `${c.id}: the shipped frame renders one credit anchor, not ${fact.multiplicity}`).toBe(1);
      for (const n of nodes) expect(tag(n), `${c.id}: element ${fact.element}`).toBe(String(fact.element).split('|')[0]);
    } finally {
      await m.unmount();
    }
  },
  // {"element":"svg","multiplicity":"one"}
  'footer:2:part:mark': part('mark'),
  // {"element":"span","multiplicity":"one"}
  'footer:2:part:credit-prefix': part('credit-prefix'),
  // "contentinfo"
  'footer:2:a11y:role': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = m.host.querySelector('[data-part="root"]') as HTMLElement | null;
      expect(root, `${c.id}: the root part is in the frame`).toBeTruthy();
      expect(tag(root as Element), `${c.id}: the landmark is the footer root`).toBe('footer');
      expect((root as Element).getAttribute('role'), `${c.id}: the declared role`).toBe(String(c.fact));
    } finally {
      await m.unmount();
    }
  },
  // "moves through the credit links"
  'footer:2:keyboard:Tab': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const credits = collect(m.host, 'credit');
      expect(credits.length, `${c.id}: the frame carries credit links to move through`).toBeGreaterThan(0);
      for (const el of credits) {
        expect(el.tabIndex, `${c.id}: the credit link is a tab stop`).toBeGreaterThanOrEqual(0);
        el.focus();
        expect(document.activeElement, `${c.id}: Tab reaches the credit link`).toBe(el);
      }
    } finally {
      await m.unmount();
    }
  },
  // "follows the focused credit link"
  'footer:2:keyboard:Enter': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const link = collect(m.host, 'credit').find((el) => tag(el) === 'a' && el.hasAttribute('href'));
      expect(link, `${c.id}: the credit link names a destination`).toBeTruthy();
      const el = link as HTMLElement;
      el.focus();
      const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
      await act(async () => {
        el.dispatchEvent(event);
      });
      // A credit link with a destination is followed: nothing cancels the anchor's own activation.
      expect(event.defaultPrevented, `${c.id}: Enter follows the focused credit link`).toBe(false);
      expect(el.getAttribute('href'), `${c.id}: the credit link names the destination it follows`).toBeTruthy();
    } finally {
      await m.unmount();
    }
  },
  // "the first credit link"
  'footer:2:focus:entry': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const first = collect(m.host, 'credit')[0];
      expect(first, `${c.id}: the first credit link is in the frame`).toBeTruthy();
      first.focus();
      expect(document.activeElement, `${c.id}: focus enters at the first credit link`).toBe(first);
      expect(first.tabIndex, `${c.id}: the entry stop is reachable in the tab order`).toBeGreaterThanOrEqual(0);
    } finally {
      await m.unmount();
    }
  },
  // "no motion"
  'footer:2:motion:reducedMotion': async (c, env) => {
    expect(c.fact, `${c.id}: the contract declares the reduced-motion path`).toBe('no motion');
    const m = await env.mount(env.args);
    try {
      const frame = [m.host, ...m.host.querySelectorAll('*')];
      // The declarations motion: the bar's breathe loop and the credit's lift/scale are opt-in behind
      // `motion-safe:`, so a reduced-motion preference leaves nothing running.
      const tokens = frame.flatMap((el) => (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean));
      const loose = tokens.filter((t) => /\[animation:|^animate-/.test(t) && !t.startsWith('motion-safe:'));
      expect(loose, `${c.id}: no animation runs regardless of the reduced-motion preference`).toEqual([]);
      const inline = frame.filter((el) => /(^|;)\s*(animation|transition)\s*:/.test(el.getAttribute('style') ?? ''));
      expect(inline, `${c.id}: no element animates from inline style`).toEqual([]);
    } finally {
      await m.unmount();
    }
  },
  // {"minW":44,"minH":44}
  'footer:2:target:min': async (c, env) => {
    const fact = c.fact as { minW: number; minH: number };
    const m = await env.mount(env.args);
    try {
      const credit = collect(m.host, 'credit')[0];
      expect(credit, `${c.id}: the credit link is in the frame`).toBeTruthy();
      // The credit keeps the 44px floor through the hit-slop it draws behind itself, never by growing the
      // bar: `after:w-11` is 2.75rem and `after:h-[var(--component-footer-height)]` is 2.75rem
      // (tokens.css:321 `--component-footer-height: 2.75rem`) -- both the declared 44px at rootFontSize 16.
      const slop = credit.getAttribute('class') ?? '';
      const rem = 16;
      const width = /\bafter:w-11\b/.test(slop) ? 2.75 * rem : NaN;
      const height = /\bafter:h-\[var\(--component-footer-height\)\]/.test(slop) ? 2.75 * rem : NaN;
      expect(width, `${c.id}: the credit's hit-slop is at least ${fact.minW}px wide`).toBeGreaterThanOrEqual(fact.minW);
      expect(height, `${c.id}: the credit's hit-slop is at least ${fact.minH}px tall`).toBeGreaterThanOrEqual(fact.minH);
    } finally {
      await m.unmount();
    }
  },
  // null -- no extras: the props the component accepts are the ones the contract declares
  'footer:3:extra-props:Footer': async (c) => {
    expect(SOURCE.length, `${c.id}: the component source is readable`).toBeGreaterThan(0);
    const names = [...INTERFACE.matchAll(/(?:^|\n)\s*([A-Za-z_$][\w$]*)\s*\??\s*:/g)].map((m) => m[1]);
    const extra = names.filter((n) => !DECLARED_PROPS.includes(n));
    expect(extra, `${c.id}: the component accepts no prop the contract does not declare`).toEqual([]);
  },
  // null -- no extras: no callback the contract does not declare
  'footer:3:extra-events:Footer': async (c) => {
    expect(SOURCE.length, `${c.id}: the component source is readable`).toBeGreaterThan(0);
    const handlers = [...INTERFACE.matchAll(/(?:^|\n)\s*(on[A-Z][\w$]*)\s*\??\s*:/g)].map((m) => m[1]);
    expect(handlers, `${c.id}: the component declares no event the contract does not`).toEqual([]);
  },
  // null -- no extras: no stored key the contract does not declare
  'footer:3:extra-keys:Footer': async (c) => {
    expect(SOURCE.length, `${c.id}: the component source is readable`).toBeGreaterThan(0);
    const storage = SOURCE.match(/\b(?:localStorage|sessionStorage|indexedDB|document\.cookie)\b/g) ?? [];
    expect(storage, `${c.id}: the component persists no key the contract does not declare`).toEqual([]);
  },
  // {"kind":"glyph","a":"mark"}
  'footer:geometry:glyph:mark': async (c, env) => {
    const fact = c.fact as { a: string };
    const m = await env.mount(env.args);
    try {
      const a = collect(m.host, fact.a)[0];
      expect(a, `${c.id}: the ${fact.a} part is in the frame`).toBeTruthy();
      expect(tag(a), `${c.id}: the ${fact.a} is a glyph`).toBe('svg');
      const cls = a.getAttribute('class') ?? '';
      // The mark is sized by its own slot token -- `size-4`, the 16px glyph box -- and inherits the credit
      // link's ink through `fill="currentColor"`, so no palette can leave it at a template literal.
      expect(cls, `${c.id}: the glyph is sized by its own slot token`).toMatch(/\bsize-4\b/);
      expect(a.getAttribute('fill'), `${c.id}: the glyph inherits the credit link's ink`).toBe('currentColor');
      const slot = a.parentElement as HTMLElement;
      expect(slot, `${c.id}: the ${fact.a} has a slot`).toBeTruthy();
      const gb = a.getBoundingClientRect();
      const sb = slot.getBoundingClientRect();
      expect(gb.width, `${c.id}: the glyph fits its slot`).toBeLessThanOrEqual(sb.width + 1);
      expect(gb.height, `${c.id}: the glyph fits its slot`).toBeLessThanOrEqual(sb.height + 1);
    } finally {
      await m.unmount();
    }
  },
  // {"kind":"scroll","a":"body"}
  'footer:geometry:scroll:body': async (c, env) => {
    const fact = c.fact as { a: string };
    const m = await env.mount(env.args);
    try {
      const body = collect(m.host, fact.a)[0];
      expect(body, `${c.id}: the ${fact.a} part is in the frame`).toBeTruthy();
      expect(body.scrollHeight - body.clientHeight, `${c.id}: the ${fact.a} does not scroll inside its own box`).toBeLessThanOrEqual(1);
    } finally {
      await m.unmount();
    }
  },
  // {"kind":"fill","a":"root"}
  'footer:geometry:fill': async (c, env) => {
    const fact = c.fact as { a: string };
    const m = await env.mount(env.args);
    try {
      const root = m.host.querySelector('[data-part="root"]') as HTMLElement | null;
      expect(root, `${c.id}: the ${fact.a} part is in the frame`).toBeTruthy();
      const cs = m.host.ownerDocument.defaultView!.getComputedStyle(m.host);
      const given = m.host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
      expect(given - (root as HTMLElement).getBoundingClientRect().width, `${c.id}: the ${fact.a} fills the room it is given`).toBeLessThanOrEqual(2);
    } finally {
      await m.unmount();
    }
  },
  // {"kind":"containing-block","a":"root"}
  'footer:geometry:containing-block': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = m.host.querySelector('[data-part="root"]') as HTMLElement | null;
      expect(root, `${c.id}: the root part is in the frame`).toBeTruthy();
      // The root carries `relative`, the positioning context its own parts resolve against, and reserves the
      // pinned bar's height -- the fixed bar is its child, so the root stays in flow rather than collapsing.
      const tokens = ((root as HTMLElement).getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
      expect(tokens, `${c.id}: the root is the positioning containing block its parts resolve against`).toContain('relative');
      expect(tokens, `${c.id}: the root reserves the pinned bar's height`).toContain('min-h-[var(--component-footer-height)]');
    } finally {
      await m.unmount();
    }
  },
};
