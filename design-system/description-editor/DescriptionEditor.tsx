/**
 * DescriptionEditor: rich-text description input with mention and slash menus,
 * host upload adapter, editor-ready state, discard guard and read-only rendering.
 */
import { forwardRef, useEffect, useMemo, useRef, useState, type HTMLAttributes } from 'react';
import type { MentionOption, SlashCommand, UploadFile } from '../editor-shell/model';
import { useRichEditor } from '../editor-shell/useRichEditor';
import { RichDocument } from '../editor-shell/RichDocument';
import { MentionPicker } from '../mention-picker/MentionPicker';
import { useTranslator } from '../messages';
import { FIELD, FOCUS, GHOST, PANEL, ROOT, TARGET } from '../editor-shell/styles';

export interface DescriptionEditorProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onReady?: () => void;
  onMentionSelect?: (mention: MentionOption) => void;
  onSlashSelect?: (command: SlashCommand) => void;
  onUpload?: (file: File) => Promise<string>;
  onDiscard?: () => void;
  onStay?: () => void;
  onReject?: (reason: 'type' | 'size', file: File) => void;
  mentionAdapter?: (query: string) => Promise<Array<MentionOption>>;
  mentionOptions?: Array<MentionOption>;
  mentionQuery?: string | null;
  onMentionQueryChange?: (query: string) => void;
  commands?: Array<SlashCommand>;
  slashQuery?: string | null;
  files?: Array<UploadFile>;
  accept?: Array<string>;
  maxSize?: number;
  ready?: boolean;
  dirty?: boolean;
  confirmDiscard?: boolean;
  loading?: boolean;
  error?: string | null;
  readOnly?: boolean;
  placeholder?: string;
  ariaLabel?: string;
}

const FILE_STATE_KEY: Record<string, string> = {
  uploading: 'fileUploading',
  uploaded: 'fileUploaded',
  error: 'fileError',
  duplicating: 'fileDuplicating',
};

const DEFAULT_COMMANDS: Array<SlashCommand> = [
  { id: 'heading', label: 'Heading', description: 'Section heading', group: 'Blocks', shortcut: null, icon: null },
  { id: 'callout', label: 'Callout', description: 'Callout card', group: 'Blocks', shortcut: null, icon: null },
  { id: 'code', label: 'Code block', description: 'Fenced code', group: 'Blocks', shortcut: null, icon: null },
  { id: 'mention', label: 'Mention', description: 'Mention a person', group: 'Insert', shortcut: '@', icon: null },
];

/**
 * Whether a file matches the accepted type list.
 *
 * @param file - Candidate file.
 * @param accept - Accepted MIME rules or extensions.
 * @returns True when accepted.
 */
function accepts(file: File, accept: Array<string>): boolean {
  if (!accept.length) return true;
  const type = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  return accept.some((ruleRaw) => {
    const rule = ruleRaw.trim().toLowerCase();
    if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, rule.length - 1));
    if (rule.startsWith('.')) return name.endsWith(rule);
    return type === rule;
  });
}

export const DescriptionEditor = forwardRef<HTMLDivElement, DescriptionEditorProps>(function DescriptionEditor(
  {
    value,
    defaultValue = '',
    onChange,
    onReady,
    onMentionSelect,
    onSlashSelect,
    onUpload,
    onDiscard,
    onStay,
    onReject,
    mentionAdapter,
    mentionOptions,
    mentionQuery,
    onMentionQueryChange,
    commands,
    slashQuery,
    files,
    accept = ['image/*', 'application/pdf'],
    maxSize = 5 * 1024 * 1024,
    ready,
    dirty = false,
    confirmDiscard = false,
    loading = false,
    error = null,
    readOnly = false,
    placeholder,
    ariaLabel,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('description-editor');
  const [ownMention, setOwnMention] = useState<string | null>(null);
  const [dismissedMention, setDismissedMention] = useState(false);
  const [dismissedSlash, setDismissedSlash] = useState(false);
  const [ownFiles, setOwnFiles] = useState<Array<UploadFile>>(files ?? []);
  const [rejection, setRejection] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const uploadRef = useRef(onUpload);
  uploadRef.current = onUpload;

  useEffect(() => {
    if (files) setOwnFiles(files);
  }, [files]);
  useEffect(() => setDismissedMention(false), [mentionQuery]);
  useEffect(() => setDismissedSlash(false), [slashQuery]);

  const features = useMemo(() => ['marks', 'lists', 'tasks', 'quotes', 'codeBlocks', 'links', 'mentions', 'markdownPaste'], []);
  const editor = useRichEditor({ value, defaultValue, readOnly, features, onChange, onReady });
  const isReady = ready ?? editor.ready;
  const states = [
    isReady ? 'ready' : '',
    dirty ? 'dirty' : '',
    loading ? 'loading' : '',
    error ? 'error' : '',
    readOnly ? 'read-only' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const label = ariaLabel ?? t('ariaLabel');

  const activeMentionQuery = mentionQuery !== undefined ? mentionQuery : ownMention;
  const showMention = activeMentionQuery !== null && activeMentionQuery !== undefined && !dismissedMention && !readOnly;
  const showSlash = slashQuery !== null && slashQuery !== undefined && !dismissedSlash && !readOnly;
  const commandList = commands ?? DEFAULT_COMMANDS;
  const filteredCommands = useMemo(() => {
    const needle = (slashQuery ?? '').trim().toLowerCase();
    if (!needle) return commandList;
    return commandList.filter((command) => command.label.toLowerCase().includes(needle) || command.id.toLowerCase().includes(needle));
  }, [commandList, slashQuery]);

  const pickMention = (option: MentionOption) => {
    editor.insert(`@[${option.title}](mention:${option.id}) `);
    setOwnMention(null);
    setDismissedMention(true);
    onMentionSelect?.(option);
  };

  const pickCommand = (command: SlashCommand) => {
    editor.insert(`/${command.id} `);
    setDismissedSlash(true);
    onSlashSelect?.(command);
  };

  const ingest = async (file: File) => {
    if (readOnly) return;
    if (!accepts(file, accept)) {
      const message = t('unsupportedType', { name: file.name });
      setRejection(message);
      setAnnouncement(message);
      onReject?.('type', file);
      return;
    }
    if (file.size > maxSize) {
      const message = t('tooLarge', { name: file.name });
      setRejection(message);
      setAnnouncement(message);
      onReject?.('size', file);
      return;
    }
    setRejection(null);
    const id = `desc-file-${Date.now()}-${Math.round(Math.random() * 1000)}`;
    const entry: UploadFile = { id, name: file.name, size: file.size, type: file.type, state: 'uploading', progress: 25, error: null, url: null };
    setOwnFiles((prev) => [...prev, entry]);
    setAnnouncement(t('uploading', { name: file.name }));
    const adapter = uploadRef.current;
    if (!adapter) {
      setOwnFiles((prev) => prev.map((item) => (item.id === id ? { ...item, state: 'uploaded', progress: 100 } : item)));
      setAnnouncement(t('uploaded', { name: file.name }));
      return;
    }
    try {
      const url = await adapter(file);
      setOwnFiles((prev) => prev.map((item) => (item.id === id ? { ...item, state: 'uploaded', progress: 100, url } : item)));
      setAnnouncement(t('uploaded', { name: file.name }));
    } catch {
      setOwnFiles((prev) => prev.map((item) => (item.id === id ? { ...item, state: 'error', progress: 0, error: t('uploadFailed') } : item)));
      setAnnouncement(t('uploadFailed'));
    }
  };

  return (
    <div
      {...rest}
      ref={ref}
      role="region"
      aria-label={label}
      aria-busy={loading || undefined}
      data-ui="description-editor"
      data-part="root"
      data-state={states || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      {!readOnly ? (
        <div data-part="toolbar" role="toolbar" aria-label={t('toolbar')} className="flex w-full min-w-0 flex-wrap items-center gap-1">
          {[
            { id: 'bold', glyph: 'B', run: () => editor.wrap('**', '**') },
            { id: 'italic', glyph: 'I', run: () => editor.wrap('*', '*') },
            { id: 'underline', glyph: 'U', run: () => editor.wrap('__', '__') },
            { id: 'bullet', glyph: '•', run: () => editor.prefixLines('- ') },
            { id: 'link', glyph: '↗', run: () => editor.insert('[link](https://example.com)') },
          ].map((control) => (
            <button
              key={control.id}
              type="button"
              data-part="toolbar-control"
              aria-label={t(control.id)}
              title={t(control.id)}
              className={GHOST}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => control.run()}
            >
              <span aria-hidden="true">{control.glyph}</span>
            </button>
          ))}
          <button
            type="button"
            data-part="toolbar-control"
            aria-label={t('mention')}
            title={t('mention')}
            className={GHOST}
            onClick={() => {
              setDismissedMention(false);
              setOwnMention('');
            }}
          >
            <span aria-hidden="true">@</span>
          </button>
          <button
            type="button"
            data-part="attach"
            aria-label={t('attach')}
            title={t('attach')}
            className={GHOST}
            onClick={() => inputRef.current?.click()}
          >
            <span aria-hidden="true">{'\u{1F4CE}'}</span>
          </button>
          <input
            ref={inputRef}
            type="file"
            hidden
            tabIndex={-1}
            aria-hidden="true"
            accept={accept.join(',') || undefined}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void ingest(file);
              event.target.value = '';
            }}
          />
        </div>
      ) : null}
      <div data-part="content" className="relative flex w-full min-w-0 flex-col gap-2 rounded-[var(--radius-md)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2">
        <span
          data-part="placeholder"
          hidden={readOnly || editor.text.length > 0}
          aria-hidden={readOnly || editor.text.length > 0 || undefined}
          className="pointer-events-none absolute start-2 top-2 text-[length:var(--font-size-sm)] text-text-muted"
        >
          {placeholder ?? t('placeholder')}
        </span>
        {readOnly ? (
          editor.text ? <RichDocument text={editor.text} features={features} /> : <span className="text-text-muted">{t('empty')}</span>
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
            onInput={(event) => {
              editor.handlers.onInput();
              void event;
            }}
            onPaste={editor.handlers.onPaste}
            onKeyDown={editor.handlers.onKeyDown}
            onFocus={editor.handlers.onFocus}
            onBlur={editor.handlers.onBlur}
          />
        )}
        {showSlash ? (
          <div data-part="panel" role="dialog" aria-label={t('slashMenu')} className={`${PANEL} absolute start-0 top-full z-20 mt-1 flex w-full min-w-0 flex-col gap-1 p-2`}>
            <div data-part="group-heading" className="text-[length:var(--font-size-xs)] font-semibold uppercase tracking-wide text-text-muted">
              {t('slashMenu')}
            </div>
            {filteredCommands.length === 0 ? (
              <span className="text-[length:var(--font-size-sm)] text-text-muted">{t('noCommands')}</span>
            ) : (
              filteredCommands.map((command) => (
                <button
                  key={command.id}
                  type="button"
                  data-part="item"
                  className={`${GHOST} justify-start`}
                  onClick={() => pickCommand(command)}
                >
                  <span className="font-medium">{command.label}</span>
                  <span className="text-text-muted">{command.description}</span>
                </button>
              ))
            )}
          </div>
        ) : null}
        {showMention ? (
          <div className="absolute start-0 top-full z-20 mt-1 w-full min-w-0">
            <MentionPicker
              query={activeMentionQuery ?? ''}
              items={mentionOptions}
              adapter={mentionAdapter}
              onPick={pickMention}
              onQueryChange={(next) => {
                setOwnMention(next);
                onMentionQueryChange?.(next);
              }}
              open
              ariaLabel={t('mentionLabel')}
            />
          </div>
        ) : null}
      </div>
      <div data-part="notice" role="status" aria-live="polite" className="min-h-4 text-[length:var(--font-size-xs)] text-text-muted">
        {announcement}
      </div>
      {error || rejection ? (
        <div data-part="notice" role="alert" className="text-[length:var(--font-size-xs)] text-error">
          {rejection ?? (typeof error === 'string' ? error : t('uploadFailed'))}
        </div>
      ) : null}
      {ownFiles.length ? (
        <ul className="flex w-full min-w-0 flex-wrap gap-1" aria-label={t('files')}>
          {ownFiles.map((file) => (
            <li
              key={file.id}
              data-part="file"
              data-state={file.state}
              className="inline-flex max-w-full items-center gap-1 rounded-[var(--radius-sm)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 py-1 text-[length:var(--font-size-xs)] text-text-body"
            >
              <span className="truncate">{file.name}</span>
              <span className="text-text-muted">{t(FILE_STATE_KEY[file.state] ?? 'fileError')}</span>
              {!readOnly && file.state === 'error' ? (
                <button
                  type="button"
                  data-part="action"
                  className={GHOST}
                  onClick={() => {
                    const synthetic = new File([], file.name, { type: file.type });
                    void ingest(synthetic);
                  }}
                >
                  {t('retry')}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {confirmDiscard && !readOnly ? (
        <div data-part="notice" role="alert" className={`${PANEL} flex w-full min-w-0 flex-wrap items-center justify-between gap-2 p-2 text-[length:var(--font-size-sm)]`}>
          <span className="min-w-0 flex-1">{t('discardPrompt')}</span>
          <div className="flex items-center gap-1">
            <button type="button" data-part="action" className={GHOST} onClick={() => onStay?.()}>
              {t('stay')}
            </button>
            <button type="button" data-part="action" className={GHOST} onClick={() => onDiscard?.()}>
              {t('discard')}
            </button>
          </div>
        </div>
      ) : null}
      {!readOnly ? (
        <span className="sr-only" aria-live="polite">
          {isReady ? t('ready') : t('loading')}
        </span>
      ) : null}
    </div>
  );
});
