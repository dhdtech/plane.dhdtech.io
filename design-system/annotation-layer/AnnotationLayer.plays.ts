/** Play registry for AnnotationLayer covering markers, inspector, draft, unread and geometry. */
import { expect, fireEvent, userEvent, waitFor } from 'storybook/test';
import { anchored, anchorPx, motionSettled, revealed } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
type Box = { left: number; top: number; right: number; bottom: number; width: number; height: number };

/**
 * Collect every character rect the document renders on a page.
 * @param page - Page element whose text glyphs are measured.
 * @returns Rectangles for each rendered non-space character.
 */
const glyphRects = (page: HTMLElement): Box[] => {
  const doc = page.ownerDocument;
  const out: Box[] = [];
  const walker = doc.createTreeWalker(page, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const parent = (n as Text).parentElement;
    // A marker's own ordinal is a glyph too, but it is the mark's, not the document's.
    if (parent === null || parent.closest('[data-part="marker"]') !== null) continue;
    const text = n.textContent ?? '';
    for (let i = 0; i < text.length; i++) {
      if (/\s/.test(text[i]!)) continue;
      const r = doc.createRange();
      r.setStart(n, i);
      r.setEnd(n, i + 1);
      for (const rect of Array.from(r.getClientRects())) if (rect.width > 0 && rect.height > 0) out.push(rect);
    }
  }
  return out;
};

/**
 * Return whether a box-shadow value paints nothing.
 * @param shadow - Computed box-shadow value.
 * @returns True when every shadow layer is zero or none.
 */
const paintsNothing = (shadow: string): boolean =>
  shadow === 'none' ||
  shadow.split(/,(?![^(]*\))/).every((layer) => (layer.match(/-?\d+(?:\.\d+)?px/g) ?? []).every((v) => parseFloat(v) === 0));

/**
 * Compute the painted box of a marker from its text and drawn descendants.
 * @param marker - Marker element to measure.
 * @returns Painted bounding box, or null when nothing paints.
 */
const paintedBox = (marker: HTMLElement): Box | null => {
  const paintedRects: Box[] = [];
  const texts = marker.ownerDocument.createTreeWalker(marker, NodeFilter.SHOW_TEXT);
  for (let n = texts.nextNode(); n; n = texts.nextNode()) {
    const r = marker.ownerDocument.createRange();
    r.selectNodeContents(n);
    for (const rect of Array.from(r.getClientRects())) if (rect.width > 0 && rect.height > 0) paintedRects.push(rect);
  }
  for (const el of Array.from(marker.querySelectorAll('*'))) {
    const r = el.getBoundingClientRect();
    // A sr-only slot is 1x1 and clipped, so it paints nothing.
    if (r.width > 2 || r.height > 2) paintedRects.push(r);
  }
  if (paintedRects.length === 0) return null;
  const left = Math.min(...paintedRects.map((r) => r.left));
  const top = Math.min(...paintedRects.map((r) => r.top));
  const right = Math.max(...paintedRects.map((r) => r.right));
  const bottom = Math.max(...paintedRects.map((r) => r.bottom));
  return { left, top, right, bottom, width: right - left, height: bottom - top };
};
/**
 * Return the play canvas document.
 * @param c - Play context containing the canvas element.
 * @returns Document owning the canvas.
 */
const doc = (c: Ctx) => c.canvasElement.ownerDocument;
/**
 * Find the layer root element in the play canvas.
 * @param c - Play context containing the canvas element.
 * @returns Root element, or null when absent.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Read the root's data-state attribute.
 * @param c - Play context containing the canvas element.
 * @returns Current data-state value, or an empty string.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * List every marker element in the play canvas.
 * @param c - Play context containing the canvas element.
 * @returns Marker element list.
 */
const markersOf = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll('[data-part="marker"]')) as HTMLElement[];
/**
 * Find the first marker carrying a given state.
 * @param c - Play context containing the canvas element.
 * @param state - State token to match.
 * @returns Matching marker element, or null when absent.
 */
const markerIn = (c: Ctx, state: string) =>
  c.canvasElement.querySelector(`[data-part="marker"][data-state~="${state}"]`) as HTMLElement | null;
/**
 * Find the inspector element in the play canvas.
 * @param c - Play context containing the canvas element.
 * @returns Inspector element.
 */
const inspectorOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="inspector"]') as HTMLElement;
/**
 * Find the pane element in the play canvas.
 * @param c - Play context containing the canvas element.
 * @returns Pane element.
 */
const paneOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="pane"]') as HTMLElement;
/**
 * Find the annotated page element inside the pane.
 * @param c - Play context containing the canvas element.
 * @returns Page element, falling back to the pane.
 */
const pageOf = (c: Ctx) => (paneOf(c).querySelector('[data-page]') as HTMLElement | null) ?? paneOf(c);
/**
 * Find a button by its accessible name or text.
 * @param c - Play context containing the canvas element.
 * @param name - Accessible name or text to match.
 * @returns Matching button, or undefined when absent.
 */
const button = (c: Ctx, name: string) =>
  Array.from(c.canvasElement.querySelectorAll('button')).find((b) => (b.getAttribute('aria-label') ?? b.textContent ?? '').trim() === name) as HTMLButtonElement | undefined;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: one marker per visible anchor, each at the declared 44px floor. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root region is in the frame').not.toBeNull();
    await expect(root!.getAttribute('role'), 'the layer is a region').toBe('region');
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
    await expect(root!.getAttribute('aria-label'), 'the region is named by the document').toBe('contract.pdf');

    const badge = ctx.canvasElement.querySelector('[data-part="badge"]') as HTMLElement;
    await expect(badge.textContent ?? '', 'the toolbar counts every annotation').toContain('4 annotations');
    await expect(markersOf(ctx).length, 'one marker per visible anchor').toBe(4);

    for (const marker of markersOf(ctx)) {
      const box = marker.getBoundingClientRect();
      // The marker box is the declared anchor size regardless of highlight.
      anchored(box.width, 44, 1, { ...ctx, label: 'a marker clears the touch floor' });
      anchored(box.height, 44, 1, { ...ctx, label: 'a marker clears the touch floor' });
    }

    // Selecting a marker opens inspector; Escape closes and restores focus.
    const first = markersOf(ctx)[0]!;
    await expect(first.getAttribute('aria-expanded'), 'nothing is open yet').toBe('false');
    await userEvent.click(first);
    await waitFor(async () => {
      await expect(inspectorOf(ctx).hidden, 'the inspector opens on the selected anchor').toBe(false);
    });
    await expect(stateOf(ctx), 'the selected state is on the root').toContain('selected');
    await expect(first.getAttribute('aria-expanded'), 'the marker announces its inspector').toBe('true');
    await userEvent.keyboard('{Escape}');
    await waitFor(async () => {
      await expect(inspectorOf(ctx).hidden, 'Escape closes the inspector').toBe(true);
    });
    await waitFor(async () => {
      await expect(doc(ctx).activeElement === first, 'Escape returns focus to the marker that opened it').toBe(true);
    });
    // The focus ring is on the pin, never the text target: target paints nothing.
    const css = doc(ctx).defaultView!.getComputedStyle(first);
    await expect(paintsNothing(css.boxShadow), `the focused 44px target paints nothing (box-shadow: ${css.boxShadow})`).toBe(true);
    const pin = first.querySelector('span') as HTMLElement;
    // Pin ring transitions; read after motionSettled, not at focus time.
    await motionSettled(ctx);
    const pinRing = doc(ctx).defaultView!.getComputedStyle(pin).boxShadow;
    await expect(paintsNothing(pinRing), `and the ring is drawn on the pin (box-shadow: ${pinRing})`).toBe(false);
  },

  /** Selected: the anchor keeps its highlight, the rest of the page is dimmed, and the thread is listed. */
  Selected: async (ctx) => {
    await expect(stateOf(ctx), 'the selected state is on the root').toContain('selected');
    await expect(stateOf(ctx), 'opening the anchor clears its unread mark').not.toContain('unread');
    const inspector = inspectorOf(ctx);
    await expect(inspector.hidden, 'the inspector is open').toBe(false);
    await expect(inspector.getAttribute('role'), 'the inspector is a dialog').toBe('dialog');
    // Dialog is named via aria-labelledby resolving to the pin's ordinal and author.
    const labelledby = inspector.getAttribute('aria-labelledby');
    await expect(labelledby, 'the dialog points at a name').toBeTruthy();
    const label = labelledby ? doc(ctx).getElementById(labelledby) : null;
    await expect(label, 'and that name is an element in the frame').not.toBeNull();
    await expect((label?.textContent ?? '').trim(), 'the dialog is named by the annotation it opens').not.toBe('');

    const lines = ctx.canvasElement.querySelectorAll('[data-part="annotation"]');
    await expect(lines.length, 'the sheet lists one line per anchor').toBe(3);
    // The thread is composed §47: replies render as comment articles.
    const comments = inspector.querySelectorAll('[data-part="comment"]');
    await expect(comments.length, 'the anchored thread renders its replies').toBe(2);
    for (const comment of comments) {
      await expect(comment.querySelector('[data-part="author"]'), 'a comment carries its author').not.toBeNull();
      await expect(comment.querySelector('[data-part="timestamp"]'), 'a comment carries its time').not.toBeNull();
      await expect(comment.textContent ?? '', 'and its body').not.toBe('');
    }
    await expect(button(ctx, 'Close')?.hidden, 'the close control is offered').toBe(false);

    // Reply composer is labelled and submits only with a body, then clears.
    const form = inspector.querySelector('form') as HTMLFormElement | null;
    await expect(form, 'the inspector offers a reply composer').not.toBeNull();
    const field = form!.querySelector('textarea') as HTMLTextAreaElement;
    const fieldName = field.getAttribute('aria-labelledby');
    await expect(fieldName, 'the reply field is labelled').toBeTruthy();
    await expect((fieldName ? doc(ctx).getElementById(fieldName)?.textContent ?? '' : '').trim(), 'by the thread it answers').not.toBe('');
    const send = form!.querySelector('button[type="submit"]') as HTMLButtonElement;
    await expect(send.disabled, 'the send control is inert until there is a body').toBe(true);
    await userEvent.type(field, 'Reply body');
    await expect(send.disabled, 'and active once there is one').toBe(false);
    await userEvent.click(send);
    await waitFor(async () => {
      await expect(field.value, 'sending clears the field').toBe('');
    });
  },

  /** Draft: a rectangle drawn in Annotate mode is a draft; nothing is posted until it is committed. */
  Draft: async (ctx) => {
    const create = button(ctx, 'Add annotation')!;
    await expect(create, 'the pane offers the create gesture').not.toBeNull();
    await userEvent.click(create);
    await expect(create.getAttribute('aria-pressed'), 'the Annotate mode is on').toBe('true');
    await expect(paneOf(ctx).getAttribute('data-annotating'), 'the pane knows the mode').toBe('true');
    await expect(stateOf(ctx), 'nothing is drafted yet').not.toContain('draft');

    const page = pageOf(ctx);
    const rect = page.getBoundingClientRect();
    // Drawn inside the text column past the rail, not over the marks' column.
    const from = { clientX: rect.left + 60, clientY: rect.top + 20 };
    const to = { clientX: rect.left + 180, clientY: rect.top + 70 };
    fireEvent.pointerDown(page, from);
    fireEvent.pointerMove(page, to);
    fireEvent.pointerUp(page, to);

    await waitFor(async () => {
      await expect(stateOf(ctx), 'the drawn rectangle is a draft').toContain('draft');
    });
    // An abandoned draft is discarded, never posted.
    await expect(button(ctx, 'Save')?.hidden, 'the commit control is offered').toBe(false);
    await expect(button(ctx, 'Discard')?.hidden, 'and so is the discard control').toBe(false);
    await userEvent.keyboard('{Escape}');
    await waitFor(async () => {
      await expect(stateOf(ctx), 'discarding removes the draft').not.toContain('draft');
    });

    // Keyboard path (WCAG 2.1.1): focusable pane drafts on Enter like a drag.
    await userEvent.click(button(ctx, 'Add annotation')!);
    const pane = paneOf(ctx);
    await expect(pane.getAttribute('tabindex'), 'the pane is focusable while annotating').toBe('0');
    pane.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(async () => {
      await expect(stateOf(ctx), 'Enter on the focused pane drafts an annotation').toContain('draft');
    });
    await userEvent.keyboard('{Escape}');
    await waitFor(async () => {
      await expect(stateOf(ctx), 'and Escape discards it without posting').not.toContain('draft');
    });
  },

  /** Read-only: the gesture is removed, not dimmed -- an absent control is not a disabled one. */
  ReadOnly: async (ctx) => {
    await expect(stateOf(ctx), 'the read-only state is on the root').toContain('read-only');
    await expect(ctx.canvasElement.querySelector('[data-part="draft-control"][aria-label="Add annotation"]'), 'the create control is ABSENT from the DOM').toBeNull();
    for (const marker of markersOf(ctx)) {
      await expect(marker.getAttribute('draggable'), 'and no marker is draggable').toBeNull();
    }
    await expect(ctx.canvasElement.querySelector('button[aria-label="Save"]'), 'a resolved anchor offers no resolve control').toBeNull();
    // The gesture the frame states is stated as text.
    await expect(inspectorOf(ctx).textContent ?? '', 'the inspector states why it is read-only').toContain('Read-only');
  },

  /** Resolved: a settled thread renders differently from an open one, and is never dropped. */
  Resolved: async (ctx) => {
    await expect(stateOf(ctx), 'the resolved state is on the root').toContain('resolved');
    const resolved = markerIn(ctx, 'resolved');
    await expect(resolved, 'the resolved anchor still has its marker').not.toBeNull();
    await expect(resolved!.querySelector('svg'), 'and its glyph is swapped, not just dimmed').not.toBeNull();
    const open = markersOf(ctx).filter((m) => !(m.getAttribute('data-state') ?? '').includes('resolved'));
    await expect(open.length, 'the open anchors keep their own frame').toBe(3);
    await expect(open[0]!.querySelector('svg'), 'an open anchor carries no resolved glyph').toBeNull();
    // The resolved thread still renders its replies: settling is not deleting.
    await expect(inspectorOf(ctx).querySelectorAll('[data-part="comment"]').length, 'its thread is still readable').toBe(1);
  },

  /** Unread: a leading dot AND the state on the frame -- never a tint alone -- and opening clears it. */
  Unread: async (ctx) => {
    await expect(stateOf(ctx), 'the unread state is on the root').toContain('unread');
    const unread = markersOf(ctx).filter((m) => (m.getAttribute('data-state') ?? '').includes('unread'));
    await expect(unread.length, 'each unread anchor says so on its own marker').toBe(2);
    for (const marker of unread) {
      // The unread mark is named by data-unread, not any span.
      await expect(marker.querySelector('[data-unread="true"]'), 'an unread marker carries a shape, not only a hue').not.toBeNull();
      await expect(marker.textContent?.trim() ?? '', 'and still carries its ordinal').toMatch(/^\d+$/);
    }
    await userEvent.click(unread[0]!);
    await waitFor(async () => {
      await expect(
        (unread[0]!.getAttribute('data-state') ?? '').includes('unread'),
        'opening the anchor clears its unread mark',
      ).toBe(false);
    });
    await expect(stateOf(ctx), 'and the frame still marks the one that is left').toContain('unread');
  },

  /** Stale: an anchor whose quote has moved renders at its last rectangle and is never silently dropped. */
  Stale: async (ctx) => {
    await expect(stateOf(ctx), 'the stale state is on the root').toContain('stale');
    await expect(markersOf(ctx).length, 'no annotation is dropped for being stale').toBe(4);
    const stale = markerIn(ctx, 'stale');
    await expect(stale, 'the stale anchor keeps a marker').not.toBeNull();
    await expect(stale!.querySelector('svg'), 'and carries the anchor-moved glyph').not.toBeNull();
    await expect(stale!.getAttribute('data-rect'), 'at its last known rectangle').toBeTruthy();
    const fresh = markersOf(ctx).filter((m) => !(m.getAttribute('data-state') ?? '').includes('stale'));
    await expect(fresh.length, 'the anchors that still resolve are untouched').toBe(3);
  },

  /** Geometry: the marker's box is the declared anchor size, and the page's own padding is a spacing token. */
  Geometry: async (ctx) => {
    const marker = markersOf(ctx)[0]!;
    anchored(marker.getBoundingClientRect().width, 'component.annotation.anchor.size', 0.5, { ...ctx, label: 'the marker box width' });
    anchored(marker.getBoundingClientRect().height, 'component.annotation.anchor.size', 0.5, { ...ctx, label: 'the marker box height' });

    // Page inset is its declared rail (--size-12); text starts after it.
    const page = pageOf(ctx);
    const text = page.querySelector('span') as HTMLElement;
    const rail = anchorPx(ctx, 'size.12');
    anchored(text.getBoundingClientRect().left - page.getBoundingClientRect().left, 'size.12', 1, { ...ctx, label: 'the page rail' });

    // The marker sits inside its page; off-page anchors are off-canvas.
    const pb = page.getBoundingClientRect();
    const mb = marker.getBoundingClientRect();
    anchored(mb.left - pb.left, pb.width / 2, pb.width / 2, { ...ctx, label: 'the marker starts inside its page' });
    anchored(pb.right - mb.right, pb.width / 2, pb.width / 2, { ...ctx, label: 'and ends inside it' });

    // Every control in the toolbar clears the same floor the marker does.
    const create = button(ctx, 'Add annotation')!;
    anchored(create.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the create control clears the floor' });

    // Containment passed while marks struck glyphs; these two assertions catch that.
    let struck = 0;
    for (const p of Array.from(ctx.canvasElement.querySelectorAll('[data-page]')) as HTMLElement[]) {
      const glyphs = glyphRects(p);
      await expect(glyphs.length, 'the page renders a glyph box for every character of its text').toBe((p.querySelector('span')?.textContent ?? '').replace(/\s/g, '').length);
      const pageBox = p.getBoundingClientRect();
      for (const m of Array.from(p.querySelectorAll('[data-part="marker"]')) as HTMLElement[]) {
        const box = paintedBox(m);
        await expect(box, `the ${m.dataset.markerId} mark paints something`).not.toBeNull();
        for (const g of glyphs) {
          if (g.right <= box!.left || g.left >= box!.right || g.bottom <= box!.top || g.top >= box!.bottom) continue;
          struck += 1;
        }
        // The painted mark sits inside the page rail, before the text column.
        anchored(box!.right - pageBox.left, rail / 2, rail / 2, { ...ctx, label: 'the mark is drawn in the page rail, never on the document' });
        anchored(box!.left - pageBox.left, rail / 2, rail / 2, { ...ctx, label: 'and starts after the page edge' });
        // Every mark carries identity: ordinal as text and accessible name.
        const ordinal = m.textContent?.trim() ?? '';
        await expect(ordinal, 'the mark carries its ordinal').toMatch(/^\d+$/);
        await expect((m.getAttribute('aria-label') ?? '').startsWith(`${ordinal}.`), 'and the ordinal is its accessible name').toBe(true);
      }
    }
    await expect(struck, 'characters struck by a mark, across every page').toBe(0);
  },
};
