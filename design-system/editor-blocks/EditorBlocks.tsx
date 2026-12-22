/**
 * EditorBlocks: callout, code, emoji, quote, divider and work-item embed blocks.
 * Callout attributes are editable and persisted through onCallout, code blocks carry
 * language selection, syntax token classes and copy, and block colours read CSS vars.
 */
import { forwardRef, useMemo, useState, type HTMLAttributes, type ReactNode } from 'react';
import { CALLOUT_COLORS, EMOJI, type CalloutConfig, type EditorBlockEntry } from '../editor-shell/model';
import { useTranslator } from '../messages';
import { FOCUS, GHOST, ROOT, TARGET } from '../editor-shell/styles';

export interface EditorBlocksProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onCopy'> {
  blocks: Array<EditorBlockEntry>;
  readOnly?: boolean;
  empty?: boolean;
  onCopy?: (id: string) => void;
  onEmojiSelect?: (emoji: string) => void;
  onCallout?: (change: { id: string; callout: CalloutConfig }) => void;
  onLanguageChange?: (id: string, language: string) => void;
  ariaLabel?: string;
}

const CALLOUT_TONE: Record<string, string> = {
  neutral: 'border-border-default',
  info: 'border-info',
  success: 'border-success',
  warning: 'border-warning',
  error: 'border-error',
};

const COLOR_KEY: Record<string, string> = {
  neutral: 'colorNeutral',
  info: 'colorInfo',
  success: 'colorSuccess',
  warning: 'colorWarning',
  error: 'colorError',
};

const LANGUAGES = ['text', 'sql', 'typescript', 'json', 'markdown'];
const KEYWORDS = /\b(select|from|where|const|let|function|return|import|export|type|interface|if|else|true|false|null|async|await)\b/g;
const CALL_OUT_EMOJI = ['\u{1F4A1}', '⚠️', '✅', '\u{1F525}'];
const CALL_OUT_ICONS = ['none', 'bulb', 'warning'];
const EMOJI_NAMES = Object.keys(EMOJI);

/**
 * Highlight code into token spans using design-system syntax tokens.
 *
 * @param code - Raw code text.
 * @returns Highlighted React nodes.
 */
function highlight(code: string): Array<ReactNode> {
  const nodes: Array<ReactNode> = [];
  const pattern = /(\/\/[^\n]*|#[^\n]*|--[^\n]*|"[^"]*"|'[^']*'|`[^`]*`|\b\d+(?:\.\d+)?\b)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = pattern.exec(code))) {
    if (match.index > last) {
      nodes.push(<span key={`k${key++}`}>{seedKeywords(code.slice(last, match.index), key)}</span>);
    }
    const token = match[0];
    const cls = token.startsWith('//') || token.startsWith('#') || token.startsWith('--')
      ? 'text-syntax-comment'
      : /^["'`]/.test(token)
        ? 'text-syntax-string'
        : 'text-syntax-number';
    nodes.push(
      <span key={`t${key++}`} className={cls}>
        {token}
      </span>,
    );
    last = match.index + token.length;
  }
  if (last < code.length) nodes.push(<span key={`k${key++}`}>{seedKeywords(code.slice(last), key)}</span>);
  return nodes;
}

/**
 * Split a plain segment into keyword and name spans.
 *
 * @param text - Plain code segment.
 * @param prefix - Key prefix.
 * @returns Highlighted nodes.
 */
function seedKeywords(text: string, prefix: number): Array<ReactNode> {
  const out: Array<ReactNode> = [];
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  KEYWORDS.lastIndex = 0;
  while ((match = KEYWORDS.exec(text))) {
    if (match.index > last) out.push(text.slice(last, match.index));
    out.push(
      <span key={`kw-${prefix}-${key++}`} className="text-syntax-keyword">
        {match[0]}
      </span>,
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export const EditorBlocks = forwardRef<HTMLDivElement, EditorBlocksProps>(function EditorBlocks(
  {
    blocks,
    readOnly = false,
    empty = false,
    onCopy,
    onEmojiSelect,
    onCallout,
    onLanguageChange,
    ariaLabel,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('editor-blocks');
  const [callouts, setCallouts] = useState<Record<string, CalloutConfig>>({});
  const [languages, setLanguages] = useState<Record<string, string>>({});
  const [copyState, setCopyState] = useState<string | null>(null);
  const isEmpty = empty || blocks.length === 0;
  const states = [readOnly ? 'read-only' : '', isEmpty ? 'empty' : ''].filter(Boolean).join(' ');
  const label = ariaLabel ?? t('ariaLabel');

  const calloutFor = (block: EditorBlockEntry): CalloutConfig =>
    callouts[block.id] ?? block.callout ?? { emoji: '\u{1F4A1}', icon: null, color: 'neutral' };

  const updateCallout = (block: EditorBlockEntry, patch: Partial<CalloutConfig>) => {
    const next: CalloutConfig = { ...calloutFor(block), ...patch };
    setCallouts((prev) => ({ ...prev, [block.id]: next }));
    onCallout?.({ id: block.id, callout: next });
  };

  const copyCode = (block: EditorBlockEntry) => {
    onCopy?.(block.id);
    setCopyState(block.id);
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(block.text).catch(() => undefined);
    }
  };

  const rendered = useMemo(
    () =>
      blocks.map((block) => {
        if (block.type === 'callout') {
          const config = calloutFor(block);
          return (
            <aside
              key={block.id}
              data-part="callout"
              data-color={config.color}
              data-emoji={config.emoji}
              data-icon={config.icon ?? 'none'}
              className={[
                'flex w-full min-w-0 flex-col gap-2 rounded-[var(--radius-md)] border-[length:var(--border-width-hairline)] border-s-[length:var(--border-width-medium)] bg-surface-raised p-3 text-text-body',
                CALLOUT_TONE[config.color] ?? CALLOUT_TONE.neutral,
              ].join(' ')}
            >
              <div className="flex w-full min-w-0 items-start gap-2">
                <span aria-hidden="true" className="text-[length:var(--font-size-lg)]">
                  {config.icon === 'warning' ? '⚠️' : config.icon === 'bulb' ? '\u{1F4A1}' : config.emoji}
                </span>
                <div className="min-w-0 flex-1 break-words">{block.text}</div>
              </div>
              {!readOnly ? (
                <div className="flex w-full min-w-0 flex-wrap items-center gap-1" role="group" aria-label={t('calloutControls')}>
                  {CALLOUT_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      data-part="swatch"
                      aria-label={t(COLOR_KEY[color] ?? 'colorNeutral')}
                      aria-pressed={config.color === color}
                      className={[GHOST, config.color === color ? 'bg-surface-selected' : ''].join(' ')}
                      onClick={() => updateCallout(block, { color })}
                    >
                      <span aria-hidden="true">■</span>
                    </button>
                  ))}
                  {CALL_OUT_EMOJI.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      data-part="choice"
                      aria-label={t('calloutEmoji', { emoji })}
                      aria-pressed={config.emoji === emoji}
                      className={GHOST}
                      onClick={() => updateCallout(block, { emoji, icon: null })}
                    >
                      <span aria-hidden="true">{emoji}</span>
                    </button>
                  ))}
                  {CALL_OUT_ICONS.map((icon) => (
                    <button
                      key={icon}
                      type="button"
                      data-part="choice"
                      aria-label={t('calloutIcon', { icon })}
                      aria-pressed={(config.icon ?? 'none') === icon}
                      className={GHOST}
                      onClick={() => updateCallout(block, { icon: icon === 'none' ? null : icon })}
                    >
                      <span aria-hidden="true">{icon === 'bulb' ? '\u{1F4A1}' : icon === 'warning' ? '⚠️' : '∅'}</span>
                    </button>
                  ))}
                </div>
              ) : null}
            </aside>
          );
        }
        if (block.type === 'code') {
          const language = languages[block.id] ?? block.language ?? 'text';
          return (
            <div
              key={block.id}
              data-part="code"
              className="flex w-full min-w-0 flex-col gap-1 rounded-[var(--radius-md)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken p-2 text-text-body"
            >
              <div className="flex w-full min-w-0 flex-wrap items-center gap-2">
                <select
                  data-part="language"
                  aria-label={t('language')}
                  value={language}
                  disabled={readOnly}
                  className={`min-h-[44px] rounded-[var(--radius-sm)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-[length:var(--font-size-xs)] text-text-body ${FOCUS}`}
                  onChange={(event) => {
                    const next = event.target.value;
                    setLanguages((prev) => ({ ...prev, [block.id]: next }));
                    onLanguageChange?.(block.id, next);
                  }}
                >
                  {LANGUAGES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                <button type="button" data-part="copy" aria-label={t('copyCode')} className={GHOST} onClick={() => copyCode(block)}>
                  {copyState === block.id ? t('copied') : t('copyCode')}
                </button>
              </div>
              <pre className="w-full overflow-x-auto p-1 font-mono text-[length:var(--font-size-sm)] leading-[var(--line-height-normal)]">
                <code data-language={language}>{highlight(block.text)}</code>
              </pre>
            </div>
          );
        }
        if (block.type === 'emoji') {
          return (
            <div
              key={block.id}
              data-part="emoji"
              className="flex w-full min-w-0 flex-col gap-1 rounded-[var(--radius-md)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2"
            >
              <div className="flex w-full min-w-0 flex-wrap items-center gap-1" role="group" aria-label={t('emojiSuggestions')}>
                {EMOJI_NAMES.map((name) => (
                  <button
                    key={name}
                    type="button"
                    data-part="item"
                    aria-label={t('insertEmoji', { name })}
                    className={GHOST}
                    onClick={() => onEmojiSelect?.(EMOJI[name] ?? name)}
                  >
                    <span aria-hidden="true">{EMOJI[name]}</span>
                  </button>
                ))}
              </div>
            </div>
          );
        }
        if (block.type === 'quote') {
          return (
            <blockquote
              key={block.id}
              data-part="quote"
              className="w-full border-s-[length:var(--border-width-medium)] border-border-strong bg-surface-raised ps-3 py-1 text-text-muted italic"
            >
              {block.text}
            </blockquote>
          );
        }
        if (block.type === 'divider') {
          return <hr key={block.id} data-part="divider" className="w-full border-0 border-t-[length:var(--border-width-hairline)] border-border-default" />;
        }
        return (
          <div
            key={block.id}
            data-part="embed"
            className="inline-flex max-w-full items-center gap-2 rounded-[var(--radius-md)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 py-1 text-[length:var(--font-size-sm)] text-text-body"
          >
            <span className="font-mono text-text-muted">{block.embed}</span>
            <span className="truncate">{block.text}</span>
          </div>
        );
      }),
    [blocks, callouts, copyState, languages, onCallout, onCopy, onEmojiSelect, onLanguageChange, readOnly, t],
  );

  return (
    <div
      {...rest}
      ref={ref}
      role="region"
      aria-label={label}
      data-ui="editor-blocks"
      data-part="root"
      data-state={states || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      {isEmpty ? (
        <div data-part="empty" role="status" className="text-[length:var(--font-size-sm)] text-text-muted">
          {t('empty')}
        </div>
      ) : null}
      {rendered}
    </div>
  );
});
