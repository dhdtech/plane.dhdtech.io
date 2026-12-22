/**
 * EditorShell: rich-text editor container with display configuration, prose typography,
 * editable/read-only content areas, editor-ready state and mobile-friendly input.
 */
import { forwardRef, useMemo, type HTMLAttributes } from 'react';
import { useTranslator } from '../messages';
import { RichDocument } from './RichDocument';
import { useRichEditor } from './useRichEditor';
import { FOCUS, ROOT } from './styles';

export interface EditorShellProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onReady?: () => void;
  onCommand?: (command: string) => void;
  readOnly?: boolean;
  loading?: boolean;
  ready?: boolean;
  disabled?: boolean;
  fontSize?: 'sm' | 'base' | 'lg';
  fontFamily?: 'sans' | 'serif' | 'mono';
  wide?: boolean;
  borderOnFocus?: boolean;
  placeholder?: string;
  ariaLabel?: string;
  features?: Array<string>;
  characterCount?: boolean;
}

const SIZE: Record<string, string> = {
  sm: 'text-[length:var(--font-size-sm)] leading-[var(--line-height-normal)]',
  base: 'text-[length:var(--font-size-base)] leading-[var(--line-height-relaxed)]',
  lg: 'text-[length:var(--font-size-lg)] leading-[var(--line-height-relaxed)]',
};

const FAMILY: Record<string, string> = {
  sans: 'font-sans',
  serif: '',
  mono: 'font-mono',
};

const CONTENT_BASE =
  'relative flex w-full min-w-0 flex-col rounded-[var(--radius-md)] border-[length:var(--border-width-hairline)] bg-surface-raised px-3 py-2 ' +
  'motion-safe:transition-[border-color,box-shadow] motion-safe:duration-base';

const EDITOR_BASE =
  `min-h-[var(--component-editor-min-height)] w-full min-w-0 resize-none whitespace-pre-wrap break-words bg-transparent text-text-body outline-none ${FOCUS} ` +
  'touch-manipulation';

export const EditorShell = forwardRef<HTMLDivElement, EditorShellProps>(function EditorShell(
  {
    value,
    defaultValue = '',
    onChange,
    onReady,
    onCommand,
    readOnly = false,
    loading = false,
    ready,
    disabled = false,
    fontSize = 'base',
    fontFamily = 'sans',
    wide = false,
    borderOnFocus = true,
    placeholder,
    ariaLabel,
    features,
    characterCount = false,
    className,
    style,
    ...rest
  },
  ref,
) {
  const t = useTranslator('editor-shell');
  const editor = useRichEditor({ value, defaultValue, readOnly: readOnly || disabled, features, onChange, onReady, onCommand });
  const isReady = ready ?? editor.ready;
  const states = [
    readOnly ? 'read-only' : '',
    loading ? 'loading' : '',
    disabled ? 'disabled' : '',
    isReady && !loading && !disabled ? 'ready' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const label = ariaLabel ?? t('ariaLabel');
  const family = FAMILY[fontFamily] ?? '';
  const familyStyle = fontFamily === 'serif' ? { fontFamily: 'Georgia, "Times New Roman", serif' } : undefined;
  const text = editor.text;
  const countText = useMemo(
    () => t('characters', { count: editor.charCount }),
    [editor.charCount, t],
  );

  return (
    <div
      {...rest}
      ref={ref}
      role="region"
      aria-label={label}
      aria-busy={loading || undefined}
      data-ui="editor-shell"
      data-part="root"
      data-state={states || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
      style={style}
    >
      <div
        data-part="content"
        className={[
          CONTENT_BASE,
          wide ? 'max-w-none' : 'mx-auto max-w-[72ch]',
          borderOnFocus ? 'border-border-default focus-within:border-border-strong focus-within:ring-[length:var(--focus-ring-width)] focus-within:ring-focus-ring' : 'border-border-default',
          SIZE[fontSize] ?? SIZE.base,
          family,
          disabled ? 'opacity-[var(--opacity-disabled)]' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        style={familyStyle}
      >
        <span
          data-part="placeholder"
          hidden={loading || readOnly || text.length > 0}
          aria-hidden={loading || readOnly || text.length > 0 || undefined}
          className="pointer-events-none absolute start-3 top-2 text-text-muted"
        >
          {loading ? t('loading') : readOnly ? t('empty') : placeholder ?? t('placeholder')}
        </span>
        {readOnly ? (
          <div className="w-full min-w-0" aria-label={label} aria-readonly="true">
            {text.length > 0 ? <RichDocument text={text} features={features} /> : null}
          </div>
        ) : (
          <div
            ref={editor.ref}
            data-part="editor"
            role="textbox"
            aria-multiline="true"
            aria-label={label}
            aria-readonly={readOnly}
            aria-disabled={disabled || undefined}
            contentEditable={!disabled && !loading}
            suppressContentEditableWarning
            spellCheck
            enterKeyHint="enter"
            tabIndex={disabled || loading ? -1 : 0}
            onInput={editor.handlers.onInput}
            onPaste={editor.handlers.onPaste}
            onKeyDown={editor.handlers.onKeyDown}
            onFocus={editor.handlers.onFocus}
            onBlur={editor.handlers.onBlur}
            className={EDITOR_BASE}
          />
        )}
      </div>
      <div className="flex w-full min-w-0 items-center justify-between gap-2 text-[length:var(--font-size-xs)] text-text-muted">
        <span data-part="count" aria-live="polite" hidden={!characterCount}>
          {characterCount ? countText : ''}
        </span>
        {readOnly ? <span>{t('readOnly')}</span> : null}
      </div>
    </div>
  );
});
