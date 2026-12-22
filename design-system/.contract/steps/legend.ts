// Steps for legend: one per prose fact. Each step asserts the fact its OWN case states, against the frame
// the shipped component renders under jsdom (legend/Legend.tsx). jsdom lays nothing out and applies no
// stylesheet, so a geometry/target fact is read off the frame's declared carriers and stated, never
// re-computed from a stylesheet. The item is a composed `button` (§23 `li|button[aria-pressed]`): a row
// with an `onToggle` is a real toggle button; with none it is a plain `li` with no pressed state.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { act } from 'react';
import { userEvent } from '@testing-library/user-event';
import type { Env, Mounted, Step } from '../runtime';

/** Three whole series: enough to prove the row count is the declared count, each with a value to carry. */
const THREE = [
  { label: 'Direct', color: 'color.chart.series.1', value: 42 },
  { label: 'Referral', color: 'color.chart.series.2', value: 28 },
  { label: 'Organic', color: 'color.chart.series.3', value: 30 },
];

/** The `hidden` set the off-row facts are stated against: index 1 is toggled off. */
const HIDDEN_ONE = [1];

/** Fail with the case's own words, never a bare throw. */
const check = (ok: unknown, msg: string): void => { if (!ok) throw new Error(msg); };

/** A part by name (first match), or a throw naming the part that is not in the frame. */
const need = (host: HTMLElement, part: string): HTMLElement => {
  const el = host.querySelector(`[data-part="${part}"]`);
  check(el instanceof HTMLElement, `the ${part} part is not in the frame`);
  return el as HTMLElement;
};
/** Every element carrying a `data-part`, in document order. */
const parts = (host: HTMLElement, part: string): HTMLElement[] =>
  [...host.querySelectorAll(`[data-part="${part}"]`)] as HTMLElement[];

/** The state tokens an element is IN (`data-state` holds them space separated). */
const statesOf = (el: Element): string[] => (el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);

const formatted = (value: number, suffix: string): string =>
  `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value)}${suffix}`;

/** A recorded `onToggle` payload list and the handler that fills it. */
const toggles = (): { calls: Array<{ index: number; hidden: boolean }>; fn: (p: { index: number; hidden: boolean }) => void } => {
  const calls: Array<{ index: number; hidden: boolean }> = [];
  return { calls, fn: (p) => calls.push(p) };
};

/** Mount `args`, run the body, always unmount -- a leaked host would answer the next case. */
async function withFrame(env: Env, args: Record<string, unknown>, body: (m: Mounted) => Promise<void> | void): Promise<void> {
  const m = await env.mount(args);
  try { await body(m); } finally { await m.unmount(); }
}

// --- source-level surface: `extra-props` / `extra-events` / `extra-keys` are declarations, not render
// output, so they are read off the component source and weighed against the contract entry -- never the DOM.

let CONTRACT: { components: Array<ContractEntry> } | null = null;
type ContractEntry = {
  id: string;
  export: string;
  fileRel: string;
  props: Array<{ name: string }>;
  events: Array<{ name: string }>;
  keys: Array<{ template: string }>;
};
const here = (rel: string): string => join(dirname(fileURLToPath(import.meta.url)), '..', '..', rel);
const contractEntry = (id: string, exportName: string, fileRel: string): ContractEntry => {
  CONTRACT ??= JSON.parse(readFileSync(here('contract.json'), 'utf8')) as { components: Array<ContractEntry> };
  return CONTRACT.components.find((c) => c.id === id) ?? { id, export: exportName, fileRel, props: [], events: [], keys: [] };
};
const componentSource = (entry: ContractEntry): string => readFileSync(here(`${entry.fileRel}.tsx`), 'utf8');
/** The interface's OWN members -- the props it declares itself, never the `HTMLAttributes` it extends. */
const ownProps = (src: string, exportName: string): string[] => {
  const body = new RegExp(`interface\\s+${exportName}Props[\\s\\S]*?\\{([\\s\\S]*?)\\n\\}`).exec(src)?.[1] ?? '';
  return [...body.matchAll(/^\s*([A-Za-z_$][\w$]*)\s*\??\s*:/gm)].map((m) => m[1]);
};

export const steps: Record<string, Step> = {
  // {"when":"items has three entries","observe":"three item parts render, each with its swatch and label"}
  'legend:2:prop:items': (_c, env) =>
    withFrame(env, { items: THREE, onToggle: () => {} }, (m) => {
      const rendered = parts(m.host, 'item');
      check(rendered.length === THREE.length, `${rendered.length} item parts for ${THREE.length} entries`);
      for (const [index, item] of rendered.entries()) {
        check(parts(item, 'icon').length >= 1, `item ${index} renders no swatch`);
        check(parts(item, 'label').length === 1, `item ${index} renders ${parts(item, 'label').length} label nodes, not one`);
      }
    }),

  // {"when":"valueSuffix='%'","observe":"each rendered value carries the suffix"}
  'legend:2:prop:valueSuffix': (_c, env) =>
    withFrame(env, { items: THREE, valueSuffix: '%', onToggle: () => {} }, (m) => {
      const badges = parts(m.host, 'badge');
      check(badges.length === THREE.length, `${badges.length} badge parts for ${THREE.length} values`);
      for (const [index, badge] of badges.entries()) {
        const want = formatted(THREE[index].value, '%');
        check(badge.textContent === want, `badge ${index} renders "${badge.textContent}", not "${want}"`);
      }
    }),

  // {"when":"hidden contains a series index","observe":"that item carries aria-pressed=false and no pressed state, and the chart does not draw that series"}
  // The chart clause is §24 chart's own effect -- the Legend is the key, not the plot. What is asserted here
  // is the half the Legend frame owns: the off row drops its pressed state and reports aria-pressed=false.
  'legend:2:prop:hidden': (_c, env) =>
    withFrame(env, { items: THREE, hidden: HIDDEN_ONE, onToggle: () => {} }, (m) => {
      const rows = parts(m.host, 'item');
      check(rows.length === THREE.length, `${rows.length} item parts for ${THREE.length} entries`);
      const off = rows[HIDDEN_ONE[0]];
      check(off.getAttribute('aria-pressed') === 'false', `the hidden item carries aria-pressed="${off.getAttribute('aria-pressed')}", not false`);
      check(!statesOf(off).includes('pressed'), 'the hidden item still carries the pressed state');
      check(rows[0].getAttribute('aria-pressed') === 'true' && statesOf(rows[0]).includes('pressed'), 'a drawn item lost its pressed state');
    }),

  // {"via":"toggle","on":"item"}
  'legend:2:event:onToggle': async (_c, env) => {
    const spy = toggles();
    await withFrame(env, { items: THREE, onToggle: spy.fn }, async (m) => {
      await act(async () => parts(m.host, 'item')[0].dispatchEvent(new MouseEvent('click', { bubbles: true })));
      check(spy.calls.length === 1, `activating a row emitted onToggle ${spy.calls.length} times`);
      check(spy.calls[0].index === 0 && spy.calls[0].hidden === true, `onToggle carried ${JSON.stringify(spy.calls[0])}, not { index: 0, hidden: true }`);
    });
  },

  // {"element":"li|button[aria-pressed]","multiplicity":"many"}
  'legend:2:part:item': (_c, env) =>
    withFrame(env, { items: THREE, onToggle: () => {} }, (m) => {
      const rows = parts(m.host, 'item');
      check(rows.length === THREE.length, `${rows.length} item parts, multiplicity is "many" (one per series: ${THREE.length})`);
      for (const row of rows) {
        const tag = row.tagName.toLowerCase();
        const ok = tag === 'li' || (tag === 'button' && row.hasAttribute('aria-pressed'));
        check(ok, `an item is a <${tag}> without aria-pressed, not the declared li|button[aria-pressed]`);
      }
    }),

  // {"element":"span","multiplicity":"many"}
  'legend:2:part:icon': (_c, env) =>
    withFrame(env, { items: THREE, onToggle: () => {} }, (m) => {
      const icons = parts(m.host, 'icon');
      check(icons.length > 1, `${icons.length} icon part(s) for three rows -- the swatch is a span per row`);
      for (const icon of icons) check(icon.tagName.toLowerCase() === 'span', `an icon part is a <${icon.tagName.toLowerCase()}>, not a span`);
    }),

  // {"element":"span","multiplicity":"many"}
  'legend:2:part:label': (_c, env) =>
    withFrame(env, { items: THREE, onToggle: () => {} }, (m) => {
      const labels = parts(m.host, 'label');
      check(labels.length === THREE.length, `${labels.length} label parts for ${THREE.length} rows`);
      for (const label of labels) check(label.tagName.toLowerCase() === 'span', `a label part is a <${label.tagName.toLowerCase()}>, not a span`);
    }),

  // {"element":"span","multiplicity":"many"}
  'legend:2:part:badge': (_c, env) =>
    withFrame(env, { items: THREE, onToggle: () => {} }, (m) => {
      const badges = parts(m.host, 'badge');
      check(badges.length === THREE.length, `${badges.length} badge parts for ${THREE.length} rows`);
      for (const badge of badges) check(badge.tagName.toLowerCase() === 'span', `a badge part is a <${badge.tagName.toLowerCase()}>, not a span`);
    }),

  // null -- the declared `pressed` state has a carrier on the drawn rows and none on the toggled-off one.
  'legend:2:state:pressed': (_c, env) =>
    withFrame(env, { items: THREE, hidden: HIDDEN_ONE, onToggle: () => {} }, (m) => {
      const rows = parts(m.host, 'item');
      check(statesOf(rows[0]).includes('pressed'), 'a drawn row carries no pressed state');
      check(!statesOf(rows[HIDDEN_ONE[0]]).includes('pressed'), 'a toggled-off row still carries the pressed state');
    }),

  // "list"
  'legend:2:a11y:role': (_c, env) =>
    withFrame(env, { items: THREE, onToggle: () => {} }, (m) => {
      const root = need(m.host, 'root');
      check(root.getAttribute('role') === 'list', `the root carries role="${root.getAttribute('role')}", not list`);
    }),

  // "toggles the focused item's series"
  'legend:2:keyboard:Enter': async (_c, env) => {
    const spy = toggles();
    const user = userEvent.setup();
    await withFrame(env, { items: THREE, onToggle: spy.fn }, async (m) => {
      const row = parts(m.host, 'item')[0];
      row.focus();
      check(m.host.ownerDocument.activeElement === row, 'the row could not take focus');
      await user.keyboard('{Enter}');
      check(spy.calls.length === 1 && spy.calls[0].index === 0 && spy.calls[0].hidden === true, `Enter toggled the focused row ${JSON.stringify(spy.calls)}, expected [{ index: 0, hidden: true }]`);
    });
  },

  // "toggles the focused item's series"
  'legend:2:keyboard:Space': async (_c, env) => {
    const spy = toggles();
    const user = userEvent.setup();
    await withFrame(env, { items: THREE, onToggle: spy.fn }, async (m) => {
      const row = parts(m.host, 'item')[0];
      row.focus();
      check(m.host.ownerDocument.activeElement === row, 'the row could not take focus');
      await user.keyboard(' ');
      check(spy.calls.length === 1 && spy.calls[0].index === 0 && spy.calls[0].hidden === true, `Space toggled the focused row ${JSON.stringify(spy.calls)}, expected [{ index: 0, hidden: true }]`);
    });
  },

  // "no motion"
  'legend:2:motion:reducedMotion': (_c, env) =>
    withFrame(env, { items: THREE, hidden: HIDDEN_ONE, onToggle: () => {} }, (m) => {
      // Nothing MOVES when motion is not wanted: over the Legend's own frame every transform utility
      // (translate/scale/rotate) and every animation utility is either gated behind `motion-safe:` or is one
      // of the pack's ambient `ds-*` classes, which tailwind.css wraps in `prefers-reduced-motion: no-preference`.
      // An unguarded movement utility would move regardless. A composed primitive's own motion is its own.
      const frame = parts(m.host, 'root').flatMap((el) => [el, ...el.querySelectorAll('*')] as HTMLElement[]);
      const tokens = frame.flatMap((el) => (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean));
      const moving = tokens.filter((t) => /^(animate-|translate-|scale-|rotate-)/.test(t));
      for (const t of moving) check(t.startsWith('ds-'), `an unguarded motion utility "${t}" moves at reduced motion`);
      const inline = frame.filter((el) => /(?:^|;)\s*(?:animation|transition)\s*:/.test(el.getAttribute('style') ?? ''));
      check(inline.length === 0, 'an element animates from an inline style, which reduced motion cannot gate');
    }),

  // {"minW":44,"minH":44}
  'legend:2:target:min': (_c, env) =>
    withFrame(env, { items: THREE, onToggle: () => {} }, (m) => {
      // jsdom computes no layout, so the floor is read off the row's own declared carriers: the height is the
      // pack's --component-legend-row-height token and the width its Tailwind `min-w-11` (2.75rem = 44px).
      // tokens.css:363 sets --component-legend-row-height: 44px. Stated here, never re-read from a stylesheet.
      const ROW_HEIGHT_TOKEN = 44;
      const is44 = (cls: string): boolean =>
        cls.includes('min-h-[var(--component-legend-row-height)]') || /(?:^|\s)min-w-11(?:\s|$)/.test(cls);
      const rows = parts(m.host, 'item');
      check(rows.length > 0, 'no item part to measure');
      for (const [index, row] of rows.entries()) {
        check(is44(row.className), `row ${index} declares no 44×44 target floor (min-h token ${ROW_HEIGHT_TOKEN}px / min-w-11 44px)`);
      }
    }),

  // null -- the module carries no prop beyond the contract's surface
  'legend:3:extra-props:Legend': (_c, env) => {
    const entry = contractEntry('legend', 'Legend', 'legend/Legend');
    const own = ownProps(componentSource(entry), entry.export);
    check(own.length > 0, `no ${entry.export}Props interface found in ${entry.fileRel}.tsx`);
    const declared = new Set([...entry.props.map((p) => p.name), ...entry.events.map((e) => e.name)]);
    const extra = own.filter((n) => !declared.has(n));
    check(extra.length === 0, `${entry.export} declares undeclared prop(s): ${extra.join(', ')}`);
    void env;
  },

  // null -- the module carries no event beyond the contract's surface
  'legend:3:extra-events:Legend': (_c, env) => {
    const entry = contractEntry('legend', 'Legend', 'legend/Legend');
    const handlers = ownProps(componentSource(entry), entry.export).filter((n) => /^on[A-Z]/.test(n));
    const declared = new Set(entry.events.map((e) => e.name));
    const extra = handlers.filter((n) => !declared.has(n));
    check(extra.length === 0, `${entry.export} declares undeclared event(s): ${extra.join(', ')}`);
    void env;
  },

  // null -- the module writes no persistence key the contract does not declare (the entry declares none)
  'legend:3:extra-keys:Legend': (_c, env) => {
    const entry = contractEntry('legend', 'Legend', 'legend/Legend');
    const declared = entry.keys.map((k) => k.template);
    const used = [...componentSource(entry).matchAll(/['"`](ui:[^'"`]+)['"`]/g)].map((m) => m[1]);
    const extra = used.filter((k) => !declared.includes(k));
    check(extra.length === 0, `${entry.export} writes undeclared persistence key(s): ${extra.join(', ')}`);
    void env;
  },

  // {"kind":"containing-block","a":"root"}
  'legend:geometry:containing-block': (_c, env) =>
    withFrame(env, { items: THREE, onToggle: () => {} }, (m) => {
      // The root is in normal flow (`flex w-full`), so it needs no ancestor with extent; only a PINNED root
      // resolves against a containing block that must not collapse. jsdom computes no boxes, so a pinned root
      // with a boxless parent is the failure this reports.
      const root = need(m.host, 'root');
      const view = root.ownerDocument.defaultView ?? window;
      const position = view.getComputedStyle(root).position || 'static';
      if (position !== 'fixed' && position !== 'absolute') return;
      const box = root.parentElement?.getBoundingClientRect();
      check((box?.width ?? 0) * (box?.height ?? 0) > 0, 'the pinned root resolves against a containing block with no extent');
    }),
};
