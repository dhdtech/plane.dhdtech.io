/**
 * Shared contenteditable hook for the editor family.
 *
 * The DOM node is uncontrolled; React owns the model string and syncs the node only on
 * external changes. Formatting, paste conversion and selection restore all run through
 * the shared safe model.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ClipboardEvent as ReactClipboardEvent, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from 'react';
import {
  ALL_FEATURES,
  applyInlineMark,
  applyLinePrefix,
  countCharacters,
  insertAtSelection,
  pasteToMarkdown,
  selectionOffsets,
  setSelectionOffsets,
} from './model';

export interface RichEditorOptions {
  value?: string;
  defaultValue?: string;
  readOnly?: boolean;
  features?: Array<string>;
  onChange?: (value: string) => void;
  onReady?: () => void;
  onCommand?: (command: string) => void;
  onBlocked?: (reason: string) => void;
}

export interface RichEditorApi {
  ref: RefObject<HTMLDivElement | null>;
  text: string;
  setText: (next: string) => void;
  ready: boolean;
  readOnly: boolean;
  features: Array<string>;
  hasFeature: (name: string) => boolean;
  charCount: number;
  handlers: {
    onInput: () => void;
    onPaste: (event: ReactClipboardEvent<HTMLDivElement>) => void;
    onKeyDown: (event: ReactKeyboardEvent<HTMLDivElement>) => void;
    onFocus: () => void;
    onBlur: () => void;
  };
  wrap: (before: string, after: string) => void;
  prefixLines: (prefix: string) => void;
  insert: (snippet: string) => void;
  focus: () => void;
}

/**
 * Manage a plain-text contenteditable surface with safe markdown conversion.
 *
 * @param options - Editor options.
 * @returns The editor API.
 */
export function useRichEditor(options: RichEditorOptions): RichEditorApi {
  const { value, defaultValue = '', readOnly = false, features, onChange, onReady, onCommand, onBlocked } = options;
  const [text, setTextState] = useState(value ?? defaultValue);
  const [ready, setReady] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const textRef = useRef(value ?? defaultValue);
  const readyFired = useRef(false);
  const callbacks = useRef({ onChange, onReady, onCommand, onBlocked });
  callbacks.current = { onChange, onReady, onCommand, onBlocked };
  const featureList = useMemo(() => features ?? ALL_FEATURES, [features]);
  const hasFeature = useCallback((name: string) => featureList.includes(name), [featureList]);

  const writeDom = useCallback((next: string, start?: number, end?: number) => {
    const node = ref.current;
    if (node) {
      node.textContent = next;
      if (start !== undefined) {
        node.focus();
        setSelectionOffsets(node, start, end ?? start);
      }
    }
    textRef.current = next;
    setTextState(next);
  }, []);

  const commit = useCallback(
    (next: string, start?: number, end?: number, notify = true) => {
      writeDom(next, start, end);
      if (notify) callbacks.current.onChange?.(next);
    },
    [writeDom],
  );

  const setText = useCallback(
    (next: string) => {
      commit(next, undefined, undefined, false);
    },
    [commit],
  );

  useEffect(() => {
    const node = ref.current;
    if (node) node.textContent = textRef.current;
    if (!readyFired.current) {
      readyFired.current = true;
      setReady(true);
      callbacks.current.onReady?.();
    }
  }, []);

  useEffect(() => {
    if (value === undefined || value === textRef.current) return;
    const node = ref.current;
    if (node) node.textContent = value;
    textRef.current = value;
    setTextState(value);
  }, [value]);

  const readDom = useCallback((): string => {
    const node = ref.current;
    if (!node) return textRef.current;
    const raw = typeof node.innerText === 'string' ? node.innerText : node.textContent ?? '';
    return raw.replace(/ /g, ' ').replace(/\n$/, '');
  }, []);

  const onInput = useCallback(() => {
    const next = readDom();
    textRef.current = next;
    setTextState(next);
    callbacks.current.onChange?.(next);
  }, [readDom]);

  const insertDom = useCallback(
    (snippet: string) => {
      const node = ref.current;
      if (!node) return;
      const selected = selectionOffsets(node);
      if (typeof window === 'undefined' || !window.getSelection || window.getSelection()?.rangeCount === 0 || !selected) {
        const next = `${readDom()}${snippet}`;
        writeDom(next);
        return;
      }
      const range = window.getSelection()?.getRangeAt(0);
      if (range) {
        range.deleteContents();
        const textNode = document.createTextNode(snippet);
        range.insertNode(textNode);
        range.setStartAfter(textNode);
        range.collapse(true);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
      const next = readDom();
      textRef.current = next;
      setTextState(next);
      callbacks.current.onChange?.(next);
      void node;
    },
    [readDom, writeDom],
  );

  const onPaste = useCallback(
    (event: ReactClipboardEvent<HTMLDivElement>) => {
      if (readOnly) return;
      const data = event.clipboardData;
      if (!data) return;
      const html = data.getData('text/html') ?? '';
      const plain = data.getData('text/plain') ?? '';
      const next = hasFeature('markdownPaste') ? pasteToMarkdown(html, plain) : plain;
      if (!next) {
        event.preventDefault();
        callbacks.current.onBlocked?.('empty');
        return;
      }
      event.preventDefault();
      insertDom(next);
      callbacks.current.onBlocked?.('converted');
    },
    [hasFeature, insertDom, readOnly],
  );

  const wrap = useCallback(
    (before: string, after: string) => {
      if (readOnly) return;
      const node = ref.current;
      if (!node) return;
      const current = readDom();
      const offsets = selectionOffsets(node) ?? { start: current.length, end: current.length };
      const result = applyInlineMark(current, offsets.start, offsets.end, before, after);
      commit(result.text, result.start, result.end);
    },
    [commit, readDom, readOnly],
  );

  const prefixLines = useCallback(
    (prefix: string) => {
      if (readOnly) return;
      const node = ref.current;
      if (!node) return;
      const current = readDom();
      const offsets = selectionOffsets(node) ?? { start: current.length, end: current.length };
      const result = applyLinePrefix(current, offsets.start, offsets.end, prefix);
      commit(result.text, result.start, result.end);
    },
    [commit, readDom, readOnly],
  );

  const insert = useCallback(
    (snippet: string) => {
      if (readOnly) return;
      const node = ref.current;
      if (!node) return;
      const current = readDom();
      const offsets = selectionOffsets(node) ?? { start: current.length, end: current.length };
      const result = insertAtSelection(current, offsets.start, offsets.end, snippet);
      commit(result.text, result.start, result.end);
    },
    [commit, readDom, readOnly],
  );

  const focus = useCallback(() => {
    ref.current?.focus();
  }, []);

  const onKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      const mod = event.metaKey || event.ctrlKey;
      if (mod && !event.altKey) {
        const key = event.key.toLowerCase();
        if (key === 'b' || key === 'i' || key === 'u') {
          event.preventDefault();
          if (readOnly) return;
          if (key === 'b') wrap('**', '**');
          if (key === 'i') wrap('*', '*');
          if (key === 'u') wrap('__', '__');
          return;
        }
        if (key === 'k') {
          event.preventDefault();
          callbacks.current.onCommand?.('link');
          return;
        }
      }
      if (event.key === 'Escape') callbacks.current.onCommand?.('escape');
    },
    [readOnly, wrap],
  );

  const onFocus = useCallback(() => {
    /* focus is pure; the surface keeps its own selection */
  }, []);
  const onBlur = useCallback(() => {
    /* blur commits the model through input events */
  }, []);

  const charCount = useMemo(() => countCharacters(text), [text]);

  return {
    ref,
    text,
    setText,
    ready,
    readOnly,
    features: featureList,
    hasFeature,
    charCount,
    handlers: { onInput, onPaste, onKeyDown, onFocus, onBlur },
    wrap,
    prefixLines,
    insert,
    focus,
  };
}
