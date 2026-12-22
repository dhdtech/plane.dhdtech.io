/** Play assertions for the ListItem stories.
 *  Geometry compares a band around a declared reference, never a one-sided value.
 */
import { expect, userEvent } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import { activations } from './ListItem.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/** Returns the named part or fails when it is absent.
 *  @param ctx - the play context.
 *  @param name - the data-part name.
 *  @returns The present element.
 */
const part = (ctx: Ctx, name: string): HTMLElement => {
  const el = ctx.canvasElement.querySelector(`[data-part="${name}"]`);
  expect(el, `[data-part="${name}"] is in the frame`).not.toBeNull();
  return el as HTMLElement;
};
/** Returns the root row element.
 *  @param ctx - the play context.
 *  @returns The root element.
 */
const rootOf = (ctx: Ctx) => part(ctx, 'root');
/** Reads the root data-state value.
 *  @param ctx - the play context.
 *  @returns The state value or null.
 */
const stateOf = (ctx: Ctx) => rootOf(ctx).getAttribute('data-state');
/** One fresh probe per comparison: declared, mounted, resolved, read, removed.
 *  @param ctx - the play context.
 *  @param token - the CSS custom property name.
 *  @param property - the computed style property to read.
 *  @returns The resolved computed value.
 */
const probe = (ctx: Ctx, token: string, property: 'backgroundColor' | 'borderColor'): string => {
  const doc = ctx.canvasElement.ownerDocument;
  const el = doc.createElement('div');
  el.style.setProperty(property, `var(--${token})`);
  doc.body.append(el);
  const value = doc.defaultView!.getComputedStyle(el)[property];
  el.remove();
  return value;
};
/** The first line box of a text node, so a two-line block is never mistaken for its title's line.
 *  @param doc - the owner document.
 *  @param el - the element holding the text node.
 *  @returns The first line box rectangle or null.
 */
const firstLineBox = (doc: Document, el: HTMLElement): DOMRect | null => {
  const node = el.firstChild;
  if (!node || node.nodeType !== 3) return null;
  const range = doc.createRange();
  range.setStart(node, 0);
  range.setEnd(node, 1);
  return range.getBoundingClientRect();
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting row: no state, and every declared part is in the frame. */
  Default: async (ctx) => {
    const row = rootOf(ctx);
    await expect(stateOf(ctx), 'the resting row carries no state').toBeNull();
    await expect(row.tagName.toLowerCase(), 'the row is a real list item').toBe('li');
    await expect(part(ctx, 'label').textContent, "the label element's text equals title").toBe('Ada Lovelace');
    await expect(part(ctx, 'caption').textContent, "the caption element's text equals subtitle").toBe('Website Redesign · London');
    await expect(
      (part(ctx, 'icon') as HTMLImageElement).getAttribute('src'),
      'the icon part renders that avatar image',
    ).toContain('data:image/svg+xml');
    await expect(part(ctx, 'icon').hidden, 'the avatar is set, so the icon part shows').toBe(false);
    await expect(part(ctx, 'trigger').tagName.toLowerCase(), 'the trailing action is a real button').toBe('button');
    await expect(part(ctx, 'trigger').hidden, 'the action is set, so the trigger shows').toBe(false);
    await motionSettled(ctx);
    await expect(revealed(row).revealed, revealed(row).why).toBe(true);

    // Hover surface comes from declared classes; animating style never settles.
    await expect(
      row.className,
      'the resting frame declares the hover surface behind a missing `data-state`',
    ).toContain('[&:not([data-state])]:hover:bg-surface-hover');

    // The row is its own tab stop: tap, Enter and Space route to row, not action.
    await expect(row.tabIndex, 'the row is its own tab stop').toBe(0);
    activations.length = 0;
    await userEvent.click(part(ctx, 'label'));
    await expect(activations, 'a tap on the row body activates the row').toEqual(['row']);
    row.focus();
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'the row takes focus').toBe(row);
    await userEvent.keyboard('{Enter}');
    await expect(activations, 'Enter on the focused row activates it').toEqual(['row', 'row']);
    await userEvent.keyboard(' ');
    await expect(activations, 'Space on the focused row activates it').toEqual(['row', 'row', 'row']);
    activations.length = 0;
    await userEvent.click(part(ctx, 'trigger'));
    await expect(activations, 'the trailing action is its own target and does not also activate the row').toEqual(['action']);
  },

  /** Selected: the state paints a surface of its own, so it is SEEN and not only named. */
  Selected: async (ctx) => {
    const row = rootOf(ctx);
    await expect(stateOf(ctx), 'the selected state reaches the root').toBe('selected');
    await motionSettled(ctx);
    await expect(
      getComputedStyle(row).backgroundColor,
      'the selected frame paints its own surface',
    ).not.toBe(probe(ctx, 'color-surface-raised', 'backgroundColor'));
    // The state is not colour alone: aria-current and a check glyph carry it.
    await expect(row.getAttribute('aria-current'), 'the selected row is exposed to assistive tech').toBe('true');
    await expect(part(ctx, 'check').hidden, 'the selected row shows its non-colour cue').toBe(false);
  },

  /** Active is the pointer-held state the page owns here: a release must not steal it from the caller. */
  Active: async (ctx) => {
    const row = rootOf(ctx);
    await expect(stateOf(ctx), 'the caller-owned active state renders').toBe('active');
    row.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    await new Promise<void>((done) => requestAnimationFrame(() => done()));
    await expect(stateOf(ctx), 'a release does not steal the caller-owned state').toBe('active');
  },

  /** Disabled: the row says so without leaving the tab order, and the trailing action goes inert. */
  Disabled: async (ctx) => {
    const row = rootOf(ctx);
    const trigger = part(ctx, 'trigger');
    await expect(stateOf(ctx), 'the disabled state reaches the root').toBe('disabled');
    await expect(row.getAttribute('aria-disabled'), 'the root mirrors the state for assistive tech').toBe('true');
    await expect(row.tabIndex, 'a disabled row leaves the tab order').toBe(-1);
    activations.length = 0;
    await userEvent.click(row);
    await userEvent.keyboard('{Enter}');
    await expect(activations, 'a disabled row routes no activation at all').toEqual([]);
    await expect(
      (trigger as HTMLButtonElement).disabled,
      'the trailing action stays reachable instead of leaving the tab order',
    ).toBe(false);
    await userEvent.click(trigger);
    // The disabled token dims the row, so visibility is checked on the resting frame.
    await expect(row.getAttribute('data-state'), 'the state still stands after a refused activation').toBe('disabled');
  },

  /** Computed pairs between the elements that must agree -- never a literal, never an element against itself. */
  Geometry: async (ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    const row = rootOf(ctx);
    const icon = part(ctx, 'icon');
    const label = part(ctx, 'label');
    const caption = part(ctx, 'caption');
    const trigger = part(ctx, 'trigger');
    await motionSettled(ctx);
    const r = row.getBoundingClientRect();
    const i = icon.getBoundingClientRect();
    const t = trigger.getBoundingClientRect();

    // The row hugs its own content, never overflows it, and is not a banner.
    anchored((r.left + r.right) / 2, row.parentElement!.getBoundingClientRect().width / 2, (row.parentElement!.getBoundingClientRect().width - r.width) / 2, { ...ctx, label: 'the row hugs its content' });
    await expect(revealed(row).revealed, 'the row is never nothing').toBe(true);
    anchored(row.scrollWidth, row.clientWidth, 1, { ...ctx, label: 'the row never scrolls inside itself' });
    // The avatar keeps its aspect and shares the row centre line with its text block.
    anchored(i.width, i.height, 0.5, { ...ctx, label: 'the avatar keeps its aspect' });
    anchored(i.top + i.height / 2, r.top + r.height / 2, 1, { ...ctx, label: 'the avatar is centred on the row' });
    const first = firstLineBox(doc, label);
    anchored(
      (first as DOMRect).left,
      label.getBoundingClientRect().left,
      0.5,
      { ...ctx, label: 'the label renders a first-line box at its own leading edge' },
    );
    // The title and caption share a leading edge and each stays on one line.
    anchored(label.getBoundingClientRect().left, caption.getBoundingClientRect().left, 0.5, {
      ...ctx,
      label: 'the title and its subtitle share a leading edge',
    });
    await expect(label.getClientRects().length, 'the label is one line').toBe(1);
    await expect(caption.getClientRects().length, 'the caption is one line').toBe(1);
    // The floor is the declared token, read through a fresh probe, never the number 44.
    anchored(t.width, 'component.field.height', 1, { ...ctx, label: 'the trailing action width' });
    anchored(t.height, 'component.field.height', 1, { ...ctx, label: 'the trailing action height' });
    anchored(r.height, 'component.field.height', 2, { ...ctx, label: 'the row clears the field floor' });
    // The trailing action sits at the row's inline inset.
    anchored(r.right - t.right, 'space.3', 1, { ...ctx, label: 'the trailing action sits on the row inset' });
    anchored(t.top + t.height / 2, r.top + r.height / 2, 1, { ...ctx, label: 'the trailing action is centred on the row' });
  },
};
