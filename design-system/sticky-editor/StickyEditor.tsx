/**
 * StickyEditor: compact rich-text editor for stickies with a bold/italic/to-do toolbar,
 * eight-colour palette, delayed autosave, create-on-edit gate and minimize/delete bar.
 */
import { forwardRef, useEffect, useMemo, useRef, useState, type HTMLAttributes } from 'react';
import { useTranslator } from '../messages';
import { RichDocument } from '../editor-shell/RichDocument';
import { useRichEditor } from '../editor-shell/useRichEditor';
import { STICKY_PALETTE } from '../editor-shell/model';
import { FOCUS, GHOST, ROOT, TARGET } from '../editor-shell/styles';

export interface StickyEditorProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onSave?: (value: string) => Promise<void>;
  onFormat?: (command: string) => void;
  onColorChange?: (color: string) => void;
  onMinimize?: () => void;
  onDelete?: () => void;
  onToggleEdit?: () => void;
  color?: string;
  editing?: boolean;
  collapsed?: boolean;
  saving?: boolean;
  saved?: boolean;
  error?: string | null;
  readOnly?: boolean;
  autosaveDelay?: number;
  ariaLabel?: string;
}

export const StickyEditor = forwardRef<HTMLDivElement, StickyEditorProps>(function StickyEditor(
  {
    value,
    defaultValue = '',
    onChange,
    onSave,
    onFormat,
    onColorChange,
    onMinimize,
    onDelete,
    onToggleEdit,
    color,
    editing,
    collapsed = false,
    saving = false,
    saved = false,
    error = null,
    readOnly = false,
    autosaveDelay = 600,
    ariaLabel,
    className,
    style,
    ...rest
  },
  ref,
) {
  const t = useTranslator('sticky-editor');
  const [ownEditing, setOwnEditing] = useState(editing ?? true);
  const [ownColor, setOwnColor] = useState(color ?? STICKY_PALETTE[0] ?? '');
  const [internalSaving, setInternalSaving] = useState(false);
  const [internalSaved, setInternalSaved] = useState(false);
  const [internalError, setInternalError] = useState<string | null>(null);
  const saveRef = useRef(onSave);
  saveRef.current = onSave;
  const lastText = useRef(defaultValue);

  useEffect(() => {
    if (editing !== undefined) setOwnEditing(editing);
  }, [editing]);
  useEffect(() => {
    if (color !== undefined) setOwnColor(color);
  }, [color]);

  const displayEditing = editing ?? ownEditing;
  const features = useMemo(() => ['marks', 'lists', 'tasks', 'markdownPaste'], []);
  const editor = useRichEditor({ value, defaultValue, readOnly: readOnly || !displayEditing || collapsed, features, onChange });
  const currentColor = ownColor;
  const isSaving = saving || internalSaving;
  const isSaved = saved || internalSaved;
  const currentError = error ?? internalError;

  const persist = (text: string) => {
    setInternalError(null);
    setInternalSaving(true);
    setInternalSaved(false);
    const adapter = saveRef.current;
    if (!adapter) {
      setInternalSaving(false);
      setInternalSaved(true);
      return;
    }
    Promise.resolve()
      .then(() => adapter(text))
      .then(() => {
        setInternalSaving(false);
        setInternalSaved(true);
      })
      .catch(() => {
        setInternalSaving(false);
        setInternalError(t('saveFailed'));
      });
  };

  useEffect(() => {
    if (editor.text === lastText.current) return undefined;
    lastText.current = editor.text;
    if (readOnly || !displayEditing || collapsed) return undefined;
    setInternalError(null);
    const timer = setTimeout(() => persist(editor.text), Math.max(0, autosaveDelay));
    return () => clearTimeout(timer);
    // Autosave responds to text changes and the persistence settings only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor.text, autosaveDelay, displayEditing, collapsed, readOnly]);

  const states = [
    displayEditing ? 'editing' : '',
    collapsed ? 'collapsed' : '',
    isSaving ? 'saving' : '',
    isSaved && !isSaving ? 'saved' : '',
    currentError ? 'error' : '',
    readOnly ? 'read-only' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const label = ariaLabel ?? t('ariaLabel');

  const create = () => {
    setOwnEditing(true);
    onToggleEdit?.();
  };

  return (
    <div
      {...rest}
      ref={ref}
      role="region"
      aria-label={label}
      data-ui="sticky-editor"
      data-part="root"
      data-state={states || undefined}
      data-color={currentColor}
      className={[ROOT, 'rounded-[var(--radius-md)] border-[length:var(--border-width-hairline)] border-border-default p-2', className].filter(Boolean).join(' ')}
      style={{ ...style, backgroundColor: currentColor || undefined }}
    >
      {collapsed ? (
        <div className="flex w-full min-w-0 items-center justify-between gap-2">
          <span className="truncate text-[length:var(--font-size-sm)] text-text-body">{editor.text || t('collapsedLabel')}</span>
          <button type="button" data-part="minimize" aria-label={t('restore')} className={GHOST} onClick={() => onMinimize?.()}>
            <span aria-hidden="true">{'□'}</span>
          </button>
        </div>
      ) : null}
      {!collapsed && !displayEditing && !readOnly ? (
        <button
          type="button"
          data-part="control"
          className={`inline-flex w-full items-center justify-center rounded-[var(--radius-sm)] border-[length:var(--border-width-hairline)] border-dashed border-border-default bg-surface-raised px-3 text-[length:var(--font-size-sm)] text-text-muted cursor-pointer ${TARGET} ${FOCUS}`}
          onClick={create}
        >
          {t('createPrompt')}
        </button>
      ) : null}
      {!collapsed && displayEditing ? (
        <>
          {!readOnly ? (
            <div data-part="toolbar" role="toolbar" aria-label={t('toolbar')} className="flex w-full min-w-0 flex-wrap items-center gap-1">
              {[
                { id: 'bold', glyph: 'B', run: () => editor.wrap('**', '**') },
                { id: 'italic', glyph: 'I', run: () => editor.wrap('*', '*') },
                { id: 'task', glyph: '☐', run: () => editor.prefixLines('- [ ] ') },
              ].map((control) => (
                <button
                  key={control.id}
                  type="button"
                  data-part="toolbar-control"
                  aria-label={t(control.id)}
                  title={t(control.id)}
                  className={GHOST}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    control.run();
                    onFormat?.(control.id);
                  }}
                >
                  <span aria-hidden="true">{control.glyph}</span>
                </button>
              ))}
            </div>
          ) : null}
          <span
            data-part="placeholder"
            hidden={readOnly || editor.text.length > 0}
            aria-hidden={readOnly || editor.text.length > 0 || undefined}
            className="pointer-events-none text-[length:var(--font-size-sm)] text-text-muted"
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
              className={`min-h-[var(--component-editor-min-height)] w-full min-w-0 whitespace-pre-wrap break-words text-[length:var(--font-size-sm)] leading-[var(--line-height-normal)] text-text-body outline-none ${FOCUS}`}
              onInput={editor.handlers.onInput}
              onPaste={editor.handlers.onPaste}
              onKeyDown={editor.handlers.onKeyDown}
              onFocus={editor.handlers.onFocus}
              onBlur={editor.handlers.onBlur}
            />
          )}
          {!readOnly ? (
            <div className="flex w-full min-w-0 flex-wrap items-center gap-1" role="group" aria-label={t('palette')}>
              {STICKY_PALETTE.map((swatch, index) => (
                <button
                  key={swatch}
                  type="button"
                  data-part="swatch"
                  aria-label={t('colorN', { index: index + 1 })}
                  aria-pressed={currentColor === swatch}
                  className={[
                    'size-[var(--icon-size-md)] min-h-[44px] min-w-[44px] rounded-full border-[length:var(--border-width-hairline)] cursor-pointer',
                    currentColor === swatch ? 'border-border-selected ring-[length:var(--focus-ring-width)] ring-focus-ring' : 'border-border-default',
                    FOCUS,
                  ].join(' ')}
                  style={{ backgroundColor: swatch }}
                  onClick={() => {
                    setOwnColor(swatch);
                    onColorChange?.(swatch);
                  }}
                />
              ))}
            </div>
          ) : null}
          <div className="flex w-full min-w-0 items-center justify-between gap-2">
            <span data-part="notice" role="status" aria-live="polite" className="text-[length:var(--font-size-xs)] text-text-muted">
              {isSaving ? t('saving') : isSaved ? t('saved') : ''}
            </span>
            {!readOnly ? (
              <div className="flex items-center gap-1" role="group" aria-label={t('actions')}>
                <button type="button" data-part="minimize" aria-label={t('minimize')} className={GHOST} onClick={() => onMinimize?.()}>
                  <span aria-hidden="true">{'–'}</span>
                </button>
                <button type="button" data-part="delete" aria-label={t('delete')} className={GHOST} onClick={() => onDelete?.()}>
                  <span aria-hidden="true">{'\u{1F5D1}'}</span>
                </button>
              </div>
            ) : null}
          </div>
          {currentError ? (
            <div className="flex w-full min-w-0 items-center gap-2">
              <span data-part="error" role="alert" className="min-w-0 flex-1 text-[length:var(--font-size-xs)] text-error">
                {currentError}
              </span>
              <button type="button" data-part="retry" className={GHOST} onClick={() => persist(editor.text)}>
                {t('retry')}
              </button>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
});
