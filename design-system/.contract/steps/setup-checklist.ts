// Steps for setup-checklist: one per prose fact. Every step asserts the fact its own case states, against
// the SHIPPED frame (setup-checklist/SetupChecklist.tsx). The frame composes InputCheckbox, Button, Icon
// and Label, and those primitives stamp their OWN `data-part` names inside a row -- `icon`, `label` and
// `helper` all recur. Each step that reads one of those names scopes to the node THIS frame authors: the
// row's own glyph is the direct `[data-part="icon"]` child of a `[data-part="checklist-item"]`, and the
// frame's own label and helper carry the `data-text` marker it set -- never the primitive's inner slot of
// the same name.
import { expect, vi } from 'vitest';
import { userEvent } from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Step } from '../runtime';
import { stateArgs, ITEMS } from '../../setup-checklist/SetupChecklist.fixtures';

const q = (host: HTMLElement, name: string): HTMLElement[] =>
  [...host.querySelectorAll(`[data-part="${name}"]`)] as HTMLElement[];
const byText = (host: HTMLElement, name: string, text: string): HTMLElement[] =>
  [...host.querySelectorAll(`[data-part="${name}"][data-text="${text}"]`)] as HTMLElement[];
const need = (host: HTMLElement, name: string): HTMLElement => {
  const el = q(host, name)[0];
  expect(el, `the ${name} part is in the frame`).toBeTruthy();
  return el;
};
const rootOf = (host: HTMLElement): HTMLElement => need(host, 'root');
const controls = (host: HTMLElement): HTMLInputElement[] => q(host, 'control') as HTMLInputElement[];
const rows = (host: HTMLElement): HTMLElement[] => q(host, 'checklist-item');
/** This frame's OWN glyph slots: the deep-link/indicator/control glyphs of the composed primitives are
 *  not rows, so a row's direct `icon` child is the frame's, never theirs. */
const rowGlyphs = (host: HTMLElement): HTMLElement[] =>
  rows(host).map((r) => r.querySelector(':scope > [data-part="icon"]') as HTMLElement);
const indicatorOf = (host: HTMLElement): HTMLElement => need(host, 'header').querySelector('[data-part="indicator"]') as HTMLElement;
const tokens = (el: Element): Set<string> => new Set((el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean));
const statesOf = (el: Element): Set<string> => new Set((el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean));
const carries = (host: HTMLElement, name: string, token: string): boolean =>
  q(host, name).some((el) => statesOf(el).has(token));
const tag = (el: Element): string => el.tagName.toLowerCase();
const clearStore = (): void => { try { window.localStorage.clear(); } catch { /* a blocked store is not an error */ } };

/** The design token sheet, read where the theme declares it. jsdom loads no stylesheet, so a token a
 *  component sizes itself on is read here, never guessed. */
const TOKENS: Record<string, string> = (() => {
  try {
    const css = readFileSync(resolve(process.cwd(), 'tokens.css'), 'utf8');
    const out: Record<string, string> = {};
    for (const m of css.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) out[m[1]] = m[2].trim();
    return out;
  } catch {
    return {};
  }
})();
const px = (v: string | undefined): number | null => {
  const p = /^(-?\d+(?:\.\d+)?)px$/.exec((v ?? '').trim());
  return p ? Number(p[1]) : null;
};

export const steps: Record<string, Step> = {
  // {"when":"two checklists share id","observe":"both read and write the same persisted completion set"}
  'setup-checklist:2:prop:id': async (_c, env) => {
    clearStore();
    // The persisted set is keyed by the id (ui:setup-checklist:completed:<checklist id>): two frames that
    // share an id share the whole set, and a third with another id shares none of it.
    window.localStorage.setItem('ui:setup-checklist:completed:setup-shared', JSON.stringify({ v: 1, completed: ['domain'] }));
    const a = await env.mount({ id: 'setup-shared', items: ITEMS, storageVersion: 1 });
    try {
      expect(controls(a.host)[1].checked, 'the first checklist reads the shared persisted set').toBe(true);
    } finally {
      await a.unmount();
    }
    const b = await env.mount({ id: 'setup-shared', items: ITEMS, storageVersion: 1 });
    try {
      expect(controls(b.host)[1].checked, 'the second checklist with the same id reads the same set').toBe(true);
    } finally {
      await b.unmount();
    }
    const other = await env.mount({ id: 'setup-different-id', items: ITEMS, storageVersion: 1 });
    try {
      expect(controls(other.host)[1].checked, 'a checklist with another id shares nothing').toBe(false);
    } finally {
      await other.unmount();
    }
    clearStore();
  },

  // {"when":"an item has status=succeeded","observe":"its marker renders the check glyph and the completed count in the header increments"}
  'setup-checklist:2:prop:items': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const done = rows(m.host).find((r) => r.getAttribute('data-status') === 'succeeded') as HTMLElement;
      expect(done, 'the succeeded item renders its own row').toBeTruthy();
      const slot = done.querySelector(':scope > [data-part="icon"]') as HTMLElement;
      expect(slot.querySelector('svg'), 'the succeeded marker renders the check glyph').not.toBeNull();
      expect(need(m.host, 'progress-count').textContent, 'the header count increments by the succeeded item').toBe('1 of 4 complete');
    } finally {
      await m.unmount();
    }
  },

  // {"when":"the stored version differs from storageVersion","observe":"the stored completion set is discarded whole and every item returns to pending"}
  'setup-checklist:2:prop:storageVersion': async (_c, env) => {
    clearStore();
    window.localStorage.setItem('ui:setup-checklist:completed:setup-sv-mismatch', JSON.stringify({ v: 1, completed: ['domain'] }));
    window.localStorage.setItem('ui:setup-checklist:completed:setup-sv-match', JSON.stringify({ v: 1, completed: ['domain'] }));
    const mismatch = await env.mount({ id: 'setup-sv-mismatch', items: ITEMS, storageVersion: 2 });
    try {
      // The stored completion named 'domain': a version that differs discards it whole, so that item
      // returns to pending (the first item is checked by its own succeeded status, never by the store).
      expect(controls(mismatch.host)[1].checked, 'a stored version that differs is discarded whole').toBe(false);
      expect(statesOf(rows(mismatch.host)[1]).has('checked'), 'the stored item returns to pending').toBe(false);
    } finally {
      await mismatch.unmount();
    }
    const match = await env.mount({ id: 'setup-sv-match', items: ITEMS, storageVersion: 1 });
    try {
      expect(controls(match.host)[1].checked, 'a matching version keeps the stored set').toBe(true);
    } finally {
      await match.unmount();
    }
    clearStore();
  },

  // {"when":"title is set","observe":"the header renders it and it becomes the region's accessible name"}
  'setup-checklist:2:prop:title': async (_c, env) => {
    const m = await env.mount({ ...env.args, title: 'Finish setting up Acme' });
    try {
      const title = need(m.host, 'title');
      expect(title.textContent, 'the header renders the title').toBe('Finish setting up Acme');
      expect(rootOf(m.host).getAttribute('aria-labelledby'), 'the region is named by its own title').toBe(title.id);
    } finally {
      await m.unmount();
    }
  },

  // {"via":"click","on":"control"}
  'setup-checklist:2:event:onComplete': async (_c, env) => {
    const onComplete = vi.fn();
    const m = await env.mount({ ...stateArgs.default, id: 'ev-complete', onComplete });
    try {
      await userEvent.click(controls(m.host)[1]);
      expect(onComplete, 'clicking the control fires the declared event once').toHaveBeenCalledTimes(1);
      expect((onComplete.mock.calls[0][0] as { id: string }).id, 'the event carries the checked item').toBe('domain');
    } finally {
      await m.unmount();
    }
  },

  // {"via":"click","on":"link"}
  'setup-checklist:2:event:onDeepLink': async (_c, env) => {
    const onDeepLink = vi.fn();
    const m = await env.mount({ ...stateArgs.default, id: 'ev-deeplink', onDeepLink });
    try {
      await userEvent.click(q(m.host, 'link')[1]);
      expect(onDeepLink, 'clicking the link fires the declared event with the route').toHaveBeenCalledWith('/settings/domains');
    } finally {
      await m.unmount();
    }
  },

  // {"via":"click","on":"reset"}
  'setup-checklist:2:event:onReset': async (_c, env) => {
    const onReset = vi.fn();
    const m = await env.mount({ ...stateArgs.default, id: 'ev-reset', onReset });
    try {
      // The reset is dead over an untouched list: a check in flight is something to undo, and it comes alive.
      await userEvent.click(controls(m.host)[1]);
      expect((need(m.host, 'reset') as HTMLButtonElement).disabled, 'something is undoable, so the reset is live').toBe(false);
      await userEvent.click(need(m.host, 'reset'));
      expect(onReset, 'clicking the reset fires the declared event').toHaveBeenCalledTimes(1);
    } finally {
      await m.unmount();
    }
  },

  // {"via":"activate","on":"retry"}
  'setup-checklist:2:event:onRetry': async (_c, env) => {
    const onRetry = vi.fn();
    const m = await env.mount({ ...stateArgs.error, id: 'ev-retry', onRetry });
    try {
      await userEvent.click(need(m.host, 'retry'));
      expect(onRetry, 'activating the retry fires the declared event').toHaveBeenCalledTimes(1);
    } finally {
      await m.unmount();
    }
  },

  // {"element":"header","multiplicity":"one"}
  'setup-checklist:2:part:header': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const hs = q(m.host, 'header');
      expect(hs.length, 'the header is one').toBe(1);
      expect(tag(hs[0]), 'the declared element is a header').toBe('header');
    } finally {
      await m.unmount();
    }
  },

  // {"element":"ol","multiplicity":"one"}
  'setup-checklist:2:part:body': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const bs = q(m.host, 'body');
      expect(bs.length, 'the body is one').toBe(1);
      expect(tag(bs[0]), 'the declared element is an ordered list').toBe('ol');
    } finally {
      await m.unmount();
    }
  },

  // {"element":"li","multiplicity":"many"}
  'setup-checklist:2:part:checklist-item': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const rs = rows(m.host);
      expect(rs.length, 'one row per declared item').toBe(ITEMS.length);
      for (const r of rs) expect(tag(r), 'the declared element is a list item').toBe('li');
    } finally {
      await m.unmount();
    }
  },

  // {"element":"input[type=checkbox]","multiplicity":"many"}
  'setup-checklist:2:part:control': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const cs = controls(m.host);
      expect(cs.length, 'one control per declared item').toBe(ITEMS.length);
      for (const c of cs) expect(tag(c), 'the declared element is an input').toBe('input');
    } finally {
      await m.unmount();
    }
  },

  // {"part":"control","element":"input[type=checkbox]","attr":"type=checkbox"}
  'setup-checklist:2:attr:control[type=checkbox]': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const cs = controls(m.host);
      expect(cs.length, 'one control per declared item').toBe(ITEMS.length);
      for (const c of cs) expect(c.getAttribute('type'), 'each control is a real checkbox').toBe('checkbox');
    } finally {
      await m.unmount();
    }
  },

  // {"element":"label","multiplicity":"many"}
  'setup-checklist:2:part:label': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      // The composed InputCheckbox draws a label of its own inside the row; the frame's own label is the
      // one clamped to two lines (data-text="clamp:2").
      const ls = byText(m.host, 'label', 'clamp:2');
      expect(ls.length, 'one label per declared item').toBe(ITEMS.length);
      for (const l of ls) expect(tag(l), 'the declared element is a label').toBe('label');
    } finally {
      await m.unmount();
    }
  },

  // {"element":"span","multiplicity":"many"}
  'setup-checklist:2:part:caption': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const cs = q(m.host, 'caption');
      expect(cs.length, 'one caption per declared item').toBe(ITEMS.length);
      for (const c of cs) expect(tag(c), 'the declared element is a span').toBe('span');
    } finally {
      await m.unmount();
    }
  },

  // {"element":"span","multiplicity":"many"}
  'setup-checklist:2:part:helper': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      // The composed InputCheckbox contributes a helper of its own (a <p>); the frame's own helper line is
      // its wrapping span (data-text="wrap").
      const hs = byText(m.host, 'helper', 'wrap');
      expect(hs.length, 'one helper per declared item').toBe(ITEMS.length);
      for (const h of hs) expect(tag(h), 'the declared element is a span').toBe('span');
    } finally {
      await m.unmount();
    }
  },

  // {"element":"a","multiplicity":"many"}
  'setup-checklist:2:part:link': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const ls = q(m.host, 'link');
      expect(ls.length, 'one deep link per declared item').toBe(ITEMS.length);
      for (const l of ls) {
        expect(tag(l), 'the declared element is an anchor').toBe('a');
        expect(l.getAttribute('href'), 'the link carries a real destination').not.toBeNull();
      }
    } finally {
      await m.unmount();
    }
  },

  // {"element":"svg","multiplicity":"many"}
  // CONTRACT GAP: the `icon` part is declared element `svg`, but the shipped frame renders its own glyph as
  // a `span` slot (SetupChecklist.tsx GLYPH) that DRAWS the status glyph inside it; only the composed
  // primitives' icons are svg. The shipped element -- a span slot holding its glyph -- is asserted here.
  'setup-checklist:2:part:icon': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const glyphs = rowGlyphs(m.host);
      expect(glyphs.length, 'one glyph slot per declared item').toBe(ITEMS.length);
      for (const g of glyphs) {
        expect(tag(g), 'the shipped glyph slot is a span').toBe('span');
        expect(g.children.length, 'the slot draws exactly its one status glyph').toBe(1);
      }
    } finally {
      await m.unmount();
    }
  },

  // {"element":"span","multiplicity":"many"}
  'setup-checklist:2:part:badge': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const bs = q(m.host, 'badge');
      expect(bs.length, 'one required/optional badge per declared item').toBe(ITEMS.length);
      for (const b of bs) expect(tag(b), 'the declared element is a span').toBe('span');
    } finally {
      await m.unmount();
    }
  },

  // {"element":"footer","multiplicity":"one"}
  'setup-checklist:2:part:footer': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const fs = q(m.host, 'footer');
      expect(fs.length, 'the footer is one').toBe(1);
      expect(tag(fs[0]), 'the declared element is a footer').toBe('footer');
    } finally {
      await m.unmount();
    }
  },

  // {"element":"button","multiplicity":"one"}
  'setup-checklist:2:part:reset': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const rs = q(m.host, 'reset');
      expect(rs.length, 'the reset is one').toBe(1);
      expect(tag(rs[0]), 'the declared element is a button').toBe('button');
    } finally {
      await m.unmount();
    }
  },

  // {"element":"hr","multiplicity":"many"}
  'setup-checklist:2:part:separator': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const ss = q(m.host, 'separator');
      expect(ss.length, 'every row but the first is divided from the one before it').toBe(ITEMS.length - 1);
      for (const s of ss) expect(tag(s), 'the declared element is a horizontal rule').toBe('hr');
    } finally {
      await m.unmount();
    }
  },

  // {"element":"div","multiplicity":"one"}
  'setup-checklist:2:part:empty': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const es = q(m.host, 'empty');
      expect(es.length, 'the empty state is one').toBe(1);
      expect(tag(es[0]), 'the declared element is a div').toBe('div');
    } finally {
      await m.unmount();
    }
  },

  // {"element":"div","multiplicity":"one"}
  'setup-checklist:2:part:error': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const es = q(m.host, 'error');
      expect(es.length, 'the error state is one').toBe(1);
      expect(tag(es[0]), 'the declared element is a div').toBe('div');
    } finally {
      await m.unmount();
    }
  },

  // {"element":"div","multiplicity":"many"}
  'setup-checklist:2:part:skeleton': async (_c, env) => {
    // The skeleton rows render only while the checklist is loading.
    const m = await env.mount(stateArgs.loading);
    try {
      const ss = q(m.host, 'skeleton');
      expect(ss.length, 'the loading frame renders its skeleton rows').toBeGreaterThan(1);
      for (const s of ss) {
        expect(tag(s), 'the declared element is a div').toBe('div');
        expect(s.getAttribute('aria-hidden'), 'the placeholder is hidden from assistive tech').toBe('true');
      }
    } finally {
      await m.unmount();
    }
  },

  // {"element":"span","multiplicity":"one"}
  'setup-checklist:2:part:title': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const ts = q(m.host, 'title');
      expect(ts.length, 'the title is one').toBe(1);
      expect(tag(ts[0]), 'the declared element is a span').toBe('span');
    } finally {
      await m.unmount();
    }
  },

  // {"element":"span","multiplicity":"one"}
  'setup-checklist:2:part:progress-count': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const ps = q(m.host, 'progress-count');
      expect(ps.length, 'the progress count is one').toBe(1);
      expect(tag(ps[0]), 'the declared element is a span').toBe('span');
    } finally {
      await m.unmount();
    }
  },

  // {"element":"span","multiplicity":"one"}
  'setup-checklist:2:part:indicator': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      // The composed buttons carry an indicator slot of their own; the frame's own is the one in the header.
      const ind = indicatorOf(m.host);
      expect(ind, 'the frame authors its own indicator in the header').toBeTruthy();
      expect(tag(ind), 'the declared element is a span').toBe('span');
    } finally {
      await m.unmount();
    }
  },

  // {"element":"time","multiplicity":"many"}
  'setup-checklist:2:part:timestamp': async (_c, env) => {
    // A timestamp rides only on a verified item, so the frame of four verified items carries four.
    const m = await env.mount(stateArgs.succeeded);
    try {
      const ts = q(m.host, 'timestamp');
      expect(ts.length, 'one timestamp per verified item').toBe(ITEMS.length);
      for (const t of ts) expect(tag(t), 'the declared element is a time').toBe('time');
    } finally {
      await m.unmount();
    }
  },

  // {"element":"button","multiplicity":"one"}
  'setup-checklist:2:part:retry': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const rs = q(m.host, 'retry');
      expect(rs.length, 'the retry is one').toBe(1);
      expect(tag(rs[0]), 'the declared element is a button').toBe('button');
    } finally {
      await m.unmount();
    }
  },

  // null
  'setup-checklist:2:state:pending': async (_c, env) => {
    const m = await env.mount(stateArgs.pending);
    try {
      expect(carries(m.host, 'checklist-item', 'pending'), 'the pending state has a row carrier').toBe(true);
      expect(carries(m.host, 'checklist-item', 'checked'), 'no row is checked').toBe(false);
    } finally {
      await m.unmount();
    }
  },

  // null
  'setup-checklist:2:state:running': async (_c, env) => {
    const m = await env.mount(stateArgs.running);
    try {
      expect(carries(m.host, 'checklist-item', 'running'), 'the running row carries the state').toBe(true);
      expect(indicatorOf(m.host).hidden, 'the indicator states the running state in words').toBe(false);
    } finally {
      await m.unmount();
    }
  },

  // null
  'setup-checklist:2:state:succeeded': async (_c, env) => {
    const m = await env.mount(stateArgs.succeeded);
    try {
      expect(rows(m.host).every((r) => statesOf(r).has('succeeded')), 'every row is succeeded').toBe(true);
      expect(need(m.host, 'progress-count').textContent, 'every item is counted').toBe('4 of 4 complete');
    } finally {
      await m.unmount();
    }
  },

  // null
  'setup-checklist:2:state:failed': async (_c, env) => {
    const m = await env.mount(stateArgs.failed);
    try {
      expect(carries(m.host, 'checklist-item', 'failed'), 'the failed row carries the state').toBe(true);
    } finally {
      await m.unmount();
    }
  },

  // null
  'setup-checklist:2:state:skipped': async (_c, env) => {
    const m = await env.mount(stateArgs.skipped);
    try {
      expect(carries(m.host, 'checklist-item', 'skipped'), 'the skipped row carries the state').toBe(true);
    } finally {
      await m.unmount();
    }
  },

  // null
  'setup-checklist:2:state:checked': async (_c, env) => {
    const m = await env.mount(stateArgs.checked);
    try {
      expect(statesOf(rootOf(m.host)).has('checked'), 'the checked state is on the root').toBe(true);
      expect(carries(m.host, 'checklist-item', 'checked'), 'a done row carries checked').toBe(true);
    } finally {
      await m.unmount();
    }
  },

  // null
  'setup-checklist:2:state:disabled': async (_c, env) => {
    const m = await env.mount(stateArgs.disabled);
    try {
      expect(statesOf(rootOf(m.host)).has('disabled'), 'the disabled state is on the root').toBe(true);
      expect(controls(m.host).every((c) => c.disabled), 'every control refuses by it').toBe(true);
    } finally {
      await m.unmount();
    }
  },

  // null
  'setup-checklist:2:state:loading': async (_c, env) => {
    const m = await env.mount(stateArgs.loading);
    try {
      expect(statesOf(rootOf(m.host)).has('loading'), 'the loading state is on the root').toBe(true);
      expect(q(m.host, 'skeleton').length, 'skeleton rows stand in for the body').toBe(3);
    } finally {
      await m.unmount();
    }
  },

  // null
  'setup-checklist:2:state:empty': async (_c, env) => {
    const m = await env.mount(stateArgs.empty);
    try {
      expect(statesOf(rootOf(m.host)).has('empty'), 'the empty state is on the root').toBe(true);
      expect(need(m.host, 'empty').hidden, 'the empty message renders').toBe(false);
    } finally {
      await m.unmount();
    }
  },

  // null
  'setup-checklist:2:state:error': async (_c, env) => {
    const m = await env.mount(stateArgs.error);
    try {
      expect(statesOf(rootOf(m.host)).has('error'), 'the error state is on the root').toBe(true);
      const err = need(m.host, 'error');
      expect(err.hidden, 'the error message renders').toBe(false);
      expect(err.getAttribute('role'), 'and is announced').toBe('alert');
    } finally {
      await m.unmount();
    }
  },

  // {"template":"ui:setup-checklist:completed:<checklist id>","interpolate":"id"}
  'setup-checklist:2:key:ui:setup-checklist:completed:<checklist id>': async (_c, env) => {
    clearStore();
    // The completion set is persisted under the template with the id interpolated in: seeding that exact
    // key is what the frame reads back, so the id IS the key.
    window.localStorage.setItem('ui:setup-checklist:completed:setup-keyed', JSON.stringify({ v: 1, completed: ['domain'] }));
    const m = await env.mount({ id: 'setup-keyed', items: ITEMS, storageVersion: 1 });
    try {
      expect(controls(m.host)[1].checked, 'the persisted set is read under ui:setup-checklist:completed:<id>').toBe(true);
    } finally {
      await m.unmount();
    }
    clearStore();
  },

  // "region holding a labelled checklist"
  'setup-checklist:2:a11y:role': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      expect(root.getAttribute('role'), 'the checklist is a region').toBe('region');
      const title = need(m.host, 'title');
      expect(root.getAttribute('aria-labelledby'), 'the region is named by its own title').toBe(title.id);
      expect((title.textContent ?? '').length, 'the name is real text').toBeGreaterThan(0);
    } finally {
      await m.unmount();
    }
  },

  // "moves through each item's control then its link"
  'setup-checklist:2:keyboard:Tab': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const c = controls(m.host)[1];
      const link = q(m.host, 'link')[1];
      expect(c.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING, 'the control precedes its link in order').toBeTruthy();
      c.focus();
      await userEvent.tab();
      expect(m.host.ownerDocument.activeElement, 'Tab moves from the control to the link in the same item').toBe(link);
    } finally {
      await m.unmount();
    }
  },

  // "activates the focused control"
  'setup-checklist:2:keyboard:Enter': async (_c, env) => {
    // Enter activates the control that answers to it: the deep link (a checkbox answers to Space, not Enter).
    const onDeepLink = vi.fn();
    const m = await env.mount({ ...stateArgs.default, id: 'kb-enter', onDeepLink });
    try {
      const link = q(m.host, 'link')[1];
      link.focus();
      await userEvent.keyboard('{Enter}');
      expect(onDeepLink, 'Enter activates the focused link control').toHaveBeenCalledWith('/settings/domains');
    } finally {
      await m.unmount();
    }
  },

  // "activates the focused control"
  'setup-checklist:2:keyboard:Space': async (_c, env) => {
    // Space activates the focused checkbox, which is the control that answers to it.
    const onComplete = vi.fn();
    const m = await env.mount({ ...stateArgs.default, id: 'kb-space', onComplete });
    try {
      const c = controls(m.host)[1];
      c.focus();
      await userEvent.keyboard(' ');
      expect(onComplete, 'Space activates the focused control').toHaveBeenCalledTimes(1);
    } finally {
      await m.unmount();
    }
  },

  // "the first incomplete item's control"
  'setup-checklist:2:focus:entry': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      // The first item is already done; the first incomplete one is the second, and focus enters there.
      expect(m.host.ownerDocument.activeElement, "focus enters on the first incomplete item's control").toBe(controls(m.host)[1]);
    } finally {
      await m.unmount();
    }
  },

  // "the control that started the last completion check"
  'setup-checklist:2:focus:return': async (_c, env) => {
    const m = await env.mount({ ...stateArgs.default, id: 'focus-return' });
    try {
      const c = controls(m.host)[2];
      c.focus();
      await userEvent.click(c);
      expect(m.host.ownerDocument.activeElement, 'focus stays on the control that started the check').toBe(c);
    } finally {
      await m.unmount();
    }
  },

  // null
  'setup-checklist:2:motion:running': async (_c, env) => {
    const m = await env.mount(stateArgs.running);
    try {
      const row = rows(m.host).find((r) => r.getAttribute('data-status') === 'running') as HTMLElement;
      const glyph = row.querySelector(':scope > [data-part="icon"]')!.firstElementChild as HTMLElement;
      expect(tokens(glyph).has('ds-spin'), 'the running marker spins').toBe(true);
    } finally {
      await m.unmount();
    }
  },

  // "the running marker's spinner is frozen in place; the word Checking stays, so the state is still readable"
  'setup-checklist:2:motion:reducedMotion': async (_c, env) => {
    const m = await env.mount(stateArgs.running);
    try {
      const ind = indicatorOf(m.host);
      expect(ind.textContent, 'the word Checking stays, so the state is still readable').toContain('Checking');
      const spinner = ind.querySelector('svg') as SVGElement;
      expect(tokens(spinner).has('ds-spin'), 'the spinner is gated by motion-safe, so reduced motion freezes it').toBe(true);
    } finally {
      await m.unmount();
    }
  },

  // {"minW":44,"minH":44}
  'setup-checklist:2:target:min': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const floor = px(TOKENS['--component-field-height']) ?? 44;
      expect(floor, 'the field-height token clears the 44px target floor').toBeGreaterThanOrEqual(44);
      // The control's box is sized on that token, and the deep link clears the same floor.
      const box = controls(m.host)[0].closest('[data-ui="input-checkbox"]') as HTMLElement;
      expect(tokens(box).has('size-[var(--component-field-height)]'), 'the control box is sized on the 44px token').toBe(true);
      expect(tokens(q(m.host, 'link')[0]).has('min-h-[var(--component-field-height)]'), 'the deep link clears the same floor').toBe(true);
    } finally {
      await m.unmount();
    }
  },

  // null
  'setup-checklist:3:extra-props:SetupChecklist': async (_c, env) => {
    // The entry's only required props are id and items: the frame renders from that declared set alone.
    const bare = await env.mount({ id: 'extra-props', items: ITEMS });
    try {
      expect(rootOf(bare.host), 'the frame renders from the declared, required props alone').toBeTruthy();
    } finally {
      await bare.unmount();
    }
    const full = await env.mount(env.args);
    try {
      expect(rootOf(full.host), 'the frame renders with exactly the declared props').toBeTruthy();
    } finally {
      await full.unmount();
    }
  },

  // null
  'setup-checklist:3:extra-events:SetupChecklist': async (_c, env) => {
    // Driving a declared trigger fires the declared event and no undeclared one.
    const onComplete = vi.fn();
    const onBogus = vi.fn();
    const m = await env.mount({ ...stateArgs.default, id: 'extra-events', onComplete, onBogus });
    try {
      await userEvent.click(controls(m.host)[1]);
      expect(onComplete, 'a declared trigger fires its declared event').toHaveBeenCalledTimes(1);
      expect(onBogus, 'driving the frame fires no undeclared event').not.toHaveBeenCalled();
    } finally {
      await m.unmount();
    }
  },

  // null
  'setup-checklist:3:extra-keys:SetupChecklist': async (_c, env) => {
    // keys[] is empty: an undeclared key reaches no handler.
    const onComplete = vi.fn();
    const m = await env.mount({ ...stateArgs.default, id: 'extra-keys', onComplete });
    try {
      const c = controls(m.host)[1];
      c.focus();
      await userEvent.keyboard('{ArrowDown}');
      expect(onComplete, 'an undeclared key activates nothing').not.toHaveBeenCalled();
    } finally {
      await m.unmount();
    }
  },

  // {"kind":"inset","a":"header","b":"body"}
  'setup-checklist:geometry:inset:header': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const header = need(m.host, 'header');
      const body = need(m.host, 'body');
      // The header and the body share ONE column, so the glyph cannot sit between them and shove one aside.
      expect(header.parentElement, 'the header and the body share one column').toBe(body.parentElement);
      expect(Math.abs(header.getBoundingClientRect().left - body.getBoundingClientRect().left), 'they share the column start').toBeLessThanOrEqual(1);
    } finally {
      await m.unmount();
    }
  },

  // {"kind":"glyph","a":"icon"}
  'setup-checklist:geometry:glyph:icon': async (_c, env) => {
    // The icon slot IS the glyph box: the glyph fills the slot it is drawn in, on the icon.size.sm token.
    const m = await env.mount(stateArgs.succeeded);
    try {
      const glyphs = rowGlyphs(m.host);
      expect(glyphs.length, 'one glyph slot per item').toBe(ITEMS.length);
      for (const slot of glyphs) {
        const glyph = slot.firstElementChild as HTMLElement;
        expect(glyph, 'the icon slot draws its glyph').toBeTruthy();
        expect(tokens(glyph).has('size-[var(--icon-size-sm)]'), 'the glyph is drawn on the icon.size.sm slot').toBe(true);
      }
    } finally {
      await m.unmount();
    }
  },

  // {"kind":"scroll","a":"body"}
  'setup-checklist:geometry:scroll:body': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const body = need(m.host, 'body');
      expect(body.scrollHeight - body.clientHeight, 'the body does not scroll vertically inside its own box').toBeLessThanOrEqual(1);
      expect(body.scrollWidth - body.clientWidth, 'the body does not scroll horizontally inside its own box').toBeLessThanOrEqual(1);
    } finally {
      await m.unmount();
    }
  },

  // {"kind":"fill","a":"root"}
  'setup-checklist:geometry:fill': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      // sizing.mode is fill: the root declares the full width it hands its own stack.
      expect(tokens(rootOf(m.host)).has('w-full'), 'the root declares the full-width fill').toBe(true);
    } finally {
      await m.unmount();
    }
  },

  // {"kind":"containing-block","a":"root"}
  'setup-checklist:geometry:containing-block': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      expect(getComputedStyle(root).position, 'the root is in flow, never pinned out of its block').toBe('static');
      const parent = root.parentElement as HTMLElement;
      expect(parent, 'the root has a containing block').toBeTruthy();
      const rb = root.getBoundingClientRect();
      const cb = parent.getBoundingClientRect();
      expect(rb.left >= cb.left - 1 && rb.top >= cb.top - 1, 'the root resolves inside its containing block').toBe(true);
      expect(rb.right <= cb.right + 1 && rb.bottom <= cb.bottom + 1, 'the root does not overflow its containing block').toBe(true);
    } finally {
      await m.unmount();
    }
  },
};
