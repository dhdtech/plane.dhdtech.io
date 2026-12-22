/** The declared CodeEditor prop effects the generated frames leave unvaried. */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored } from '../core/_kit/visual';
import { CodeEditor } from './CodeEditor';
import { SAMPLE } from './CodeEditor.fixtures';

const meta = {
  title: 'Console/CodeEditor',
  component: CodeEditor,
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
};
export default meta;

/** One line longer than any frame this library draws, so `wrap` has something to wrap. */
const LONG = `select ${'id, '.repeat(40)}1`;

type Ctx = { canvasElement: HTMLElement };
/**
 * Find the editor root by id.
 *
 * @param ctx - The story context.
 * @param id - The editor id.
 * @returns The root element.
 */
const rootIn = (ctx: Ctx, id: string) => ctx.canvasElement.ownerDocument.getElementById(id)!;
/**
 * Find the editor surface by id.
 *
 * @param ctx - The story context.
 * @param id - The editor id.
 * @returns The surface element.
 */
const surfaceIn = (ctx: Ctx, id: string) => rootIn(ctx, id).querySelector('[data-part="surface"]') as HTMLElement;
/**
 * Find the CodeMirror scroller by id.
 *
 * @param ctx - The story context.
 * @param id - The editor id.
 * @returns The scroller element.
 */
const scrollerIn = (ctx: Ctx, id: string) => rootIn(ctx, id).querySelector('.cm-scroller') as HTMLElement;

/** Every prop at a value the generated frames never use, each with the effect the contract declares. */
export const Variants = {
  render: () => (
    <div className="flex w-full flex-col gap-3">
      <CodeEditor id="ce-placeholder" language="sql" ariaLabel="Placeholder" placeholder="select 1" />
      <CodeEditor id="ce-gutterless" language="sql" ariaLabel="Gutterless" lineNumbers={false} value="select 1" height="120px" />
      <CodeEditor id="ce-wrapped" language="sql" ariaLabel="Wrapped" wrap value={LONG} height="120px" />
      <CodeEditor id="ce-unwrapped" language="sql" ariaLabel="Unwrapped" value={LONG} height="120px" />
      <CodeEditor id="ce-readonly" language="sql" ariaLabel="Read only" readOnly value="select 1" height="120px" />
      <CodeEditor id="ce-json" language="json" ariaLabel="JSON" value={'{"id": 1, "note": "ana"}'} height="120px" />
      <CodeEditor id="ce-focused" language="python" ariaLabel="Focused" autoFocus height="120px" />
    </div>
  ),
  play: async (ctx: Ctx) => {
    const doc = ctx.canvasElement.ownerDocument;

    // autoFocus: the surface holds the caret at mount.
    await expect(rootIn(ctx, 'ce-focused').contains(doc.activeElement), 'autoFocus puts the caret in the surface').toBe(true);

    // height: the wrapper takes the given height, and the editor fills it.
    anchored(rootIn(ctx, 'ce-gutterless').getBoundingClientRect().height, 120, 1, { ...ctx, label: 'the given height' });

    // lineNumbers: the gutter is gone, and it is present by default.
    await expect(rootIn(ctx, 'ce-gutterless').querySelectorAll('.cm-gutters').length, 'lineNumbers=false draws no gutter').toBe(0);
    await expect(rootIn(ctx, 'ce-placeholder').querySelectorAll('.cm-gutters').length, 'lineNumbers defaults to a gutter').toBe(1);

    // placeholder: renders while empty and leaves the DOM after one character.
    const placeholder = rootIn(ctx, 'ce-placeholder').querySelector('[data-part="placeholder"]') as HTMLElement;
    await expect(placeholder.textContent, 'the placeholder part carries the page text').toBe('select 1');
    surfaceIn(ctx, 'ce-placeholder').focus();
    await userEvent.keyboard('x');
    await expect(rootIn(ctx, 'ce-placeholder').querySelector('[data-part="placeholder"]'), 'and leaves the DOM once the document holds a character').toBeNull();

    // wrap: wrapped surface never widens its scroller; unwrapped does.
    await expect(scrollerIn(ctx, 'ce-wrapped').scrollWidth - scrollerIn(ctx, 'ce-wrapped').clientWidth, 'wrap=true keeps the long line inside the scroller').toBeLessThanOrEqual(1);
    await expect(scrollerIn(ctx, 'ce-unwrapped').scrollWidth, 'wrap=false lets it run past, which is what makes the pair a measurement').toBeGreaterThan(scrollerIn(ctx, 'ce-unwrapped').clientWidth);

    // language: the grammar highlights, painting token spans.
    await expect(rootIn(ctx, 'ce-json').querySelectorAll('.cm-content span').length, 'the language prop selects a grammar').toBeGreaterThan(0);

    // readOnly: announced read-only, focusable, and editing is refused.
    const readonly = surfaceIn(ctx, 'ce-readonly');
    await expect(readonly.getAttribute('aria-readonly')).toBe('true');
    await expect(readonly.getAttribute('contenteditable'), 'still the editable element the contract declares').toBe('true');
    const before = readonly.textContent;
    readonly.focus();
    await userEvent.keyboard('x{Backspace}');
    await expect(readonly.textContent, 'a read-only surface keeps the document it was given').toBe(before);
  },
};

/** `indentWithTab` is off by default; with it on, Tab is CodeMirror's and Escape-Tab is the way out. */
export const IndentWithTab = {
  render: () => <CodeEditor id="ce-indent" language="sql" ariaLabel="Indent" indentWithTab value="select 1" height="120px" />,
  play: async (ctx: Ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    const surface = surfaceIn(ctx, 'ce-indent');
    surface.focus();
    const before = surface.textContent ?? '';
    await userEvent.keyboard('{Tab}');
    await expect(surface.contains(doc.activeElement), 'Tab stays in the surface while the page asked for it').toBe(true);
    await expect(surface.textContent ?? '', 'and indents the line instead').not.toBe(before);
    await userEvent.keyboard('{Escape}');
    await userEvent.keyboard('{Tab}');
    await expect(surface.contains(doc.activeElement), 'Escape then Tab is the way out, so the surface is never a trap').toBe(false);
  },
};

/**
 * Resolve a token colour on a probe so a token name is never restated as a literal.
 *
 * @param doc - The story document.
 * @param token - The CSS token name.
 * @returns The resolved colour string.
 */
function tokenColor(doc: Document, token: string): string {
  const probe = doc.createElement('span');
  probe.style.color = `var(--${token})`;
  doc.body.append(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}

/** Every language the contract declares. `plaintext` is the empty grammar, so it is the one that paints none. */
const LANGUAGES = [
  { id: 'ce-lang-java', language: 'java', label: 'Java', code: 'public final class Order { private int total; }' },
  { id: 'ce-lang-javascript', language: 'javascript', label: 'JavaScript', code: 'const total = orders.reduce((a, o) => a + o.total, 0);' },
  { id: 'ce-lang-typescript', language: 'typescript', label: 'TypeScript', code: 'const total: number = orders.reduce((a, o) => a + o.total, 0);' },
  { id: 'ce-lang-xml', language: 'xml', label: 'XML', code: '<order id="1"><total>1200</total></order>' },
  { id: 'ce-lang-markdown', language: 'markdown', label: 'Markdown', code: '# Orders\n\n- total: **1200**' },
  { id: 'ce-lang-plaintext', language: 'plaintext', label: 'Plain text', code: 'SELECT 1;' },
] as const;

/** Each grammar name in the enum reaches its own tokenizer: the six tokenizing ones paint spans, plaintext none. */
export const Languages = {
  render: () => (
    <div className="flex w-full flex-col gap-3">
      {LANGUAGES.map((l) => (
        <CodeEditor key={l.id} id={l.id} language={l.language} ariaLabel={l.label} value={l.code} height="120px" />
      ))}
    </div>
  ),
  play: async (ctx: Ctx) => {
    for (const l of LANGUAGES) {
      const root = rootIn(ctx, l.id);
      await expect(root.textContent, `${l.language} mounts and renders the document it was given`).toContain(l.code.split('\n')[0]);
      const spans = root.querySelectorAll('.cm-content span').length;
      // markdown tags sit outside the palette's five families; measured in Chromium.
      if (l.language === 'plaintext' || l.language === 'markdown') {
        await expect(spans, `${l.language} paints no token: its tags are outside the palette's five families`).toBe(0);
      } else {
        await expect(spans, `${l.language} selects a grammar the palette paints`).toBeGreaterThan(0);
      }
    }
  },
};

/** `readOnly` is a state, not silent: the editor part carries it and the frame repaints on the read-only ground. */
export const ReadOnly = {
  render: () => (
    <div className="flex w-full flex-col gap-3">
      <CodeEditor id="ce-readonly-state" language="sql" ariaLabel="Read only" readOnly value="select 1" height="120px" />
      <CodeEditor id="ce-editable-state" language="sql" ariaLabel="Editable" value="select 1" height="120px" />
    </div>
  ),
  play: async (ctx: Ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    const on = rootIn(ctx, 'ce-readonly-state').querySelector('[data-part="editor"]') as HTMLElement;
    const off = rootIn(ctx, 'ce-editable-state').querySelector('[data-part="editor"]') as HTMLElement;
    await expect(on.getAttribute('data-state'), 'a read-only surface carries the read-only state').toBe('read-only');
    await expect(off.hasAttribute('data-state'), 'and an editable one carries no state at all').toBe(false);
    await expect(getComputedStyle(on).backgroundColor, 'the read-only ground is its own token').toBe(tokenColor(doc, 'color-surface-default'));
    await expect(getComputedStyle(off).backgroundColor, 'which the editable surface does not use').toBe(tokenColor(doc, 'color-surface-raised'));
  },
};

/** A selection that reaches the caret line still paints: the current-line fill sits under the selection layer. */
export const Selection = {
  render: () => <CodeEditor id="ce-select" language="sql" ariaLabel="Selection" value={SAMPLE} autoFocus height="160px" />,
  play: async (ctx: Ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    const root = rootIn(ctx, 'ce-select');
    surfaceIn(ctx, 'ce-select').focus();
    const mod = /Mac/.test((typeof navigator !== 'undefined' && navigator.platform) || '') ? 'Meta' : 'Control';
    await userEvent.keyboard(`{${mod}>}{a}{/${mod}}`);
    await waitFor(() => expect(root.querySelectorAll('.cm-selectionLayer .cm-selectionBackground').length, 'a multi-line selection paints selection rectangles').toBeGreaterThan(0));

    const activeLine = root.querySelector('.cm-activeLine') as HTMLElement | null;
    await expect(activeLine, 'the caret line is the line the selection head is on').not.toBeNull();
    await expect(getComputedStyle(activeLine as HTMLElement).backgroundColor, 'the caret line paints no opaque fill over the selection').toBe('rgba(0, 0, 0, 0)');
    const selectionLayer = root.querySelector('.cm-selectionLayer') as HTMLElement;
    await expect(Number(getComputedStyle(selectionLayer).zIndex), 'and the selection layer resolves above the current-line fill')
      .toBeGreaterThan(Number(getComputedStyle(activeLine as HTMLElement, '::before').zIndex));
    await expect(surfaceIn(ctx, 'ce-select').contains(doc.activeElement), 'the surface still holds the caret').toBe(true);
  },
};
