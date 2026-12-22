/**
 * DocumentEditor: document shell with editable title, block side menu and drag handles,
 * heading outline, bubble/block menus and AI menu open/loading/error states.
 */
import { forwardRef, useEffect, useMemo, useRef, useState, type HTMLAttributes, type KeyboardEvent } from 'react';
import type { OutlineHeading } from '../editor-shell/model';
import { parseMarkdown } from '../editor-shell/model';
import { useRichEditor } from '../editor-shell/useRichEditor';
import { RichDocument } from '../editor-shell/RichDocument';
import { useTranslator } from '../messages';
import { FIELD, FOCUS, GHOST, PANEL, ROOT, TARGET } from '../editor-shell/styles';

export interface DocumentEditorProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'title'> {
  title?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onTitleChange?: (title: string) => void;
  headings?: Array<OutlineHeading>;
  open?: boolean;
  loading?: boolean;
  error?: string | null;
  readOnly?: boolean;
  onOpenChange?: (open: boolean) => void;
  onHeadingSelect?: (id: string) => void;
  onBlockAction?: (action: string, blockId: string) => void;
  onCommand?: (command: string) => void;
  onAiRetry?: () => void;
  ariaLabel?: string;
}

const BUBBLE_ACTIONS: Array<{ id: string; labelKey: string; glyph: string }> = [
  { id: 'bold', labelKey: 'bold', glyph: 'B' },
  { id: 'italic', labelKey: 'italic', glyph: 'I' },
  { id: 'underline', labelKey: 'underline', glyph: 'U' },
  { id: 'link', labelKey: 'link', glyph: '↗' },
];

const AI_COMMANDS: Array<{ id: string; labelKey: string }> = [
  { id: 'summarize', labelKey: 'aiSummarize' },
  { id: 'rewrite', labelKey: 'aiRewrite' },
  { id: 'translate', labelKey: 'aiTranslate' },
];

export const DocumentEditor = forwardRef<HTMLDivElement, DocumentEditorProps>(function DocumentEditor(
  {
    title = '',
    value,
    defaultValue = '',
    onChange,
    onTitleChange,
    headings,
    open = true,
    loading = false,
    error = null,
    readOnly = false,
    onOpenChange,
    onHeadingSelect,
    onBlockAction,
    onCommand,
    onAiRetry,
    ariaLabel,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('document-editor');
  const [ownTitle, setOwnTitle] = useState(title);
  const [innerOpen, setInnerOpen] = useState(open);
  const [blockMenu, setBlockMenu] = useState<string | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => setOwnTitle(title), [title]);
  useEffect(() => setInnerOpen(open), [open]);
  useEffect(() => {
    if (innerOpen) panelRef.current?.focus();
  }, [innerOpen]);

  const features = useMemo(() => ['headings', 'marks', 'lists', 'tasks', 'quotes', 'codeBlocks', 'links', 'markdownPaste'], []);
  const editor = useRichEditor({ value, defaultValue, readOnly, features, onChange });
  const states = [
    innerOpen ? 'open' : '',
    loading ? 'loading' : '',
    error ? 'error' : '',
    readOnly ? 'read-only' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const label = ariaLabel ?? t('ariaLabel');

  const derivedHeadings = useMemo<Array<OutlineHeading>>(() => {
    if (headings) return headings;
    return parseMarkdown(editor.text)
      .filter((block) => block.type === 'heading')
      .map((block, index) => ({ id: `heading-${index}`, text: block.text, level: block.level ?? 1, active: index === 0 }));
  }, [editor.text, headings]);
  const blocks = useMemo(
    () => parseMarkdown(editor.text).map((block, index) => ({ id: block.id, type: block.type, text: block.text || block.type, index })),
    [editor.text],
  );

  const closeAi = () => {
    setInnerOpen(false);
    onOpenChange?.(false);
    triggerRef.current?.focus();
  };

  const onPanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeAi();
      return;
    }
    if (event.key === 'Tab') {
      const panel = panelRef.current;
      if (!panel) return;
      const focusables = Array.from(panel.querySelectorAll<HTMLElement>('button:not([disabled]), [tabindex="0"]'));
      if (!focusables.length) return;
      const first = focusables[0]!;
      const last = focusables[focusables.length - 1]!;
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  const runBubble = (action: string) => {
    if (readOnly) return;
    if (action === 'bold') editor.wrap('**', '**');
    if (action === 'italic') editor.wrap('*', '*');
    if (action === 'underline') editor.wrap('__', '__');
    if (action === 'link') editor.insert('[link](https://example.com)');
    onCommand?.(action);
  };

  return (
    <div
      {...rest}
      ref={ref}
      role="region"
      aria-label={label}
      data-ui="document-editor"
      data-part="root"
      data-state={states || undefined}
      className={[ROOT, 'gap-3', className].filter(Boolean).join(' ')}
    >
      <input
        data-part="title"
        type="text"
        aria-label={t('titleLabel')}
        value={ownTitle}
        readOnly={readOnly}
        placeholder={t('titlePlaceholder')}
        className={`w-full min-w-0 rounded-[var(--radius-sm)] border-[length:var(--border-width-hairline)] border-transparent bg-transparent px-1 text-[length:var(--font-size-2xl)] font-semibold leading-tight text-text-heading placeholder:text-text-muted ${TARGET} ${FOCUS}`}
        onChange={(event) => {
          const next = event.target.value;
          setOwnTitle(next);
          onTitleChange?.(next);
        }}
      />
      <div className="flex w-full min-w-0 flex-col gap-3 md:flex-row">
        <aside className="flex w-full min-w-0 flex-col gap-3 md:w-48 md:shrink-0">
          <nav data-part="outline" aria-label={t('outline')} className="flex w-full min-w-0 flex-col gap-1">
            <span className="text-[length:var(--font-size-xs)] font-semibold uppercase tracking-wide text-text-muted">{t('outline')}</span>
            {derivedHeadings.map((heading) => (
              <button
                key={heading.id}
                type="button"
                data-part="heading"
                data-state={heading.active ? 'current' : undefined}
                aria-current={heading.active ? 'location' : undefined}
                className={[GHOST, 'justify-start truncate', heading.active ? 'bg-surface-selected' : ''].join(' ')}
                style={{ paddingInlineStart: `${(Math.max(1, heading.level) - 1) * 12}px` }}
                onClick={() => onHeadingSelect?.(heading.id)}
              >
                {heading.text}
              </button>
            ))}
          </nav>
          {!readOnly ? (
            <div data-part="list" role="list" aria-label={t('blocks')} className="flex w-full min-w-0 flex-col gap-1">
              <span className="text-[length:var(--font-size-xs)] font-semibold uppercase tracking-wide text-text-muted">{t('blocks')}</span>
              {blocks.map((block) => (
                <div
                  key={block.id}
                  data-part="block"
                  role="listitem"
                  className="flex w-full min-w-0 items-center gap-1 rounded-[var(--radius-sm)] border-[length:var(--border-width-hairline)] border-transparent px-1 text-[length:var(--font-size-xs)] text-text-body hover:border-border-default"
                >
                  <button
                    type="button"
                    data-part="drag-handle"
                    aria-label={t('dragBlock', { index: block.index + 1 })}
                    className={GHOST}
                    onMouseDown={(event) => event.preventDefault()}
                  >
                    <span aria-hidden="true">::</span>
                  </button>
                  <span className="min-w-0 flex-1 truncate">{block.text}</span>
                  <button
                    type="button"
                    data-part="row-action"
                    aria-label={t('blockMenu', { index: block.index + 1 })}
                    aria-haspopup="menu"
                    aria-expanded={blockMenu === block.id}
                    className={GHOST}
                    onClick={() => {
                      setBlockMenu(blockMenu === block.id ? null : block.id);
                      onBlockAction?.('menu', block.id);
                    }}
                  >
                    <span aria-hidden="true">{'⋮'}</span>
                  </button>
                  {blockMenu === block.id ? (
                    <div data-part="panel" role="menu" aria-label={t('blockMenu', { index: block.index + 1 })} className={`${PANEL} absolute z-20 mt-24 flex flex-col p-1`}>
                      <button type="button" role="menuitem" data-part="item" className={GHOST} onClick={() => { onBlockAction?.('delete', block.id); setBlockMenu(null); }}>
                        {t('deleteBlock')}
                      </button>
                      <button type="button" role="menuitem" data-part="item" className={GHOST} onClick={() => { onBlockAction?.('duplicate', block.id); setBlockMenu(null); }}>
                        {t('duplicateBlock')}
                      </button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </aside>
        <div className="relative flex min-w-0 flex-1 flex-col gap-2">
          {!readOnly ? (
            <div data-part="bubble" role="toolbar" aria-label={t('bubbleMenu')} className={`${PANEL} flex w-fit max-w-full flex-wrap items-center gap-1 p-1`}>
              {BUBBLE_ACTIONS.map((action) => (
                <button
                  key={action.id}
                  type="button"
                  data-part="item"
                  aria-label={t(action.labelKey)}
                  title={t(action.labelKey)}
                  className={GHOST}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => runBubble(action.id)}
                >
                  <span aria-hidden="true">{action.glyph}</span>
                </button>
              ))}
            </div>
          ) : null}
          <span
            data-part="placeholder"
            hidden={readOnly || editor.text.length > 0}
            aria-hidden={readOnly || editor.text.length > 0 || undefined}
            className="pointer-events-none absolute start-2 top-2 text-[length:var(--font-size-sm)] text-text-muted"
          >
            {t('placeholder')}
          </span>
          {readOnly ? (
            editor.text ? <RichDocument text={editor.text} features={features} /> : null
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
              className={`min-h-[var(--component-editor-min-height)] w-full min-w-0 whitespace-pre-wrap break-words rounded-[var(--radius-md)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 py-2 text-[length:var(--font-size-base)] leading-[var(--line-height-relaxed)] text-text-body outline-none ${FOCUS}`}
              onInput={editor.handlers.onInput}
              onPaste={editor.handlers.onPaste}
              onKeyDown={editor.handlers.onKeyDown}
              onFocus={editor.handlers.onFocus}
              onBlur={editor.handlers.onBlur}
            />
          )}
          <div className="relative flex w-full min-w-0 flex-col items-start">
            <button
              ref={triggerRef}
              type="button"
              data-part="trigger"
              aria-haspopup="dialog"
              aria-expanded={innerOpen}
              aria-label={t('aiTrigger')}
              className={GHOST}
              onClick={() => {
                const next = !innerOpen;
                setInnerOpen(next);
                onOpenChange?.(next);
              }}
            >
              <span aria-hidden="true">{'✦'}</span>
              <span>{t('aiTrigger')}</span>
            </button>
            {innerOpen ? (
              <div
                ref={panelRef}
                data-part="panel"
                role="dialog"
                aria-label={t('aiTitle')}
                aria-modal="false"
                tabIndex={-1}
                onKeyDown={onPanelKeyDown}
                className={`${PANEL} absolute start-0 top-full z-20 mt-1 flex w-full min-w-0 max-w-sm flex-col gap-1 p-2`}
              >
                <span data-part="group-heading" className="text-[length:var(--font-size-xs)] font-semibold uppercase tracking-wide text-text-muted">
                  {t('aiTitle')}
                </span>
                {loading ? (
                  <span data-part="status" role="status" aria-live="polite" className="py-2 text-[length:var(--font-size-sm)] text-text-muted">
                    {t('aiLoading')}
                  </span>
                ) : null}
                {error ? (
                  <div data-part="error" role="alert" className="flex items-center justify-between gap-2 py-2 text-[length:var(--font-size-sm)] text-error">
                    <span className="min-w-0 flex-1">{typeof error === 'string' ? error : t('aiError')}</span>
                    <button type="button" data-part="retry" className={GHOST} onClick={() => onAiRetry?.()}>
                      {t('retry')}
                    </button>
                  </div>
                ) : null}
                {!loading && !error ? (
                  <div className="flex w-full min-w-0 flex-col gap-0.5">
                    {AI_COMMANDS.map((command) => (
                      <button
                        key={command.id}
                        type="button"
                        data-part="item"
                        className={`${GHOST} justify-start`}
                        onClick={() => onCommand?.(command.id)}
                      >
                        {t(command.labelKey)}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
});
