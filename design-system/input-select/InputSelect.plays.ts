/** Play functions for the InputSelect component stories. */
// Geometry is a band around a declared reference, never a one-sided compare.
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchorPx, anchored, revealed, motionSettled } from '../core/_kit/visual';
import { changed, MULTIPLE_START, OPTIONS } from './InputSelect.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Return the component root element.
 *
 * @param c - Story play context.
 * @returns The root element.
 */
const root = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement;
/**
 * Return the story document for portaled panel queries.
 *
 * @param c - Story play context.
 * @returns The owner document.
 */
const docOf = (c: Ctx) => c.canvasElement.ownerDocument;
/**
 * Return a part element by name.
 *
 * @param c - Story play context.
 * @param name - The data-part name.
 * @returns The matching element.
 */
const part = (c: Ctx, name: string) => docOf(c).querySelector(`[data-part="${name}"]`) as HTMLElement;
/**
 * Collect all option item elements.
 *
 * @param c - Story play context.
 * @returns The item elements.
 */
const items = (c: Ctx) => [...docOf(c).querySelectorAll('[data-part="panel"] [data-part="item"]')] as HTMLElement[];
/**
 * Return the root data-state value.
 *
 * @param c - Story play context.
 * @returns The state string or empty string.
 */
const stateOf = (c: Ctx) => root(c).getAttribute('data-state') ?? '';
/**
 * Return an element's bounding rect.
 *
 * @param el - Element to measure.
 * @returns The bounding rect.
 */
const box = (el: Element) => el.getBoundingClientRect();
/**
 * Return the select's control element.
 *
 * @param c - Story play context.
 * @returns The control element.
 */
const controlOf = <T extends HTMLElement>(c: Ctx) => part(c, 'control') as T;
/**
 * Check whether the panel is hidden.
 *
 * @param c - Story play context.
 * @returns True when the panel is hidden.
 */
const panelHidden = (c: Ctx) => part(c, 'panel').closest('[hidden]') !== null;

/**
 * The phone width, when the runner exposes one; the sweep and a desktop run keep their own.
 *
 * @param width - Viewport width to apply.
 * @returns True when the viewport was applied.
 */
async function toPhone(width = 320): Promise<boolean> {
  if (!(globalThis as { __vitest_browser__?: unknown }).__vitest_browser__) return false;
  for (const spec of ['vitest/browser', '@vitest/browser/context']) {
    try {
      const mod = (await import(/* @vite-ignore */ spec)) as unknown as { page?: { viewport(w: number, h: number): Promise<void> } };
      if (!mod.page?.viewport) continue;
      await mod.page.viewport(width, 568);
      if (window.innerWidth <= 640) return true;
      break;
    } catch { /* the runner carries no viewport API */ }
  }
  try {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 568 });
    window.dispatchEvent(new Event('resize'));
    window.visualViewport?.dispatchEvent(new Event('resize'));
    return true;
  } catch {
    return false;
  }
}

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting select: one combobox button, closed, named by its label, nothing typed anywhere. */
  Default: async (ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    const control = controlOf<HTMLButtonElement>(ctx);
    await expect(root(ctx), 'the root is in the frame').not.toBeNull();
    await motionSettled(ctx);
    await expect(revealed(root(ctx)).revealed, revealed(root(ctx)).why).toBe(true);
    await expect(stateOf(ctx), 'the resting select is closed').toContain('closed');
    await expect(control.tagName, 'select-only is a button, never a text field').toBe('BUTTON');
    await expect(control.getAttribute('role'), 'the control is the combobox').toBe('combobox');
    await expect(control.getAttribute('aria-expanded'), 'the control announces the closed panel').toBe('false');
    await expect(control.getAttribute('aria-autocomplete'), 'nothing is typed in the select-only form').toBe('none');
    await expect(control.textContent, 'an empty select shows the placeholder, not a blank field').toContain('Search…');
    await expect(panelHidden(ctx), 'the closed listbox is out of the tree').toBe(true);
    // Label names the control via its element; helper describes it.
    await expect(part(ctx, 'label').getAttribute('for'), 'the label points at the control').toBe(control.id);
    await expect(control.getAttribute('aria-labelledby'), 'the label element names the control').toBe(part(ctx, 'label').id);
    await expect(control.getAttribute('aria-describedby'), 'the helper describes the control').toBe(part(ctx, 'helper').id);
    await expect(part(ctx, 'empty').hasAttribute('hidden'), 'a zero-match line with matches to show is hidden').toBe(true);
    anchored(box(control).height, 44, 1, { ...ctx, label: 'the control clears the touch floor' });
    await expect(parseFloat(doc.defaultView!.getComputedStyle(control).fontSize), 'phone text is never under 16px').toBeGreaterThanOrEqual(anchorPx(ctx, 'font-size.base'));
    anchored(doc.documentElement.scrollWidth, doc.documentElement.clientWidth, 0, { ...ctx, label: 'the page never scrolls sideways' });
  },

  /** Open: the listbox is in the tree, one item per option, and the active one is addressable. */
  Open: async (ctx) => {
    const control = controlOf(ctx);
    await expect(stateOf(ctx), 'the open state is on the root').toContain('open');
    await expect(control.getAttribute('aria-expanded'), 'the control announces the open panel').toBe('true');
    const panel = part(ctx, 'panel');
    await expect(panelHidden(ctx), 'the open panel is in the tree').toBe(false);
    await expect(panel.getAttribute('role'), 'the panel is the listbox').toBe('listbox');
    await expect(panel.getAttribute('aria-labelledby'), 'the listbox is named by the field label').toBe(part(ctx, 'label').id);
    const rows = items(ctx);
    await expect(rows.length, 'one item per option').toBe(OPTIONS.length);
    await expect(rows[0]!.getAttribute('role'), 'each row is an option').toBe('option');
    await expect(rows[0]!.getAttribute('aria-selected'), 'nothing is selected yet').toBe('false');
    // The active descendant names an item that is really in the list.
    const active = control.getAttribute('aria-activedescendant');
    await expect(active, 'the control addresses the active option').toBeTruthy();
    await expect(docOf(ctx).querySelector(`#${active}`), 'the addressed option exists').not.toBeNull();
    await motionSettled(ctx);
    anchored(box(rows[0]!).height, 44, 1, { ...ctx, label: 'an option row clears the touch floor' });
    anchored(panel.scrollHeight, panel.clientHeight, 1, { ...ctx, label: 'the list never scrolls inside its own box' });
  },

  /** Closed: the `open: false` arg pins the resting frame shut, and nothing about it is addressable. */
  Closed: async (ctx) => {
    const control = controlOf(ctx);
    await expect(stateOf(ctx), 'the closed state is on the root').toContain('closed');
    await expect(stateOf(ctx), 'a closed select is never open').not.toContain('open');
    await expect(panelHidden(ctx), 'the panel stays out of the tree').toBe(true);
    await expect(control.getAttribute('aria-expanded'), 'the control announces the closed panel').toBe('false');
    await expect(control.getAttribute('aria-activedescendant'), 'nothing is addressable while closed').toBeNull();
    await expect(items(ctx).length, 'no option is offered while closed').toBe(0);
  },

  /** Selected: the shown option is the control's text, and choosing one emits the typed value. */
  Selected: async (ctx) => {
    const control = controlOf<HTMLButtonElement>(ctx);
    await expect(stateOf(ctx), 'a selected value carries the selected state').toContain('selected');
    await expect(control.textContent, 'the control shows the chosen option').toContain('Canada');
    // The open list marks the chosen row and only the chosen row.
    await userEvent.click(control);
    await waitFor(async () => expect(stateOf(ctx)).toContain('open'));
    const rows = items(ctx);
    await expect(rows.filter((r) => r.getAttribute('aria-selected') === 'true').length, 'exactly one option is selected').toBe(1);
    await expect(rows[2]!.getAttribute('aria-selected'), 'the chosen option is the one marked').toBe('true');
    // Changing it emits the option, not a formatted string.
    changed.mockClear();
    await userEvent.click(rows[1]!);
    await expect(changed, 'choosing emits the option the consumer works in').toHaveBeenLastCalledWith({ value: 'br', label: 'Brazil' });
    await expect(control.textContent, 'the control follows the new choice').toContain('Brazil');
  },

  /** Disabled: out of reach, and the panel never opens. */
  Disabled: async (ctx) => {
    const control = controlOf<HTMLButtonElement>(ctx);
    await expect(stateOf(ctx), 'the disabled state is on the root').toContain('disabled');
    await expect(control.disabled, 'the control is not focusable').toBe(true);
    await userEvent.click(control, { pointerEventsCheck: 0 });
    await expect(stateOf(ctx), 'a disabled select never opens').toContain('closed');
    await expect(panelHidden(ctx)).toBe(true);
  },

  /** A required field blurred while empty: the red state, its message, and a blocked native validity. */
  Invalid: async (ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    const control = controlOf<HTMLInputElement>(ctx);
    await expect(stateOf(ctx), 'a pristine field is not invalid yet').not.toContain('invalid');
    await expect(control.getAttribute('aria-invalid'), 'a pristine field is not marked invalid').toBeNull();
    await userEvent.click(control);
    // Focus leaves the field: required message belongs to blur, not resting frame.
    await userEvent.tab();
    await waitFor(async () => expect(stateOf(ctx), 'blurring an empty required field is invalid').toContain('invalid'));
    await expect(control.getAttribute('aria-invalid'), 'the control carries the invalid state').toBe('true');
    await expect(part(ctx, 'helper').getAttribute('data-tone'), 'the message is in the error tone').toBe('error');
    await expect(part(ctx, 'helper').textContent, 'the required message is the contract message').toBe('This field is required');
    // Nothing leaves the field; browser validity blocks the form around it.
    await expect(control.checkValidity(), 'the empty required field blocks submission').toBe(false);
    await expect(control.validationMessage, 'the browser carries the reason').not.toBe('');
  },

  /** A failed remote call: the error state, the consumer's message, and no stale options left behind. */
  Error: async (ctx) => {
    await waitFor(async () => expect(stateOf(ctx), 'a failed search carries the error state').toContain('error'));
    await expect(controlOf(ctx).getAttribute('aria-invalid'), 'a failed field is invalid').toBe('true');
    await expect(part(ctx, 'helper').textContent, 'the message is the one the consumer passed').toBe('Could not load the list.');
    await expect(items(ctx).length, 'a failed search renders no options').toBe(0);
  },

  /** A remote call still in flight: the loading state, the indicator, and no options to choose. */
  Loading: async (ctx) => {
    await waitFor(async () => expect(stateOf(ctx), 'a request in flight is the loading state').toContain('loading'));
    await expect(part(ctx, 'panel').getAttribute('aria-busy'), 'the listbox is busy').toBe('true');
    await expect(part(ctx, 'indicator').hasAttribute('hidden'), 'the loading indicator is shown').toBe(false);
    await motionSettled(ctx);
    await expect(revealed(part(ctx, 'indicator')).revealed, 'the indicator is drawn, not collapsed').toBe(true);
    await expect(items(ctx).length, 'nothing is offered before the answer').toBe(0);
  },

  /** Typing: the query goes to the API, the state says so, and a stale reply never clobbers a newer one. */
  Searching: async (ctx) => {
    const control = controlOf<HTMLInputElement>(ctx);
    await expect(control.tagName, 'the searchable form is a real input').toBe('INPUT');
    await expect(control.getAttribute('aria-autocomplete'), 'the searchable form is an autocomplete').toBe('list');
    await expect(control.getAttribute('inputmode'), 'the searchable form raises the search keyboard').toBe('search');
    await userEvent.type(control, 'br');
    await waitFor(async () => expect(stateOf(ctx), 'a query in flight is the searching state').toContain('searching'));
    await expect(part(ctx, 'panel').getAttribute('aria-busy'), 'the listbox is busy').toBe('true');
    // Older slower reply arrives last: the newer result stands.
    await userEvent.clear(control);
    await userEvent.type(control, 'ca');
    await waitFor(async () => expect(items(ctx).map((i) => i.textContent).join(), 'the newer query answers').toContain('Canada'), { timeout: 3000 });
    await new Promise((r) => setTimeout(r, 900));
    const shown = items(ctx).map((i) => i.textContent!.trim());
    await expect(shown, 'the stale reply is discarded, never merged').toEqual(['Canada']);
    await expect(stateOf(ctx), 'the searching state is left once the answer lands').not.toContain('searching');
    changed.mockClear();
    await userEvent.click(items(ctx)[0]!);
    // No option-shaped value pinned, so the emission is the option's own value.
    await expect(changed, 'the option the API returned is the value that leaves').toHaveBeenLastCalledWith('ca');
  },

  /** A query the API answers with nothing: the zero-match line, and no options. */
  Empty: async (ctx) => {
    await waitFor(async () => expect(stateOf(ctx), 'a zero-match answer is the empty state').toContain('empty'));
    await expect(items(ctx).length, 'a zero-match answer renders no options').toBe(0);
    await expect(part(ctx, 'empty').hasAttribute('hidden'), 'the zero-match line is shown').toBe(false);
    await expect(part(ctx, 'empty').textContent, 'the zero-match line is the contract message').toBe('No results found');
  },

  /** Multiple: the chosen rows ride in the control as chips, a pick toggles in place, and the panel stays
   *  open -- the one frame where a reader takes several rows in a single visit. */
  Multiple: async (ctx) => {
    const chips = () => [...ctx.canvasElement.querySelectorAll('[data-part="chip"]')] as HTMLElement[];
    const removes = () => [...ctx.canvasElement.querySelectorAll('[data-part="chip-remove"]')] as HTMLButtonElement[];
    const control = part(ctx, 'control') as HTMLInputElement;
    await expect(stateOf(ctx), 'a multiple picker says so on the root').toContain('multiple');
    await expect(part(ctx, 'field'), 'the chips and the input share one field').not.toBeNull();
    await expect(control.tagName, 'a multiple picker is typed into, never a button').toBe('INPUT');
    // No search prop: the picker narrows the array it was handed, client mode.
    await expect(part(ctx, 'panel').getAttribute('aria-multiselectable'), 'the listbox holds more than one row').toBe('true');
    await expect(chips().length, 'one chip per chosen row').toBe(MULTIPLE_START.length);
    // Rows handed as values, so chip labels prove they resolved.
    await expect(chips().map((c) => c.textContent).join(' '), 'a chip names the row it stands for').toContain('Brazil');
    await expect(removes().length, 'every chip carries its own remove control').toBe(chips().length);
    await expect(removes()[1]!.getAttribute('aria-label'), 'and each names the row it removes').toBe('Remove France');
    const rows = items(ctx);
    await expect(rows.filter((r) => r.getAttribute('aria-selected') === 'true').length, 'each chosen row says so in the list').toBe(3);
    // Pick toggles in place: rows are in option order; index 3 is France.
    changed.mockClear();
    await userEvent.click(rows[3]!);
    await expect(changed, 'taking a row back carries the rows that remain').toHaveBeenLastCalledWith(['br', 'pt']);
    await expect(stateOf(ctx), 'the panel stays open through a pick').toContain('open');
    await expect(chips().length, 'and the chip is gone').toBe(2);
    await userEvent.click(rows[0]!);
    await expect(changed, 'picking a row adds it, keeping the order the reader picked in').toHaveBeenLastCalledWith(['br', 'pt', 'ar']);
    await expect(chips().length, 'and a chip appears').toBe(3);
    // A chip's own control removes its row, by name, without opening the panel.
    await userEvent.click(removes()[0]!);
    await expect(changed, 'the chip removes the row it names').toHaveBeenLastCalledWith(['pt', 'ar']);
    // Backspace on an empty query takes the last chip back.
    await userEvent.click(control);
    await userEvent.keyboard('{Backspace}');
    await expect(changed, 'Backspace takes the last chip back').toHaveBeenLastCalledWith(['pt']);
    // Typing narrows the array in place: no request, no debounce, nothing to wait for.
    await userEvent.type(control, 'ca');
    await expect(items(ctx).map((i) => i.textContent!.trim()), 'a client query narrows the list as it is typed').toEqual(['Canada']);
    await expect(stateOf(ctx), 'and the narrowing is synchronous, never a search in flight').not.toContain('searching');
  },

  /** Geometry: the glyph, the field box, the row and the label are the pairs that must agree. */
  Geometry: async (ctx) => {
    const icon = part(ctx, 'icon');
    const control = controlOf(ctx);
    const label = part(ctx, 'label');
    // The glyph is the icon token, square, drawn inside the field box it belongs to.
    await motionSettled(ctx);
    anchored(box(icon).width, 'icon-size.md', 1, { ...ctx, label: 'the chevron glyph' });
    anchored(box(icon).width, box(icon).height, 1, { ...ctx, label: 'the glyph is square' });
    anchored((box(icon).left + box(icon).right) / 2, box(control).left + box(control).width / 2, (box(control).width - box(icon).width) / 2, { ...ctx, label: 'the glyph fits its slot' });
    // Field box is the field token tall, inset from the control trailing edge.
    anchored(box(control).height, 'component-field-height', 1, { ...ctx, label: 'the field box against the field token' });
    anchored(box(control).right - box(icon).right, 'space.3', 1, { ...ctx, label: 'the glyph inset from the field edge' });
    // The control fills the row it is given, and the label starts on that same edge.
    anchored(box(control).width, box(root(ctx)).width, 1, { ...ctx, label: 'the control against the root width' });
    const labelEdge = box(label).left;
    const controlEdge = box(control).left;
    await expect(Math.abs(labelEdge - controlEdge), 'the label starts on the control edge').toBeLessThanOrEqual(1);
    // The anchored popover is the only form at every width.
    await expect(stateOf(ctx), 'the anchored popover is never a sheet').not.toContain('sheet');
    void toPhone;
  },
};
