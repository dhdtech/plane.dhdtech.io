/**
 * LiteEditor: compact rich-text editor for comments and replies.
 *
 * Maps the legacy full/lite/none toolbars to a configurable `toolbar` prop and the
 * space/web surfaces to `variant`; owns the editor-ready state, access specifier,
 * attachments row and submit loading/disabled states.
 */
import { forwardRef, useEffect, useMemo, useRef, useState, type HTMLAttributes } from 'react';
import type { Option } from '../types';
import { useTranslator } from '../messages';
import { AccessSpecifier } from '../access-specifier/AccessSpecifier';
import { RichDocument } from '../editor-shell/RichDocument';
import { useRichEditor } from '../editor-shell/useRichEditor';
import type { UploadFile } from '../editor-shell/model';
import { FOCUS, GHOST, ROOT, TARGET } from '../editor-shell/styles';

const FILE_STATE_KEY: Record<string, string> = {
  uploading: 'fileUploading',
  uploaded: 'fileUploaded',
  error: 'fileError',
  duplicating: 'fileDuplicating',
};

export interface LiteEditorProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onSubmit'> {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onSubmit?: (payload: { value: string; access: string }) => void;
  onFormat?: (command: string) => void;
  onAttach?: (file: File) => void;
  onAccessChange?: (value: string) => void;
  loading?: boolean;
  disabled?: boolean;
  ready?: boolean;
  readOnly?: boolean;
  toolbar?: 'full' | 'lite' | 'none';
  variant?: 'space' | 'web';
  access?: string;
  accessOptions?: Array<Option>;
  showAccess?: boolean;
  showAttachments?: boolean;
  attachments?: Array<UploadFile>;
  placeholder?: string;
  ariaLabel?: string;
  submitLabel?: string;
}

const LITE = ['marks', 'lists', 'links', 'markdownPaste'];
const FULL = ['marks', 'lists', 'links', 'markdownPaste', 'quotes'];

type FormatControl = { id: string; labelKey: string; glyph: string; run: (editor: ReturnType<typeof useRichEditor>) => void };

const CONTROLS: Array<FormatControl> = [
  { id: 'bold', labelKey: 'bold', glyph: 'B', run: (e) => e.wrap('**', '**') },
  { id: 'italic', labelKey: 'italic', glyph: 'I', run: (e) => e.wrap('*', '*') },
  { id: 'underline', labelKey: 'underline', glyph: 'U', run: (e) => e.wrap('__', '__') },
  { id: 'bullet', labelKey: 'bulletList', glyph: '•', run: (e) => e.prefixLines('- ') },
  { id: 'ordered', labelKey: 'orderedList', glyph: '1.', run: (e) => e.prefixLines('1. ') },
  { id: 'link', labelKey: 'link', glyph: '↗', run: (e) => e.insert('[link](https://example.com)') },
];

export const LiteEditor = forwardRef<HTMLDivElement, LiteEditorProps>(function LiteEditor(
  {
    value,
    defaultValue = '',
    onChange,
    onSubmit,
    onFormat,
    onAttach,
    onAccessChange,
    loading = false,
    disabled = false,
    ready,
    readOnly = false,
    toolbar = 'lite',
    variant = 'web',
    access,
    accessOptions,
    showAccess = true,
    showAttachments = true,
    attachments = [],
    placeholder,
    ariaLabel,
    submitLabel,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('lite-editor');
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [selectedAccess, setSelectedAccess] = useState(access ?? 'private');
  useEffect(() => {
    if (access !== undefined) setSelectedAccess(access);
  }, [access]);
  const features = useMemo(() => (toolbar === 'full' ? FULL : LITE), [toolbar]);
  const editor = useRichEditor({ value, defaultValue, readOnly: readOnly || disabled, features, onChange });
  const controls = useMemo(() => {
    if (toolbar === 'none') return [];
    if (toolbar === 'full') return CONTROLS;
    return CONTROLS.filter((control) => ['bold', 'italic', 'bullet', 'link'].includes(control.id));
  }, [toolbar]);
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
  const isEmpty = editor.text.trim().length === 0;
  const inert = disabled || loading || readOnly;

  return (
    <div
      {...rest}
      ref={ref}
      role="region"
      aria-label={label}
      data-ui="lite-editor"
      data-part="root"
      data-state={states || undefined}
      data-variant={variant}
      className={[ROOT, variant === 'space' ? 'gap-2' : 'gap-1.5', className].filter(Boolean).join(' ')}
    >
      <div
        data-part="content"
        className={[
          'relative flex w-full min-w-0 flex-col rounded-[var(--radius-md)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 py-2',
          variant === 'space' ? 'flex-col-reverse gap-2' : 'gap-1',
          disabled ? 'opacity-[var(--opacity-disabled)]' : '',
        ].join(' ')}
      >
        {!readOnly && toolbar !== 'none' ? (
          <div data-part="toolbar" role="toolbar" aria-label={t('toolbar')} className="flex w-full min-w-0 flex-wrap items-center gap-1">
            {controls.map((control) => (
              <button
                key={control.id}
                type="button"
                data-part="toolbar-control"
                aria-label={t(control.labelKey)}
                title={t(control.labelKey)}
                disabled={inert}
                className={GHOST}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  if (inert) return;
                  control.run(editor);
                  onFormat?.(control.id);
                }}
              >
                <span aria-hidden="true">{control.glyph}</span>
              </button>
            ))}
            {showAttachments ? (
              <button
                type="button"
                data-part="attach"
                aria-label={t('attach')}
                title={t('attach')}
                disabled={inert}
                className={GHOST}
                onClick={() => fileRef.current?.click()}
              >
                <span aria-hidden="true">{'\u{1F4CE}'}</span>
              </button>
            ) : null}
          </div>
        ) : null}
        <span
          data-part="placeholder"
          hidden={readOnly || !isEmpty}
          aria-hidden={readOnly || !isEmpty || undefined}
          className="pointer-events-none absolute start-3 top-2 text-[length:var(--font-size-sm)] text-text-muted"
        >
          {placeholder ?? t('placeholder')}
        </span>
        {readOnly ? (
          editor.text.trim() ? <RichDocument text={editor.text} features={features} /> : <span className="text-text-muted">{t('empty')}</span>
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
            tabIndex={inert ? -1 : 0}
            onInput={editor.handlers.onInput}
            onPaste={editor.handlers.onPaste}
            onKeyDown={editor.handlers.onKeyDown}
            onFocus={editor.handlers.onFocus}
            onBlur={editor.handlers.onBlur}
            className={`min-h-[var(--component-editor-min-height)] w-full min-w-0 whitespace-pre-wrap break-words text-[length:var(--font-size-sm)] leading-[var(--line-height-normal)] text-text-body outline-none ${FOCUS}`}
          />
        )}
      </div>
      {attachments.length > 0 ? (
        <ul className="flex w-full min-w-0 flex-wrap gap-1" aria-label={t('attachments')}>
          {attachments.map((file) => (
            <li
              key={file.id}
              data-part="file"
              data-state={file.state}
              className="inline-flex max-w-full items-center gap-1 rounded-[var(--radius-sm)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 py-1 text-[length:var(--font-size-xs)] text-text-body"
            >
              <span className="truncate">{file.name}</span>
              <span className="text-text-muted">{t(FILE_STATE_KEY[file.state] ?? 'fileError')}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {!readOnly ? (
        <input
          ref={fileRef}
          type="file"
          hidden
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file && !inert) onAttach?.(file);
            event.target.value = '';
          }}
        />
      ) : null}
      {!readOnly ? (
        <div className={variant === 'space' ? 'flex w-full flex-wrap items-center justify-between gap-2' : 'flex w-full flex-wrap items-center justify-between gap-2'}>
          {showAccess ? (
            <AccessSpecifier
              value={selectedAccess}
              options={accessOptions}
              onChange={(next) => {
                setSelectedAccess(next);
                onAccessChange?.(next);
              }}
              disabled={disabled || loading}
              variant={variant}
              ariaLabel={t('accessLabel')}
            />
          ) : (
            <span />
          )}
          <button
            type="button"
            data-part="control"
            aria-label={submitLabel ?? t('submit')}
            disabled={inert || isEmpty}
            aria-busy={loading || undefined}
            className={`inline-flex items-center justify-center rounded-[var(--radius-full)] border-[length:var(--border-width-hairline)] border-transparent bg-surface-brand px-4 text-[length:var(--font-size-sm)] font-medium text-text-on-brand cursor-pointer hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] ${TARGET} ${FOCUS}`}
            onClick={() => {
              if (inert || isEmpty) return;
              onSubmit?.({ value: editor.text, access: selectedAccess });
            }}
          >
            {loading ? t('submitting') : submitLabel ?? t('submit')}
          </button>
        </div>
      ) : null}
    </div>
  );
});
