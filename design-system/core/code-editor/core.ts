/**
 * §87 -- the reusable code surface. CodeMirror owns the document, selection, undo stack and every
 * editing transaction; this core owns the mirror of that document, the language selection and the
 * accessible naming. `code-editor/CodeEditor.tsx` is the binding and `code-editor/theme.ts` maps tokens.
 */
import { CONTRACT_VERSION, step, type Core, type PartAttrs } from '../_kit/core';

/** The languages the surface tokenizes. A CLOSED union: the set the library bundles a grammar for. */
export const CODE_LANGUAGES = ['sql', 'python', 'java', 'javascript', 'typescript', 'json', 'xml', 'markdown', 'plaintext'] as const;
export type CodeLanguage = (typeof CODE_LANGUAGES)[number];

/**
 * Map an arbitrary language string to a supported code language.
 *
 * @param value - The requested language string.
 * @returns The matching language, or `plaintext` when unrecognized.
 */
export const toCodeLanguage = (value: string): CodeLanguage =>
  (CODE_LANGUAGES as readonly string[]).includes(value) ? (value as CodeLanguage) : 'plaintext';

/** The caret: `line` and `column` are 1-based, `selectionLength` is the length of the selected text (0 with none). */
export interface CursorPosition { line: number; column: number; selectionLength: number }

/** The handle `onReady` hands the page: text in, text out, focus and caret -- never the raw EditorView. */
export interface CodeEditorHandle {
  getText(): string;
  setText(next: string): void;
  focus(): void;
  position(): CursorPosition;
}

export interface CEProps {
  id: string;
  language: CodeLanguage;
  value?: string;
  readOnly?: boolean;
  ariaLabel: string;
  height?: string;
  lineNumbers?: boolean;
  wrap?: boolean;
  placeholder?: string;
  autoFocus?: boolean;
  indentWithTab?: boolean;
}

/** The mirror of the document. The editor is the source; this is what the core knows of it. */
export interface CEState { text: string }

export type CEAction = { type: 'mirror'; text: string };

export const core: Core<CEProps, CEState, CEAction> = {
  id: 'code-editor', contractVersion: CONTRACT_VERSION,
  // No built-in strings: label comes from ariaLabel, placeholder from placeholder.
  messages: {},
  init: (p) => ({ text: p.value ?? '' }),
  reduce: (s, a) => (a.type === 'mirror' ? step({ ...s, text: a.text }) : step(s)),
  // Repurpose `read-only` onto the editor part so consumers can restyle it.
  states: (_s, p) => (p.readOnly ? ['read-only'] : []),
  // CodeMirror owns text keys, the page owns Tab, Mod-Enter belongs to the composer.
  keyboard: {},
  attrs: (_s, p, env): PartAttrs => ({
    // State the name once via the label part; the surface references it.
    label: { id: `${env.baseId}-label` },
    // Read-only rides the editor root so its repaint never covers selection or text.
    editor: { 'data-state': p.readOnly ? 'read-only' : undefined },
    surface: {
      role: 'textbox',
      'aria-multiline': 'true',
      'aria-labelledby': `${env.baseId}-label`,
      // Explicit tab stop: CodeMirror's scroller is overflow:auto, unfocusable (axe).
      tabindex: '0',
      'aria-readonly': p.readOnly ? 'true' : 'false',
      // Phone keyboard must not rewrite keywords; forwarded via editor content attrs.
      autocapitalize: 'off',
      autocorrect: 'off',
      spellcheck: 'false',
    },
    root: { id: p.id },
  }),
  persistKeys: () => [],
};
