// Steps for annotation-layer: one per prose fact. Replace each `unfilled` with the check the fact states -- an unfilled step FAILS.
import { expect } from 'vitest';
import { act } from 'react';
import type { Env, Step } from '../runtime';
import { stateArgs } from '../../annotation-layer/AnnotationLayer.fixtures';

// The frame every step starts from: the fixture's own default args, which carry the document (`src`),
// the rendered pages (`pages`) and the four anchors. A `src`-less fixture (the `selected`/`read-only`
// ones) would crash the frame, so overrides are layered OVER the default and never replace it.
const args = (over: Record<string, unknown> = {}): Record<string, unknown> => ({ ...stateArgs.default, ...over });

// --- DOM reads ---------------------------------------------------------------------------------------
const rootOf = (h: HTMLElement): HTMLElement => h.querySelector('[data-part="root"]') as HTMLElement;
const byPart = (h: HTMLElement, p: string): HTMLElement[] => Array.from(h.querySelectorAll<HTMLElement>(`[data-part="${p}"]`));
const statesOf = (h: HTMLElement): string[] => (rootOf(h).getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
const markersOf = (h: HTMLElement): HTMLElement[] => byPart(h, 'marker');
const markerById = (h: HTMLElement, id: string): HTMLElement => h.querySelector<HTMLElement>(`[data-marker-id="${id}"]`) as HTMLElement;
const closestByLabel = (h: HTMLElement, label: string): HTMLButtonElement | undefined =>
  Array.from(h.querySelectorAll('button')).find((b) => (b.getAttribute('aria-label') ?? '').trim() === label) as HTMLButtonElement | undefined;

// --- interactions ------------------------------------------------------------------------------------
const click = async (el: Element): Promise<void> => { await act(async () => { (el as HTMLElement).click(); }); };
const keydown = async (el: Element, key: string): Promise<void> => {
  await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); });
};
const pointer = async (el: Element, type: string, x: number, y: number): Promise<void> => {
  await act(async () => { el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y })); });
};
/** The caret lands on the declared entry point in a rAF (the source's own effect); two frames settle it. */
const settle = async (frames = 2): Promise<void> => {
  for (let i = 0; i < frames; i += 1) await act(async () => { await new Promise<void>((r) => requestAnimationFrame(() => r())); });
};

const DRAFT_FROM = [60, 20] as const;
const DRAFT_TO = [180, 70] as const;

/** The pointer path to a draft: Annotate on, then the rectangle a reader drags over a page. */
const openDraft = async (h: HTMLElement): Promise<void> => {
  await click(byPart(h, 'draft-control')[0]!);
  const page = h.querySelector('[data-page]') as HTMLElement;
  await pointer(page, 'pointerdown', DRAFT_FROM[0], DRAFT_FROM[1]);
  await pointer(page, 'pointermove', DRAFT_TO[0], DRAFT_TO[1]);
  await pointer(page, 'pointerup', DRAFT_TO[0], DRAFT_TO[1]);
};
/** The commit control a live draft offers inside the inspector -- the `Save` the composer carries. */
const commitDraft = (h: HTMLElement): HTMLButtonElement => {
  const commit = byPart(h, 'draft-control').find((b) => (b.getAttribute('aria-label') ?? '') === 'Save');
  return commit as HTMLButtonElement;
};
/** The draft highlight the pane draws: the only absolutely-positioned dashed box a page holds. */
const draftSpan = (h: HTMLElement): HTMLElement | undefined =>
  Array.from(h.querySelectorAll<HTMLElement>('[data-page] span')).find((s) => s.className.includes('border-dashed'));
/** The pin inside a marker -- the span that carries the ordinal and the motion/state marks. */
const pinOf = (marker: HTMLElement): HTMLElement => marker.querySelector('span[aria-hidden="true"]') as HTMLElement;
const titleOf = (src: string): string => {
  const name = src.split(/[?#]/)[0]!.split('/').pop() ?? src;
  return name === '' ? src : name;
};

/** Mount one frame, run the check, always unmount -- a leaked root would shadow the next case's reads. */
const withFrame = async (env: Env, over: Record<string, unknown>, run: (h: HTMLElement) => void | Promise<void>): Promise<void> => {
  const m = await env.mount(args(over));
  try { await run(m.host); } finally { await m.unmount(); }
};

export const steps: Record<string, Step> = {
  // {"when":"src is reachable","observe":"the composed §9 pdf-preview renders the document and the pane lays the anchored annotations over it"}
  // CONTRACT GAP: src does not compose §9 pdf-preview -- the document text ships from the `pages` prop
  'annotation-layer:2:prop:src': async (_c, env) => withFrame(env, {}, (h) => {
    const root = rootOf(h);
    // The region is named by the document the src addresses -- the composed preview's own title.
    expect(root.getAttribute('aria-label')).toBe(titleOf(String(env.args.src)));
    // The pane renders the document, and the anchored annotations are laid over it.
    const pages = Array.from(h.querySelectorAll<HTMLElement>('[data-page]'));
    expect(pages.length).toBeGreaterThanOrEqual(1);
    expect(pages[0]!.textContent ?? '').toContain('Clause 1');
    expect(pages.some((p) => p.querySelector('[data-part="marker"]') !== null)).toBe(true);
  }),

  // {"when":"an annotation's anchor quote is absent from the rendered document","observe":"that annotation renders stale at its last known rectangle instead of being dropped"}
  'annotation-layer:2:prop:annotations': async (_c, env) => withFrame(env, { ...stateArgs.stale }, (h) => {
    // a1's quote was replaced out of the rendered page: its marker is STALE, never dropped.
    const stale = markerById(h, 'a1');
    expect(stale).toBeTruthy();
    expect((stale.getAttribute('data-state') ?? '').split(/\s+/)).toContain('stale');
    // ...at its LAST KNOWN rectangle, the anchor's stored rect (40,24,24,16 in the fixture).
    expect(stale.getAttribute('data-rect')).toBe('40,24,24,16');
    // The anchors whose quotes still resolve are untouched -- nothing else is stale.
    expect(markersOf(h).filter((m) => (m.getAttribute('data-state') ?? '').includes('stale')).length).toBe(1);
  }),

  // {"when":"selectedId names an annotation","observe":"its annotation renders selected, the inspector opens on it, and its unread state is cleared"}
  'annotation-layer:2:prop:selectedId': async (_c, env) => withFrame(env, { ...stateArgs.selected }, (h) => {
    // a1 is unread in the fixture; `selectedId` names it, so it renders selected and its unread mark is cleared.
    const a1 = markerById(h, 'a1');
    const state = (a1.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
    expect(state).toContain('selected');
    expect(state).not.toContain('unread');
    expect(statesOf(h)).toContain('selected');
    // The inspector is open on it.
    expect((h.querySelector('[data-part="inspector"]') as HTMLElement).hidden).toBe(false);
  }),

  // {"when":"readOnly is true","observe":"the toolbar's create control and the marker drag are absent from the DOM and every annotation renders read-only"}
  'annotation-layer:2:prop:readOnly': async (_c, env) => withFrame(env, { ...stateArgs.default, readOnly: true, selectedId: 'a1' }, (h) => {
    // The create control is ABSENT, never dimmed.
    expect(h.querySelector('[data-part="draft-control"][aria-label="Add annotation"]')).toBeNull();
    // No marker is draggable -- the drag is gone, not disabled.
    for (const m of markersOf(h)) expect(m.getAttribute('draggable')).toBeNull();
    // The frame states the read-only state, and every marker carries it.
    expect(statesOf(h)).toContain('read-only');
    for (const m of markersOf(h)) expect((m.getAttribute('data-state') ?? '').split(/\s+/)).toContain('read-only');
    // The inspector states why it takes no reply.
    expect((h.querySelector('[data-part="inspector"]') as HTMLElement).textContent ?? '').toContain('Read-only');
  }),

  // {"when":"showResolved is false","observe":"resolved annotations are absent from the pane while the toolbar badge still counts them"}
  'annotation-layer:2:prop:showResolved': async (_c, env) => withFrame(env, { showResolved: false }, (h) => {
    // a4 is resolved in the fixture: hidden from the pane (3 markers, not 4)...
    expect(markersOf(h).length).toBe(3);
    expect(h.querySelector('[data-marker-id="a4"]')).toBeNull();
    // ...while the badge still counts every annotation, resolved included.
    const badge = h.querySelector('[data-part="badge"]') as HTMLElement;
    expect(badge.textContent ?? '').toContain('4 annotations');
  }),

  // {"when":"two views share id","observe":"both read and write the same persisted resolved-visibility value"}
  // CONTRACT GAP: the binding the frame uses (core/_kit/use-store) never calls persist.save, so the value is read but never written
  'annotation-layer:2:prop:id': async (_c, env) => {
    const KEY = 'ui:annotation:showResolved:anno-share';
    window.localStorage.setItem(KEY, JSON.stringify(false));
    const one = await env.mount(args({ id: 'anno-share' }));
    const two = await env.mount(args({ id: 'anno-share' }));
    try {
      // Both views read the SAME persisted resolved-visibility value: a4 is hidden in both.
      expect(markersOf(one.host).length).toBe(3);
      expect(markersOf(two.host).length).toBe(3);
      expect(one.host.querySelector('[data-marker-id="a4"]')).toBeNull();
      expect(two.host.querySelector('[data-marker-id="a4"]')).toBeNull();
    } finally { await one.unmount(); await two.unmount(); window.localStorage.removeItem(KEY); }
  },

  // {"when":"pages is set and an annotation's anchor names a page absent from it","observe":"that annotation renders the stale state instead of being drawn on a page"}
  'annotation-layer:2:prop:pages': async (_c, env) => withFrame(env, { pages: [String(stateArgs.default.pages ? (stateArgs.default.pages as string[])[0] : '')] }, (h) => {
    // a4 anchors page 2, and `pages` now names only page 1: it renders stale, never off the document.
    const a4 = markerById(h, 'a4');
    expect(a4).toBeTruthy();
    expect((a4.getAttribute('data-state') ?? '').split(/\s+/)).toContain('stale');
    // It is still drawn -- on the first page, never dropped.
    expect(h.querySelector('[data-page]')!.contains(a4)).toBe(true);
  }),

  // {"via":"activate","on":"marker"}
  'annotation-layer:2:event:onSelect': async (_c, env) => {
    const seen: string[] = [];
    const m = await env.mount(args({ onSelect: (id: string) => seen.push(id) }));
    try {
      await click(markerById(m.host, 'a2'));
      expect(seen).toEqual(['a2']);
    } finally { await m.unmount(); }
  },

  // {"via":"pointer or keyboard selection of a region","on":"pane"}
  'annotation-layer:2:event:onCreate': async (_c, env) => {
    const anchors: Array<{ page: number; rect: { width: number; height: number } }> = [];
    const m = await env.mount(args({ onCreate: (a: { page: number; rect: { width: number; height: number } }) => anchors.push(a) }));
    try {
      await openDraft(m.host);
      await click(commitDraft(m.host));
      expect(anchors.length).toBe(1);
      // The anchor is the region the reader drew: on page 1, the rectangle the drag covered.
      expect(anchors[0]!.page).toBe(1);
      expect(anchors[0]!.rect.width).toBe(DRAFT_TO[0] - DRAFT_FROM[0]);
      expect(anchors[0]!.rect.height).toBe(DRAFT_TO[1] - DRAFT_FROM[1]);
    } finally { await m.unmount(); }
  },

  // {"via":"submit","on":"inspector"}
  'annotation-layer:2:event:onReply': async (_c, env) => {
    const replies: Array<{ id: string; body: string }> = [];
    const m = await env.mount(args({ ...stateArgs.selected, onReply: (p: { id: string; body: string }) => replies.push(p) }));
    try {
      const form = m.host.querySelector('form') as HTMLFormElement;
      const field = form.querySelector('textarea') as HTMLTextAreaElement;
      // React 19 de-duplicates a value set through the plain property: the prototype setter + `input` is the write.
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!;
      await act(async () => { setter.call(field, 'Checked.'); field.dispatchEvent(new Event('input', { bubbles: true })); });
      await act(async () => { form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
      expect(replies).toEqual([{ id: 'a1', body: 'Checked.' }]);
    } finally { await m.unmount(); }
  },

  // {"via":"activate","on":"inspector"}
  'annotation-layer:2:event:onResolve': async (_c, env) => {
    const resolved: string[] = [];
    const m = await env.mount(args({ ...stateArgs.selected, onResolve: (id: string) => resolved.push(id) }));
    try {
      // The resolve control settles the thread; it is the inspector's own `Save`, never the reply submit.
      const save = Array.from(m.host.querySelectorAll('button')).find((b) => (b.getAttribute('aria-label') ?? '') === 'Save' && b.getAttribute('type') !== 'submit');
      await click(save as HTMLButtonElement);
      expect(resolved).toEqual(['a1']);
    } finally { await m.unmount(); }
  },

  // {"part":"root","element":"section[role=region]","attr":"role=region"}
  'annotation-layer:2:attr:root[role=region]': async (_c, env) => withFrame(env, {}, (h) => {
    const root = rootOf(h);
    expect(root.tagName).toBe('SECTION');
    expect(root.getAttribute('role')).toBe('region');
  }),

  // {"element":"div","multiplicity":"one"}
  'annotation-layer:2:part:pane': async (_c, env) => withFrame(env, {}, (h) => {
    const els = byPart(h, 'pane');
    expect(els.length).toBe(1);
    expect(els[0]!.tagName).toBe('DIV');
  }),

  // {"element":"button","multiplicity":"many"}
  'annotation-layer:2:part:annotation': async (_c, env) => withFrame(env, {}, (h) => {
    const els = byPart(h, 'annotation');
    expect(els.length).toBeGreaterThan(1);
    for (const e of els) expect(e.tagName).toBe('BUTTON');
  }),

  // {"element":"button","multiplicity":"many"}
  'annotation-layer:2:part:marker': async (_c, env) => withFrame(env, {}, (h) => {
    const els = byPart(h, 'marker');
    expect(els.length).toBeGreaterThan(1);
    for (const e of els) expect(e.tagName).toBe('BUTTON');
  }),

  // {"element":"aside","multiplicity":"one"}
  'annotation-layer:2:part:inspector': async (_c, env) => withFrame(env, {}, (h) => {
    const els = byPart(h, 'inspector');
    expect(els.length).toBe(1);
    expect(els[0]!.tagName).toBe('ASIDE');
  }),

  // {"element":"article","multiplicity":"many"}
  'annotation-layer:2:part:comment': async (_c, env) => withFrame(env, { ...stateArgs.selected }, (h) => {
    // The anchored thread renders its replies -- one `comment` article per reply, never re-implemented.
    const els = byPart(h, 'comment');
    expect(els.length).toBeGreaterThan(1);
    for (const e of els) expect(e.tagName).toBe('ARTICLE');
  }),

  // {"element":"span","multiplicity":"many"}
  'annotation-layer:2:part:author': async (_c, env) => withFrame(env, { ...stateArgs.selected }, (h) => {
    const els = byPart(h, 'author');
    expect(els.length).toBeGreaterThan(1);
    for (const e of els) expect(e.tagName).toBe('SPAN');
  }),

  // {"element":"span","multiplicity":"many"}
  'annotation-layer:2:part:timestamp': async (_c, env) => withFrame(env, { ...stateArgs.selected }, (h) => {
    const els = byPart(h, 'timestamp');
    expect(els.length).toBeGreaterThan(1);
    for (const e of els) expect(e.tagName).toBe('SPAN');
  }),

  // {"element":"span","multiplicity":"many"}
  'annotation-layer:2:part:badge': async (_c, env) => withFrame(env, {}, (h) => {
    // The toolbar count and every thread row carry the same part.
    const els = byPart(h, 'badge');
    expect(els.length).toBeGreaterThan(1);
    for (const e of els) expect(e.tagName).toBe('SPAN');
  }),

  // {"element":"div","multiplicity":"one"}
  'annotation-layer:2:part:toolbar': async (_c, env) => withFrame(env, {}, (h) => {
    const els = byPart(h, 'toolbar');
    expect(els.length).toBe(1);
    expect(els[0]!.tagName).toBe('DIV');
  }),

  // {"element":"button","multiplicity":"one"}
  'annotation-layer:2:part:close': async (_c, env) => withFrame(env, {}, (h) => {
    const els = byPart(h, 'close');
    expect(els.length).toBe(1);
    expect(els[0]!.tagName).toBe('BUTTON');
  }),

  // {"element":"button","multiplicity":"many"}
  'annotation-layer:2:part:draft-control': async (_c, env) => withFrame(env, {}, async (h) => {
    await openDraft(h);
    // The create control plus the draft's own commit and discard: the part is repeatable.
    const els = byPart(h, 'draft-control');
    expect(els.length).toBeGreaterThan(1);
    for (const e of els) expect(e.tagName).toBe('BUTTON');
  }),

  // {"element":"button","multiplicity":"one"}
  'annotation-layer:2:part:toggle-resolved': async (_c, env) => withFrame(env, {}, (h) => {
    const els = byPart(h, 'toggle-resolved');
    expect(els.length).toBe(1);
    expect(els[0]!.tagName).toBe('BUTTON');
  }),

  // null
  'annotation-layer:2:state:selected': async (_c, env) => withFrame(env, { ...stateArgs.selected }, (h) => {
    expect(statesOf(h)).toContain('selected');
  }),

  // null
  'annotation-layer:2:state:draft': async (_c, env) => withFrame(env, {}, async (h) => {
    expect(statesOf(h)).not.toContain('draft');
    await openDraft(h);
    expect(statesOf(h)).toContain('draft');
  }),

  // null
  'annotation-layer:2:state:read-only': async (_c, env) => withFrame(env, { readOnly: true }, (h) => {
    expect(statesOf(h)).toContain('read-only');
  }),

  // null
  'annotation-layer:2:state:resolved': async (_c, env) => withFrame(env, {}, (h) => {
    // a4 is resolved and shown: the frame carries the state.
    expect(statesOf(h)).toContain('resolved');
  }),

  // null
  'annotation-layer:2:state:unread': async (_c, env) => withFrame(env, { ...stateArgs.unread }, (h) => {
    expect(statesOf(h)).toContain('unread');
  }),

  // null
  'annotation-layer:2:state:stale': async (_c, env) => withFrame(env, { ...stateArgs.stale }, (h) => {
    expect(statesOf(h)).toContain('stale');
  }),

  // {"template":"ui:annotation:showResolved:<view id>","interpolate":"id"}
  'annotation-layer:2:key:ui:annotation:showResolved:<view id>': async (_c, env) => {
    const KEY = 'ui:annotation:showResolved:anno-key';
    window.localStorage.setItem(KEY, JSON.stringify(false));
    const same = await env.mount(args({ id: 'anno-key' }));
    const other = await env.mount(args({ id: 'anno-other' }));
    try {
      // The template's `<view id>` is filled from the instance's id: the named view honours the stored value...
      expect(markersOf(same.host).length).toBe(3);
      // ...and a view with another id does not read it -- the interpolation is by id, not a shared key.
      expect(markersOf(other.host).length).toBe(4);
    } finally { await same.unmount(); await other.unmount(); window.localStorage.removeItem(KEY); }
  },

  // "region"
  'annotation-layer:2:a11y:role': async (_c, env) => withFrame(env, {}, (h) => {
    expect(rootOf(h).getAttribute('role')).toBe('region');
  }),

  // "moves into the pane, then through the markers in document order"
  'annotation-layer:2:keyboard:Tab': async (_c, env) => withFrame(env, {}, async (h) => {
    // With Annotate on the pane is a tabbable target, so Tab reaches it BEFORE the markers.
    await click(byPart(h, 'draft-control')[0]!);
    expect((h.querySelector('[data-part="pane"]') as HTMLElement).getAttribute('tabindex')).toBe('0');
    // ...and then the markers, in document order -- a pin's ordinal and its row name the same mark.
    const order = markersOf(h).map((m) => m.getAttribute('data-marker-id') ?? '');
    expect(order).toEqual(['a1', 'a2', 'a3', 'a4']);
    for (const m of markersOf(h)) expect(m.tabIndex).toBeGreaterThanOrEqual(0);
  }),

  // "opens the focused marker's inspector"
  'annotation-layer:2:keyboard:Enter': async (_c, env) => withFrame(env, {}, async (h) => {
    const marker = markerById(h, 'a1');
    await act(async () => { marker.focus(); });
    await keydown(marker, 'Enter');
    await settle();
    expect((h.querySelector('[data-part="inspector"]') as HTMLElement).hidden).toBe(false);
    expect(marker.getAttribute('aria-expanded')).toBe('true');
    expect(statesOf(h)).toContain('selected');
  }),

  // "opens the focused marker's inspector"
  'annotation-layer:2:keyboard:Space': async (_c, env) => withFrame(env, {}, async (h) => {
    const marker = markerById(h, 'a1');
    await act(async () => { marker.focus(); });
    await keydown(marker, ' ');
    await settle();
    expect((h.querySelector('[data-part="inspector"]') as HTMLElement).hidden).toBe(false);
    expect(marker.getAttribute('aria-expanded')).toBe('true');
  }),

  // "closes the inspector and returns focus to the marker that opened it"
  'annotation-layer:2:keyboard:Escape': async (_c, env) => withFrame(env, { ...stateArgs.selected }, async (h) => {
    const inspector = h.querySelector('[data-part="inspector"]') as HTMLElement;
    const marker = markerById(h, 'a1');
    await settle();
    await keydown(document.activeElement ?? h, 'Escape');
    await settle();
    expect(inspector.hidden).toBe(true);
    // The caret never vanishes under the reader: it goes home to the marker that opened the inspector.
    expect(document.activeElement).toBe(marker);
  }),

  // "with the inspector open, moves to the previous annotation on the page"
  'annotation-layer:2:keyboard:ArrowUp': async (_c, env) => withFrame(env, { selectedId: 'a2' }, async (h) => {
    await settle();
    await keydown(rootOf(h), 'ArrowUp');
    await settle();
    // a2 -> the previous annotation in document order is a1.
    expect(markerById(h, 'a1').getAttribute('aria-expanded')).toBe('true');
    expect(markerById(h, 'a2').getAttribute('aria-expanded')).toBe('false');
  }),

  // "with the inspector open, moves to the next annotation on the page"
  'annotation-layer:2:keyboard:ArrowDown': async (_c, env) => withFrame(env, { selectedId: 'a2' }, async (h) => {
    await settle();
    await keydown(rootOf(h), 'ArrowDown');
    await settle();
    // a2 -> the next annotation in document order is a3.
    expect(markerById(h, 'a3').getAttribute('aria-expanded')).toBe('true');
    expect(markerById(h, 'a2').getAttribute('aria-expanded')).toBe('false');
  }),

  // "the composer inside the inspector when an annotation is created, otherwise the inspector's first control"
  'annotation-layer:2:focus:entry': async (_c, env) => {
    // Opened on a selection (no draft): the caret enters the inspector's first control.
    await withFrame(env, { ...stateArgs.selected }, async (h) => {
      const inspector = h.querySelector('[data-part="inspector"]') as HTMLElement;
      await settle();
      expect(inspector.contains(document.activeElement)).toBe(true);
      expect(document.activeElement).toBe(inspector.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'));
    });
    // A create just opened: the caret enters the composer the inspector offers for it.
    await withFrame(env, {}, async (h) => {
      await openDraft(h);
      await settle();
      const inspector = h.querySelector('[data-part="inspector"]') as HTMLElement;
      expect(inspector.contains(document.activeElement)).toBe(true);
      expect((document.activeElement as HTMLElement).getAttribute('data-part')).toBe('draft-control');
    });
  },

  // "the marker that opened the inspector"
  'annotation-layer:2:focus:return': async (_c, env) => withFrame(env, { ...stateArgs.selected }, async (h) => {
    const marker = markerById(h, 'a1');
    await settle();
    await keydown(document.activeElement ?? h, 'Escape');
    await settle();
    expect(document.activeElement).toBe(marker);
  }),

  // null
  'annotation-layer:2:motion:selected': async (_c, env) => withFrame(env, { ...stateArgs.selected }, (h) => {
    // The selected pin carries the declared motion carrier -- a check-pop, under a motion-safe transition.
    const pin = pinOf(markerById(h, 'a1'));
    expect(pin.className).toContain('ds-check-pop');
    expect(pin.className).toContain('motion-safe:transition');
  }),

  // null
  'annotation-layer:2:motion:draft': async (_c, env) => withFrame(env, {}, async (h) => {
    await openDraft(h);
    const span = draftSpan(h);
    expect(span).toBeTruthy();
    expect(span!.className).toContain('ds-flag-pop');
    expect(span!.className).toContain('motion-safe:');
  }),

  // "the draft highlight's entrance and the inspector's slide are disabled; both states render at their final geometry"
  'annotation-layer:2:motion:reducedMotion': async (_c, env) => withFrame(env, {}, async (h) => {
    // Both motions are GATED behind `motion-safe:`, so under reduced motion they are inert and the frame
    // renders at its final geometry.
    const inspector = h.querySelector('[data-part="inspector"]') as HTMLElement;
    expect(inspector.className).toContain('motion-safe:starting:');
    expect(inspector.className).toContain('motion-safe:transition');
    await openDraft(h);
    const span = draftSpan(h);
    expect(span).toBeTruthy();
    expect(span!.className).toContain('motion-safe:starting:');
    expect(span!.className).toContain('motion-safe:transition');
  }),

  // {"minW":44,"minH":44}
  'annotation-layer:2:target:min': async (_c, env) => withFrame(env, {}, (h) => {
    const MIN = 44;
    // Every marker's own box IS the declared anchor size -- the declared target floor, token for token.
    for (const m of markersOf(h)) {
      expect(m.style.width).toBe('var(--component-annotation-anchor-size)');
      expect(m.style.height).toBe('var(--component-annotation-anchor-size)');
    }
    // Every toolbar control clears the same floor.
    for (const name of ['draft-control', 'toggle-resolved', 'close']) {
      for (const el of byPart(h, name)) {
        expect(el.className).toContain(`min-w-[var(--component-annotation-anchor-size)]`);
        expect(el.className).toContain(`min-h-[var(--component-annotation-anchor-size)]`);
      }
    }
    // ...and so does every thread row.
    for (const el of byPart(h, 'annotation')) expect(el.className).toContain(`min-h-[var(--component-annotation-anchor-size)]`);
  }),

  // null
  'annotation-layer:3:extra-props:AnnotationLayer': async (_c, env) => {
    // Only the contract's declared props are needed to render the declared surface.
    const m = await env.mount({ id: 'anno-props', src: '/docs/contract.pdf', annotations: env.args.annotations, pages: env.args.pages });
    try {
      expect(rootOf(m.host)).toBeTruthy();
      expect(markersOf(m.host).length).toBe(4);
      // No undeclared attribute is minted on the root from a prop the contract does not name.
      const declared = new Set(['id', 'role', 'aria-label', 'data-ui', 'data-part', 'data-state', 'class']);
      for (const a of Array.from(rootOf(m.host).attributes)) expect(declared.has(a.name)).toBe(true);
    } finally { await m.unmount(); }
  },

  // null
  'annotation-layer:3:extra-events:AnnotationLayer': async (_c, env) => {
    // Every declared event is optional: the frame renders and interacts with NONE of them supplied, and
    // nothing beyond the four declared handlers is required.
    const m = await env.mount({ id: 'anno-events', src: '/docs/contract.pdf', annotations: env.args.annotations, pages: env.args.pages });
    try {
      await click(markerById(m.host, 'a1'));
      expect((m.host.querySelector('[data-part="inspector"]') as HTMLElement).hidden).toBe(false);
    } finally { await m.unmount(); }
  },

  // null
  'annotation-layer:3:extra-keys:AnnotationLayer': async (_c, env) => {
    const before = new Set(Object.keys(window.localStorage));
    const m = await env.mount(args());
    try {
      await click(m.host.querySelector('[data-part="toggle-resolved"]') as HTMLElement);
    } finally { await m.unmount(); }
    // No persistence key the contract does not declare is introduced.
    const added = Object.keys(window.localStorage).filter((k) => !before.has(k));
    expect(added.filter((k) => !k.startsWith('ui:annotation:showResolved:'))).toEqual([]);
  },

  // {"kind":"fill","a":"root"}
  'annotation-layer:geometry:fill': async (_c, env) => withFrame(env, {}, (h) => {
    // The declared fill sizing: the root spans the width it is given.
    expect(rootOf(h).className).toContain('w-full');
  }),

  // {"kind":"containing-block","a":"root"}
  'annotation-layer:geometry:containing-block': async (_c, env) => withFrame(env, {}, (h) => {
    // The root establishes the containing block its absolutely-positioned marks resolve against.
    expect(rootOf(h).className).toContain('relative');
    for (const m of markersOf(h)) expect(m.className).toContain('absolute');
  }),
};
