/**
 * Reusable CodeMirror-backed code surface: CodeMirror owns editing, the wrapper owns focus,
 * draft mirroring and language selection; the surface is uncontrolled after mount.
 */
import { forwardRef, useEffect, useRef, type ComponentPropsWithRef } from 'react';
import { Compartment, EditorState, type Extension } from '@codemirror/state';
import {
  EditorView, drawSelection, highlightActiveLine, highlightActiveLineGutter, keymap,
  lineNumbers as cmLineNumbers, placeholder as cmPlaceholder,
} from '@codemirror/view';
import { bracketMatching, indentOnInput } from '@codemirror/language';
import { defaultKeymap, history, historyKeymap, indentLess, indentMore } from '@codemirror/commands';
import { highlightSelectionMatches, searchKeymap } from '@codemirror/search';
import { java } from '@codemirror/lang-java';
import { javascript } from '@codemirror/lang-javascript';
import { json } from '@codemirror/lang-json';
import { markdown } from '@codemirror/lang-markdown';
import { python } from '@codemirror/lang-python';
import { sql } from '@codemirror/lang-sql';
import { xml } from '@codemirror/lang-xml';
import { core, toCodeLanguage, type CEAction, type CEProps, type CEState, type CodeEditorHandle, type CodeLanguage, type CursorPosition } from '../core/code-editor/core';
import { useCore } from '../core/_kit/use-core';
import { toReactAttrs as dom } from '../core/_kit/attrs';
import { codeEditorTheme } from './theme';

export type { CodeEditorHandle, CodeLanguage, CursorPosition };

export interface CodeEditorProps extends Omit<ComponentPropsWithRef<'div'>, 'onChange'> {
  /** The wrapper's own id, so two surfaces on one page are told apart by their own element. */
  id: string;
  language: CodeLanguage;
  /** Read ONCE, at mount. The surface is uncontrolled afterwards. */
  value?: string;
  readOnly?: boolean;
  /** The surface's own name. CodeMirror has no label source, so the page supplies the one word it is called. */
  ariaLabel: string;
  height?: string;
  lineNumbers?: boolean;
  wrap?: boolean;
  placeholder?: string;
  autoFocus?: boolean;
  /** OFF by default: Tab must keep moving focus, or the editor becomes a keyboard trap. */
  indentWithTab?: boolean;
  onChange?: (text: string) => void;
  onCursor?: (position: CursorPosition) => void;
  onReady?: (handle: CodeEditorHandle) => void;
}

/** The grammar behind each language. `plaintext` is the empty extension: text, no tokenizer. */
const GRAMMAR: Record<CodeLanguage, () => Extension> = {
  sql: () => sql(),
  python: () => python(),
  java: () => java(),
  javascript: () => javascript(),
  typescript: () => javascript({ typescript: true }),
  json: () => json(),
  xml: () => xml(),
  markdown: () => markdown(),
  plaintext: () => [],
};

/**
 * Build a real placeholder element carrying its declared data-part.
 *
 * @param text - Placeholder text to render.
 * @returns The placeholder element.
 */
function placeholderNode(text: string): HTMLElement {
  const node = document.createElement('div');
  node.setAttribute('data-part', 'placeholder');
  node.textContent = text;
  return node;
}

/**
 * Read the caret as a 1-based line and column with selection length.
 *
 * @param state - Current editor state.
 * @returns The cursor position.
 */
function readPosition(state: EditorState): CursorPosition {
  const range = state.selection.main;
  const line = state.doc.lineAt(range.head);
  return { line: line.number, column: range.head - line.from + 1, selectionLength: range.to - range.from };
}

/**
 * Keep only attributes CodeMirror accepts as strings, dropping undefined values.
 *
 * @param attrs - Raw attribute map.
 * @returns String-valued attributes.
 */
const contentAttrs = (attrs: Record<string, unknown>): Record<string, string> =>
  Object.fromEntries(
    Object.entries(attrs).filter(([, value]) => value !== undefined).map(([key, value]) => [key, String(value)]),
  );

const WRAP =
  'relative w-full min-w-0 max-w-full overflow-hidden rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised ' +
  'text-text-body focus-within:outline-none focus-within:ring-[length:var(--focus-ring-width)] focus-within:ring-focus-ring ' +
  'motion-safe:active:animate-[ds-save-pop_var(--duration-slow)_var(--easing-standard)] ' +
  'motion-safe:transition-shadow motion-safe:duration-base motion-safe:ease-standard';

const HOST = 'h-full w-full';

export const CodeEditor = forwardRef<HTMLDivElement, CodeEditorProps>(function CodeEditor(
  {
    id,
    language,
    value,
    readOnly = false,
    ariaLabel,
    height = 'var(--component-code-editor-height)',
    lineNumbers = true,
    wrap = false,
    placeholder,
    autoFocus = false,
    indentWithTab = false,
    onChange,
    onCursor,
    onReady,
    className,
    style,
    ...rest
  },
  ref,
) {
  const props: CEProps = { id, language, value, readOnly, ariaLabel, height, lineNumbers, wrap, placeholder, autoFocus, indentWithTab };
  const binding = useCore<CEProps, CEState, CEAction>(core, props, () => {});
  const { attrs, env } = binding;

  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const onCursorRef = useRef(onCursor);
  const onReadyRef = useRef(onReady);
  const dispatchRef = useRef(binding.dispatch);
  onChangeRef.current = onChange;
  onCursorRef.current = onCursor;
  onReadyRef.current = onReady;
  dispatchRef.current = binding.dispatch;

  // One compartment per changeable prop: prop changes reconfigure, never remount.
  const languageSlot = useRef(new Compartment()).current;
  const surfaceSlot = useRef(new Compartment()).current;
  const optionsSlot = useRef(new Compartment()).current;
  const wrapSlot = useRef(new Compartment()).current;
  const lineNumbersSlot = useRef(new Compartment()).current;

  // Tab is CodeMirror's only when asked; Escape arms fall-through to the page.
  const tabArmed = useRef(false);

  const options = (): Extension => [
    // Editor facet follows readOnly like other options, not fixed at mount.
    EditorView.editorAttributes.of({ 'data-part': 'editor', ...contentAttrs(attrs.editor) }),
    // readOnly, not editable:false: text stays selectable and copyable in every frame.
    EditorState.readOnly.of(readOnly),
    ...(indentWithTab
      ? [
          keymap.of([
            { key: 'Escape', run: () => { tabArmed.current = true; return false; } },
            { key: 'Tab', run: (view) => { if (tabArmed.current) { tabArmed.current = false; return false; } return indentMore(view); } },
            { key: 'Shift-Tab', run: indentLess },
          ]),
          EditorView.domEventHandlers({ blur: () => { tabArmed.current = false; return false; } }),
        ]
      : []),
    placeholder ? cmPlaceholder(placeholderNode(placeholder)) : [],
  ];

  useEffect(() => {
    const host = hostRef.current!;
    const view = new EditorView({
      parent: host,
      state: EditorState.create({
        doc: value ?? '',
        extensions: [
          // Frame parts use CM's two facets; injected classes get no part.
          surfaceSlot.of(EditorView.contentAttributes.of({ 'data-part': 'surface', ...contentAttrs(attrs.surface) })),
          history(),
          drawSelection(),
          highlightActiveLine(),
          highlightActiveLineGutter(),
          bracketMatching(),
          indentOnInput(),
          highlightSelectionMatches(),
          keymap.of([...defaultKeymap, ...historyKeymap, ...searchKeymap]),
          lineNumbersSlot.of(lineNumbers ? cmLineNumbers() : []),
          languageSlot.of(GRAMMAR[toCodeLanguage(language)]()),
          wrapSlot.of(wrap ? EditorView.lineWrapping : []),
          optionsSlot.of(options()),
          codeEditorTheme,
          EditorView.updateListener.of((update) => {
            // Seam: selection-only moves never mirror or notify the page.
            if (update.docChanged) {
              const text = update.state.doc.toString();
              dispatchRef.current({ type: 'mirror', text });
              onChangeRef.current?.(text);
            }
            if (update.selectionSet || update.docChanged) onCursorRef.current?.(readPosition(update.state));
          }),
        ],
      }),
    });
    viewRef.current = view;
    if (autoFocus) view.focus();
    // The handle is the page's whole surface API; no consumer reads the EditorView.
    onReadyRef.current?.({
      getText: () => viewRef.current?.state.doc.toString() ?? '',
      // A replace enters as a transaction, so the undo stack stays coherent with it.
      setText: (next) => {
        const v = viewRef.current;
        if (v) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: next } });
      },
      focus: () => viewRef.current?.focus(),
      position: () => (viewRef.current ? readPosition(viewRef.current.state) : { line: 1, column: 1, selectionLength: 0 }),
    });
    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // Mount-only: the surface is uncontrolled, so re-creating drops the document.
  }, []);

  useEffect(() => {
    viewRef.current?.dispatch({ effects: languageSlot.reconfigure(GRAMMAR[toCodeLanguage(language)]()) });
  }, [language, languageSlot]);

  useEffect(() => {
    viewRef.current?.dispatch({ effects: wrapSlot.reconfigure(wrap ? EditorView.lineWrapping : []) });
  }, [wrap, wrapSlot]);

  useEffect(() => {
    viewRef.current?.dispatch({ effects: lineNumbersSlot.reconfigure(lineNumbers ? cmLineNumbers() : []) });
  }, [lineNumbers, lineNumbersSlot]);

  useEffect(() => {
    viewRef.current?.dispatch({ effects: optionsSlot.reconfigure(options()) });
    // `options()` reads exactly these four props; the list is those four.
  }, [readOnly, indentWithTab, placeholder, optionsSlot]);

  useEffect(() => {
    // aria-readonly is the one surface attribute a prop moves; name is on label.
    viewRef.current?.dispatch({ effects: surfaceSlot.reconfigure(EditorView.contentAttributes.of({ 'data-part': 'surface', ...contentAttrs(attrs.surface) })) });
  }, [readOnly, surfaceSlot]);

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="code-editor"
      data-part="root"
      className={[WRAP, className].filter(Boolean).join(' ')}
      style={{ ...style, height }}
      {...dom(attrs.root)}
    >
      {/* The name is stated once through this part; the surface references it. */}
      <span {...dom(attrs.label)} data-part="label" className="sr-only text-ellipsis" aria-label={ariaLabel}>
        {ariaLabel}
      </span>
      <div ref={hostRef} className={HOST} />
    </div>
  );
});
