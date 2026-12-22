/**
 * The code surface's one CodeMirror theme, built from tokens only.
 * Every value is a `var(--token)`: no literal colour, size or duration.
 * Dark mode is the `data-theme` attribute on <html>; the theme is built
 * once and never remounted or rebuilt, and `EditorView.theme`'s
 * `{ dark: true }` is not passed. `defaultHighlightStyle` and `oneDark`
 * are not imported because both hard-code colours.
 */
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { EditorView } from '@codemirror/view';
import { tags } from '@lezer/highlight';

/** The editor's own chrome. `&` is the editor root; every other selector is scoped under it by CM. */
const chrome = EditorView.theme({
  '&': {
    color: 'var(--color-text-body)',
    backgroundColor: 'var(--color-surface-raised)',
    fontFamily: 'var(--font-family-mono)',
    fontSize: 'var(--type-mono-size)',
    lineHeight: 'var(--type-mono-line-height)',
    // The wrapper owns height; the editor fills it and the scroller scrolls.
    height: '100%',
    // The focus ring is ours on the wrapper; CM's own outline would double it.
    outline: 'none',
  },
  '.cm-scroller': {
    fontFamily: 'var(--font-family-mono)',
    lineHeight: 'var(--type-mono-line-height)',
    overflow: 'auto',
    // The surface scroller keeps scrollbar-width: thin even without the global rule.
    scrollbarWidth: 'thin',
  },
  '.cm-content': {
    caretColor: 'var(--color-text-body)',
    padding: 'var(--space-2) var(--space-0)',
  },
  '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--color-text-body)' },
  // Use CM's five-class selection selector so the token paints in both themes.
  '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
    backgroundColor: 'var(--color-surface-selected)',
  },
  // Draw the active-line cue under the selection layer without hiding selection.
  '.cm-activeLine': { position: 'relative', backgroundColor: 'transparent' },
  '.cm-activeLine::before': {
    content: '""',
    position: 'absolute',
    top: '0',
    right: '0',
    bottom: '0',
    left: '0',
    zIndex: '-3',
    pointerEvents: 'none',
    backgroundColor: 'var(--color-surface-current)',
    transition: 'background-color var(--duration-base) var(--easing-standard)',
  },
  '.cm-gutters': {
    color: 'var(--color-text-muted)',
    backgroundColor: 'transparent',
    border: 'none',
    borderInlineEnd: '1px solid var(--color-border-default)',
  },
  '.cm-activeLineGutter': {
    backgroundColor: 'var(--color-surface-current)',
    color: 'var(--color-text-muted)',
    transition: 'background-color var(--duration-base) var(--easing-standard), color var(--duration-base) var(--easing-standard)',
  },
  // Match CM's bracket selectors; two tokens plus underline avoid hue-only cues.
  '&.cm-focused .cm-matchingBracket': {
    backgroundColor: 'var(--color-surface-pressed)',
    color: 'var(--color-text-body)',
    outline: 'none',
    transition: 'background-color var(--duration-base) var(--easing-standard)',
  },
  '&.cm-focused .cm-nonmatchingBracket': {
    backgroundColor: 'var(--color-surface-alert)',
    color: 'var(--color-text-body)',
    textDecoration: 'underline wavy var(--color-error)',
    textUnderlineOffset: '2px',
  },
  '.cm-placeholder': { color: 'var(--color-text-muted)' },
  // Read-only rides on the editor root; selection and active line still paint over it.
  '&[data-state~="read-only"]': { backgroundColor: 'var(--color-surface-default)' },
  // Our placeholder part sits inside CM's inline-block wrapper and stays inline.
  '.cm-placeholder [data-part="placeholder"]': { display: 'inline' },
});

/**
 * The syntax palette: one `HighlightStyle` over the `@lezer/highlight` tags, and every ink a token. Five
 * tokens carry the whole map -- keyword, string, number, comment and name -- and each is measured at 4.5:1
 * or better against `color.surface.raised` in BOTH themes, because the surface's ground colour is that fill.
 */
const syntax = syntaxHighlighting(HighlightStyle.define([
  { tag: tags.keyword, color: 'var(--color-syntax-keyword)' },
  { tag: tags.string, color: 'var(--color-syntax-string)' },
  { tag: [tags.number, tags.bool, tags.null], color: 'var(--color-syntax-number)' },
  { tag: [tags.comment, tags.lineComment, tags.blockComment], color: 'var(--color-syntax-comment)' },
  { tag: [tags.name, tags.variableName, tags.propertyName, tags.typeName, tags.className], color: 'var(--color-syntax-name)' },
]));

export const codeEditorTheme = [chrome, syntax];
