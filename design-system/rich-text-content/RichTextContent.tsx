/**
 * RichTextContent: core rich-text content model and formatting surface.
 *
 * Markdown-like content is edited in a contenteditable area, converted from safe paste
 * input, toggled through opt-in features, counted, and rendered or serialized losslessly
 * through the shared model.
 */
import { forwardRef, useMemo, type HTMLAttributes } from 'react';
import { useTranslator } from '../messages';
import { RichDocument } from '../editor-shell/RichDocument';
import { useRichEditor } from '../editor-shell/useRichEditor';
import { formatCount, parseMarkdown, serializeMarkdown, toSafeHtml } from '../editor-shell/model';
import { FOCUS, GHOST, ROOT, TARGET, FIELD } from '../editor-shell/styles';

export interface RichTextContentProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onCommand?: (command: string) => void;
  readOnly?: boolean;
  empty?: boolean;
  features?: Array<string>;
  placeholder?: string;
  ariaLabel?: string;
  showCount?: boolean;
  serializedFormat?: 'markdown' | 'html';
}

type Action = {
  id: string;
  feature: string;
  labelKey: string;
  run: (editor: ReturnType<typeof useRichEditor>) => void;
};

const ACTIONS: Array<Action> = [
  { id: 'h1', feature: 'headings', labelKey: 'heading1', run: (e) => e.prefixLines('# ') },
  { id: 'h2', feature: 'headings', labelKey: 'heading2', run: (e) => e.prefixLines('## ') },
  { id: 'bold', feature: 'marks', labelKey: 'bold', run: (e) => e.wrap('**', '**') },
  { id: 'italic', feature: 'marks', labelKey: 'italic', run: (e) => e.wrap('*', '*') },
  { id: 'underline', feature: 'marks', labelKey: 'underline', run: (e) => e.wrap('__', '__') },
  { id: 'strike', feature: 'marks', labelKey: 'strike', run: (e) => e.wrap('~~', '~~') },
  { id: 'code', feature: 'marks', labelKey: 'code', run: (e) => e.wrap('`', '`') },
  { id: 'bullet', feature: 'lists', labelKey: 'bulletList', run: (e) => e.prefixLines('- ') },
  { id: 'ordered', feature: 'lists', labelKey: 'orderedList', run: (e) => e.prefixLines('1. ') },
  { id: 'task', feature: 'tasks', labelKey: 'taskList', run: (e) => e.prefixLines('- [ ] ') },
  { id: 'quote', feature: 'quotes', labelKey: 'quote', run: (e) => e.prefixLines('> ') },
  { id: 'codeBlock', feature: 'codeBlocks', labelKey: 'codeBlock', run: (e) => e.insert('```\ncode\n```') },
  { id: 'link', feature: 'links', labelKey: 'link', run: (e) => e.insert('[link](https://example.com)') },
  { id: 'image', feature: 'images', labelKey: 'image', run: (e) => e.insert('![alt](https://example.com/image.png)') },
  {
    id: 'table',
    feature: 'tables',
    labelKey: 'table',
    run: (e) => e.insert('| Column A | Column B |\n| --- | --- |\n| Cell | Cell |'),
  },
  { id: 'mention', feature: 'mentions', labelKey: 'mention', run: (e) => e.insert('@[Name](mention:user-1)') },
  { id: 'emoji', feature: 'emoji', labelKey: 'emoji', run: (e) => e.insert(':smile:') },
  { id: 'callout', feature: 'callouts', labelKey: 'callout', run: (e) => e.insert(':::callout \u{1F4A1} info\nCallout note\n:::') },
  { id: 'embed', feature: 'workItemEmbeds', labelKey: 'embed', run: (e) => e.insert('{{work-item:PLANE-1|Work item}}') },
];

export const RichTextContent = forwardRef<HTMLDivElement, RichTextContentProps>(function RichTextContent(
  {
    value,
    defaultValue = '',
    onChange,
    onCommand,
    readOnly = false,
    empty = false,
    features,
    placeholder,
    ariaLabel,
    showCount = true,
    serializedFormat = 'markdown',
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('rich-text-content');
  const editor = useRichEditor({ value, defaultValue, readOnly, features, onChange, onCommand });
  const visibleActions = useMemo(() => ACTIONS.filter((action) => editor.hasFeature(action.feature)), [editor]);
  const isEmpty = empty || editor.text.trim().length === 0;
  const states = [readOnly ? 'read-only' : '', isEmpty ? 'empty' : ''].filter(Boolean).join(' ');
  const label = ariaLabel ?? t('ariaLabel');
  const serialized = useMemo(
    () => (serializedFormat === 'html' ? toSafeHtml(editor.text) : serializeMarkdown(parseMarkdown(editor.text))),
    [editor.text, serializedFormat],
  );

  return (
    <div
      {...rest}
      ref={ref}
      role="region"
      aria-label={label}
      data-ui="rich-text-content"
      data-part="root"
      data-state={states || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      {!readOnly ? (
        <div data-part="toolbar" role="toolbar" aria-label={t('toolbar')} className="flex w-full min-w-0 flex-wrap items-center gap-1">
          {visibleActions.map((action) => (
            <button
              key={action.id}
              type="button"
              data-part="toolbar-control"
              aria-label={t(action.labelKey)}
              title={t(action.labelKey)}
              className={GHOST}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                action.run(editor);
                onCommand?.(action.id);
              }}
            >
              <span aria-hidden="true">{action.id === 'h1' ? 'H1' : action.id === 'h2' ? 'H2' : action.id === 'bold' ? 'B' : action.id === 'italic' ? 'I' : action.id === 'underline' ? 'U' : action.id === 'strike' ? 'S' : action.id === 'code' ? '</>' : action.id === 'bullet' ? '•' : action.id === 'ordered' ? '1.' : action.id === 'task' ? '☐' : action.id === 'quote' ? '“' : action.id === 'codeBlock' ? '{}' : action.id === 'link' ? '↗' : action.id === 'image' ? '▣' : action.id === 'table' ? '▦' : action.id === 'mention' ? '@' : action.id === 'emoji' ? '☺' : action.id === 'callout' ? '\u{1F4A1}' : '▫'}</span>
              <span className="sr-only">{t(action.labelKey)}</span>
            </button>
          ))}
        </div>
      ) : null}
      <div data-part="content" className="relative flex w-full min-w-0 flex-col rounded-[var(--radius-md)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 py-2">
        <span
          data-part="placeholder"
          hidden={readOnly || !isEmpty}
          aria-hidden={readOnly || !isEmpty || undefined}
          className="pointer-events-none absolute start-3 top-2 text-[length:var(--font-size-sm)] text-text-muted"
        >
          {placeholder ?? t('placeholder')}
        </span>
        {readOnly ? (
          editor.text.trim() ? <RichDocument text={editor.text} features={features} /> : null
        ) : (
          <div
            ref={editor.ref}
            data-part="editor"
            role="textbox"
            aria-multiline="true"
            aria-label={label}
            aria-readonly={false}
            contentEditable
            suppressContentEditableWarning
            spellCheck
            className={`min-h-[var(--component-editor-min-height)] w-full min-w-0 whitespace-pre-wrap break-words text-[length:var(--font-size-base)] leading-[var(--line-height-relaxed)] text-text-body outline-none ${FOCUS}`}
            onInput={editor.handlers.onInput}
            onPaste={editor.handlers.onPaste}
            onKeyDown={editor.handlers.onKeyDown}
            onFocus={editor.handlers.onFocus}
            onBlur={editor.handlers.onBlur}
          />
        )}
      </div>
      <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2 text-[length:var(--font-size-xs)] text-text-muted">
        <span data-part="count" aria-live="polite" hidden={!showCount}>
          {showCount ? t('characters', { count: formatCount(editor.charCount) }) : ''}
        </span>
      </div>
      <pre
        data-part="result"
        aria-label={t('serialized')}
        className={`max-h-24 w-full overflow-auto rounded-[var(--radius-sm)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken p-2 font-mono text-[length:var(--font-size-xs)] text-text-muted ${FIELD}`}
      >
        {serialized}
      </pre>
    </div>
  );
});
