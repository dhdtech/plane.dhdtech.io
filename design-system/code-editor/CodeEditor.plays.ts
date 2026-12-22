/** CodeEditor play definitions; geometry asserts a band around a declared reference. */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import { SAMPLE, TYPED, handles, reset, typed } from './CodeEditor.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Query one named part inside the canvas.
 *
 * @param c - Play context carrying the canvas element.
 * @param part - Value of the data-part attribute.
 * @returns Matching element or null.
 */
const q = (c: Ctx, part: string) => c.canvasElement.querySelector(`[data-part="${part}"]`) as HTMLElement | null;
/**
 * Return the required root part.
 *
 * @param c - Play context carrying the canvas element.
 * @returns Root element.
 */
const rootOf = (c: Ctx) => q(c, 'root')!;
/**
 * Return the required editor part.
 *
 * @param c - Play context carrying the canvas element.
 * @returns Editor element.
 */
const editorOf = (c: Ctx) => q(c, 'editor')!;
/**
 * The editing surface: the `div[contenteditable=true]` CodeMirror renders, named through its own facet.
 *
 * @param c - Play context carrying the canvas element.
 * @returns Editable surface element.
 */
const surfaceOf = (c: Ctx) => q(c, 'surface') as HTMLElement;
/**
 * The handle of THIS frame's editor -- `onReady` fires at mount, so the last one is this story's.
 *
 * @returns Latest mounted editor handle.
 */
const handleOf = () => handles[handles.length - 1]!;

// CodeMirror resolves Mod from the platform: Meta on macOS, Control elsewhere.
/**
 * Detect whether the platform uses the macOS modifier.
 *
 * @returns True on macOS-like platforms.
 */
const isMac = () => /Mac/.test((typeof navigator !== 'undefined' && navigator.platform) || '');
// Keep braces inside the hold: {Meta>}{Enter}{/Meta} is one chord, not five letters.
/**
 * Build a Storybook keyboard chord for the platform modifier.
 *
 * @param key - Key name to hold.
 * @returns Keyboard shortcut descriptor.
 */
const chord = (key: string) => {
  const mod = isMac() ? 'Meta' : 'Control';
  return `{${mod}>}{${key}}{/${mod}}`;
};

/**
 * The WCAG relative luminance and ratio, so a syntax ink is MEASURED against the ground it sits on.
 *
 * @param value - Computed CSS color string.
 * @returns RGB channel triple.
 */
const channels = (value: string): [number, number, number] => {
  const n = (value.match(/-?\d+(?:\.\d+)?/g) ?? ['0', '0', '0']).map(Number);
  return [n[0] ?? 0, n[1] ?? 0, n[2] ?? 0];
};
/**
 * Compute relative luminance for an RGB color triple.
 *
 * @param rgb - RGB channel triple.
 * @returns Relative luminance value.
 */
const luminance = ([r, g, b]: [number, number, number]) => {
  const f = (c: number) => {
    const x = c / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
/**
 * Compute the contrast ratio between two RGB colors.
 *
 * @param a - First RGB channel triple.
 * @param b - Second RGB channel triple.
 * @returns Contrast ratio.
 */
const contrast = (a: [number, number, number], b: [number, number, number]) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/**
 * Every ink the surface paints, and the ground it paints them on.
 *
 * @param c - Play context carrying the canvas element.
 * @returns Ground and ink color strings.
 */
const surfaceInks = (c: Ctx) => {
  const editor = editorOf(c);
  return {
    ground: getComputedStyle(editor).backgroundColor,
    inks: [...editor.querySelectorAll('.cm-content span')].map((s) => getComputedStyle(s).color),
  };
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: a labelled, focusable, tokenized surface whose chrome is named by two facets only. */
  Default: async (ctx) => {
    reset();
    const root = rootOf(ctx);
    await motionSettled(ctx);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);

    const label = q(ctx, 'label')!;
    await expect(label.textContent, 'the label part carries the surface name').toBe('Statement');
    const surface = surfaceOf(ctx);
    await expect(surface.tagName, 'the editable surface is a div, never a textarea').toBe('DIV');
    await expect(surface.isContentEditable, 'and it is the contenteditable element').toBe(true);
    await expect(surface.getAttribute('role'), 'announced as a textbox').toBe('textbox');
    await expect(surface.getAttribute('aria-multiline'), 'a multiline one').toBe('true');
    await expect(surface.getAttribute('aria-labelledby'), 'named once, by the label part').toBe(label.id);
    await expect(surface.getAttribute('autocapitalize'), 'the phone keyboard never rewrites a keyword').toBe('off');
    await expect(surface.getAttribute('autocorrect')).toBe('off');
    await expect(surface.getAttribute('spellcheck')).toBe('false');
    await expect(surface.getAttribute('aria-readonly'), 'an editable surface is not readonly').toBe('false');
    anchored(label.getBoundingClientRect().width, 1, 1, { ...ctx, label: 'the label part is not painted' });

    const editor = editorOf(ctx);
    await expect(editor.classList.contains('cm-editor'), 'the editor part is CodeMirror own root').toBe(true);
    await expect(getComputedStyle(surface).fontFamily, 'rendered in a monospace face').toContain('mono');
    await expect(getComputedStyle(ctx.canvasElement.querySelector('.cm-scroller')!).scrollbarWidth, 'the scroller styles its own bar').toBe('thin');

    // CodeMirror-injected nodes carry no data-part; only the two facets name parts.
    for (const selector of ['.cm-scroller', '.cm-gutters', '.cm-line', '.cm-cursor', '.cm-selectionBackground']) {
      await expect(ctx.canvasElement.querySelector(`${selector}[data-part]`), `${selector} carries no data-part`).toBeNull();
    }

    // Seam surface -> core: setText enters as a transaction and reaches the page.
    const handle = handleOf();
    await expect(handle.getText(), 'onReady hands the page the document it mounted with').toBe(SAMPLE);
    handle.setText(TYPED);
    await waitFor(() => expect(typed[typed.length - 1], 'setText enters as a transaction the listener reports').toBe(TYPED));
    await expect(handle.getText()).toBe(TYPED);

    // Seam core -> surface: a caret move is selection-only, never a change event.
    const dispatches = typed.length;
    surface.focus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(typed.length, 'a caret move never dispatches a change').toBe(dispatches);

    // CodeMirror own history is in charge of undo.
    await userEvent.keyboard(chord('a'));
    await userEvent.keyboard('{Backspace}');
    await expect(handle.getText()).toBe('');
    await userEvent.keyboard('x');
    await expect(handle.getText()).toBe('x');
    await userEvent.keyboard(chord('z'));
    // Undo restores the history-held document, either '' or TYPED, never just x.
    await waitFor(() => expect(['', TYPED].includes(handle.getText()), `Mod-z restored ${JSON.stringify(handle.getText())}`).toBe(true));

    // Enter is CodeMirror own: a newline with indentation, and no run.
    await userEvent.keyboard('{Enter}');
    await expect(handle.getText().split('\n').length, 'Enter inserts a newline').toBe(2);

    // Tab belongs to the page: with indentWithTab off the editor is no keyboard trap.
    await userEvent.tab();
    await expect(surface.contains(ctx.canvasElement.ownerDocument.activeElement), 'Tab leaves the surface').toBe(false);
  },

  /** Geometry, theming and the touch frames the wrapper must survive. */
  Geometry: async (ctx) => {
    const root = rootOf(ctx);
    const editor = editorOf(ctx);
    await motionSettled(ctx);
    anchored(root.getBoundingClientRect().height, 'component.code.editor.height', 1, { ...ctx, label: 'the wrapper height' });
    // Wrapper carries a 1px border each side; editor takes the content box between.
    anchored(editor.getBoundingClientRect().height, root.getBoundingClientRect().height, 2, { ...ctx, label: 'the editor height against the wrapper' });
    anchored(editor.getBoundingClientRect().width, root.getBoundingClientRect().width, 2, { ...ctx, label: 'the editor width against the wrapper' });
    anchored(surfaceOf(ctx).getBoundingClientRect().width, editor.getBoundingClientRect().width - (editor.querySelector('.cm-gutters')?.getBoundingClientRect().width ?? 0), 2, { ...ctx, label: 'the editable surface has extent' });

    // Every syntax ink clears 4.5:1 on its ground in both themes without remounting.
    const doc = ctx.canvasElement.ownerDocument;
    doc.documentElement.setAttribute('data-theme', 'light');
    await expect(doc.documentElement.getAttribute('data-theme')).toBe('light');
    const light = surfaceInks(ctx);
    await expect(light.inks.length, 'the statement tokenizes: the surface paints at least one token').toBeGreaterThan(1);
    for (const ink of light.inks) {
      await expect(contrast(channels(ink), channels(light.ground)), `light ink ${ink} on ${light.ground}`).toBeGreaterThan(4.49);
    }
    const surface = surfaceOf(ctx);
    doc.documentElement.setAttribute('data-theme', 'dark');
    await expect(doc.documentElement.getAttribute('data-theme')).toBe('dark');
    const dark = surfaceInks(ctx);
    await expect(surfaceOf(ctx), 'flipping the theme remounts nothing').toBe(surface);
    await expect(dark.ground, 'and moves the ground the syntax sits on').not.toBe(light.ground);
    for (const ink of dark.inks) {
      await expect(contrast(channels(ink), channels(dark.ground)), `dark ink ${ink} on ${dark.ground}`).toBeGreaterThan(4.49);
    }
    doc.documentElement.setAttribute('data-theme', 'light');
  },
};
